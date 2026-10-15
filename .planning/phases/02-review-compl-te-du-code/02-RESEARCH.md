# Phase 2 : Review complète du code — Recherche

**Date :** 2026-10-15
**Domaine :** revue et nettoyage d'une app React 19 + Vite 7 + Capacitor 8 + Supabase (outillage lint/knip, design system Tailwind v4, re-renders React, requêtes Supabase), plus le géocodage inverse hors ligne pour les stats pays
**Confiance :** HAUTE pour l'inventaire du code, l'outillage et les stats pays (tout a été mesuré dans le dépôt ou sur les données réelles). MOYENNE pour la mesure des re-renders sur device.

## Résumé

Le code restant fait environ 5,9 k lignes dans `src/`. `npx eslint src` est vert. `npm run lint` est rouge **uniquement** à cause de fichiers générés (`build/ios-device/…/native-bridge.js`, `android/app/build/…/native-bridge.js`) et d'une directive `eslint-disable` devenue inutile dans `email-campaigns/generate.mjs:247`. knip remonte exactement 3 constats : `email-campaigns/generate.mjs` (fichier « inutilisé »), et les devDependencies `@capacitor/assets` et `depcheck`. Côté natif, iOS est propre : Podfile, Podfile.lock, entitlements `<dict/>` et AppDelegate sans Firebase. Android garde seulement le bloc `google-services` du template Gradle (inerte, sans `google-services.json`) et son `classpath`, déjà signalés en IN-01 dans la review de Phase 1. **Ni Java ni le SDK Android ne sont installés sur ce Mac** : toute modification Gradle reste impossible à compiler ici.

Les deux bugs nommés en D-03 ont **bougé**. La fuite `URL.createObjectURL` d'`AddSpotForm` est déjà corrigée (révocation en place, 1.2.0). La vraie fuite se trouve aujourd'hui dans `SpotDetail.tsx:619`, où `URL.createObjectURL(file)` est appelé dans le rendu, sans révocation, et deux fois, car `content` est monté en double (voir plus bas). Le « mauvais flash photo » de l'admin n'est **plus reproductible en théorie** : `setPreviewSpot` et `setCurrentPhotoIndex(0)` sont appelés dans le même handler (`AdminDashboard.tsx:126-127`), donc batchés par React. Il faut le vérifier au navigateur, puis le noter « constaté corrigé » ou le rendre structurellement impossible. Il ne reste **aucun `alert()` ni `confirm()`** dans `src/`. La review a fait apparaître d'autres petits bugs locaux : la clé i18n `add.photo` manque (l'UI affiche « add.photo (0/5) »), une vingtaine de chaînes anglaises sont codées en dur (SearchModal, AddSpotInfoModal, Profile, NavBar, SpotDetail, ErrorBoundary) et `SpotDetail` rend tout son contenu deux fois sur mobile.

Pour REVIEW-04, la source principale de re-renders est `SpotsContext`. `watchPosition({ enableHighAccuracy: true })` appelle `setUserLocation([lat, lng])` avec un **nouveau tableau à chaque fix GPS**. La `value` du Provider n'est pas mémoïsée, et `AppContent` consomme `useSpots()`. Chaque fix re-rend donc toute l'app : `FavoritesProvider` (qui consomme aussi `useSpots`), Map, AddSpotForm, SearchModal, SpotDetail, etc. Côté réseau, `CommunityStatsScreen` fait 3 requêtes alors que les spots sont déjà en mémoire dans `SpotsContext`. `ReviewForm` refetch le profil de l'utilisateur, déjà connu de `ProfileContext`. `Profile` refait ses requêtes de comptage à chaque visite de l'onglet.

Pour REVIEW-05, le test sur les **106 spots réels** (96 approuvés en base + 10 statiques) est net. Les bounding-box actuelles se trompent sur **29/106** spots : pays faux ou « XX ». Les frontières Natural Earth simplifiées (`world-atlas`) laissent tomber **13/106** spots côtiers « en mer » en 110m, et 19/106 en 50m. Elles placent aussi Coppet en France et Tui au Portugal. `@rapideditor/country-coder` rattache **106/106** spots correctement, y compris les spots côtiers et sur ponton, grâce à des frontières maritimes généralisées. C'est la bibliothèque à utiliser, en import dynamique (chunk séparé de 621 kB minifié, 227 kB gzip, mesuré avec Vite).

**Recommandation principale :** découper en un plan « outillage + baseline de mesure » (vague 1), puis des plans par zone qui relisent et corrigent (vague 2, en évitant les conflits sur `fr.json`/`en.json` et `02-REVIEW-LOG.md`), puis un plan de clôture (lint/knip/build, mesures après, recette iPhone). Pour les stats pays : `@rapideditor/country-coder` chargé par `import()` dans `CommunityStatsScreen`, noms via `Intl.DisplayNames` avec repli sur `nameEn`, aucun drapeau pour « pays introuvable ».

<user_constraints>
## Contraintes utilisateur (depuis CONTEXT.md)

### Décisions verrouillées

#### Organisation de la review
- **D-01:** Un plan par zone (ou par groupe de petites zones), chacun relit **puis corrige dans la foulée** — pas une passe de review globale suivie d'une passe de correction. Les zones : carte (`Map.tsx`, `FiltersModal`, `SearchModal`, `NearbySpotsList`, `config/mapbox.ts`), ajout de spot (`AddSpotForm`, `AddSpotInfoModal`), fiches/avis (`SpotDetail`, `ReviewForm`, `ReviewList`), profil/auth (`Profile`, `AuthModal`, `WelcomeScreen`, `PremiumModal`, `CommunityStatsScreen`), admin (`AdminDashboard`), contexts/données (`src/context/*`, `src/lib`, `src/utils`, `src/data`, `App.tsx`, `NavBar`, `ErrorBoundary`).
- **D-02:** Un **relevé unique** `02-REVIEW-LOG.md` dans le dossier de phase, une section par zone ; chaque constat = fichier:ligne, catégorie (code mort / DS / perf / bug / qualité), statut `corrigé` (avec commit) ou `reporté` (avec raison). C'est le livrable de REVIEW-01.

#### Ligne rouge « sans changement de comportement »
- **D-03:** Les **petits bugs connus croisés pendant la review sont corrigés dans cette phase** s'ils sont locaux et sans risque — notamment : fuite mémoire `URL.createObjectURL` des aperçus photo (`AddSpotForm`), mauvaise photo affichée une fraction de seconde à l'ouverture de l'aperçu admin (`currentPhotoIndex`, `AdminDashboard`), derniers `alert()` natifs (remplacés par le pattern Toast `@capacitor/toast` + `t()` déjà établi en 1.2.0). Tout ce qui demande une vraie décision produit ou touche la base est **reporté** avec sa raison dans le relevé.
- **D-04:** La Phase 2 **ne touche pas** aux réglages globe / terrain 3D (`mapbox-dem`, exaggeration) ni à la stratégie de chargement initial des spots : la Phase 3 doit mesurer une baseline non polluée. Dans `Map.tsx`, la review se limite au code mort, au DS et aux re-renders évidents ; tout constat de perf au démarrage est consigné « reporté → Phase 3 ».

#### Stats pays (REVIEW-05)
- **D-05:** Rattachement par **point-dans-polygone en local sur des frontières réelles simplifiées** (GeoJSON des pays du monde), en remplacement des 14 bounding-box de `src/utils/countryFromCoords.ts`. Sans appel réseau ni service externe.
- **D-06:** Le jeu de frontières est **chargé uniquement à l'ouverture de l'écran Stats** (import dynamique) — il ne doit pas alourdir le bundle initial ni la carte.
- **D-07:** Noms de pays **traduits FR/EN** selon la langue de l'app. Aucun emoji drapeau cassé : un spot sans pays trouvé (en mer, hors frontières simplifiées) n'affiche pas de faux drapeau `XX`.

#### Design system (REVIEW-03)
- **D-08:** Harmoniser **uniquement avec l'existant** : tokens de `src/index.css` (`@theme`) et les 5 composants maîtres `src/ui/` (Button, Card, Input, Modal, Header). **Aucun nouveau composant maître** (pas de Tabs, pas d'IconButton dédié), même en cas de duplication — cohérent avec 1.2.0.
- **D-09:** Exceptions DS de 1.2.0 maintenues : coque `vaul` + `createPortal` de `SpotDetail`, icon-buttons de header natifs, carrousel plein écran et onglets de `SpotDetail` tels quels, onglets NavBar natifs.

#### Outillage et vérification
- **D-10:** `npm run lint` doit être vert sur le dépôt entier : ajouter aux `globalIgnores` d'`eslint.config.js` les dossiers générés (`build/`, `android/app/build/`, `ios/**/build`…) ; `email-campaigns/` est soit ignoré, soit corrigé — à trancher au planning.
- **D-11:** knip : traiter les constats actuels (`email-campaigns/generate.mjs` signalé comme fichier inutilisé, devDependencies `@capacitor/assets` et `depcheck`) — supprimer, ou documenter l'exception dans une config knip si l'outil sert hors du graphe (ex. `@capacitor/assets` pour générer les icônes). Pas de montée de version de dépendance (règle 1.2.0).
- **D-12:** Vérifier qu'aucune dépendance orpheline sessions/push ne subsiste aussi côté natif (Podfile/SPM iOS, `build.gradle`/`google-services` Android).
- **D-13:** Avant/après des re-renders et requêtes (REVIEW-04) mesuré **dans le navigateur** (`npm run dev` + React Profiler / onglet réseau), consigné dans le relevé pour chaque correction perf.
- **D-14:** Recette de clôture = checklist de non-régression complète sur **iPhone** (installation via `scripts/install-device.sh`), sur le modèle de `01-QA-CHECKLIST.md`. Android reste couvert par la réserve existante (à clore avant REL-01).

### À la discrétion de Claude
- Découpage exact des plans et regroupement des zones en vagues (D-01).
- Choix de la source GeoJSON et du niveau de simplification, implémentation du point-dans-polygone (lib légère ou code maison), traduction des noms (ex. `Intl.DisplayNames`) — D-05..D-07, à valider par la recherche (poids du chunk, précision sur les spots côtiers).
- Libellé et traitement exact du cas « pays introuvable » (D-07).
- Sort de `email-campaigns/` vis-à-vis du lint et de knip (D-10/D-11).
- Seuil de ce qui est un « petit bug local » (D-03) : en cas de doute, reporter et consigner.

### Todo intégré
- **Liste de pays incomplète dans les stats communauté (« Other » + emoji drapeau cassé)** — `.planning/todos/country-list-incomplete-other-emoji.md` (`resolves_phase: 2`). Résolu par D-05..D-07 (REVIEW-05). À déplacer dans `todos/completed/` en fin de phase.

### Idées reportées (HORS PÉRIMÈTRE)
- Perf de la carte au démarrage (globe, terrain, chargement initial) → Phase 3, après la mesure de référence FLUID-01.
- Stocker le pays en base, dans une colonne calculée à la soumission → option écartée pour cette phase (elle touche la base en production). À reconsidérer si d'autres écrans ont besoin du pays.
- Nouveaux composants maîtres du DS (Tabs, IconButton) → pas dans ce milestone.
- Refactor du type de spot stocké en JSON string → reporté (décision antérieure).
</user_constraints>

<phase_requirements>
## Exigences de la phase

| ID | Description | Ce que la recherche apporte |
|----|-------------|-----------------------------|
| REVIEW-01 | Chaque zone relue ; constats consignés et triés (corrigé / reporté avec raison) | § Inventaire par zone (constats pré-identifiés avec fichier:ligne et disposition recommandée) ; § Format du relevé `02-REVIEW-LOG.md` |
| REVIEW-02 | Plus de code mort, d'imports inutilisés ni de dépendances orphelines (`npm run lint` vert, knip sans nouveau constat) | § Outillage lint/knip (globalIgnores exacts, `knip.json`, sort de `depcheck`/`@capacitor/assets`/`geojson`) ; § Résidus natifs ; clés i18n mortes (22) ; assets morts |
| REVIEW-03 | Écrans cohérents avec le DS (tokens + Button, Card, Input, Modal, Header) | § Pattern DS (table des substitutions de tokens byte-identiques, migrations de composants verbatim identifiées : NearbySpotsList → Card glass, en-tête AddSpotForm → Header light…) ; tableau des divergences par fichier |
| REVIEW-04 | Re-renders et requêtes Supabase superflus éliminés, avant/après consigné | § Pattern contexts (mémoïsation + dédup GPS) ; § Inventaire des requêtes ; § Protocole de mesure (chrome-devtools MCP + `<Profiler>` temporaire) |
| REVIEW-05 | Stats : chaque spot rattaché à son vrai pays, aucun drapeau cassé | § Stats pays (comparaison mesurée de 3 approches sur 106 spots réels, `@rapideditor/country-coder`, `Intl.DisplayNames`, cas « introuvable », points de test) |
</phase_requirements>

## Contraintes projet (CLAUDE.md, PROJECT.md, mémoire utilisateur)

Il n'y a **pas de `./CLAUDE.md`** ni de `.claude/skills/` ou `.agents/skills/` dans le dépôt [VERIFIED: ls]. Directives qui s'appliquent quand même :

- **Zéro régression** sur carte, spots, ajout, favoris, avis, profils, admin et stats. L'app est en production iOS et Android [CITED: .planning/PROJECT.md].
- **Pas de tests** : aucune infra de test, **ne pas en introduire** sauf demande explicite [CITED: .planning/PROJECT.md § Constraints]. La validation passe par tsc, lint, knip, build, des greps et la recette device.
- **Aucune montée de version de dépendance**. On peut seulement supprimer des paquets inutilisés [CITED: archive 1.2.0 05-CONTEXT.md D-03 ; 02-CONTEXT D-11]. Ajouter un paquet pour REVIEW-05 est permis par la discrétion D-05 (« lib légère ou code maison »).
- **Supabase est le backend imposé**, sans autre service de données [CITED: PROJECT.md]. country-coder est une donnée embarquée, pas un service.
- **i18n** : toute chaîne visible doit exister dans `src/translations/{fr,en}.json` [CITED: 02-CONTEXT § Established Patterns].
- **Mémoire utilisateur** : décider seul pendant les workflows GSD. Installer soi-même le build iPhone avec `scripts/install-device.sh` et ne laisser à l'utilisateur que l'observation. Les suppressions irréversibles de fichiers non suivis et le DDL prod sont à laisser à l'utilisateur, avec la commande exacte [CITED: memory/feedback-minimiser-manips-manuelles.md].

## Carte des responsabilités par couche

| Capacité | Couche principale | Couche secondaire | Justification |
|----------|-------------------|-------------------|---------------|
| Rattachement spot → pays (REVIEW-05) | Client (chunk JS chargé à la demande) | — | D-05/D-06 : local, sans réseau. La base n'est pas touchée (colonne pays reportée). |
| Noms de pays FR/EN | Client (`Intl.DisplayNames`) | Données country-coder (`nameEn`) en repli | API standard du moteur JS. Pas de nouvelles clés i18n par pays. |
| Agrégation des stats | Client (spots déjà dans `SpotsContext`) | API Supabase (seulement le compte `profiles`) | Supprime 2 requêtes redondantes. Les règles RLS restent la source d'autorité de visibilité. |
| Re-renders | Client (contexts React) | — | Mémoïsation des `value`, dédup des fixes GPS. |
| Visibilité des spots en attente, droits admin | Base (RLS) | Client (affichage seulement) | Vérifié : en anonyme, `is_approved=eq.false` renvoie 0 ligne. Le droit admin est garanti par RLS (`auth.jwt()->>'email'`), pas par l'UI. |
| Lint / code mort | Outillage dev (ESLint 9 flat config, knip 6) | — | Aucun impact runtime. |
| Résidus push natifs | Projets natifs (Gradle) | — | iOS déjà propre. Android : template Gradle. |

## Stack standard

### Cœur (déjà dans le projet, versions installées vérifiées)
| Bibliothèque | Version | Rôle |
|--------------|---------|------|
| react / react-dom | ^19.2.0 | UI. `<Profiler>` intégré, utilisé pour mesurer les commits sans dépendance [VERIFIED: package.json] |
| vite | ^7.2.4 | Build et code-splitting via `import()` [VERIFIED: package.json] |
| tailwindcss | ^4.1.17 | Tokens `@theme` dans `src/index.css` [VERIFIED] |
| eslint | ^9.39.1 (flat config, `globalIgnores`) | Lint [VERIFIED] |
| knip | ^6.29.0 | Code mort et dépendances [VERIFIED] |
| @capacitor/toast | ^8.0.0 | Pattern de feedback d'erreur [VERIFIED] |

### À ajouter (REVIEW-05)
| Bibliothèque | Version | Rôle | Pourquoi |
|--------------|---------|------|----------|
| `@rapideditor/country-coder` | 5.6.1 (publiée le 2026-01-31) | `iso1A2Code([lng, lat])` donne le code ISO alpha-2, en local, sans réseau | Seule option testée qui rattache 106/106 spots réels, côtiers compris. Licence ISC, ~95 k téléchargements par semaine, maintenue par l'équipe RapiD/iD (OSM). Elle embarque ses frontières (dont l'eau, généralisée), `nameEn`, `emojiFlag`, et ses types TS [VERIFIED: npm registry + test local + slopcheck OK] |

Dépendances transitives ajoutées : `which-polygon@2.2.1` (ISC), `rbush@2.0.2` (MIT), `lineclip@1.1.5` (ISC), `quickselect@1.1.1` (ISC, imbriqué sous rbush ; mapbox-gl garde `quickselect@2.0.0`). Aucune n'a de script `install`/`postinstall` [VERIFIED: npm view scripts].

### Alternatives évaluées (mesurées sur les 106 spots réels)
| Option | Poids | Résultat | Verdict |
|--------|-------|----------|---------|
| Bounding-box actuelles (14 pays) | 0 | **29/106 faux** : Talloires/Sciez/Passy en CH, Barcelone/Tossa/l'Estartit en FR, Belgique en FR/NL, Pologne en DE, Slovénie en IT, Lisbonne en ES, Montréal en US, plus 12 « XX » | À remplacer |
| `world-atlas` 110m (Natural Earth, ISC) + `topojson-client` + `@turf/boolean-point-in-polygon` | 38 kB gz de données + 2 libs + table numérique→alpha-2 | **13/106 « en mer »** (Tarifa, Tossa, Marseille, Le Havre, Lanzarote, Grand Baie, Taïwan, Okinawa, Langkawi…). Erreurs aux frontières : Coppet → FR, Tui → PT | Insuffisant : il faudrait en plus un repli « pays le plus proche » maison |
| `world-atlas` 50m | 230 kB gz | **19/106 « en mer »**, pire que 110m | Écarté |
| `world-atlas` 10m | 3,6 MB brut | trop lourd | Écarté |
| **`@rapideditor/country-coder`** | **227 kB gz** (chunk Vite mesuré : 620,83 kB min) | **0/106 manqué**, tous les pièges frontaliers corrects (Coppet CH, Talloires FR, Tui ES, Alges PT) | **Retenu** |
| Copier les frontières de country-coder dans le repo | identique | identique | Écarté : on maintient une copie à la main sans rien gagner (voir Don't Hand-Roll) |

**Installation :**
```bash
npm install @rapideditor/country-coder@5.6.1
git diff --stat package.json package-lock.json   # vérifier : ajouts seulement (5 paquets), aucune autre version modifiée
```

## Audit de légitimité des paquets

| Paquet | Registre | Âge | Téléchargements | Dépôt source | slopcheck | Disposition |
|--------|----------|-----|-----------------|--------------|-----------|-------------|
| @rapideditor/country-coder | npm | créé 2023-03 (le paquet historique `country-coder` date de 2019) | ~95 k/sem | github.com/rapideditor/country-coder | [OK] | Approuvé |
| which-polygon (transitif) | npm | 2015 | ~108 k/sem | github.com/mapbox/which-polygon | [OK] | Approuvé |
| rbush@2 / lineclip / quickselect@1 (transitifs) | npm | 2013–2016 | — | mourner/* (Mapbox) | non lancé (transitifs) | Approuvé, sans script d'installation |

**Paquets retirés pour verdict [SLOP] :** aucun.
**Paquets signalés [SUS] :** aucun.

⚠️ **Piège rencontré pendant la recherche :** `slopcheck install <pkgs>` **lance réellement `npm install` dans le répertoire courant**. Lancé depuis la racine du projet, il a modifié `package.json` et `package-lock.json`. Le chercheur a annulé avec `git checkout -- package.json package-lock.json && npm ci --ignore-scripts`, puis vérifié que le build passe et que `git status` est propre. Les exécuteurs **ne doivent pas lancer slopcheck depuis la racine du projet**.

## Patterns d'architecture

### Flux de l'écran Stats après correction

```
Profil ──tap « Stats communauté »──▶ CommunityStatsScreen (isOpen)
                                       │
          ┌────────────────────────────┼────────────────────────────┐
          ▼                            ▼                            ▼
  import('@rapideditor/        useSpots().spots (mémoire,      supabase.from('profiles')
   country-coder') ─ chunk       static + DB visibles RLS)        .select(count, head)
   séparé, mis en cache          └─ filter(is_approved)           └─ totalUsers
   après le 1er chargement            │
          │                           ▼
          └──────────▶ pour chaque spot : iso1A2Code([lng, lat]) → code | null
                                      │
                       agrégation { code → count }, null → seau « inconnu »
                                      │
                       rendu : useMemo([counts, language]) →
                         nom = Intl.DisplayNames([language], {type:'region'}).of(code)
                               (repli : feature(code).properties.nameEn)
                         drapeau = countryCodeToFlag(code) SEULEMENT si code valide
                         seau inconnu : libellé t('community_stats.unknown_country'), sans drapeau, en dernier
```

### Structure (pas de nouveau dossier)
```
src/
├── utils/countryFromCoords.ts   # réécrit : loader dynamique + countryName() + countryCodeToFlag() (bounding-box supprimées)
├── components/CommunityStatsScreen.tsx  # consomme useSpots + loader, 1 requête au lieu de 3
├── context/*.tsx                # values mémoïsées, dédup GPS
└── translations/{fr,en}.json    # + add.photo, + community_stats.unknown_country, + chaînes codées en dur → clés
knip.json                        # nouveau (exceptions documentées)
eslint.config.js                 # globalIgnores étendu
.planning/phases/02-…/02-REVIEW-LOG.md   # relevé unique (D-02)
.planning/phases/02-…/02-QA-CHECKLIST.md # recette iPhone (D-14)
```

### Pattern 1 : rattachement pays chargé à la demande (REVIEW-05)
**Quoi :** remplacer `getCountryFromCoords` (bounding-box) par un loader dynamique. **Aucun import statique** de `@rapideditor/country-coder` nulle part, sinon le chunk retombe dans `index-*.js`. Un `import type` reste permis, il est effacé à la compilation.
```ts
// src/utils/countryFromCoords.ts — Source : API vérifiée sur country-coder.d.ts 5.6.1
export async function loadCountryLookup() {
    const cc = await import('@rapideditor/country-coder');
    return {
        // ⚠️ country-coder attend [longitude, latitude] ; Spot.position est [lat, lng]
        codeAt: (lat: number, lng: number): string | null => cc.iso1A2Code([lng, lat]),
        englishName: (code: string): string | undefined => cc.feature(code)?.properties.nameEn,
    };
}

export function countryName(code: string, language: 'fr' | 'en', fallbackEn?: string): string {
    try {
        if (typeof Intl.DisplayNames === 'function') {
            const name = new Intl.DisplayNames([language], { type: 'region' }).of(code);
            if (name && name !== code) return name;
        }
    } catch { /* WebView Android < Chrome 81 : pas d'Intl.DisplayNames */ }
    return fallbackEn ?? code;
}

// Inchangé, mais appelé UNIQUEMENT avec un code renvoyé par country-coder (jamais 'XX')
export function countryCodeToFlag(code: string): string { /* … */ }
```
Dans `CommunityStatsScreen`, lancer en parallèle `loadCountryLookup()` et le comptage `profiles`. Agréger les codes **dans l'état** (`{ code: string | null; count }[]`) et dériver noms et drapeaux **au rendu** dans un `useMemo([counts, language])`. Ainsi un changement de langue retraduit sans refetch. Tri : nombre décroissant, puis nom (`localeCompare`), avec le seau « inconnu » toujours en dernier.

**Mesures :** import et premier lookup en 22 ms, 1 000 lookups en 1,9 ms (Node 26, Mac) [VERIFIED: test local]. Sur iPhone, compter quelques dizaines de ms la première fois, absorbées par le spinner existant [ASSUMED].

**Niveau de rattachement :** par défaut (`level` non précisé), la Guadeloupe (Marina de Saint-François) donne `FR`. Avec `{ level: 'territory' }`, elle donne `GP` [VERIFIED: test local]. Recommandation : garder le défaut (« pays souverain »), cohérent avec « vrai pays ». Dakhla (Sahara occidental) donne `MA` (contrôle de fait) [VERIFIED].

### Pattern 2 : Providers sans re-render superflu (REVIEW-04)
**Quoi :** (a) `useMemo` sur la `value` de chaque Provider et `useCallback` sur ses fonctions. (b) **Ignorer les fixes GPS qui ne bougent pas** : aujourd'hui, `setUserLocation([lat, lng])` crée un nouveau tableau même si la position est identique (`SpotsContext.tsx:109`).
```ts
// SpotsContext — dédup des fixes GPS (seuil à confirmer au planning, ex. 10 m)
setUserLocation(prev =>
    prev && getDistance(prev[0], prev[1], lat, lng) < MIN_MOVE_KM ? prev : [lat, lng]
);
// …
const value = useMemo(() => ({ spots, nearbySpots, userLocation, locationStatus, retryLocation,
    loading, addSpot, approveSpot, deleteSpot, updateSpot }),
    [spots, nearbySpots, userLocation, locationStatus, retryLocation, loading,
     addSpot, approveSpot, deleteSpot, updateSpot]);
```
`addSpot`, `approveSpot`, `deleteSpot` et `updateSpot` n'utilisent que `setSpots` et `supabase` : `useCallback(…, [])` est sûr. Dans `FavoritesContext`, `toggleFavorite` lit `favorites` et `spots`. Utiliser des deps exactes (ou une mise à jour fonctionnelle et `spotsRef`, déjà présent) ; `isFavorite` dépend de `[favorites]`. `AuthContext`, `ProfileContext` et `LanguageContext` sont à basse fréquence : mémoïser par cohérence, coût nul.
**Limite :** tant qu'`AppContent` consomme `useSpots()` et que `userLocation` fait partie de la value, un **vrai** déplacement re-rend encore l'app. Le gain vient de la suppression des fixes « immobiles ». Découper le contexte (localisation à part) est un changement structurel à **reporter** sauf mesure spectaculaire.

### Pattern 3 : substitution de tokens byte-identique (REVIEW-03)
`@theme` aliase les variables de palette Tailwind (`--color-primary: var(--color-sky-500)`, etc.). Remplacer le littéral par le token produit **exactement la même valeur** [VERIFIED: src/index.css:13-21] :

| Littéral | Token | Restriction d'usage (UI-SPEC 1.2.0) |
|----------|-------|-------------------------------------|
| `*-sky-500` (bg/text/border/ring/from) | `*-primary` | Uniquement les rôles d'accent : CTA, focus, état actif, liens et icônes interactives. **Pas** les couleurs de type de spot (chips sky-100/700 = Dockstart) |
| `text-slate-800` | `text-text` | texte courant |
| `text-slate-500` | `text-muted` | texte atténué |
| `bg-slate-50` | `bg-background` | fonds de page ou de surface |
| `bg-slate-900` | `bg-secondary` | ex. CTA de `FiltersModal:70` |
| `*-rose-500` | `*-accent` | destructif / mise en avant |
| `rounded-[32px]` | `rounded-4xl` | `--radius-4xl: 2rem` |

Migrations de composants **verbatim** (rendu identique au pixel) repérées :
- `NearbySpotsList.tsx:21,36,46` : les classes sont **exactement** celles de `Card variant="glass"` (Card a été extraite de ce fichier sans être migrée).
- `AddSpotForm.tsx:184-189` : en-tête identique à `<Header surface="light" title onClose>`, forme « row-with-close » extraite de FiltersModal.

Les autres remplacements (boutons bruts → `Button`, champs bruts → `Input`) produisent un **léger écart visuel**. Ne les faire que si le rôle est le même. Joindre une capture avant/après dans le relevé (chrome-devtools `take_screenshot`, viewport 390×844). Sinon, garder le code custom avec un commentaire expliquant pourquoi aucune variante ne correspond, comme en 1.2.0.

### Anti-patterns à éviter
- **Importer country-coder statiquement** (ou le réexporter depuis un module importé au démarrage) : 227 kB gz retombent dans le bundle initial, ce qui viole D-06.
- **Passer `[lat, lng]` à country-coder** : l'API attend `[lng, lat]`. L'erreur est silencieuse (Talloires renverrait un pays de l'océan Indien ou `null`).
- **Changer `Map.tsx` côté globe, terrain, `fog`, `initialViewState`** ou `Geolocation.getCurrentPosition` dans `onLoad` : D-04, à reporter en Phase 3.
- **Monter toutes les fiches sur un seul contexte découpé** dans cette phase : c'est structurel, il faut d'abord mesurer.
- **Normaliser les espacements ou les poids de police** (`gap-3`, `font-medium`) : le contrat DS 1.2.0 les a gardés volontairement.

## Ne pas réinventer

| Problème | Ne pas construire | Utiliser | Pourquoi |
|----------|-------------------|----------|----------|
| Point → pays | Ray-casting maison + GeoJSON Natural Earth + repli « pays le plus proche » + table numérique→alpha-2 | `@rapideditor/country-coder` | Mesuré : NE 110m perd 12 % des spots côtiers et se trompe aux frontières lacustres (Léman). country-coder règle les deux et fournit index spatial, alpha-2, `nameEn` et drapeau |
| Noms de pays FR/EN | 2 × 250 clés dans `fr.json`/`en.json` | `Intl.DisplayNames` (Baseline depuis avril 2021) + repli `nameEn` | Standard, aucune maintenance |
| Compter les re-renders | `why-did-you-render` (nouvelle dépendance) | `<Profiler>` de React, temporaire et non commité | Intégré à React, aucune dépendance |
| Compter les requêtes | Wrapper maison de `fetch` | chrome-devtools MCP `list_network_requests` (filtre `fetch`/`xhr`) | Déjà disponible (`.mcp.json`) |
| Ignorer les dossiers générés au lint | `.eslintignore` (déprécié en v9) | `globalIgnores([...])` dans `eslint.config.js` | Flat config v9 |

## Inventaire de l'état d'exécution

> La phase n'est pas un renommage, mais elle supprime des résidus (D-12) et ajoute une dépendance.

| Catégorie | Éléments trouvés | Action |
|-----------|------------------|--------|
| Données stockées | Aucune. Le pays reste calculé côté client (colonne en base reportée). Les caches `localStorage` `updock_spots_cache`/`updock_favorites_cache` ne changent pas de forme | Aucune |
| Config de services | Aucune. RLS inchangée | Aucune |
| État enregistré dans l'OS | Aucun (pas de push) | Aucune |
| Secrets / variables d'env | `VITE_MAPBOX_TOKEN` est défini dans `.env` mais **jamais lu** : le token Mapbox est en dur dans `src/config/mapbox.ts:2` | Consigner « reporté » : déplacer le token dans l'env toucherait la CI Xcode Cloud et les builds |
| Artefacts de build | `build/ios-device/` (script d'install), `android/app/build/`, `ios/App/App/public/` (copie de `dist`) | Ignorer au lint. Lancer `npx cap sync` après tout changement de `dist` avant la recette |

## Outillage lint / knip / natif (REVIEW-02) — état mesuré et recommandations

**Baseline (2026-10-15) :** `npm run lint` donne 3 erreurs et 7 warnings, tous hors `src` [VERIFIED: exécuté]. `npx knip` remonte exactement `email-campaigns/generate.mjs`, `@capacitor/assets` et `depcheck` [VERIFIED: exécuté]. `npm run build` passe : `index` 662,39 kB (197,66 gz), `mapbox-gl` 987,84 kB (274,66 gz), `Map` 41,61 kB, `AdminDashboard` 14,39 kB [VERIFIED: exécuté].

1. **ESLint.** Les motifs de `globalIgnores` sont relatifs au fichier de config et **ne valent qu'à la racine** ; il faut `**/` pour descendre [CITED: eslint.org/docs/latest/use/configure/ignore]. Recommandation :
   ```js
   globalIgnores(['dist', 'build', 'android', 'ios'])
   ```
   `android/` et `ios/` ne contiennent aucune source TS. Les ignorer en entier couvre aussi `ios/App/App/public` et `android/app/src/main/assets/public` (copies de `dist`).
2. **`email-campaigns/`.** Garder le dossier au lint et **supprimer la directive morte** `// eslint-disable-next-line no-constant-condition` en `generate.mjs:247`. Les `.mjs` ne reçoivent aucune règle (la config ne vise que `**/*.{ts,tsx}`), donc la directive ne sert à rien. Modification d'une ligne, sans risque.
3. **knip.** Créer `knip.json` [CITED: knip.dev/reference/configuration] :
   ```json
   {
     "$schema": "https://unpkg.com/knip@6/schema.json",
     "ignoreFiles": ["email-campaigns/**"],
     "ignoreDependencies": ["@capacitor/assets"]
   }
   ```
   `@capacitor/assets` sert en CLI (`npx @capacitor/assets generate`, documenté dans `README.md:59-62`, `DEPLOY_IOS.md:130`) : c'est l'exception à documenter. `generate.mjs` est un script lancé à la main (`node email-campaigns/generate.mjs`). **Supprimer `depcheck`** (`npm uninstall -D depcheck`) : aucune référence dans le dépôt, knip le remplace. Vérifier que le diff du lockfile ne fait que retirer des paquets. `ignoreFiles` vaut mieux que de redéfinir `entry`, qui écraserait les entrées par défaut (`src/main.tsx`) [ASSUMED : comportement par défaut de knip, à confirmer en relançant `npx knip`].
4. **`geojson` (devDependency) est mal déclaré.** `geojson@0.5.0` est un convertisseur JS jamais utilisé. `import type … from 'geojson'` (`Map.tsx:14`) est résolu par `@types/geojson@7946.0.16`, présent en transitif via `@types/mapbox-gl`. knip ne le signale pas parce que le nom correspond [VERIFIED: npm ls + node_modules/geojson/package.json]. Recommandation : `npm uninstall -D geojson && npm install -D @types/geojson@7946.0.16` (même version que celle déjà installée, aucune montée), puis relancer knip. Sinon, le consigner « reporté ».
5. **Assets morts.** `public/landing-bg.png` (945 kB) est copié dans `dist`, donc **embarqué dans les apps iOS et Android**, alors qu'aucune référence n'existe dans le dépôt [VERIFIED: grep]. `src/assets/avatars/avatar1-5.svg` n'est référencé nulle part (pas embarqué, Vite ne prend que les imports). Recommandation : supprimer les deux (fichiers suivis par git, donc récupérables). Risque résiduel : une page externe pointant vers `/landing-bg.png` sur le domaine Vercel [ASSUMED].
6. **Clés i18n mortes (22).** `add.btn_photos`, `add.photo_change`, `fav.view`, `filters.difficulty`, `landing.get_started`, `landing.riders_only`, `landing.subtitle`, `landing.title`, `limit.favs`, `limit.spots`, `map.add`, `map.filter`, `modal.close`, `profile.title`, `profile.upload_photo`, `review.avg_rating`, `review.confirm_delete`, `review.tab`, `spot.edit_add_photo`, `spot.edit_delete_photo`, `spot.photos_login_required`, `spot.type`. Aucune clé n'est construite dynamiquement (aucun `` t(` `` ni `t(variable)`) [VERIFIED: scan Python]. Les supprimer des deux fichiers et garder `set(fr) == set(en)`.
7. **Natif (D-12).** iOS est propre : Podfile, Podfile.lock (6 pods Capacitor + IONGeolocationLib), `App.entitlements` `<dict/>`, AppDelegate sans Firebase, `capacitor.config.json` avec 4 plugins [VERIFIED]. **Résidu iOS hors push** : `ios/App/App/config 2.xml` est un doublon Finder suivi par git, identique à `config.xml` et absent du `project.pbxproj`. À supprimer (code mort). Android : `android/app/build.gradle:64-71` (bloc `google-services` conditionnel, log « Push Notifications won't work ») et `android/build.gradle:11` (`classpath 'com.google.gms:google-services:4.4.4'`). Ce sont des résidus du template Capacitor, inertes sans `google-services.json` (absent) [VERIFIED]. **Java et le SDK Android sont absents de ce Mac** [VERIFIED: `java -version` en échec, pas de `~/Library/Android/sdk`]. Recommandation : supprimer les deux (c'est le seul reste lié au push) et ajouter la compilation Gradle à la **réserve Android existante** (à clore avant REL-01). Variante prudente : les laisser avec un commentaire « push retiré en v1.3.0 » et consigner « reporté → réserve Android ». Le planner tranche. La suppression est conforme à D-12, mais impossible à compiler ici.

## Inventaire par zone (constats pré-identifiés, à confirmer en relecture)

Légende de disposition recommandée : **C** = corriger dans la phase, **R** = reporter (avec la raison), **V** = vérifier d'abord.

### Zone 1 — Carte (`Map.tsx` 409 l., `FiltersModal` 77, `SearchModal` 102, `NearbySpotsList` 110, `config/mapbox.ts` 35)
| Fichier:ligne | Cat. | Constat | Disp. |
|---------------|------|---------|-------|
| Map.tsx:104 | code mort | prop `onSpotSelect?` déclarée, jamais utilisée | C |
| Map.tsx:119, 180-182 | code mort | commentaires périmés (« Removed internal… », « Actually, simpler… ») | C |
| Map.tsx:345-346 ; FiltersModal:34 ; SearchModal:49 ; NearbySpotsList:52 ; SpotDetail:191 | code mort | replis `t('…') \|\| "…"` inatteignables : les clés existent et `t` renvoie la clé si elle manque, jamais une chaîne vide | C |
| Map.tsx:234 + AddSpotForm `onSubmit(data)` | qualité | la payload passée à `onSubmit` est ignorée (`handleSpotSubmit()` sans argument) | C (simplifier la signature) |
| Map.tsx:289 | perf | `Geolocation.getCurrentPosition` dans `onLoad` double le `watchPosition` du contexte | **R → Phase 3** (démarrage, D-04) |
| Map.tsx:263-311 | perf | objets inline (`fog`, `initialViewState`, `style`) recréés à chaque rendu ; react-map-gl compare en profondeur, donc inoffensif. Map re-rend à chaque fix GPS (corrigé en amont, zone 6) | R (D-04) / mesure |
| Map.tsx:252,257,341-342 | DS | `text-sky-500`, `bg-sky-50 text-sky-600`, `bg-sky-500/20` : passer les rôles d'accent en `primary` (icon-buttons du header natifs : D-09) | C |
| FiltersModal:45-57,70 | DS | `border-sky-500`/`bg-sky-500` → `primary` ; CTA `bg-slate-900` → `bg-secondary` (byte-identique) | C |
| SearchModal:58,67,71 | bug i18n | « Cancel », « Type to find spots nearby », « No spots found regarding… » codés en dur | C (nouvelles clés, en.json = texte actuel) |
| SearchModal:32-97 | DS | coque et champ custom : aucune forme Modal ou Input ne correspond à une recherche ancrée en haut | R (consigner l'exception) |
| NearbySpotsList:21,36,46 | DS | 3 × `rounded-[32px]` glass = **`<Card variant="glass">` verbatim** | C |
| config/mapbox.ts:2 | qualité | token Mapbox en dur (public `pk.`) alors que `VITE_MAPBOX_TOKEN` n'est jamais lu | R (CI/build) |

### Zone 2 — Ajout de spot (`AddSpotForm` 340, `AddSpotInfoModal` 79)
| Fichier:ligne | Cat. | Constat | Disp. |
|---------------|------|---------|-------|
| AddSpotForm:41-75,169 | bug (D-03) | fuite `createObjectURL` **déjà corrigée** (révocation au retrait, au reset, à `onExitComplete` et au démontage) | V puis consigner « constaté corrigé (1.2.0) » |
| AddSpotForm:262,293 | bug | `t('add.photo')` : **clé absente** de fr et en, l'UI affiche « add.photo (0/5) » (IN-05 Phase 1) | C |
| AddSpotForm:294 ; :231-234 | bug i18n | « Max 5 photos » en dur ; options de difficulté Easy/Medium/Hard/Extreme non traduites (aussi dans SpotDetail:588 et AdminDashboard:287) | C pour « Max 5 photos » ; difficulté = valeur de donnée affichée, **R** (décision produit : traduire l'affichage sans toucher la valeur stockée) |
| AddSpotForm:97-100 | code mort | commentaires d'hésitation | C |
| AddSpotForm:273 | bug UX | bouton de suppression de photo `opacity-0 group-hover:opacity-100` : invisible au toucher tant qu'on n'a pas tapé | V/R (comportement visible) |
| AddSpotForm:184-189 | DS | en-tête = `<Header surface="light" title onClose>` verbatim | C |
| AddSpotForm:194,214,229 | DS | `text-sky-500`, `border-sky-500` → `primary` | C |
| AddSpotInfoModal:29-75 | bug i18n | modal **entièrement en anglais** (titre, 5 rubriques, « Continue ») | C (clés, en.json = texte actuel) |
| AddSpotInfoModal:19 | DS | `bg-[#1c1c1e]` et `rounded-[32px]` → `rounded-4xl` ; la couleur `#1c1c1e` n'a pas de token (garder et consigner) | C (radius) |

### Zone 3 — Fiches / avis (`SpotDetail` 782, `ReviewForm` 182, `ReviewList` 86)
| Fichier:ligne | Cat. | Constat | Disp. |
|---------------|------|---------|-------|
| SpotDetail:619 | **bug (D-03)** | `URL.createObjectURL(file)` **dans le rendu**, jamais révoqué : une nouvelle URL blob à chaque rendu, multipliée par 2 (voir ligne suivante). C'est la vraie fuite aujourd'hui | C (`useMemo` sur `newPhotoFiles` + révocation dans le cleanup d'un effet) |
| SpotDetail:741-776 | perf | `content` est rendu **deux fois** : barre latérale desktop (`hidden md:block`, montée même sur mobile) **et** tiroir vaul. Double DOM, 2 `ReviewForm` avec chacun leur état, `layoutId` dupliqué | V/C prudent : `isMobile` calculé de façon synchrone (`useState(() => window.innerWidth < 768)`) et rendu d'**un seul** conteneur. La coque vaul + createPortal reste intacte (D-09). Mesurer les commits avant/après. Si doute sur la gestuelle, **R** |
| SpotDetail:33-41,60-62 | qualité | `mounted` + `isMobile` via effets (un rendu de plus au montage) | C avec la ligne ci-dessus |
| SpotDetail:121-133 | requête | profil de l'uploader récupéré à part, alors que la requête `profiles.in(userIds)` des avis (l.97) pourrait l'inclure | C optionnel (−1 requête par ouverture de fiche avec avis) ; sinon R |
| SpotDetail:412,446,453 | bug i18n | « 📷 Photos », « View N Photos », « No photos available » en dur | C |
| SpotDetail:283 ; Profile:145 | sécurité/qualité | e-mail admin `updock.app@gmail.com` en dur à 2 endroits. Le droit réel est garanti par RLS (`admin_permissions.sql`) | C (une constante partagée) ; la règle RLS reste la garde |
| SpotDetail:311,342,535 | DS | icon-buttons de header : exception D-09 | — (consigner) |
| SpotDetail:354 | DS | CTA dégradé sky→blue : pas de variante Button équivalente (gradient), comme NavBar | R (exception consignée) |
| ReviewForm:71-75 | requête | après l'upsert, **refetch du profil de l'utilisateur**, déjà disponible via `useProfile().profile` | C (−1 requête par avis) |
| ReviewForm:18,73 ; `src/assets/avatars/*` | code mort | `avatar_id` sélectionné et typé, jamais affiché | C (retirer du select et du type) |
| ReviewForm:68,92 | qualité | `setError(submitError.message)` affiche l'erreur Supabase brute, non traduite (pas le pattern `t()`) | C (`t('error.generic')`) |
| ReviewForm:125 | produit | suppression d'un avis sans confirmation | R (décision produit) |
| ReviewForm:163,173 ; ReviewList:18 | DS | `ring-sky-500`, `border-sky-500`, CTA dégradé, spinner `border-sky-500` → `primary` là où c'est un rôle d'accent | C |
| ReviewList:9,12 | code mort | prop `currentUserId` déclarée, jamais lue | C |
| ReviewList:61 | i18n | `toLocaleDateString()` suit la locale de l'appareil, pas celle de l'app | C (`toLocaleDateString(language === 'fr' ? 'fr-FR' : 'en-US')`) — même pattern que `CommunityStatsScreen:88` |

### Zone 4 — Profil / auth (`Profile` 354, `AuthModal` 181, `WelcomeScreen` 90, `PremiumModal` 44, `CommunityStatsScreen` 155)
| Fichier:ligne | Cat. | Constat | Disp. |
|---------------|------|---------|-------|
| CommunityStatsScreen + utils/countryFromCoords | **REVIEW-05** | voir Pattern 1 | C |
| CommunityStatsScreen:36-55 | requête | 3 requêtes : le `count` des spots fait double emploi avec le `select lat,lng`, et les deux avec `useSpots().spots` déjà en mémoire | C : 1 seule requête (`profiles` count) |
| CommunityStatsScreen:93-99 | DS | en-tête custom avec flèche retour, aucune forme Header ne correspond | R (consigner) ; `border-slate-100 bg-white` OK |
| Profile:36-59 | requête | spots de l'utilisateur comptés en base alors que `spots.filter(s => s.user_id === user.id)` donne le même ensemble (même RLS) ; comptages anonymes relancés à chaque visite de l'onglet (AnimatePresence remonte Profile) | C (dériver de `useSpots`) ; garder la requête `profiles` |
| Profile:54 | qualité | `+ 10 // static spots` en dur → `staticSpots.length` | C |
| Profile:165-209 | code mort | dans la branche connectée, `user ? … : 'Guest'`, le bouton « Sign In / Join » et les `{user && …}` sont **inatteignables** (le `return` anonyme a déjà eu lieu) | C |
| Profile:104,108,140,257,261,334,339 | bug i18n | « spots », « riders », « (Beta) », « Spots Added », « Favorites », « Log Out » en dur | C |
| Profile:178-183,229-233 | bug (D-03) | `await uploadAvatar(file)` et `await updateDisplayName(...)` sans `catch` : rejet non géré, pas de Toast (les contexts relancent l'erreur par convention) | C (Toast `t('error.generic')`) |
| Profile:36-46 ; ProfileContext:33-50 | bug | fetch sans annulation dans les effets dépendant de `user` (IN-04 Phase 1) | C (garde `cancelled`) |
| Profile:85-98,121-134 vs 290-303 | DS / duplication | bouton « Se connecter » en `bg-primary` sans ombre ≠ `Button primary` ; sélecteur de langue dupliqué (anonyme et connecté) | C (extraction locale non exportée, autorisée car ce n'est pas un composant maître) ; Button : seulement avec capture avant/après |
| Profile:219-227 | DS | `<input>` brut pour le nom affiché ; Input light a un label intégré, donc la forme diffère | R ou C avec capture |
| AuthModal:69-72 | bug probable | après `signUp`, `profiles.upsert` est fait **avant** toute session (confirmation par e-mail) : RLS refuse probablement, en silence. De plus le trigger `handle_new_user` lit `username`/`first_name`, pas `display_name` (migration 005), donc le nom choisi peut être perdu | **R** (touche la base et le trigger) [ASSUMED : confirmation e-mail active] |
| WelcomeScreen:46 | DS | `rounded-[32px]` → `rounded-4xl` | C |

### Zone 5 — Admin (`AdminDashboard` 525)
| Fichier:ligne | Cat. | Constat | Disp. |
|---------------|------|---------|-------|
| AdminDashboard:24,126-127,372 | bug (D-03) | `currentPhotoIndex` est remis à 0 **dans le même handler** que `setPreviewSpot`. React 19 batche les deux, le flash décrit par CONCERNS.md (2026-03) n'est plus théoriquement possible | V au navigateur. S'il n'est pas reproduit, consigner « constaté corrigé ». Pour le rendre structurellement impossible : `key={previewSpot.id}` sur le contenu de l'aperçu, ou état `{spotId, index}` |
| AdminDashboard:32-35 | code mort | commentaires d'hésitation et alias `allSpots = spots` | C |
| AdminDashboard:256 | **bug** | la liste de types de l'édition admin **n'a pas `Beachstart`** (SpotDetail:554 et AddSpotForm:207 l'ont). Un admin ne peut pas ajouter ce type | C (aligner sur la liste partagée ; idéalement une constante `START_TYPES` dans `data/spots.ts`) |
| AdminDashboard:256-271 | qualité | le paramètre de map nommé `t` **masque** la fonction de traduction `t` | C |
| AdminDashboard:202,369,373,413 | bug i18n | « Pending », « Photos (N) », alt « Photo/Thumb » en dur | C |
| AdminDashboard:79-80 | i18n | `aria-label="Close"` en dur (même chose dans `ui/Header:38`) | C |
| AdminDashboard:155,177,463 | DS | `variant="danger"` détourné en vert (`!bg-emerald-500`) pour « Approuver » : surcharge `!important` | R (aucune variante « success », pas de nouveau maître, D-08) — consigner |
| AdminDashboard:210-221 | DS | boutons édition/suppression bruts | C/R selon capture |
| AdminDashboard:465-466 | qualité | `approveSpot(...).catch(...)` puis `setPreviewSpot(null)` sans attente : comportement voulu (optimiste) | — |

### Zone 6 — Contexts / données / App (`SpotsContext` 371, `FavoritesContext` 123, `ProfileContext` 106, `AuthContext` 53, `LanguageContext` 36, `App.tsx` 330, `NavBar` 156, `ErrorBoundary` 62, `utils/*`, `data/spots.ts`)
| Fichier:ligne | Cat. | Constat | Disp. |
|---------------|------|---------|-------|
| SpotsContext:99-112 | **perf** | nouveau tableau `userLocation` à chaque fix GPS (`enableHighAccuracy`), même immobile | C (dédup, Pattern 2) |
| SpotsContext:356-367 ; Favorites:119 ; Profile:102 ; Auth:49 ; Language:32 | **perf** | `value` de Provider non mémoïsée, fonctions recréées à chaque rendu | C |
| FavoritesContext:20 | perf | consomme `useSpots()` pour `cacheSpotImages`, donc re-rend à chaque changement de Spots | C (déjà en partie via `spotsRef` ; la value mémoïsée suffit) |
| FavoritesContext:32-35,62-66 | bug | au logout, `setFavorites([])` mais le cache `updock_favorites_cache` **n'est pas vidé** (l'effet n'écrit que si `length > 0`). Un autre compte voit brièvement les favoris précédents | C (vider le cache au logout) |
| SpotsContext:8-9 | code mort | commentaire « step 1384 » | C |
| SpotsContext:164-181 vs 260-266 | qualité | parsing du type (string JSON / tableau) dupliqué | C (helper local ; le format reste inchangé, refactor du stockage reporté) |
| SpotsContext:209 vs 44 | qualité | `addSpot(newSpotData: Omit<Spot,'id'>)` ≠ type déclaré `Omit<Spot,'id'\|'user_id'>` | C |
| SpotsContext:212 | requête | `supabase.auth.getUser()` = aller-retour réseau à chaque ajout de spot ; la session locale suffirait, RLS reste la garde | R (sécurité : `getUser` valide le JWT côté serveur ; gain marginal) |
| SpotsContext:305 | qualité | détection des spots statiques par préfixe d'id `fr-`/`ch-`/`es-` | — (cohérent avec les 10 ids statiques) |
| SpotsContext:311-319 | base | suppression manuelle des favoris avant le spot (FK) | R (cascade = DDL en prod) |
| App.tsx:1 | qualité | `useEffect as useLayoutEffect` : alias trompeur | C (renommer en `useEffect`) |
| App.tsx:210 | **bug** | onglet Favoris : `{spot.type}` affiche un **tableau sans séparateur** (« DockstartRockstart ») | C (`spot.type.join(' • ')`, comme SearchModal) |
| App.tsx:39,119,169 | DS | spinners et bouton « réessayer » en `sky-500` → `primary` | C |
| App.tsx:147-149 | code mort | bouton de version du sidebar desktop sans action | C (`<p>`/`<span>`) — visible sur desktop seulement |
| App.tsx:206 | DS | carte favori custom ≈ `Card light interactive` (p-5/shadow ≠) | C avec capture ou R |
| NavBar:72 | bug i18n | « Add Spot » en dur | C |
| ErrorBoundary:50 | bug i18n | « Something went wrong. » en dur (composant de classe : il n'a pas accès à `useLanguage`, garder un repli neutre ou passer le texte en prop) | C |
| utils/offline.ts, utils/distance.ts | — | propres | — |

### Hors zones / reports à consigner
| Élément | Raison du report |
|---------|------------------|
| Avis npm `GHSA-rvm3-566m-v7fv` (**critique**) sur `@capacitor/ios` et `@capacitor/android` 8.0.0–8.3.4 (contenu distant chargé à l'origine de l'app via le proxy HTTP interne) | Le correctif est une montée de version de correctif (≥ 8.3.5), interdite en Phase 2 → **R → Phase 3, avant REL-01** [VERIFIED: npm audit --omit=dev] |
| `ws`, `nanoid`, `source-map-js`, `protocol-buffers-schema` (high/moderate, transitifs) | Montées de version → R |
| Partage du contexte Spots en « données » et « localisation » | Structurel → R sauf si la mesure l'exige |

## Inventaire des requêtes Supabase (REVIEW-04)

Par scénario, aujourd'hui (le dev en StrictMode **double les effets de montage**, voir Pièges) :

| Scénario | Requêtes actuelles | Après correction recommandée |
|----------|-------------------|------------------------------|
| Lancement (connecté) | `spots *`, `favorites spot_id`, `profiles (moi)`, plus `spots count user_id` dès que Profile est monté | identique sauf `count user_id` (dérivé) |
| Onglet Profil (anonyme), à **chaque** visite | `spots count approved`, `profiles count` | `profiles count` seulement |
| Ouverture d'une fiche avec N avis et un uploader | `reviews`, `profiles in(...)`, `profiles uploader` = 3 | 2 (optionnel) |
| Soumettre un avis | `reviews upsert`, `profiles (moi)` = 2 | 1 |
| Écran Stats | `spots count`, `profiles count`, `spots lat,lng` = 3 | 1 |
| Ajouter un spot | `auth/v1/user`, N × `storage upload`, `spots insert` | inchangé (R) |

## Protocole de mesure avant/après (D-13)

**Outils disponibles :** chrome-devtools MCP (`.mcp.json` du projet). Outils : `navigate_page`, `emulate` (`geolocation: "lat,lon"`, `cpuThrottlingRate`, `networkConditions`, `viewport`), `list_network_requests` (`resourceTypes`), `evaluate_script`, `take_screenshot`, `performance_start_trace` [CITED: github.com/ChromeDevTools/chrome-devtools-mcp/docs/tool-reference.md]. Chrome est installé [VERIFIED].

**Requêtes (prod, sans double montage StrictMode) :** `npm run build && npx vite preview --port 4173`. Puis, par scénario : `navigate_page` → actions (`click` via `take_snapshot`) → `list_network_requests({ resourceTypes: ['fetch','xhr'] })` → compter les URL contenant `/rest/v1/` par table. Consigner le tableau avant/après dans le relevé.

**Re-renders (dev) :** une instrumentation **temporaire, jamais commitée**, appliquée avant la mesure puis annulée par `git checkout -- src/App.tsx` :
```tsx
// Wrapper temporaire autour d'<AppContent/> et de sous-arbres clés (Map, SpotDetail, NavBar)
import { Profiler } from 'react';
const onRender: React.ProfilerOnRenderCallback = (id) => {
  const w = window as unknown as { __commits?: Record<string, number> };
  (w.__commits ??= {})[id] = (w.__commits[id] ?? 0) + 1;
};
// <Profiler id="AppContent" onRender={onRender}><AppContent /></Profiler>
```
Scénario reproductible :
1. Charger, attendre la carte.
2. `evaluate_script(() => { window.__commits = {} })`.
3. Enchaîner 5 `emulate({ geolocation })` : 3 sur la **même** position, 2 sur des positions à 5 m et 500 m.
4. Lire `window.__commits` avec `evaluate_script`.
5. Faire de même pour : ouvrir une fiche, taper 20 caractères dans l'avis, changer d'onglet.

`onRender` n'est appelé qu'en build dev ou profiling. Comparer dev contre dev, même scénario [CITED: react.dev Profiler, ASSUMED pour le détail du build profiling].
**Sur device (optionnel) :** Safari Web Inspector sur la WebView du build de debug installé par `install-device.sh`, avec la même instrumentation et les compteurs lus en console. Seul le device produit un vrai flux GPS.

## Pièges courants

### Piège 1 : StrictMode double les effets en dev
**Ce qui se passe :** en `npm run dev`, `fetchSpots`, les favoris et le profil partent deux fois au montage (React 19 StrictMode, `main.tsx:9`).
**Comment l'éviter :** compter les **requêtes** sur `vite preview` (build prod). Compter les **commits** en dev, toujours dans le même mode avant et après.

### Piège 2 : ordre `[lng, lat]` de country-coder
**Ce qui se passe :** `Spot.position` vaut `[lat, lng]`, alors que country-coder et GeoJSON attendent `[lng, lat]`.
**Signe d'alerte :** les points de test (Coppet → CH, Talloires → FR) échouent, ou beaucoup de `null`.

### Piège 3 : country-coder retombe dans le bundle initial
**Signe d'alerte :** après `npm run build`, `index-*.js` grossit de ~620 kB, ou aucun fichier `country-coder-*.js` n'apparaît.
**Vérification :** `ls dist/assets | grep country-coder` ne doit pas être vide, et `grep -l "which-polygon\|iso1A2Code" dist/assets/index-*.js` doit être vide. Un nouvel avertissement Vite « chunk > 500 kB » est **attendu et acceptable** (il existe déjà pour `index` et `mapbox-gl`). Ne pas monter `chunkSizeWarningLimit` pour le masquer.

### Piège 4 : `Intl.DisplayNames` absent des vieilles WebView Android
Capacitor exige Chrome ≥ 60 et API 24+ [CITED: capacitorjs.com/docs/android]. `Intl.DisplayNames` arrive avec Chrome 81 et Safari 14.1 (Baseline depuis avril 2021) [CITED: MDN Intl.DisplayNames ; versions exactes ASSUMED]. iOS cible 15.0 (Podfile), donc OK. Garder le repli `nameEn` plus `try/catch`.

### Piège 5 : conflits de fusion sur les fichiers partagés en vague parallèle
**Ce qui se passe :** plusieurs plans ajoutent des clés dans `fr.json`/`en.json` et écrivent dans `02-REVIEW-LOG.md`.
**Comment l'éviter :** le plan d'outillage crée **le squelette complet du relevé** (une section par zone, plus Outillage et Mesures), ce qui donne à chaque plan des hunks disjoints. Chaque plan insère ses clés i18n **à côté de son propre namespace** (`search.*`, `add.*`, `profile.*`, `admin.*`…), jamais en fin de fichier. Ou bien sérialiser les plans qui touchent les traductions.

### Piège 6 : `slopcheck install` installe pour de vrai
Voir l'audit de légitimité : ne jamais le lancer depuis la racine du projet.

### Piège 7 : migrer un bouton vers `Button` change le rendu
`Button primary` ajoute `shadow-lg shadow-sky-500/20 active:scale-[0.98]` et force `flex items-center justify-center`. Une migration « harmonisante » est **visible**. Capture avant/après obligatoire et mention dans le relevé. En cas de doute, consigner l'exception (méthode 1.2.0).

### Piège 8 : supprimer le bloc Gradle sans pouvoir compiler
Il n'y a pas de SDK Android ici. Toute modification Gradle doit rejoindre la réserve Android (compilation et recette) avant REL-01.

## État de l'art

| Ancienne approche | Approche actuelle | Impact |
|-------------------|-------------------|--------|
| `.eslintignore` | `globalIgnores()` (flat config ESLint 9) | Motifs relatifs à la racine, `**/` pour descendre |
| `country-coder` (npm, figé en 2.1.0 en 2022) | `@rapideditor/country-coder` 5.x (maintenu, ESM, types TS) | Utiliser le paquet scopé |
| depcheck | knip 6 | `depcheck` peut sortir |

## Journal des hypothèses

| # | Hypothèse | Section | Risque si elle est fausse |
|---|-----------|---------|---------------------------|
| A1 | Sur iPhone, le premier chargement de country-coder coûte quelques dizaines de ms | Pattern 1 | Spinner un peu plus long sur Stats ; aucun impact fonctionnel |
| A2 | `ignoreFiles` dans knip.json n'écrase pas les entrées par défaut (`src/main.tsx` vient du plugin Vite) | Outillage | knip remonterait de faux « unused » ; à voir dès le premier `npx knip` |
| A3 | Aucune page externe ne charge `/landing-bg.png` depuis le domaine Vercel | Outillage | Image cassée sur une page web externe ; fichier récupérable dans git |
| A4 | La confirmation par e-mail Supabase est active (upsert de profil après signUp refusé par RLS) | Zone 4 | Le constat AuthModal serait sans objet ; il est de toute façon reporté |
| A5 | iOS déclenche `watchPosition` à intervalles réguliers même immobile, ce qui rend la dédup utile sur device | Pattern 2 | Gain plus faible sur device ; la mémoïsation reste utile |
| A6 | `Intl.DisplayNames` : Chrome 81 / Safari 14.1 | Piège 4 | Le repli `nameEn` couvre le cas |

## Questions ouvertes

1. **Gradle `google-services` : supprimer maintenant ou reporter ?**
   - Ce qu'on sait : c'est inerte, c'est le dernier résidu push, et on ne peut pas compiler Android ici.
   - Recommandation : supprimer (D-12) et ajouter « compiler Android » à la réserve Android existante. Le planner peut choisir la variante commentaire + report.
2. **Seuil de dédup GPS** (ex. 10 m) : invisible, puisque la distance affichée a une précision de 0,1 km (`formatDistance`). Recommandation : 10 m, à fixer au planning.
3. **Libellé du seau « pays introuvable »** (D-07) : recommandation FR « Autre » / EN « Other », sans emoji, toujours en dernier. Avec country-coder il ne devrait concerner que des points en pleine mer (0 cas sur les données actuelles).
4. **Mesures connectées (favoris, avis, profil)** : elles demandent un compte de test dans le navigateur. Si aucun identifiant n'est fourni, mesurer les parcours anonymes au navigateur, compter les parcours connectés par lecture du code (requêtes listées ci-dessus) et confirmer sur device pendant la recette.
5. **Rendu unique du contenu de SpotDetail** : c'est le meilleur gain de re-render de la zone 3, mais il touche la mécanique vaul (D-09 protège la coque, pas le double montage). Recommandation : le faire avec mesure et recette F1/F3 ; à la moindre régression de gestuelle, reporter.

## Disponibilité de l'environnement

| Dépendance | Requise par | Disponible | Version | Repli |
|------------|-------------|------------|---------|-------|
| Node / npm | build, lint, knip | ✓ | v26.0.0 / 11.12.1 | — |
| Google Chrome + chrome-devtools MCP | mesures REVIEW-04, captures DS | ✓ (`.mcp.json`) | — | DevTools manuels |
| Xcode / xcodebuild / devicectl | recette iPhone (D-14) | ✓ | Xcode 27.0 | — |
| iPhone physique appairé | recette D-14 | ✓ (« iPhone de W », iPhone 16, paired) | — | — |
| Java / SDK Android / Gradle | compiler Android | ✗ | — | Réserve Android existante (avant REL-01) |
| Supabase (REST public, lecture seule) | vérif des spots réels | ✓ | — | — |

**Dépendances manquantes sans repli :** aucune pour la Phase 2. La compilation Android est hors gate, couverte par la réserve.

## Architecture de validation

Pas d'infra de test, et **interdiction d'en introduire** (PROJECT.md). L'échantillonnage repose sur des commandes déterministes et sur la recette device.

### Cadre
| Propriété | Valeur |
|-----------|--------|
| Framework | aucun (tsc + ESLint 9 + knip 6 + build Vite + scripts de grep/Node ponctuels) |
| Fichier de config | `eslint.config.js`, `knip.json` (nouveau), `tsconfig.app.json` |
| Commande rapide | `npx tsc -b && npx eslint src` |
| Suite complète | `npx tsc -b && npm run lint && npx knip --no-progress && npm run build` |

### Exigences → contrôles
| Req | Comportement | Type | Commande automatisée | Existe ? |
|-----|--------------|------|----------------------|----------|
| REVIEW-01 | Le relevé couvre les 6 zones, et chaque constat a un statut | grep | `for z in "Carte" "Ajout" "Fiches" "Profil" "Admin" "Contexts"; do grep -q "## .*$z" 02-REVIEW-LOG.md \|\| echo "MISSING $z"; done; ! grep -nE "\| *(à faire\|TODO\|\?) *\|" 02-REVIEW-LOG.md` | ❌ vague 0 (squelette) |
| REVIEW-02 | Lint vert sur le dépôt | lint | `npm run lint` (code 0) | ✅ |
| REVIEW-02 | knip sans constat | outil | `npx knip --no-progress` (code 0) | ✅ (+ `knip.json`) |
| REVIEW-02 | Aucun résidu push | grep | `! grep -rniE "firebase\|push-notifications\|google-services" package.json ios/App/Podfile ios/App/App/*.plist ios/App/App/*.entitlements android/app/src android/capacitor.settings.gradle` (+ `android/*.gradle` si suppression retenue) | ✅ |
| REVIEW-02 | Parité i18n, aucune clé utilisée manquante, aucune clé morte | script | script Python : `set(fr)==set(en)`, `used ⊆ fr`, `fr ⊆ used` (le scan de la recherche est réutilisable tel quel) | ❌ vague 0 (inline dans le plan) |
| REVIEW-03 | Pas de littéral DS résiduel là où un token existe | grep | `! grep -rn "rounded-\[32px\]" src/components` ; revue manuelle du compte `sky-500` restant (exceptions consignées) | ✅ |
| REVIEW-03 | Pas de régression visuelle | manuel + captures | chrome-devtools `take_screenshot` avant/après, viewport 390×844 | manuel |
| REVIEW-04 | Requêtes et commits réduits | mesure | protocole ci-dessus, consigné dans le relevé | manuel outillé |
| REVIEW-04 | Plus de `createObjectURL` dans le JSX | grep | `! grep -n "src={URL.createObjectURL" -r src` | ✅ |
| REVIEW-05 | Chunk séparé, bundle initial inchangé | build + grep | `npm run build && ls dist/assets \| grep -q country-coder && ! grep -l "iso1A2Code" dist/assets/index-*.js` | ✅ |
| REVIEW-05 | Rattachement correct | script Node | `node --input-type=module -e "import {iso1A2Code as c} from '@rapideditor/country-coder'; const T=[[59.874,10.859,'NO'],[53.472,14.484,'PL'],[52.304,20.997,'PL'],[31.51,-9.77,'MA'],[10.42,-75.55,'CO'],[-23.85,35.55,'MZ'],[-6.27,39.54,'TZ'],[46.317,6.194,'CH'],[45.840,6.210,'FR'],[46.341,6.390,'FR'],[42.040,-8.645,'ES'],[38.695,-9.227,'PT'],[41.722,2.938,'ES'],[6.271,99.731,'MY'],[26.452,127.802,'JP'],[16.25,-61.267,'FR'],[45,-30,null]]; const bad=T.filter(([la,ln,e])=>c([ln,la])!==e); if(bad.length){console.error(bad);process.exit(1)} console.log('OK')"` | ✅ après install |
| REVIEW-05 | Aucun spot réel non rattaché | script Node | même import, appliqué à `spots?select=lat,lng&is_approved=eq.true` (REST public, clé anon de `.env`) et aux 10 spots statiques : 0 `null` attendu (106/106 mesuré le 2026-10-15) | ✅ après install |
| REVIEW-05 | Plus de `'XX'` ni de bounding-box | grep | `! grep -rn "'XX'\|COUNTRY_BOUNDS" src` | ✅ |
| Toutes | Pas de régression | recette | `scripts/install-device.sh`, puis `02-QA-CHECKLIST.md` (modèle `01-QA-CHECKLIST.md` §0–§4 + section stats pays : Norvège, Pologne, Japon, Taïwan, Maurice, Coppet CH, Talloires FR, FR/EN, pas de drapeau cassé) | ❌ vague 0 |

### Fréquence d'échantillonnage
- **À chaque commit de tâche :** `npx tsc -b && npx eslint src`.
- **À chaque fin de plan :** `npm run lint && npx knip --no-progress && npm run build`, plus les greps de la zone et une capture avant/après si le DS a été touché.
- **Gate de phase :** suite complète verte, mesures avant/après consignées, recette iPhone à 100 % (Android : réserve).

### Lacunes de la vague 0
- [ ] `02-REVIEW-LOG.md` : squelette (6 zones + Outillage + Mesures + Reports), format `| fichier:ligne | catégorie | constat | statut | commit/raison |`
- [ ] `knip.json`
- [ ] Baseline des mesures (requêtes + commits) **avant** tout changement de code
- [ ] `02-QA-CHECKLIST.md` (en clôture)

## Domaine sécurité

### Catégories ASVS applicables
| Catégorie ASVS | S'applique | Contrôle standard |
|----------------|------------|-------------------|
| V2 Authentification | non (aucun changement d'auth) | Supabase Auth |
| V3 Gestion de session | non | — |
| V4 Contrôle d'accès | oui (relecture) | RLS Postgres (`admin_permissions.sql`, visibilité `is_approved` vérifiée : 0 spot en attente visible en anonyme). Le contrôle e-mail admin côté client n'est **qu'affichage**. La review ne doit **retirer aucune garde** |
| V5 Validation d'entrée | oui (inchangé) | validation client (nom ≤ 100, description ≤ 2000, ≥ 1 type), autorité RLS/Postgres |
| V6 Cryptographie | non | — |
| V14 Configuration / dépendances | oui | slopcheck OK pour la nouvelle dépendance, aucun script d'installation, diff du lockfile seulement additif. Avis Capacitor critique **reporté en Phase 3** (pas de montée de version ici) |

### Menaces connues pour cette stack
| Menace | STRIDE | Mitigation |
|--------|--------|------------|
| Dépendance malveillante ou typosquat | Tampering | `@rapideditor/country-coder` vérifié (dépôt RapiD, ISC, ~95 k/sem, slopcheck OK, pas de postinstall). Version exacte fixée par le lockfile |
| Suppression involontaire d'une garde en « nettoyant » | Elevation | Ne pas toucher aux contrôles `user`/`isAdmin`. La RLS reste l'autorité. Recette P5 (rangée admin masquée pour un non-admin) |
| Fuite de PII via `email-campaigns/output/` | Info disclosure | Déjà dans `.gitignore`. Ne pas le ré-inclure en modifiant le lint ou knip |
| Fuite mémoire de blobs (`createObjectURL`) | DoS (client) | Révocation systématique (SpotDetail:619) |

## Sources

### Primaires (confiance HAUTE)
- Dépôt local : lecture complète de `src/` (5 871 lignes), `eslint.config.js`, `package.json`, Podfile/lock, projets Gradle, migrations Supabase. `npm run lint`, `npx knip`, `npm run build`, `npm ls`, `npm audit` exécutés le 2026-10-15
- Données réelles : 96 spots approuvés (REST public en lecture seule, clé anon) et 10 spots statiques, passés dans les 3 approches de géocodage
- `@rapideditor/country-coder` 5.6.1 : `country-coder.d.ts`, `package.json` (exports, licence ISC), README sur github.com/rapideditor/country-coder
- https://eslint.org/docs/latest/use/configure/ignore — sémantique de `globalIgnores`
- https://knip.dev/reference/configuration — `ignoreFiles`, `ignoreDependencies`, schéma knip@6
- https://capacitorjs.com/docs/android — API 24+, WebView Chrome ≥ 60
- https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/tool-reference.md — `emulate`, `list_network_requests`, `evaluate_script`
- `.planning/archive/v1.2.0-…/01-UI-SPEC.md` et `src/index.css` — contrat DS et tokens

### Secondaires (confiance MOYENNE)
- https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DisplayNames — Baseline depuis avril 2021 (versions précises non affichées dans l'extrait)
- `.planning/codebase/CONCERNS.md` (2026-03, partiellement obsolète : les bugs AddSpotForm et alert() y sont décrits mais déjà corrigés)

### Tertiaires (confiance BASSE)
- Recherche web sur la WebView Capacitor (fils de forum, renvoient à la doc officielle ci-dessus)

## Métadonnées

**Confiance par domaine :**
- Stack / stats pays : HAUTE. Mesuré sur les données réelles et build Vite effectué.
- Outillage lint, knip, natif : HAUTE. Commandes exécutées, documentation officielle consultée.
- Inventaire par zone : HAUTE pour les constats ; les dispositions sont des recommandations.
- Re-renders sur device : MOYENNE. Le mécanisme est certain, la fréquence GPS iOS est supposée (A5).

**Date de recherche :** 2026-10-15
**Valable jusqu'au :** 2026-11-15 (stable ; revérifier `npm view @rapideditor/country-coder version` à l'installation)

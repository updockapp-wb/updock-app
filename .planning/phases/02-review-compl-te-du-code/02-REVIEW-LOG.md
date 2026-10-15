---
phase: 02-review-compl-te-du-code
created: 2026-10-15
reviewed: 2026-10-15
status: complete
zones: [carte, ajout, fiches, profil, admin, contexts]
files_reviewed: 40
files_reviewed_list:
  - src/App.tsx
  - src/components/AddSpotForm.tsx
  - src/components/AddSpotInfoModal.tsx
  - src/components/AdminDashboard.tsx
  - src/components/AuthModal.tsx
  - src/components/CommunityStatsScreen.tsx
  - src/components/ErrorBoundary.tsx
  - src/components/FiltersModal.tsx
  - src/components/Map.tsx
  - src/components/NavBar.tsx
  - src/components/NearbySpotsList.tsx
  - src/components/PremiumModal.tsx
  - src/components/Profile.tsx
  - src/components/ReviewForm.tsx
  - src/components/ReviewList.tsx
  - src/components/SearchModal.tsx
  - src/components/SpotDetail.tsx
  - src/components/WelcomeScreen.tsx
  - src/config/admin.ts
  - src/config/mapbox.ts
  - src/context/AuthContext.tsx
  - src/context/FavoritesContext.tsx
  - src/context/LanguageContext.tsx
  - src/context/ProfileContext.tsx
  - src/context/SpotsContext.tsx
  - src/context/useAuth.ts
  - src/context/useFavorites.ts
  - src/context/useLanguage.ts
  - src/context/useProfile.ts
  - src/context/useSpots.ts
  - src/data/spots.ts
  - src/lib/supabase.ts
  - src/translations/en.json
  - src/translations/fr.json
  - src/ui/Header.tsx
  - src/ui/Input.tsx
  - src/ui/Modal.tsx
  - src/utils/countryFromCoords.ts
  - src/utils/distance.ts
  - src/utils/offline.ts
findings:
  corrige: 122
  reporte: 48
  constate_corrige: 6
  total: 176
baseline_commit: 3dbc9a5
---

# Phase 02 : relevé de review du code

**Format :** un tableau par zone `| fichier:ligne | catégorie | constat | statut | commit/raison |`.
- **catégorie** ∈ {code mort, DS, perf, bug, qualité, i18n}.
- **statut** ∈ {`corrigé`, `reporté`, `constaté corrigé`} — jamais `à faire`, `TODO` ni `?`.
- `corrigé` → hash court du commit ; `reporté` → raison (ex. « D-04 → Phase 3 », « décision produit », « touche la base ») ; `constaté corrigé` → déjà réglé avant la relecture (préciser par quoi).
- Les constats importants peuvent garder, sous le tableau, le format long de 01-REVIEW (ID + **Problème :** / **Correctif :**).
- Les IDs encore ouverts de `01-REVIEW.md` sont repris sous leur ID d'origine : **IN-01** (plugin google-services dans le template Gradle), **IN-04** (fetch sans annulation dans les effets dépendant de `user`), **IN-05** (clé de traduction `add.photo` manquante).

## Résumé

La review a relu en entier les 6 zones de l'app (40 fichiers de `src/`), plus l'outillage et les résidus natifs. Elle consigne **176 constats** : 122 `corrigé`, 48 `reporté` et 6 `constaté corrigé`. Chaque `corrigé` porte un hash et chaque `reporté` une raison.

Côté corrections :
- Lint et knip sont à zéro sur tout le dépôt.
- Les derniers résidus push sont retirés des Gradle (IN-01).
- L'i18n est complète, avec parité stricte et sans clé morte (168 clés). IN-05 est réglé.
- Les tokens DS sont appliqués là où le rendu est identique.
- Trois bugs D-03 sont corrigés : fuite d'URL blob dans `SpotDetail`, cache des favoris conservé au logout, bouton de suppression de photo invisible au toucher.
- Les stats pays sont exactes : 106/106 spots au lieu de 77/106, chunk `country-coder` séparé (REVIEW-05).
- La liste des types de spot et l'e-mail admin n'existent plus qu'en un seul endroit (`START_TYPES`, `ADMIN_EMAIL`).

Mesures avant/après, avec le protocole de la baseline (REVIEW-04) :
- Requêtes REST : M2 4 → 2, M3 3 → 2, M4 3 → 1, M5 2 → 1, M6 « 3 à 5 » → 3, M7 2 → 0.
- Ouverture de fiche : C4 12 → 10 commits, 2 → 1 titre au nom du spot dans le DOM.
- Fix GPS immobile : 3 → 0 commit en mesure complémentaire C1n, sans l'erreur parasite qu'émet l'émulation CDP (voir § Mesures).

**Vérifications passées (2026-10-15, HEAD après 02-08) :**

- **TypeScript passe.** `npx tsc -b` sort en 0.
- **Le lint est vert.** `npm run lint` (`eslint .`, tout le dépôt) : 0 erreur, 0 warning.
- **knip ne relève rien.** `npx knip --no-progress` : 0 constat, code 0.
- **Le build passe.** `npm run build` : index 662,43 kB / 197,94 kB gzip, mapbox-gl 987,84 / 274,66, Map 41,19 / 13,49, AdminDashboard 14,57 / 3,93, country-coder 620,77 / 226,51 en chunk séparé.
- **L'i18n est cohérente.** `python3 .planning/phases/02-review-compl-te-du-code/02-i18n-check.py final` : `OK (168 clés fr = 168 clés en)`. Aucune clé manquante, morte ou dynamique.
- **Plus aucun résidu push.** `! grep -rniE "firebase|push-notifications|google-services" package.json ios/App/Podfile ios/App/App/*.plist ios/App/App/*.entitlements android/app/src android/capacitor.settings.gradle android/build.gradle android/app/build.gradle` : vide.
- **Plus de `rounded-[32px]`.** `! grep -rn "rounded-\[32px\]" src/components` : vide.
- **Plus d'URL blob créée au rendu.** `! grep -rn "src={URL.createObjectURL" src` : vide.
- **Plus de bounding-box pays.** `! grep -rnE "'XX'|COUNTRY_BOUNDS" src` : vide.
- **country-coder est dans son propre chunk.** `ls dist/assets | grep country-coder` → `country-coder-YmjXQTS3.js`. `index-*.js` ne contient aucun marqueur du paquet (`which-polygon`, `rbush`, `Liechtenstein`, `Guadeloupe`, `emojiFlag` : 0 occurrence). La seule occurrence de `iso1A2Code` est l'appel du loader dynamique (voir B2).
- **Le démarrage de la carte n'a pas bougé (D-04).** `git diff 5906c2c -- src/components/Map.tsx` (4 insertions, 10 suppressions) ne touche aucune ligne contenant `fog`, `terrain`, `mapbox-dem`, `projection`, `initialViewState` ou `getCurrentPosition`.
- **Les `sky-500` restants sont tous justifiés.** Il en reste 20 dans `src/` :
  - 9 sont dans des commentaires (`index.css`, `Button.tsx`, `NavBar.tsx`, `mapbox.ts`, `Profile.tsx`) ;
  - 1 est la définition du token (`--color-primary: var(--color-sky-500)`) ;
  - 10 sont des variantes sans token : opacités `/10`, `/20`, ombres `shadow-sky-500/…`, anneau `ring-sky-500/30`, dégradés `from-sky-500` des CTA. Elles se trouvent dans `Button.tsx:22`, `NavBar.tsx:68,120`, `WelcomeScreen.tsx:28,46`, `Map.tsx:335`, `NearbySpotsList.tsx:49`, `ReviewForm.tsx:177,187` et `SpotDetail.tsx:370`, et sont consignées en `reporté` (« pas de token » / exception D-09) dans les zones 1, 3, 4 et 6, ou mentionnées comme gardées dans la ligne de leur fichier (`ReviewForm.tsx:177`, dégradés NavBar). `Button.tsx:22` est la variante `primary` du maître elle-même (référence de la règle « pas de token »).
  - Aucun `sky-500` de rôle d'accent ne reste : le dernier, le focus du maître `Input`, est corrigé (35558cc).

**Reports qui conditionnent la suite :**

- **Réserve Android, à clore avant REL-01.** Il faut compiler avec Gradle après le retrait de google-services (IN-01, fe7d5a4) et passer la recette Android de la Phase 1. Ni SDK ni appareil sur ce Mac.
- **Avis npm critique GHSA-rvm3-566m-v7fv** sur `@capacitor/ios` et `@capacitor/android` 8.0.0–8.3.4 : à traiter en Phase 3, avant REL-01, avec recette iOS + Android. Les avis transitifs sont à trier en même temps (§ Reports).
- **Reports « Phase 3 » de la zone Carte (D-04).** `getCurrentPosition` dans `onLoad` fait doublon avec le `watchPosition` de `SpotsContext`, et des objets inline sont passés à `<Map>`. Les deux touchent au démarrage de la carte et relèvent de FLUID-02..04 après la baseline device.
- **Zone 6, Phase 3.** Le statut de localisation bascule à `'unavailable'` sur toute erreur passagère de `watchPosition`. Le découpage du contexte « données / localisation » est à rouvrir seulement si la baseline device le justifie : C3n vaut 1 commit, ~6 ms.
- **Recette 02-09.**
  - F1/F3 : tiroir et lightbox de la fiche, compte connecté. En cas de régression : `git revert db5ebe0`.
  - V9 : avis posté juste après la connexion.
  - V10 : message d'erreur d'avis traduit.
  - M6 : une seule requête `favorites` / `profiles` au lancement connecté.
  - P5 : la rangée Admin et le bouton d'édition restent visibles pour le compte admin (`ADMIN_EMAIL`).

## Outillage

**État mesuré (2026-10-15).** Avant : `npm run lint` → 3 erreurs + 7 warnings (tous hors `src` : copies générées de `native-bridge.js` dans `build/` et `android/app/build/`, plus `email-campaigns/generate.mjs:247`) ; `npx knip --no-progress` → 3 constats attendus (`email-campaigns/generate.mjs`, `@capacitor/assets`, `depcheck`) + 4 fichiers `measure/*.mjs` ajoutés par 02-01. Après : `npm run lint` → 0 erreur, 0 warning ; `npx knip --no-progress` → 0 constat (code 0).

| fichier:ligne | catégorie | constat | statut | commit/raison |
|---------------|-----------|---------|--------|---------------|
| eslint.config.js:9 | qualité | `globalIgnores(['dist'])` seulement : ESLint descend dans les dossiers générés (`build/ios-device/…`, `android/app/build/…`) et y remonte 3 erreurs + 6 warnings sur des copies de `native-bridge.js` → `globalIgnores(['dist', 'build', 'android', 'ios'])` (aucune source TS dans `android/` ni `ios/`) | corrigé | dbff30b |
| email-campaigns/generate.mjs:247 | code mort | directive `// eslint-disable-next-line no-constant-condition` inutile (la config ne vise que `**/*.{ts,tsx}`) → supprimée ; le dossier reste linté | corrigé | dbff30b |
| knip.json (nouveau) | qualité | pas de config knip : `generate.mjs` (script lancé à la main, `node email-campaigns/generate.mjs`) et `@capacitor/assets` (CLI d'icônes, `README.md`, `DEPLOY_IOS.md`) signalés à tort → `ignoreFiles: ["email-campaigns/**", ".planning/**"]` + `ignoreDependencies: ["@capacitor/assets"]`, sans `entry` (entrées par défaut du plugin Vite conservées). `.planning/**` couvre les scripts de mesure `measure/*.mjs` de 02-01 (outillage de phase, hors app) | corrigé | dbff30b |
| package.json (devDependencies) | code mort | `depcheck` jamais référencé (knip le remplace) → `npm uninstall -D depcheck --ignore-scripts` ; lockfile : 47 entrées retirées, 0 ajoutée, aucune version modifiée | corrigé | dbff30b |
| package.json (devDependencies) ; src/components/Map.tsx:14 | qualité | `geojson@0.5.0` (convertisseur JS jamais utilisé) déclaré alors que `import type … from 'geojson'` est résolu par `@types/geojson` → `geojson` retiré, `@types/geojson` déclaré en direct à **7946.0.16** (version déjà installée en transitif via `@types/mapbox-gl`, aucune montée ; `npm ls` → `7946.0.16 deduped`) | corrigé | dbff30b |
| android/app/build.gradle:64-71 ; android/build.gradle:11 | code mort | **IN-01** (repris de 01-REVIEW) : bloc `try { … apply plugin: 'com.google.gms.google-services' … } catch { logger.info("… Push Notifications won't work") }` et `classpath 'com.google.gms:google-services:4.4.4'`, derniers résidus push du template Capacitor (inertes sans `google-services.json`) → supprimés. Grep `google-services\|firebase\|push-notifications` vide sur Gradle, `android/app/src`, `capacitor.settings.gradle`, Podfile, plists, entitlements, `package.json`. Gradle non lancé (ni Java ni SDK Android sur ce Mac) : **compilation Android ajoutée à la réserve Android, à clore avant REL-01** | corrigé | fe7d5a4 |
| ios/App/App/config 2.xml | code mort | doublon Finder suivi par git, identique octet pour octet à `config.xml` (`cmp` = 0), absent de `project.pbxproj` → supprimé | corrigé | fe7d5a4 |
| public/landing-bg.png | code mort | 945 kB copiés dans `dist` donc **embarqués dans les apps iOS et Android**, aucune référence dans le dépôt (hors `.planning`) → supprimé (hypothèse A3 : aucune page externe ne charge `/landing-bg.png`) | corrigé | fe7d5a4 |
| src/assets/avatars/avatar1-5.svg | code mort | 5 SVG jamais importés (pas embarqués, Vite ne prend que les imports) → supprimés | corrigé | fe7d5a4 |
| src/translations/{fr,en}.json | i18n | **contrat i18n de la phase** : 29 clés ajoutées dans les deux langues à côté de leur namespace (`add.photo`, `add.max_photos`, `add.info.*` ×12, `search.cancel/hint/no_results`, `spot.photos/view_photos/no_photos`, `profile.beta/spots_added/logout`, `community_stats.riders_count/unknown_country`, `admin.photos`, `photo.alt/thumb_alt`, `nav.add_spot` ; valeurs en = texte aujourd'hui codé en dur, jetons `{query}`/`{count}`/`{index}`) ; 21 clés mortes retirées (`add.btn_photos`, `add.photo_change`, `fav.view`, `filters.difficulty`, `landing.*` ×4, `limit.*` ×2, `map.add`, `map.filter`, `profile.title`, `profile.upload_photo`, `review.avg_rating/confirm_delete/tab`, `spot.edit_add_photo/edit_delete_photo/photos_login_required`, `spot.type`), `modal.close` conservée ; accents FR corrigés : `spot.added_by` « Ajouté par », `community_stats.total_spots` « Spots publiés », `spot.edit_difficulty` « Difficulté », `review.update` « Mettre à jour », `review.placeholder` « expérience … caractères », `review.stars` « étoiles », `anon_profile.btn_signup` « Créer un compte ». 158 → 166 clés de chaque côté, `set(fr) == set(en)`. Contrôle : `02-i18n-check.py contract` (vert) ; le mode `final` est rejoué par 02-08 une fois les clés câblées par les plans de zone | corrigé | adfd06a |
| src/components/AddSpotForm.tsx:262,293 | i18n | **IN-05** (repris de 01-REVIEW) : `t('add.photo')` sans clé, l'UI affichait « add.photo (0/5) » → clé `add.photo` ajoutée (fr/en « Photos ») ; le câblage `t('add.photo')` était déjà en place | corrigé | adfd06a |

## Mesures avant/après

Baseline prise le 2026-10-15 sur `src/` identique à HEAD `3dbc9a5` (`git status --porcelain src/` vide), avant toute modification de code de la phase (D-13). La colonne « Après » est remplie par 02-08 en rejouant **exactement** le protocole ci-dessous.

**Après (02-08, 2026-10-15)** : protocole rejoué à l'identique sur HEAD `0c9685b` (mêmes scripts `measure/*.mjs`, ports 4173 / 5174, ports CDP 9333-9335, viewport 390×844, géolocalisation `46.2044,6.1432`, spot « Lac d’Aydat », 3 exécutions pour C1-C5, médiane). `02-measure-profiler.patch` s'applique toujours tel quel (`git apply --check` OK), puis il est retiré (`git apply -R`, `git status --porcelain src/` vide). M4-M7 : même méthode qu'en 02-01, lecture du code final (aucun compte de test).

### Protocole

**Outil navigateur.** Les outils MCP `chrome-devtools` n'étaient pas exposés à l'agent exécutant 02-01. Mesure faite avec un **pilote CDP équivalent** (Chrome headless piloté via le protocole DevTools, Node ≥ 22, aucune dépendance) : `.planning/phases/02-review-compl-te-du-code/measure/cdp.mjs` + un script par série (`m1m2.mjs`, `m3.mjs`, `commits.mjs`). Mêmes primitives que le MCP : émulation mobile, géolocalisation, liste des requêtes, `evaluate`. 02-08 peut rejouer avec les scripts (recommandé, identique au bit près) ou avec le MCP `chrome-devtools` en suivant les mêmes étapes.

**Environnement commun.**
- Chrome stable `/Applications/Google Chrome.app`, `--headless=new --enable-unsafe-swiftshader --use-angle=swiftshader` (WebGL logiciel : la carte Mapbox se rend, `canvas.mapboxgl-canvas` présent), profil **vierge** à chaque lancement (pas de cache HTTP, `localStorage` vide → pas de `updock_spots_cache`, langue par défaut `fr`).
- Viewport **390×844**, `deviceScaleFactor: 3`, `mobile: true`, émulation tactile ; permission `geolocation` accordée à l'origine ; géolocalisation fixe **`46.2044,6.1432`** (Genève).
- Utilisateur **anonyme** (aucun compte de test fourni ; aucune écriture en base, aucun compte créé, aucun avis posté).
- Compte des requêtes : toutes les URL contenant **`/rest/v1/`**, regroupées par **table + méthode** (+ `select` et filtres), `OPTIONS` (preflight CORS) exclues ; `auth/v1` et `storage/v1` comptés à part. Les requêtes `count: 'exact', head: true` apparaissent en `HEAD`.
- Ports CDP : 9333 (`m1m2.mjs`), 9334 (`m3.mjs`), 9335 (`commits.mjs`).
- Clics : `element.click()` sur les boutons de la NavBar mobile (`div.md:hidden button`, libellé exact `Carte` / `Liste` / `Profil`) ; recherche : bouton loupe de la barre du haut (`button:has(svg.lucide-search)`), saisie par `Input.insertText`, clic sur le résultat `h4` au nom exact.

**Requêtes et bundle — build prod (Piège 1 : pas de double montage StrictMode).**
1. `npm run build` → relever dans la sortie Vite les tailles brut / gzip de `index-*.js`, `mapbox-gl-*.js`, `Map-*.js`, `AdminDashboard-*.js` (B1) ; `ls dist/assets | grep -c country-coder` (B2).
2. `npx vite preview --port 4173 --strictPort` en arrière-plan.
3. `node measure/m1m2.mjs` (port CDP 9333) :
   - **M1** Lancement anonyme : `navigate` http://localhost:4173/, attendre 5 s, compter les requêtes depuis le début.
   - **M2** Onglet Profil anonyme, 2 visites : depuis l'état M1, clic `Profil`, attendre 2 s, clic `Carte`, attendre 2 s, clic `Profil`, attendre 2 s → nouvelles requêtes depuis la fin de M1.
4. `node measure/m3.mjs '["Lac d’Aydat"]'` (port CDP 9334) :
   - **M3** Ouverture d'une fiche avec avis : spot **« Lac d’Aydat »** (≥ 1 avis, `user_id` renseigné). Recharger la page, attendre 4 s (carte), ouvrir la recherche, taper le nom, cliquer le résultat, attendre 3 s → requêtes déclenchées par l'ouverture. Le spot a été choisi **à travers l'app** (ouverture successive de fiches dans le preview jusqu'à trouver une réponse `reviews` non vide) : la lecture REST directe de la base de prod prévue au plan a été refusée par la politique de permissions de l'agent.
5. Arrêter le serveur preview.

**Commits React — dev + Profiler temporaire.**
1. `git apply .planning/phases/02-review-compl-te-du-code/02-measure-profiler.patch` (modifie uniquement `src/main.tsx`) : `<Profiler id="App" onRender={onRender}>` autour de `<App />`, à l'intérieur du `React.StrictMode` existant ; `onRender` incrémente `window.__commits` et cumule `actualDuration` dans `window.__renderMs` ; plus la cale géolocalisation décrite plus bas. Si le patch ne s'applique plus, refaire la même instrumentation à la main et le noter.
2. `npx vite --port 5174 --strictPort` en arrière-plan. **Port 5174, pas 5173** : le 5173 est occupé en permanence sur la machine par le serveur Vite d'un autre projet (`en-shooort`) ; une première série lancée sur 5173 a mesuré cet autre projet et a été écartée.
3. `ORIGIN=http://localhost:5174 node measure/commits.mjs` (port CDP 9335), même environnement commun. **3 exécutions**, valeur retenue = médiane, plage notée entre parenthèses. Avant chaque série : `window.__commits = 0; window.__renderMs = 0`. Valeurs lues = `window.__commits` (nombre de commits du sous-arbre `<App />`) et `window.__renderMs` (somme des `actualDuration`, ms — indicatif, dépend de la machine).
   - **C1** GPS immobile : charger http://localhost:5174/, attendre 5 s (carte + Profiler actif : `typeof window.__commits === 'number'`), reset, 3 × `Emulation.setGeolocationOverride` `46.2044,6.1432` (même position) à 1 s d'intervalle, attendre 1 s, lire.
   - **C2** Déplacement ~5 m : reset, override `46.20444,6.1432`, attendre 1 s, lire.
   - **C3** Déplacement ~500 m : reset, override `46.2089,6.1432`, attendre 1 s, lire.
   - **C4** Ouverture de fiche : reset, remettre la position de référence `46.2044,6.1432` (hors mesure, 1,5 s), reset, ouvrir « Lac d’Aydat » par la recherche (même chemin que M3), attendre 2 s, lire ; puis compter les `h1, h2, h3` dont `textContent.trim()` vaut exactement le nom du spot (révèle le double rendu de `content` dans `SpotDetail`).
   - **C5** Changement d'onglet : fermer la fiche par le bouton X visible (`button:has(svg.lucide-x)` avec `offsetParent !== null`), attendre 1 s, vérifier qu'aucun titre au nom du spot ne reste, reset, clic `Carte` → `Liste` → `Carte` à 1 s d'intervalle, attendre 1 s, lire.
4. Arrêter le serveur dev, `git apply -R .planning/phases/02-review-compl-te-du-code/02-measure-profiler.patch`, vérifier `git status --porcelain src/` vide.

**Particularité web (à connaître pour C1-C3).** Sur le web, `@capacitor/geolocation` 8.1.0 implémente `requestPermissions()` par `throw this.unimplemented('Not implemented on web.')` : dans le navigateur, `SpotsContext` passe directement en `locationStatus: 'unavailable'` et **n'appelle jamais `watchPosition`**. Sans correctif, C1-C3 mesureraient 0 commit quoi qu'on fasse. Le patch de mesure contient donc, en plus du `<Profiler>`, une cale **réservée à la mesure** qui fait répondre `GeolocationWeb.prototype.requestPermissions` `granted` : `watchPosition` (implémentation web = `navigator.geolocation.watchPosition`) est alors branché et reçoit les positions émulées par CDP. Le code applicatif n'est pas modifié.

| ID | Scénario | Mode | Méthode | Avant | Après | Correctif lié |
|----|----------|------|---------|-------|-------|---------------|
| B1 | Taille des chunks JS (brut / gzip) | build prod | `npm run build` (sortie Vite) | index 662,39 kB / 197,66 kB ; mapbox-gl 987,84 kB / 274,66 kB ; Map 41,61 kB / 13,71 kB ; AdminDashboard 14,39 kB / 3,88 kB | index 662,43 kB / 197,94 kB ; mapbox-gl 987,84 kB / 274,66 kB ; Map 41,19 kB / 13,49 kB ; AdminDashboard 14,57 kB / 3,93 kB ; **nouveau** country-coder 620,77 kB / 226,51 kB (chargé à la demande). Pas de gain de poids visé : `index` +0,04 kB (loader country-coder +0,47 kB, compensé par le code mort retiré), Map −0,42 kB, AdminDashboard +0,18 kB (i18n / `aria-label`) | 02-06 459f1f7 (découpage country-coder) ; 02-03 b25902d (Map) ; 02-05 6889e71 (AdminDashboard) |
| B2 | Chunk country-coder présent dans `dist/assets` | build prod | `ls dist/assets` | 0 fichier (attendu 0 avant REVIEW-05) | 1 fichier : `country-coder-YmjXQTS3.js` (620,77 kB / 226,51 kB). `index-*.js` ne contient aucun code du paquet (`which-polygon`, `rbush`, `Liechtenstein`, `Guadeloupe`, `emojiFlag` : 0 occurrence) ; la seule occurrence de `iso1A2Code` dans `index` est l'appel du loader `n.iso1A2Code([s,t])` (nom de propriété de l'espace de noms importé dynamiquement, inévitable, voir 02-06) | 02-06 459f1f7 |
| M1 | Lancement anonyme (5 s) | preview :4173 | preview + pilote CDP (`measure/m1m2.mjs`) | 1 requête REST : `GET spots select=*` ×1 (0 `auth/v1`, 0 `storage`) | 1 requête REST : `GET spots select=*` ×1 (identique) | aucun : scénario témoin, chargement des spots inchangé (D-04) |
| M2 | Onglet Profil anonyme, 2 visites (Profil, Carte, Profil) | preview :4173 | preview + pilote CDP (`measure/m1m2.mjs`) | 4 requêtes REST : `HEAD spots count is_approved=true` ×2, `HEAD profiles count` ×2 (2 à chaque visite, 0 au retour sur Carte) | 2 requêtes REST : `HEAD profiles count` ×2 (1 à chaque visite, 0 au retour sur Carte) ; les spots sont dérivés de `useSpots()` | 02-05 6d7791d |
| M3 | Ouverture de la fiche « Lac d’Aydat » (1 avis + uploader) | preview :4173 | preview + pilote CDP (`measure/m3.mjs`) | 3 requêtes REST : `GET reviews spot_id=eq.…` ×1, `GET profiles id=in.(…)` ×1, `GET profiles id=eq.<uploader>` ×1 (+ images `storage` selon le spot) | 2 requêtes REST : `GET reviews spot_id=eq.…` ×1, `GET profiles id=in.(…)` ×1 (l'uploader est inclus dans la requête des auteurs d'avis) | 02-04 9330b45 |
| M4 | Écran Stats (connecté) | prod (lu) | lecture du code (aucun compte de test) — `CommunityStatsScreen.tsx:36-56` | 3 requêtes REST : `HEAD spots count is_approved=true`, `HEAD profiles count`, `GET spots select=lat,lng is_approved=true` | 1 requête REST : `HEAD profiles count` (lecture du code : `CommunityStatsScreen.tsx:55`, seul `from(` du fichier) ; spots tirés de `useSpots()` | 02-06 459f1f7 |
| M5 | Envoi d'un avis (connecté) | prod (lu) | lecture du code (aucun compte de test) — `ReviewForm.tsx:52-77` | 2 requêtes REST : `POST reviews upsert … select=*`, `GET profiles id=eq.<moi>` | 1 requête REST : `POST reviews upsert … select=*` quand le profil est en mémoire (cas nominal) ; 2 dans le seul cas de repli où `useProfile().profile` est encore `null` (lecture du code : `ReviewForm.tsx:55,83`) | 02-04 1ba815d |
| M6 | Lancement connecté (onglet Carte) | prod (lu) | lecture du code (aucun compte de test) — `SpotsContext.tsx:149-156`, `FavoritesContext.tsx:31-59`, `ProfileContext.tsx:24-51`, `AuthContext.tsx:18-33`, `@supabase/auth-js` 2.87.2 | 3 à 5 requêtes REST : `GET spots select=*` ×1, `GET favorites spot_id` ×1 à 2, `GET profiles (moi)` ×1 à 2 ; `spots count user_id` seulement quand Profile est monté (voir M7). `getSession()` et l'événement `INITIAL_SESSION` produisent **deux objets `user` distincts** (chaque `__loadSession` refait `JSON.parse` du stockage) : les effets `[user]` de Favorites et Profile repartent une 2e fois si les deux `setUser` ne tombent pas dans le même rendu (un 3e `SIGNED_IN` est possible si l'abonnement est posé avant la fin de `_recoverAndRefresh`) | 3 requêtes REST : `GET spots select=*` ×1, `GET favorites spot_id` ×1, `GET profiles (moi)` ×1 (lecture du code : `stableUser` garde la référence `user` entre `getSession()` et `INITIAL_SESSION` / `TOKEN_REFRESHED` pour le même `id` + `email`, `AuthContext.tsx:30-40`) ; à confirmer sur device connecté (recette 02-09) | 02-07 6d4b308 |
| M7 | Onglet Profil connecté, 2 visites | prod (lu) | lecture du code (aucun compte de test) — `Profile.tsx:36-46`, `App.tsx` (Profile démonté hors onglet) | 2 requêtes REST : `HEAD spots count user_id=eq.<moi>` ×1 à chaque visite (Profile est remonté à chaque visite) ; rien d'autre au retour sur l'onglet | 0 requête REST à chaque visite : `spotsCount` dérivé de `useSpots().spots` (`Profile.tsx:39-42`), l'effet `profiles count` ne part qu'en anonyme (`Profile.tsx:46`) | 02-05 6d7791d |
| C1 | GPS immobile : 3 fixes à la même position | dev + Profiler | vite dev + pilote CDP (`measure/commits.mjs`) + 02-measure-profiler.patch | 6 commits, ~37 ms (plage 35-41 ms, 3/3 exécutions à 6) : **2 commits de toute l'app par fix GPS identique** ; 1 seul rappel `watchPosition` par fix vérifié à part ; aucun fix n'est ignoré car `setUserLocation` crée toujours un nouveau tableau (`SpotsContext.tsx:109`) et la `value` du Provider n'est pas mémoïsée ; l'origine du 2e commit par fix reste à identifier en zone 6 | 6 commits, ~37 ms (plage 37,1-37,2 ms, 3/3 à 6) : **inchangé**, et c'est un artefact de l'émulation. `Emulation.setGeolocationOverride` émet d'abord une erreur `POSITION_UNAVAILABLE` (code 2), puis la position : `locationStatus` passe à `'unavailable'` puis revient à `'granted'`, ce qui fait 2 commits par fix (c'est l'origine du « 2e commit » de la baseline, identifiée par un hook DevTools). La dédup n'agit que sur `userLocation`, qui ne change plus (vérifié). Mesure complémentaire **C1n** (fix sans erreur, comme le plugin natif) : **avant 3 → après 0 commit** (3/3 exécutions de chaque côté, baseline `3dbc9a5` rejouée) | 02-07 571cb3e (seuil `MIN_MOVE_KM`, values mémoïsées) |
| C2 | Déplacement ~5 m (`46.20444,6.1432`) | dev + Profiler | vite dev + pilote CDP (`measure/commits.mjs`) + 02-measure-profiler.patch | 2 commits, ~12 ms (plage 11-12 ms, 3/3 à 2) | 2 commits, ~12 ms (plage 11,2-12,2 ms, 3/3 à 2) : inchangé, même artefact que C1. **C2n** : avant 1 → après 0 commit (déplacement de 5 m < seuil de 10 m) | 02-07 571cb3e |
| C3 | Déplacement ~500 m (`46.2089,6.1432`) | dev + Profiler | vite dev + pilote CDP (`measure/commits.mjs`) + 02-measure-profiler.patch | 2 commits, ~12 ms (plage 7-12 ms, 3/3 à 2) | 2 commits, ~12 ms (plage 11,9-12,3 ms, 3/3 à 2) : inchangé, même artefact. **C3n** : avant 1 → après 1 commit (~7 → ~6 ms) : un vrai déplacement re-rend encore l'app (attendu, découpage du contexte reporté en zone 6) | 02-07 571cb3e |
| C4 | Ouverture de la fiche « Lac d’Aydat » par la recherche (2 s) | dev + Profiler | vite dev + pilote CDP (`measure/commits.mjs`) + 02-measure-profiler.patch | 12 commits, ~37 ms (plage 12-15 commits, 32-38 ms) ; **2 titres** `h1/h2/h3` au nom du spot dans le DOM (1 visible) : `content` de `SpotDetail` est rendu deux fois (sidebar desktop masquée + drawer mobile) | 10 commits (3/3 à 10), ~22 ms (plage 21,3-29,4 ms) ; **1 titre** `h1/h2/h3` au nom du spot dans le DOM (1 visible) : `content` n'est plus rendu qu'une fois | 02-04 db5ebe0 (rendu unique) ; 02-07 571cb3e, 6d4b308 (values mémoïsées) |
| C5 | Fiche fermée, puis Carte → Liste → Carte | dev + Profiler | vite dev + pilote CDP (`measure/commits.mjs`) + 02-measure-profiler.patch | 9 commits, ~19 ms (plage 9-10 commits, 17-22 ms) | 9 commits (plage 9-10), ~21 ms (plage 19,9-23,2 ms) : inchangé, dans la plage de la baseline | aucun ciblé : parcours témoin, les values mémoïsées de 02-07 n'y changent rien de mesurable |


### Mesure complémentaire C1n-C3n (02-08)

**Pourquoi.** Avec le protocole de la baseline, C1-C3 donnent les mêmes valeurs avant et après la dédup GPS de 02-07. Un diagnostic par hook `__REACT_DEVTOOLS_GLOBAL_HOOK__` injecté avant chargement (comparaison hook par hook de l'état de chaque composant à chaque commit, rappels `watchPosition` / erreur journalisés) montre l'origine :
- `Emulation.setGeolocationOverride` appelle d'abord le rappel d'erreur de `navigator.geolocation.watchPosition` avec `POSITION_UNAVAILABLE` (code 2), puis le rappel de succès, environ 10 ms plus tard ;
- `SpotsContext` traite toute erreur comme terminale (`setLocationStatus('unavailable')`), puis le succès remet `'granted'` : 2 commits par fix, avant comme après ;
- en C1 et C2 après correctif, le hook `userLocation` ne change plus (même référence) ; seul `locationStatus` bascule. En C3, `userLocation` et `nearbySpots` changent, comme attendu.

Le compteur du protocole mesure donc surtout cet aller-retour de statut, qu'on ne retrouve pas avec le plugin natif quand le fix est normal. Les colonnes Avant / Après restent celles du protocole, sans valeur ajustée.

**Méthode complémentaire.** `measure/c1-native.mjs` (port CDP 9337, même environnement, même patch Profiler) capture le rappel de succès passé à `watchPosition`. Il l'appelle ensuite directement avec les mêmes coordonnées et les mêmes délais que C1-C3, sans `setGeolocationOverride` et donc sans erreur, comme le fait le plugin natif. Exécution sur la baseline `3dbc9a5` (arbre extrait par `git archive`, dev :5177) et sur HEAD (dev :5174), 3 exécutions de chaque côté, toutes identiques :

| ID | Scénario | Avant (`3dbc9a5`) | Après (HEAD) |
|----|----------|-------------------|--------------|
| C1n | 3 fixes identiques `46.2044,6.1432` | 3 commits, ~22 ms (20,9-22,7) | **0 commit** |
| C2n | fix à ~5 m `46.20444,6.1432` | 1 commit, ~7 ms (6,1-7,8) | **0 commit** |
| C3n | fix à ~500 m `46.2089,6.1432` | 1 commit, ~7 ms (6,5-7,3) | 1 commit, ~6 ms (5,3-7,7) |

L'erreur transitoire qui fait passer le statut à `'unavailable'` est consignée en Zone 6. Le plugin natif peut lui aussi remonter des erreurs passagères, par exemple `kCLErrorLocationUnknown` sur iOS : c'est à vérifier sur device.

## Zone 1 — Carte

Fichiers relus en entier : `src/components/Map.tsx`, `src/components/FiltersModal.tsx`, `src/components/SearchModal.tsx`, `src/components/NearbySpotsList.tsx`, `src/config/mapbox.ts`. Les numéros de ligne correspondent à l'état après correction (commit b25902d). Le démarrage de la carte n'a pas bougé (D-04) : style, projection globe, terrain `mapbox-dem`, `fog`, `initialViewState`, `getCurrentPosition` dans `onLoad` et chargement des spots sont identiques.

| fichier:ligne | catégorie | constat | statut | commit/raison |
|---------------|-----------|---------|--------|---------------|
| src/components/Map.tsx:101-106 | code mort | `MapProps.onSpotSelect?` était déclarée sans jamais être lue (App.tsx ne la passe pas à `<Map>`) : supprimée | corrigé | b25902d |
| src/components/Map.tsx:118,175 | code mort | commentaires périmés (« Removed internal isAddingSpotMode state », « Actually, simpler… ») remplacés par une ligne en français qui décrit le comportement réel (InfoModal tant que l'info n'est pas acquittée, puis bandeau + curseur en croix) | corrigé | b25902d |
| src/components/Map.tsx:339-340 | code mort | replis `t('add.instruction.title') \|\| "Tap on the map"` et `t('add.instruction.desc') \|\| "Select exact location"` inatteignables (`t` renvoie la clé, jamais une chaîne vide) : supprimés | corrigé | b25902d |
| src/components/Map.tsx:246 | DS | libellé du filtre actif `text-sky-500` (rôle d'accent) → `text-primary` (rendu identique) | corrigé | b25902d |
| src/components/Map.tsx:251,335-336 | DS | `bg-sky-50 text-sky-600` (bouton filtres actif), `bg-sky-500/20` et `text-sky-400` (bandeau d'instruction) n'ont pas de token | reporté | pas de token : ces variantes restent littérales (même règle que `Button.tsx:22`) |
| src/components/Map.tsx:237-254 | DS | icon-buttons du header (recherche, filtres) restent en classes natives | reporté | exception DS 1.2.0 (D-09), à ne pas migrer |
| src/components/Map.tsx:283 | perf | `Geolocation.getCurrentPosition` dans `onLoad` fait doublon avec le `watchPosition` de `SpotsContext` (2 demandes GPS au premier affichage) | reporté | D-04 → Phase 3 : touche au démarrage de la carte |
| src/components/Map.tsx:259-305 | perf | objets inline `initialViewState`, `style`, `fog`, `terrain` recréés à chaque rendu de Map ; react-map-gl compare en profondeur, donc sans effet mesurable. Map re-rend à chaque fix GPS, ce qui sera traité en amont (zone 6) | reporté | D-04 → Phase 3 : touche au démarrage de la carte |
| src/components/Map.tsx:342-350 | qualité | bouton fermer du bandeau d'instruction (icône `X` seule) sans `aria-label` | reporté | hors du périmètre autorisé sur Map en Phase 2 (code mort, tokens, replis morts uniquement) ; à reprendre avec une passe accessibilité |
| src/components/FiltersModal.tsx:34 | code mort | repli `t('filters.start_type') \|\| "Start Type"` inatteignable : supprimé | corrigé | b25902d |
| src/components/FiltersModal.tsx:45,57 | DS | état sélectionné `border-sky-500` → `border-primary`, pastille cochée `bg-sky-500` → `bg-primary` (`bg-sky-50` conservé) | corrigé | b25902d |
| src/components/FiltersModal.tsx:66-70 | DS | CTA « Afficher les résultats » `bg-slate-900` → `bg-secondary` (rendu identique) ; commentaire d'exception mis à jour | corrigé | b25902d |
| src/components/FiltersModal.tsx:34,49 | DS | `text-slate-500` → `text-muted` (sous-titre et pastille d'icône non sélectionnée) | corrigé | b25902d |
| src/components/FiltersModal.tsx:49,52 | DS | `bg-sky-100 text-sky-600` / `text-sky-700` de la ligne sélectionnée n'ont pas de token | reporté | pas de token (variantes sky hors `sky-500`) |
| src/components/SearchModal.tsx:60,69,73 | i18n | « Cancel », « Type to find spots nearby » et « No spots found regarding "{query}" » étaient en dur → `t('search.cancel')`, `t('search.hint')`, `t('search.no_results').replace('{query}', query)` | corrigé | b25902d |
| src/components/SearchModal.tsx:51 | code mort | repli `t('search.placeholder') \|\| "Search spots..."` inatteignable : supprimé | corrigé | b25902d |
| src/components/SearchModal.tsx:25 | qualité | dans le filtre, le paramètre `t` de `spot.type.some(t => …)` masquait le `t` de `useLanguage` : renommé `type` | corrigé | b25902d |
| src/components/SearchModal.tsx:83,87,89,93 | DS | rôle d'accent `text-sky-500` / `group-hover:bg-sky-500` / `group-hover:text-sky-500` → `primary` ; `text-slate-800` → `text-text` ; `text-slate-500` → `text-muted` (`bg-sky-50` reste littéral) | corrigé | b25902d |
| src/components/SearchModal.tsx:30-101 | DS | coque et champ de recherche custom : aucune forme `Modal` ni `Input` de `src/ui` ne correspond à une recherche ancrée en haut | reporté | exception DS, commentée l.31-32 |
| src/components/SearchModal.tsx:55 | qualité | bouton d'effacement de la requête (icône `X` seule) sans `aria-label` | reporté | aucune clé adaptée dans le contrat i18n de 02-02 ; à reprendre avec une passe accessibilité |
| src/components/SearchModal.tsx:17 | qualité | la requête n'est pas vidée à la fermeture : la recherche précédente réapparaît à la réouverture | reporté | comportement visible, peut-être voulu (décision produit) |
| src/components/NearbySpotsList.tsx:22,37,47 | DS | les 3 conteneurs `bg-white/95 backdrop-blur-md rounded-[32px] p-6 shadow-xl border border-white/20` sont exactement la variante `glass` de `Card` (`rounded-[32px]` = `rounded-4xl` = 2rem) → migrés vers `<Card variant="glass">` | corrigé | b25902d |
| src/components/NearbySpotsList.tsx:53 | code mort | repli `(t('nearby.title') \|\| "Nearest Spots")` inatteignable → `t('nearby.title')` | corrigé | b25902d |
| src/components/NearbySpotsList.tsx:50,93,105 | DS | icône d'en-tête et chevron au survol `sky-500` → `primary` ; `text-slate-500` → `text-muted` | corrigé | b25902d |
| src/components/NearbySpotsList.tsx:49,58,64,79-89 | DS | `bg-sky-500/10`, `text-sky-600`/`700`, `bg-sky-50`/`100` n'ont pas de token ; `bg-slate-50` de l'encart « localisation indisponible » reste littéral (c'est un encart, pas le fond de page de `bg-background`) | reporté | pas de token / rôle différent du token |
| src/config/mapbox.ts:2 | qualité | token Mapbox public codé en dur alors que `VITE_MAPBOX_TOKEN` n'est jamais lu | reporté | déjà consigné dans `## Reports` par 02-02 (touche la CI Xcode Cloud et les builds) ; fichier non modifié |

La signature `onSubmit` d'`AddSpotForm`, dont la donnée était ignorée par `Map.tsx:228`, est traitée en zone 2.

## Zone 2 — Ajout de spot

Fichiers relus en entier : `src/components/AddSpotForm.tsx`, `src/components/AddSpotInfoModal.tsx`, et l'appelant `src/components/Map.tsx` (`handleSpotSubmit`, l.228, usage l.374). Les numéros de ligne correspondent à l'état après correction (commit b06cc14). Aucune règle de validation n'a changé (nom ≤ 100, description ≤ 2000, au moins 1 type ; T-02-08).

| fichier:ligne | catégorie | constat | statut | commit/raison |
|---------------|-----------|---------|--------|---------------|
| src/components/AddSpotForm.tsx:37-72,88,160-164 | bug | fuite `URL.createObjectURL` (D-03) : déjà corrigée en 1.2.0. Le ref miroir `previewsRef` et `revokeAll` (idempotent) révoquent à chaque retrait (l.88), au reset (l.50), à `onExitComplete` (l.164) et au démontage (l.72). Code vérifié, non modifié (T-02-09) | constaté corrigé | 1.2.0 (révocation par ref miroir, toujours en place) |
| src/components/AddSpotForm.tsx:252,285 | i18n | **IN-05** (repris de 01-REVIEW) : `t('add.photo')` n'avait pas de clé, l'UI affichait « add.photo (0/5) ». La clé a été ajoutée par le contrat i18n ; le câblage était déjà correct | corrigé | adfd06a (contrat i18n 02-02) |
| src/components/AddSpotForm.tsx:286 | i18n | « Max 5 photos » en dur → `t('add.max_photos')` (fr « 5 photos max ») | corrigé | b06cc14 |
| src/components/AddSpotForm.tsx:259 | i18n | alt d'aperçu `` `Photo ${index + 1}` `` en dur → `t('photo.alt').replace('{index}', String(index + 1))` | corrigé | b06cc14 |
| src/components/AddSpotForm.tsx:16,121 ; src/components/Map.tsx:228,374 | qualité | `onSubmit({ name, type, description, position })` passait une donnée que l'unique appelant (`handleSpotSubmit` de Map) ignore → prop typée `onSubmit: () => void`, appel `onSubmit()` ; Map inchangé | corrigé | b06cc14 |
| src/components/AddSpotForm.tsx:93-100 | code mort | 3 lignes de commentaires d'hésitation dans `toggleType` remplacées par une ligne qui décrit le comportement réel (« au moins un type reste sélectionné ») ; logique inchangée | corrigé | b06cc14 |
| src/components/AddSpotForm.tsx:93-100,197-207 | qualité | le paramètre `t` de `toggleType` et de la boucle des types masquait le `t` de `useLanguage` → renommé `startType` | corrigé | b06cc14 |
| src/components/AddSpotForm.tsx:197-207 ; src/data/spots.ts:3-4 | qualité | liste des 6 types en dur (doublon de `SpotDetail` et `AdminDashboard`) → `START_TYPES.map(tp => …)` depuis la constante partagée `START_TYPES` de `src/data/spots.ts` (même ordre), casts `as StartType` ×2 devenus inutiles retirés (02-08) | corrigé | 0c9685b |
| src/components/AddSpotForm.tsx:179 | DS | en-tête titre + bouton fermer identique à la forme « row-with-close » de `Header` (`flex justify-between items-center mb-6`, `text-2xl font-bold` slate-800, `p-2 bg-slate-100 rounded-full hover:bg-slate-200`, `X` 20 px slate-600) → `<Header surface="light" title={t('add.title')} onClose={onClose} />` ; import `X` retiré. Le bouton gagne l'`aria-label` de Header (« Close » en dur dans `src/ui/Header.tsx`, traité par le plan qui reprend Header) | corrigé | b06cc14 |
| src/components/AddSpotForm.tsx:184,204,219 | DS | icône `MapPin` `text-sky-500` → `text-primary` ; bordure du type sélectionné `border-sky-500` → `border-primary` ; focus du select `focus:border-sky-500` → `focus:border-primary` (`bg-sky-50 text-sky-600` et `hover:border-sky-300` restent littéraux, sans token) | corrigé | b06cc14 |
| src/components/AddSpotForm.tsx:307-308 | DS | dialogue « pas de photo » : `text-slate-800` → `text-text`, `text-slate-500` → `text-muted` | corrigé | b06cc14 |
| src/components/AddSpotForm.tsx:261-265 | bug | bouton de suppression d'une photo en `opacity-0 group-hover:opacity-100` : invisible au toucher (pas de survol sur mobile) → `opacity-100 md:opacity-0 md:group-hover:opacity-100` (toujours visible sur mobile, inchangé sur desktop) ; `bg-rose-500` → `bg-accent` (`hover:bg-rose-600` reste) ; `aria-label={t('admin.delete')}` ajouté (bouton icône seule) | corrigé | b06cc14 |
| src/components/AddSpotForm.tsx:258 | bug | aperçus clés par `index` : après un retrait, React réutilisait le nœud d'une autre photo → `key={preview}` (l'object URL est unique par fichier sélectionné) | corrigé | b06cc14 |
| src/components/AddSpotForm.tsx:300-301 | qualité | `)` / `}` orphelins et `</AnimatePresence >` mal formatés → remis en forme (aucun changement de rendu) | corrigé | b06cc14 |
| src/components/AddSpotForm.tsx:221-224 | i18n | options de difficulté « Easy / Medium / Hard / Extreme » affichées en anglais (la valeur stockée en base est la même chaîne ; aussi dans SpotDetail et AdminDashboard) | reporté | décision produit : traduire l'affichage sans toucher la valeur stockée, à faire d'un coup sur les 3 écrans |
| src/components/AddSpotForm.tsx:292 | DS | encadré d'erreur en `bg-red-50 border-red-200 text-red-600` : aucun token (le token `accent` est `rose-500`, pas `red`) | reporté | pas de token ; passer en rose changerait le rendu |
| src/components/AddSpotInfoModal.tsx:12,33-75 | i18n | modal entièrement en anglais → `useLanguage()` + `t('add.info.title')`, `add.info.{zoom,tap,visibility,images,review}_{title,desc}` et `t('add.info.continue')` (12 clés) | corrigé | b06cc14 |
| src/components/AddSpotInfoModal.tsx:22 | DS | `rounded-[32px]` → `rounded-4xl` (2rem, rendu identique) | corrigé | b06cc14 |
| src/components/AddSpotInfoModal.tsx:22 | DS | fond `bg-[#1c1c1e]` (gris iOS) : aucun token correspondant | reporté | pas de token |
| src/components/AddSpotInfoModal.tsx:74 | DS | CTA « Continuer » `bg-sky-500` → `bg-primary` (`hover:bg-sky-400` reste littéral) | corrigé | b06cc14 |
| src/components/AddSpotInfoModal.tsx:25-30 | qualité | bouton fermer (icône `X` seule) sans nom accessible → `aria-label={t('modal.close')}` | corrigé | b06cc14 |
| src/translations/{fr,en}.json (`add.info.tap_desc`) | i18n | le texte annonce un marqueur **vert** (« Un marqueur vert… » / « A green marker… ») alors que l'aperçu posé par `Map.tsx:326` est un rond **blanc cerclé de noir** (`bg-white border-4 border-slate-900`) → fr « Un marqueur indique l'emplacement du spot choisi. », en « A marker will pinpoint your chosen spot location. » (corrigé par 02-08) | corrigé | 0c9685b |

## Zone 3 — Fiches / avis

Fichiers relus en entier : `src/components/SpotDetail.tsx`, `src/components/ReviewForm.tsx`, `src/components/ReviewList.tsx`. Les numéros de ligne renvoient à l'état final du plan 02-04 (après `1ba815d`).

| fichier:ligne | catégorie | constat | statut | commit/raison |
|---------------|-----------|---------|--------|---------------|
| src/components/SpotDetail.tsx:59-69,633 | bug | **Fuite d'URL blob (D-03, T-02-13)** : `URL.createObjectURL(file)` appelé dans le rendu des aperçus de l'édition inline, jamais révoqué → une nouvelle URL à chaque rendu (doublée par le double montage de `content`). Remplacé par `newPhotoUrls = useMemo(…, [newPhotoFiles])` + effet dont le cleanup révoque l'ancien tableau (plus rendu, donc aucune URL affichée n'est révoquée) et le dernier au démontage. `grep "src={URL.createObjectURL" -r src` vide | corrigé | 9330b45 |
| src/components/SpotDetail.tsx:81-148 | perf | **Requête uploader séparée** (REVIEW-04) : le profil de l'uploader partait dans un `profiles.eq('id', user_id).single()` à part alors que la requête `profiles.in(userIds)` des avis pouvait l'inclure. `spot.user_id` ajouté à l'ensemble d'ids, `setUploaderProfile` alimenté depuis le même résultat, effet séparé `[spot?.user_id]` supprimé. M3 (fiche « Lac d’Aydat », 1 avis + uploader) : **avant 3 → après 2 requêtes REST** (`reviews` + `profiles`), méthode : lecture du code (`grep -c "from('profiles')"` = 1) ; la mesure en preview est rejouée par 02-08. Spot sans avis mais avec uploader : 1 `reviews` + 1 `profiles`, comme avant. Effet de bord : la ligne « Ajouté par » arrive après la réponse `reviews` (requêtes séquentielles au lieu de parallèles) | corrigé | 9330b45 |
| src/components/SpotDetail.tsx:86,104,116,141 | bug | Effet de chargement des avis sans garde d'annulation : une réponse tardive d'une fiche précédente pouvait écraser la fiche ouverte (T-02-14). Garde `let cancelled = false` / cleanup `cancelled = true` (modèle `SpotsContext`), testée après chaque `await` avant tout `set*` | corrigé | 9330b45 |
| src/components/SpotDetail.tsx:427,461,468 | i18n | « 📷 Photos », « View N Photos », « No photos available » en dur → `t('spot.photos')`, `t('spot.view_photos').replace('{count}', …)`, `t('spot.no_photos')` (clés posées par 02-02) | corrigé | 9330b45 |
| src/components/SpotDetail.tsx:206 | code mort | repli `t('spot.share_title') \|\| 'Share this spot'` mort (la clé existe dans les deux langues) → retiré | corrigé | 9330b45 |
| src/components/SpotDetail.tsx:579,606 | DS | sélection des types et de la difficulté de l'édition inline : `border-sky-500` (état sélectionné, rôle d'accent) → `border-primary` (byte-identique) ; `bg-sky-50 text-sky-600` sans token, gardés | corrigé | 9330b45 |
| src/components/SpotDetail.tsx:548 | DS | titre de l'overlay d'édition `text-slate-800` → `text-text` (byte-identique) | corrigé | 9330b45 |
| src/components/SpotDetail.tsx:752-797 | perf | **rendu unique** : `content` était monté deux fois (barre latérale desktop `hidden md:block`, montée même sur mobile, + tiroir vaul) → double DOM, 2 `ReviewForm` avec chacun leur état, `layoutId` `spot-name-<id>` dupliqué. Barre latérale montée seulement si `!isMobile` ; bloc `md:hidden` + `Drawer.Root` (snapPoints 0.35/0.95, `activeSnapPoint`, `modal={false}`, `shouldScaleBackground`, classes de `Drawer.Content`) strictement inchangé ; `content` et `lightbox` inchangés. Vérification navigateur (Chrome headless piloté par CDP via `measure/cdp.mjs`, les outils MCP chrome-devtools n'étant pas exposés à l'agent ; vite dev :5176, « Lac d’Aydat » ouvert par la recherche comme en C4) : **390×844 → titres au nom du spot avant 2 (baseline C4) → après 1**, tiroir ouvert (`data-state=open`) à 35 % de la hauteur, onglet Avis affiché (1 avis, « Laisser un avis »), « Ajouté par » présent, clic photo en anonyme → modale de connexion (comportement attendu), fermeture par X → 0 titre ; **1280×800 → 1 titre**, barre latérale 400 px affichée avec le contenu, aucun tiroir monté. Lightbox non ouvrable sans compte de test (photos réservées aux connectés) : son code n'a pas changé hors retrait de la garde `mounted &&` (toujours vraie après le premier effet), vérifiée par lecture du code → à confirmer en recette F1/F3 | corrigé | commit db5ebe0 — à revert par 02-09 si F1/F3 régresse (`git revert db5ebe0`, ne touche que `SpotDetail.tsx`) |
| src/components/SpotDetail.tsx:33-41 | qualité | `mounted` + `isMobile` posés par effets (un rendu de plus au montage, rendu « desktop » transitoire sur mobile) → `isMobile` par initialiseur synchrone `useState(() => window.innerWidth < 768)` (application cliente, aucun SSR), écoute `resize` conservée sans l'appel immédiat `check()`, état `mounted` et ses gardes supprimés (le lieu de rendu de la lightbox ne change pas) | corrigé | db5ebe0 |
| src/components/SpotDetail.tsx:756 | perf | effet de bord accepté du rendu unique : redimensionner une fenêtre **desktop** sous 768 px (ou l'inverse) remonte `content` dans l'autre conteneur, l'état local (onglet, formulaire d'avis en cours) est remis à zéro. Sans effet sur iPhone/Android (largeur fixe) | reporté | desktop uniquement, effet accepté (décision orchestrateur n°5) |
| src/components/SpotDetail.tsx:770-796 | DS | coque vaul (`Drawer.Root` snapPoints 0.35/0.95, `modal={false}`, `shouldScaleBackground`) + `createPortal` de la lightbox desktop : **exception D-09**, intacte | reporté | exception D-09 (coque vaul + createPortal protégée) |
| src/components/SpotDetail.tsx:326,357,549 | DS | icon-buttons de header (partage, fermer, fermer l'édition) en `button` custom `bg-slate-100` : **exception D-09** | reporté | exception D-09 (icon-buttons de header) |
| src/components/SpotDetail.tsx:369 | DS | CTA « Itinéraire » en dégradé `from-sky-500 to-blue-600` : aucune variante `Button` en dégradé (même cas que NavBar) | reporté | exception D-09 (CTA dégradé sans variante Button équivalente) |
| src/components/SpotDetail.tsx:378-406 | DS | onglets Info / Avis (`bg-sky-100 text-sky-700` actif, forme pilule) : **exception D-09** (forme des onglets) ; `sky-100/700` sans token | reporté | exception D-09 (onglets) |
| src/components/SpotDetail.tsx:687-750 | DS | carrousel plein écran (lightbox `bg-black/95`, boutons `bg-white/10`) : **exception D-09** | reporté | exception D-09 (carrousel) |
| src/components/SpotDetail.tsx:275-279 | DS | pastilles de couleur de type (`sky-100/700` = Dockstart, `pink`, `amber`, `teal`) : couleurs de type, pas un rôle d'accent → non migrées | reporté | couleurs de type de spot, hors table des tokens |
| src/components/SpotDetail.tsx:299 ; src/config/admin.ts | qualité | e-mail admin `updock.app@gmail.com` en dur (doublon de `Profile.tsx`) → `user?.email === ADMIN_EMAIL` (constante de `src/config/admin.ts`, commentée « affichage seulement, la RLS est l'autorité ») ; même expression booléenne, la garde réelle reste la RLS `004_spot_owner_update.sql` (T-02-11, T-02-25) (02-08) | corrigé | 0c9685b |
| src/components/SpotDetail.tsx:569 | qualité | liste des types `['Dockstart', …, 'Beachstart']` en dur, doublon d'`AddSpotForm`/`AdminDashboard` → `START_TYPES.map(tp => …)`, import `StartType` devenu inutile retiré (02-08) | corrigé | 0c9685b |
| src/components/ReviewForm.tsx:33,74-89 | perf | **Refetch du profil après l'envoi d'un avis** (REVIEW-04) : `profiles.select(…).eq('id', user.id)` relancé alors que `useProfile().profile` l'a déjà en mémoire. Profil de l'auteur pris dans le contexte (`const { profile: ctxProfile } = useProfile()`) : M5 **avant 2 → après 1 requête REST** (`POST reviews upsert`) quand le profil est en mémoire (cas nominal), méthode : lecture du code (aucun compte de test). **Repli conservé** : si `ctxProfile` est encore `null` (profil pas chargé juste après la connexion, ou échec du chargement du contexte), l'ancien refetch est exécuté pour ce seul cas, afin que l'avis posté affiche toujours nom et avatar (sinon « Anonyme » sans avatar). Recette 02-09 **V9** : « avis posté juste après connexion : nom et avatar affichés » | corrigé | 1ba815d |
| src/components/ReviewForm.tsx:70-72,104-106 | qualité | `setError(submitError.message)` / `setError(deleteError.message)` affichaient l'erreur Supabase brute, non traduite (T-02-12) → `console.error(…)` de l'erreur brute puis `setError(t('error.generic'))` (pattern AuthModal) ; **changement visible assumé (D-03)** : message Supabase brut → message générique traduit ; recette 02-09 **V10** | corrigé | 1ba815d |
| src/components/ReviewForm.tsx:15-19 | code mort | `avatar_id` sélectionné et typé dans `Review.profiles`, jamais affiché (les SVG d'avatars ont été supprimés par 02-02) → retiré du type et du select ; `grep -rn avatar_id src` vide | corrigé | 1ba815d |
| src/components/ReviewForm.tsx:116,177 | DS | libellé « Votre avis » `text-slate-500` → `text-muted` ; focus du champ `focus:border-sky-500` → `focus:border-primary` (byte-identiques) ; `focus:ring-sky-500/30`, bouton « Modifier » `sky-600/200/50` sans token, gardés | corrigé | 1ba815d |
| src/components/ReviewForm.tsx:187 | DS | bouton d'envoi en dégradé `from-sky-500 to-blue-600` : aucune variante `Button` en dégradé (même cas que le CTA « Itinéraire ») | reporté | exception D-09 (CTA dégradé sans variante Button équivalente) |
| src/components/ReviewForm.tsx:139 | qualité | suppression d'un avis en un clic, sans confirmation | reporté | décision produit |
| src/components/ReviewList.tsx:6-9 ; src/components/SpotDetail.tsx:530 | code mort | prop `currentUserId` déclarée dans `ReviewListProps`, jamais lue → retirée du type et de l'appel dans `SpotDetail` ; `grep -rn currentUserId src` vide | corrigé | 1ba815d |
| src/components/ReviewList.tsx:61 | i18n | `toLocaleDateString()` suivait la locale de l'appareil, pas la langue de l'app → `toLocaleDateString(language === 'fr' ? 'fr-FR' : 'en-US')` (même pattern que `CommunityStatsScreen`) | corrigé | 1ba815d |
| src/components/ReviewList.tsx:17,58 | DS | spinner `border-sky-500` → `border-primary` ; nom de l'auteur `text-slate-800` → `text-text` (byte-identiques) | corrigé | 1ba815d |

## Zone 4 — Profil / auth

Fichiers relus en entier : `src/components/Profile.tsx` (354 lignes), `src/components/AuthModal.tsx` (181), `src/components/WelcomeScreen.tsx` (90), `src/components/PremiumModal.tsx` (44). `CommunityStatsScreen` est traité par 02-06 (sous-section « Stats pays » ci-dessous). Les numéros de ligne renvoient au fichier **avant** correctif (HEAD `1c448ad`). Aucun `alert()` ni `confirm()` dans ces quatre fichiers.

| fichier:ligne | catégorie | constat | statut | commit/raison |
|---------------|-----------|---------|--------|---------------|
| src/components/Profile.tsx:36-46 | perf | **M7** onglet Profil connecté : `spots count user_id=eq.<moi>` relancé à chaque visite (Profile est remonté par `AnimatePresence`) alors que `useSpots().spots` contient déjà les mêmes lignes sous la même RLS → `spotsCount = useMemo(spots.filter(s => s.user_id === user.id).length)`. Avant → après : **1 requête par visite → 0** (2 visites : 2 → 0) | corrigé | 6d7791d |
| src/components/Profile.tsx:48-59 | perf | **M2** onglet Profil anonyme : `HEAD spots count is_approved=true` + `HEAD profiles count` à chaque visite → les spots sont dérivés de `useSpots()` (`spots.filter(s => s.is_approved).length`), seule la requête `profiles` count reste. Avant → après : **2 requêtes par visite → 1** (2 visites : 4 → 2, `HEAD profiles count` ×2). L'aperçu apparaît toujours après chargement (`anonTotalUsers !== null && !spotsLoading`) | corrigé | 6d7791d |
| src/components/Profile.tsx:54 | qualité | `(count ?? 0) + 10 // +10 for static spots` : nombre de spots statiques codé en dur (faux dès que `staticSpots` change) → disparu avec la dérivation : `spots` contient déjà les spots statiques (`is_approved: true`) | corrigé | 6d7791d |
| src/components/Profile.tsx:48-59 | bug | **IN-04** (repris de 01-REVIEW, volet Profile) : fetch sans annulation dans l'effet `[user]` → garde `let cancelled = false … return () => { cancelled = true; }` (modèle `SpotsContext`) sur la seule requête restante. Le volet `ProfileContext.tsx:33-50` relève de la zone 6 | corrigé | 6d7791d |
| src/components/Profile.tsx:165-209,214,331 | code mort | branche connectée (après le `return` anonyme, `user` toujours non nul) : `user ? … : 'Guest'`, bouton « Sign In / Join » (+ import `LogIn`), `{user && (…)}` ×3 et `user?.` redondants, inatteignables → supprimés / déballés | corrigé | 6d7791d |
| src/components/Profile.tsx:178-183,229-233 | bug | `await uploadAvatar(file)` et `await updateDisplayName(…)` sans `catch` : rejet non géré (les contexts logguent puis relancent), aucun retour à l'utilisateur → `try { … } catch { Toast.show({ text: t('error.generic'), duration: 'short' }) }` ; `e.target.value = ''` et `setEditingName(false)` restent hors du `try` | corrigé | 6d7791d |
| src/components/Profile.tsx:104,108,140,257,261,334,339 | i18n | chaînes en dur « spots », « riders », « (Beta) » ×2, « Spots Added », « Favorites », « Log Out » → `community_stats.spots_count`, `community_stats.riders_count`, `profile.beta`, `profile.spots_added`, `nav.favorites`, `profile.logout` (clés du contrat 02-02) | corrigé | 6d7791d |
| src/components/Profile.tsx:121-134 ; 290-303 | qualité | sélecteur de langue FR/EN dupliqué (branches anonyme et connectée) → composant local non exporté `LanguageToggle` en bas du fichier, classes strictement identiques (`text-sky-600` gardé : pas de token). Pas un composant maître (D-08) | corrigé | 6d7791d |
| src/components/Profile.tsx:85-90 | DS | bouton « Se connecter » anonyme en `bg-primary` plat ≠ `Button primary` (qui ajoute `shadow-lg shadow-sky-500/20` et `active:scale-[0.98]`) : commentaire d'exception ajouté | reporté | migration non identique (Piège 7) |
| src/components/Profile.tsx:219-227 | DS | `<input>` brut du nom affiché ≠ `Input` light (label intégré, autre gabarit) dans la rangée nom + bouton : commentaire d'exception ajouté | reporté | migration non identique (Piège 7) |
| src/components/Profile.tsx:132 ; src/config/admin.ts | qualité | e-mail admin `updock.app@gmail.com` en dur (aussi dans `SpotDetail`) → `const isAdmin = user?.email === ADMIN_EMAIL;` (constante de `src/config/admin.ts`) ; même expression, la RLS (`admin_permissions.sql`) reste la garde réelle (T-02-25). `updock.app@gmail.com` n'apparaît plus qu'une fois dans `src/` (02-08) | corrigé | 0c9685b |
| src/components/AuthModal.tsx:68-73 | bug | après `signUp`, `profiles.upsert({ id, display_name })` est fait **avant** toute session (confirmation par e-mail) : la RLS le refuse probablement, et l'erreur retournée n'est pas lue (rejet silencieux). De plus le trigger `handle_new_user` lit `username`/`first_name`, pas `display_name` (migration 005) : le nom choisi peut être perdu (hypothèse A4) | reporté | touche la base et le trigger `handle_new_user` |
| src/components/AuthModal.tsx:26-30 | qualité | `useEffect([firstName])` qui recopie le prénom dans `displayName` : rendu supplémentaire à chaque frappe (état dérivé synchronisé par effet) → synchronisation faite dans le `onChange` du prénom, même condition `!displayNameTouched.current` ; comportement identique (y compris après bascule connexion / inscription) | corrigé | 6d7791d |
| src/components/WelcomeScreen.tsx:46 | DS | `rounded-[32px]` → `rounded-4xl` (token `--radius-4xl: 2rem`, byte-identique) | corrigé | 6d7791d |
| src/components/WelcomeScreen.tsx:17 | DS | `bg-slate-900` → `bg-secondary` (`--color-secondary: var(--color-slate-900)`, byte-identique) | corrigé | 6d7791d |
| src/components/WelcomeScreen.tsx:28,46 | DS | halo `bg-sky-500/20` et logo en dégradé `from-sky-400 to-blue-600` avec `shadow-sky-500/40` : variantes d'opacité / d'ombre / de dégradé sans token (relevé par 02-08 en comptant les `sky-500` restants) | reporté | pas de token (même règle que `Button.tsx:22`) |
| src/components/PremiumModal.tsx:18 | i18n | `aria-label="Close"` en dur → `aria-label={t('modal.close')}` (`useLanguage` déjà présent) | corrigé | 6d7791d |

`AuthModal.tsx` : aucune chaîne visible en dur ni token byte-identique restant (tout passe déjà par `t()` et les maîtres `Modal`/`Header`/`Input`/`Button`). L'encadré d'erreur `bg-red-500/20 border-red-500/30 text-red-200` n'a pas de token (laissé tel quel).

### Stats pays (REVIEW-05)

**Mesuré le 2026-10-15** sur les spots réels : 96 spots approuvés en base (`GET /rest/v1/spots?select=lat,lng&is_approved=eq.true`, clé anon) + 10 spots statiques de `src/data/spots.ts` = **106 spots**. Bounding-box actuelles : **29/106 faux**, dont 14 en repli `'XX'` (faux drapeau). `@rapideditor/country-coder` : **106/106 rattachés, 0 `null`**, 18 pays (FR 51, CH 14, ES 8, IT 7, NL 4, BE 3, JP 3, NZ 2, TW 2, PL 2, PT 2, SI 2, MU 1, CA 1, NO 1, US 1, MY 1, GB 1).

| fichier:ligne | catégorie | constat | statut | commit/raison |
|---------------|-----------|---------|--------|---------------|
| package.json (dependencies) ; package-lock.json | qualité | **installation** `npm install --save-exact @rapideditor/country-coder@5.6.1` (seule installation npm de la phase, paquet approuvé par l'audit de légitimité de RESEARCH : dépôt rapideditor/country-coder, ISC). `package.json` : +1 ligne `"@rapideditor/country-coder": "5.6.1"` (sans `^`). Lockfile : **44 lignes ajoutées, 0 retirée**, 5 entrées nouvelles (`@rapideditor/country-coder@5.6.1`, `which-polygon@2.2.1`, `rbush@2.0.2`, `lineclip@1.1.5`, `rbush/node_modules/quickselect@1.1.1`), aucune version existante modifiée. Aucun script `preinstall`/`install`/`postinstall` dans les paquets ajoutés (grep vide) ; `slopcheck` non lancé (Piège 6) | corrigé | 8d23a87 |
| src/utils/countryFromCoords.ts:1-24 | bug | `COUNTRY_BOUNDS` : 14 bounding-box rectangulaires (CH, FR, ES, PT, IT, DE, NL, BE, GB, GR, HR, US, AU, BR) → **29/106 spots réels faux** (pays erroné ou repli) ; tout pays hors liste (Norvège, Pologne, Japon, Nouvelle-Zélande, Taïwan, Slovénie, Maurice, Canada, Malaisie…) tombe dans « Other » → remplacées par le point-dans-polygone local de country-coder (frontières maritimes généralisées : spots côtiers et sur ponton inclus), sans appel réseau (D-05) : **0/106 faux** | corrigé | 459f1f7 |
| src/utils/countryFromCoords.ts:37 | bug | repli `{ code: 'XX', name: 'Other' }` : `countryCodeToFlag('XX')` produit deux lettres régionales qui ne forment aucun drapeau (glyphe cassé, todo `country-list-incomplete-other-emoji`) → repli supprimé ; un spot sans pays vaut `null` et s'affiche « Autre » / « Other » sans drapeau (D-07) | corrigé | 459f1f7 |
| src/utils/countryFromCoords.ts:12-20 | perf | rattachement chargé à la demande (D-06) : `loadCountryLookup()` fait `await import('@rapideditor/country-coder')` ; aucun import statique de valeur du paquet dans `src/` (le fichier est atteignable depuis le bundle initial par `Profile` → `CommunityStatsScreen`). Build de vérification (outDir temporaire) : nouveau chunk **`country-coder-*.js` 620,77 kB / 226,51 kB gzip** ; `index-*.js` **662,39 / 197,66 kB (B1) → 662,86 / 197,90 kB** (+0,47 kB brut : le loader et `countryName`) ; `which-polygon`, `rbush`, données de frontières/noms (`Liechtenstein`, `Guadeloupe`, `emojiFlag`) absents d'`index` ; la seule occurrence de `iso1A2Code` dans `index` est l'appel `n.iso1A2Code([s,t])` du loader (accès de propriété sur l'espace de noms importé dynamiquement), pas du code du paquet. Avertissement Vite « chunk > 500 kB » supplémentaire attendu, `chunkSizeWarningLimit` non modifié | corrigé | 459f1f7 |
| src/components/CommunityStatsScreen.tsx:36-56 | perf | **M4 (lecture du code) : 3 requêtes REST → 1.** Avant : `HEAD spots count is_approved=true`, `HEAD profiles count`, `GET spots select=lat,lng is_approved=true` à chaque ouverture, alors que les spots sont déjà en mémoire. Après : spots tirés de `useSpots()` (statiques + base, `filter(s => s.is_approved)`), seule reste `HEAD profiles count`, lancée en parallèle (`Promise.all`) avec le chargement du lookup. `totalSpots` = nombre de spots approuvés en mémoire (même ensemble qu'avant : statiques + approuvés en base) | corrigé | 459f1f7 |
| src/components/CommunityStatsScreen.tsx:27-80 | bug | effet d'ouverture sans garde `cancelled` (une réponse arrivée après fermeture écrivait l'état, T-02-20) et sans gestion d'échec → garde `cancelled` avant chaque `set*` + cleanup ; échec du lookup ou de la requête → `console.error`, spinner arrêté, KPI affichés, liste vide. L'effet attend `spotsLoading === false` : `SpotsContext.fetchSpots` remet bien `loading` à `false` dans son `finally` (relu à l'exécution), donc pas de spinner infini hors ligne | corrigé | 459f1f7 |
| src/components/CommunityStatsScreen.tsx:134-146 | i18n | noms de pays codés en dur en anglais (`name: 'Switzerland'`…) quelle que soit la langue → `countryName(code, language, nameEn)` via `Intl.DisplayNames([language], { type: 'region' })` (garde `typeof === 'function'` + `try/catch`, repli `nameEn` de country-coder puis code : vieilles WebView Android, Piège 4) ; calcul au rendu (`useMemo([countryCounts, language, lookup, t])`) donc un changement de langue retraduit sans refetch ; tri : nombre décroissant puis nom (`localeCompare`), seau `null` « Autre » / « Other » (`t('community_stats.unknown_country')`) toujours en dernier, sans drapeau ; clé React `code ?? 'unknown'` (D-07) | corrigé | 459f1f7 |
| src/components/CommunityStatsScreen.tsx:31 | qualité | directive `eslint-disable-next-line react-hooks/set-state-in-effect` devenue inutile (signalée « Unused eslint-disable directive » une fois l'effet réécrit) → directive retirée, commentaire de justification gardé ; `npm run lint` reste à 0 erreur / 0 warning | corrigé | 459f1f7 |
| src/components/CommunityStatsScreen.tsx:91-99 | DS | en-tête custom avec flèche retour à gauche (`ArrowLeft`) au lieu de `src/ui/Header` | reporté | aucune forme `Header` avec retour (le maître n'a que titre + bouton fermer) ; commentaire d'exception ajouté dans le code |

**Points de test** (`iso1A2Code([lng, lat])`, ordre inversé vérifié, Piège 2) : 17/17 conformes, script `node --input-type=module -e …` → `OK`. Norvège (59.874, 10.859) NO ; Pologne (53.472, 14.484) PL et (52.304, 20.997) PL ; Maroc (31.51, -9.77) MA ; Colombie (10.42, -75.55) CO ; Mozambique (-23.85, 35.55) MZ ; Tanzanie (-6.27, 39.54) TZ ; Coppet (46.317, 6.194) CH ; Talloires (45.840, 6.210) FR ; rive française du Léman (46.341, 6.390) FR ; Tui (42.040, -8.645) ES ; Algés (38.695, -9.227) PT ; l'Estartit (41.722, 2.938) ES ; Langkawi (6.271, 99.731) MY ; Okinawa (26.452, 127.802) JP ; Guadeloupe (16.25, -61.267) FR (niveau pays souverain par défaut) ; pleine mer (45, -30) `null`.

**Spots réels** : 106/106 rattachés, 0 non rattaché (identique au relevé de RESEARCH, la base n'a pas grandi depuis).

## Zone 5 — Admin

Fichier relu en entier : `src/components/AdminDashboard.tsx` (525 lignes). Les numéros de ligne renvoient au fichier **avant** correctif (HEAD `1c448ad`). Aucun `alert()` ni `confirm()` (la confirmation de suppression passe déjà par le `Modal` de l'app, D-05). Gardes d'accès inchangées : l'ouverture du tableau de bord reste décidée par `isAdmin` côté `Profile`, et la RLS (`admin_permissions.sql`) reste l'autorité.

| fichier:ligne | catégorie | constat | statut | commit/raison |
|---------------|-----------|---------|--------|---------------|
| src/components/AdminDashboard.tsx:256 | bug | la liste de types de l'édition admin n'avait pas **`Beachstart`** (présent dans `SpotDetail.tsx:554` et `AddSpotForm.tsx:207`) : un admin ne pouvait ni ajouter ni retirer ce type → `(['Dockstart', 'Rockstart', 'Dropstart', 'Deadstart', 'Rampstart', 'Beachstart'] as StartType[])`, même ordre que SpotDetail. remplacée ensuite par `START_TYPES` (ligne suivante) | corrigé | 6889e71 |
| src/components/AdminDashboard.tsx:256-271 | qualité | le paramètre de `.map(t => …)` **masquait** la fonction de traduction `t` dans tout le bloc → renommé `tp` ; casts `t as StartType` ×2 et variable `sType` supprimés (liste typée `StartType[]`) | corrigé | 6889e71 |
| src/components/AdminDashboard.tsx:256 | qualité | liste inline des 6 types (doublon d'`AddSpotForm` / `SpotDetail`) → `START_TYPES.map(tp => …)`, import `StartType` devenu inutile retiré (02-08) | corrigé | 0c9685b |
| src/components/AdminDashboard.tsx:24,126-127 | bug | « flash » de la photo précédente à l'ouverture de l'aperçu (CONCERNS.md 2026-03) : `grep -n "setPreviewSpot(spot"` → **une seule** ouverture (l.126), qui appelle `setCurrentPhotoIndex(0)` dans le même handler (l.127). React 19 (`^19.2.0`) batche les deux mises à jour : aucun rendu intermédiaire avec l'ancien index. Les 5 autres `setPreviewSpot` passent `null` (fermeture). Aucun changement de code | constaté corrigé | batching automatique React 18+ (projet en React 19.2), ouverture unique l.126-127 |
| src/components/AdminDashboard.tsx:32-35 | code mort | 3 lignes de commentaires d'hésitation (« Sort all spots by date created or just name? … ») et alias `const allSpots = spots;` → supprimés, usages (l.104, 190, 197) remplacés par `spots` | corrigé | 6889e71 |
| src/components/AdminDashboard.tsx:202 | i18n | badge `Pending` en dur dans la liste « Tous » → `{t('admin.tab_pending')}` (fr « En attente ») | corrigé | 6889e71 |
| src/components/AdminDashboard.tsx:369,373,413 | i18n | titre `Photos ({n})`, alt `${name} - Photo ${i + 1}` et alt `Thumb ${idx + 1}` en dur → `t('admin.photos').replace('{count}', …)`, `${name} - ${t('photo.alt').replace('{index}', …)}`, `t('photo.thumb_alt').replace('{index}', …)` | corrigé | 6889e71 |
| src/components/AdminDashboard.tsx:79-80 | i18n | `aria-label="Close"` en dur sur la fermeture du tableau de bord → `aria-label={t('modal.close')}` | corrigé | 6889e71 |
| src/components/AdminDashboard.tsx:240,356 | i18n | boutons de fermeture de l'édition et de l'aperçu (icône `X` seule) **sans** `aria-label` → `aria-label={t('modal.close')}` | corrigé | 6889e71 |
| src/components/AdminDashboard.tsx:210-221 | i18n | boutons icône édition / suppression de la liste « Tous » sans `aria-label` → `aria-label={t('spot.edit')}` et `aria-label={t('admin.delete')}` | corrigé | 6889e71 |
| src/components/AdminDashboard.tsx:380-395 | i18n | flèches précédente / suivante de la galerie (icônes seules) sans `aria-label` → `aria-label={t('photo.previous')}` / `aria-label={t('photo.next')}` (clés ajoutées par 02-08, ligne i18n ci-dessous) | corrigé | 6889e71 |
| src/translations/{fr,en}.json (`photo.previous`, `photo.next`) | i18n | clés utilisées par les flèches de la galerie admin mais absentes des dictionnaires (`t()` renvoyait la clé comme `aria-label`) → ajoutées dans le namespace `photo.*` : fr « Photo précédente » / « Photo suivante », en « Previous photo » / « Next photo » ; `02-i18n-check.py final` vert (168 clés fr = en) (02-08) | corrigé | 0c9685b |
| src/components/AdminDashboard.tsx:210-221 | DS | boutons icône édition / suppression bruts (`p-2 rounded-lg`) : aucune variante `Button` ne reproduit ce rendu (danger = `rounded-xl` + fond plein, ghost = surface sombre) → gardés avec un commentaire d'exception | reporté | migration non identique (Piège 7) |
| src/components/AdminDashboard.tsx:218 ; 177 | DS | `text-rose-500` (bouton suppression liste « Tous ») et `!text-rose-500` (bouton suppression de la carte en attente) → `text-accent` / `!text-accent` (`bg-rose-50`, `hover:bg-rose-100` restent : pas de token) | corrigé | 6889e71 |
| src/components/AdminDashboard.tsx:410 ; 268 ; 291 | DS | `border-sky-500` des états sélectionnés (vignette active, type et difficulté choisis dans l'édition) → `border-primary` (rôle d'état actif ; `bg-sky-50`, `text-sky-600` restent littéraux) | corrigé | 6889e71 |
| src/components/AdminDashboard.tsx:62,70,90,95,97,101,105,111,132,134,138,142,147,200,212,239,351,423-428,437,497-498 | DS | substitutions de tokens byte-identiques (table `src/index.css:13-21`) : `bg-slate-50` → `bg-background`, `bg-slate-900` → `bg-secondary`, `text-slate-800` → `text-text`, `text-slate-500` → `text-muted`, `bg-rose-500` (pastille « en attente ») → `bg-accent`, `bg-sky-500` (soulignement d'onglet actif) → `bg-primary`, `text-sky-500` (icône `Eye`) → `text-primary`. Couleurs de type (`bg-sky-100 text-sky-700` = Dockstart) non touchées | corrigé | 6889e71 |
| src/components/AdminDashboard.tsx:155,177,463 | DS | « Approuver » rendu avec `variant="danger"` détourné en vert par `!bg-emerald-500 hover:!bg-emerald-600` (surcharge `!important`) | reporté | aucune variante « success » dans `Button` ; en créer une = nouveau maître / extension du DS, exclu en Phase 2 (D-08) |
| src/components/AdminDashboard.tsx:287-293,352,425 | i18n | libellés de difficulté `Easy` / `Medium` / `Hard` / `Extreme` affichés tels quels (valeur stockée en base), non traduits — même constat dans `AddSpotForm` et `SpotDetail` | reporté | décision produit : traduire l'affichage sans toucher la valeur stockée, à trancher pour les 3 écrans ensemble |
| src/components/AdminDashboard.tsx:464-466 | qualité | « Approuver » dans l'aperçu : `approveSpot(...).catch(Toast)` puis `setPreviewSpot(null)` sans attendre la promesse. Comportement voulu (optimiste : l'aperçu se ferme tout de suite, Toast traduit en cas d'échec). Constat sans action | reporté | comportement voulu (mise à jour optimiste), aucun changement prévu |

## Zone 6 — Contexts / données / App

Fichiers relus : `src/context/{Spots,Favorites,Profile,Auth,Language}Context.tsx` (hooks `use*.ts` relus, non modifiés), `src/App.tsx`, `src/components/NavBar.tsx`, `src/components/ErrorBoundary.tsx`, `src/ui/Header.tsx` et `src/ui/Modal.tsx` (libellé i18n seulement), `src/lib/supabase.ts`, `src/utils/{distance,offline}.ts`, `src/data/spots.ts` (relecture seule). Les numéros de ligne renvoient au fichier **après** correction (sauf mention « avant »).

### Contexts — Spots / Favorites

| fichier:ligne | catégorie | constat | statut | commit/raison |
|---------------|-----------|---------|--------|---------------|
| src/context/SpotsContext.tsx:39,128-136 | perf | `watchPosition({ enableHighAccuracy: true })` rappelle en continu même immobile ; `setUserLocation([lat, lng])` créait un nouveau tableau à chaque fix, donc un nouveau `nearbySpots` et un re-rendu de toute l'app (C1 avant : 2 commits par fix identique) → constante `MIN_MOVE_KM = 0.01` (10 m) et forme fonctionnelle `setUserLocation(prev => prev && getDistance(prev…) < MIN_MOVE_KM ? prev : [lat, lng])` : un fix immobile garde la même référence, `setLocationStatus('granted')` (même valeur) est ignoré par React. Le seuil est mesuré depuis la **dernière position retenue** : une dérive lente finit toujours par mettre la position à jour | corrigé | 571cb3e — après : C1n 3 → 0, C2n 1 → 0 commit (§ Mesures, 02-08) |
| src/context/SpotsContext.tsx:122-125 | bug | toute erreur reçue par le rappel de `watchPosition` est traitée comme terminale (`setLocationStatus('unavailable')`) alors que la surveillance continue : une erreur passagère fait basculer le statut à `'unavailable'` puis `'granted'` au fix suivant (2 commits de toute l'app, encart « localisation indisponible » possible un instant). Mis en évidence par 02-08 : `Emulation.setGeolocationOverride` émet `POSITION_UNAVAILABLE` avant chaque position (§ Mesures, C1). Sur device, le plugin natif peut remonter des erreurs passagères (`kCLErrorLocationUnknown` sur iOS) | reporté | à vérifier sur device avant de changer la logique d'état (Phase 3, baseline FLUID-01) ; le correctif touche l'écran « localisation indisponible » et demande une recette |
| src/context/SpotsContext.tsx:357-373 | perf | `value` du Provider construite inline à chaque rendu et fonctions CRUD recréées : tout rendu du Provider re-rendait les 7 consommateurs de `useSpots()` → `addSpot`/`approveSpot`/`deleteSpot`/`updateSpot` en `useCallback(…, [])` (ils n'utilisent que `setSpots` et `supabase`), `value` en `useMemo` sur ses 10 champs, commentaire de justification | corrigé | 571cb3e — après : C1n 3 → 0, C2n 1 → 0 commit (§ Mesures, 02-08) |
| src/context/SpotsContext.tsx:8-9 (avant) | code mort | commentaire « … (which I did in step 1384) », trace d'une session d'IA sans valeur → supprimé | corrigé | 571cb3e |
| src/context/SpotsContext.tsx:43-54 | qualité | parsing du type (chaîne JSON / tableau) dupliqué entre `fetchSpots` (l.164-181 avant) et `addSpot` (l.260-266 avant), avec deux variantes → fonction locale non exportée `parseSpotType(raw: DbSpotRow['type']): StartType[]`, comportement de `fetchSpots` repris à l'identique (défaut `['Dockstart']`, tableau brut, chaîne JSON tableau, sinon `[raw]`). Pour `addSpot`, la ligne relue est toujours écrite par `JSON.stringify(type)` (tableau) : résultat identique. Format de stockage inchangé, `fetchSpots` / cache `updock_spots_cache` / initialiseur de `spots` intacts (D-04) | corrigé | 571cb3e |
| src/context/SpotsContext.tsx:219 | qualité | implémentation `addSpot(newSpotData: Omit<Spot, 'id'>, …)` ≠ type déclaré `Omit<Spot, 'id' \| 'user_id'>` → signature alignée ; l'unique appelant `AddSpotForm.tsx:116` compile sans modification (`npx tsc -p tsconfig.app.json` vert) | corrigé | 571cb3e |
| src/context/SpotsContext.tsx:222 | perf | `supabase.auth.getUser()` = un aller-retour réseau à chaque ajout de spot, alors que la session locale suffirait | reporté | garde de sécurité : `getUser()` valide le JWT côté serveur avant l'upload des photos ; gain marginal (action rare) |
| src/context/SpotsContext.tsx:313-321 | qualité | suppression manuelle des favoris avant le spot (contrainte de clé étrangère) | reporté | un `ON DELETE CASCADE` serait du DDL sur la base de prod (hors périmètre, touche la base) |
| src/context/SpotsContext.tsx:307 | qualité | spots statiques reconnus par préfixe d'id `fr-` / `ch-` / `es-` | reporté | cohérent avec les 10 ids de `src/data/spots.ts` ; à revoir seulement si de nouveaux spots statiques sont ajoutés |
| src/context/SpotsContext.tsx (structure) | perf | `userLocation` fait partie de la `value` consommée par `AppContent`, `Map`, `AdminDashboard`… : un **vrai** déplacement (> 10 m) re-rend encore l'app (limite connue de la dédup, `Map.tsx` compris) ; découper le contexte en « données » / « localisation » l'éviterait | reporté | changement structurel : mesuré par 02-08 (C3n 1 commit avant comme après, ~6 ms), gain trop faible pour un découpage de contexte en Phase 2 ; à reconsidérer en Phase 3 si la baseline device le justifie |
| src/context/FavoritesContext.tsx:40-47 | bug | **D-03** : au logout, `setFavorites([])` sans vider `updock_favorites_cache` (l'effet d'écriture ne persiste que si la liste est non vide) : sur un appareil partagé, les favoris du compte précédent restaient dans le `localStorage` → `localStorage.removeItem('updock_favorites_cache')` dans la branche `!user` (T-02-21). Note : cette branche passe aussi au lancement, avant la restauration de session ; l'état était déjà remis à `[]` à cet instant (écran de chargement auth affiché), seul le cache disque change, réécrit dès le fetch des favoris | corrigé | 571cb3e |
| src/context/FavoritesContext.tsx:80-136 | perf | `toggleFavorite` lisait `spots.find(...)` (dépendance à toute la liste), `isFavorite` et `value` recréés à chaque rendu : chaque mise à jour de `spots` re-rendait `AppContent`, `Profile` et `SpotDetail` via `useFavorites()` → `spotsRef.current.find(...)`, `useCallback(toggleFavorite, [user, favorites])`, `useCallback(isFavorite, [favorites])`, `value` en `useMemo`. Revert optimiste et rethrow conservés (aucun Toast dans un contexte) | corrigé | 571cb3e — après : C1n 3 → 0, C2n 1 → 0 commit (§ Mesures, 02-08) |
| src/context/FavoritesContext.tsx:15-25 | bug | `JSON.parse` du cache `updock_favorites_cache` sans `try/catch` dans l'initialiseur d'état : un cache corrompu faisait planter le Provider racine, donc toute l'app au démarrage (le cache des spots, lui, est protégé) → même garde que `SpotsContext` (log + `[]`) | corrigé | ebdf5a8 |
| src/context/FavoritesContext.tsx:15-25,73-77 | qualité | le cache `updock_favorites_cache` ne sert en pratique qu'au tout premier rendu, masqué par l'écran de chargement auth : la branche `!user` le remet à `[]` avant la restauration de session ; de plus l'effet d'écriture ne le met pas à jour quand le dernier favori est retiré | reporté | décision produit : le retirer, ou en faire un vrai cache hors ligne (lecture après restauration de session) ; sans effet visible aujourd'hui |

### Contexts — Profile / Auth / Language

| fichier:ligne | catégorie | constat | statut | commit/raison |
|---------------|-----------|---------|--------|---------------|
| src/context/ProfileContext.tsx:36-61 | bug | **IN-04** (repris de 01-REVIEW) : l'effet `[user]` lançait `fetchProfile` sans garde d'annulation ; une réponse tardive (logout ou changement de compte pendant la requête) écrivait le profil de l'utilisateur précédent → `let cancelled = false`, vérifié après l'`await` avant `setProfile` / `setIsLoading`, cleanup `return () => { cancelled = true; }` (T-02-23). Reset au logout et son `eslint-disable` commenté conservés | corrigé | 6d4b308 |
| src/context/ProfileContext.tsx:29-32 | bug | conséquence de la garde : un fetch annulé par le logout ne remettait plus `isLoading` à `false` → `setIsLoading(false)` ajouté au reset de la branche `!user` | corrigé | 6d4b308 |
| src/context/ProfileContext.tsx:64,80,113-116 | perf | `updateDisplayName` / `uploadAvatar` recréés et `value` inline à chaque rendu → `useCallback(…, [user])` et `value` en `useMemo` | corrigé | 6d4b308 — C4 12 → 10 commits avec le rendu unique de 02-04 (§ Mesures) |
| src/context/ProfileContext.tsx:13,20 | code mort | `isLoading` est exposé par le contexte mais **aucun** consommateur ne le lit (`Profile.tsx` ne prend que `profile`, `updateDisplayName`, `uploadAvatar`) | reporté | type public `ProfileContextType` figé pendant la vague parallèle (02-03 à 02-07) ; à retirer avec un audit des consommateurs |
| src/context/AuthContext.tsx:13-19,32,39 | perf | **M6** (relevé 02-01) : `getSession()` puis l'événement `INITIAL_SESSION` (et chaque `TOKEN_REFRESHED`) livrent des objets `user` distincts pour le même compte (auth-js refait `JSON.parse` du stockage), ce qui relançait les effets `[user]` de Favorites et Profile → `setUser(prev => stableUser(prev, next))` aux deux endroits : référence conservée seulement si `id` **et** `email` sont identiques (seuls champs lus par l'app : `Profile.tsx:145,191,196`, `SpotDetail.tsx:283`), `session` toujours mise à jour (T-02-22). Avant / après en requêtes (M6, lecture du code) : lancement connecté **3 à 5** requêtes REST (`spots` ×1, `favorites` ×1-2, `profiles` ×1-2) → **3** (`spots` ×1, `favorites` ×1, `profiles` ×1) ; un rafraîchissement de jeton ne relance plus non plus ces 2 requêtes | corrigé | 6d4b308 — à confirmer sur device connecté (recette 02-09) |
| src/context/AuthContext.tsx:46,58 | perf | `signOut` et `value` recréés à chaque rendu → `useCallback(…, [])` et `value` en `useMemo([user, session, loading, signOut])` | corrigé | 6d4b308 |
| src/context/LanguageContext.tsx:31-36 | perf | `t` recréé à chaque rendu alors qu'il est consommé par presque tous les composants (et sert de dépendance d'effets / callbacks) → `t` en `useCallback(…, [language])`, repli `\|\| key` inchangé (invariant), `value` en `useMemo([language, t])` (`setLanguage` est un setter stable) | corrigé | 6d4b308 |
| src/context/LanguageContext.tsx:18-23 | bug | `(saved as Language) \|\| 'fr'` acceptait n'importe quelle chaîne stockée : une valeur inconnue dans `updock_language` donnait `dictionaries[language] === undefined` et `t()` levait dans toute l'app → seules `fr` et `en` sont acceptées, sinon `fr` (défaut inchangé) | corrigé | 6d4b308 |
| src/context/use*.ts | qualité | 5 hooks (`createContext` + garde « must be used within ») relus : propres, non modifiés (types publics consommés par les autres plans) | constaté corrigé | rien à corriger : convention 1.2.0 déjà en place |

### App / NavBar / ErrorBoundary / maîtres Header, Modal et Input

| fichier:ligne | catégorie | constat | statut | commit/raison |
|---------------|-----------|---------|--------|---------------|
| src/App.tsx:1,66,73 | qualité | `import { useEffect as useLayoutEffect }` : alias trompeur (les deux effets sont de simples `useEffect`) → import sous son vrai nom, 2 appels renommés ; comportement identique | corrigé | 27bf94b |
| src/App.tsx:214 | bug | onglet Favoris : `{spot.type}` rendait le tableau sans séparateur (« DockstartRockstart ») → `{spot.type.join(' • ')}`, comme `SearchModal` | corrigé | 27bf94b |
| src/App.tsx:39,119,170,202 | DS | spinners `border-sky-500` (l.39 skeleton carte, l.119 chargement auth), bouton réessayer `bg-sky-500`, lien « Explorer la carte » `text-sky-500` → `border-primary` / `bg-primary` / `text-primary` (rôles d'accent, substitution byte-identique) | corrigé | 27bf94b |
| src/App.tsx:125,197,212,214,221,227 | DS | littéraux qui ont un token byte-identique : `bg-slate-50` (fond de page) → `bg-background`, `text-slate-800` (titres) → `text-text`, `text-slate-500` (chip de type) → `text-muted`, `text-rose-500` / `fill-rose-500` (cœur « retirer des favoris ») → `text-accent` / `fill-accent`. Restent littéraux faute de token : `text-slate-900`, `text-slate-600`, `bg-slate-100`, `hover:!bg-rose-50`, dégradé `from-slate-900 to-slate-700` | corrigé | 27bf94b |
| src/App.tsx:146-151 | code mort | sidebar desktop : `<button>` de version sans `onClick` (focusable et avec effet de survol, mais sans action) → `<p>` avec les mêmes classes moins `hover:bg-slate-50` et `transition-colors` (visible sur desktop seulement) | corrigé | 27bf94b |
| src/App.tsx:206-209 | DS | carte favori custom ≈ `<Card variant="light" interactive>` mais `p-5` et ombre `shadow-sm` → `hover:shadow-md` différents → gardée custom avec un commentaire d'exception | reporté | migration non identique (Piège 7) |
| src/App.tsx:50 | perf | `favoritesSpots = spots.filter(s => favorites.includes(s.id))` recalculé à chaque rendu d'`AppContent` | reporté | coût négligeable (≈ 110 spots × quelques favoris) ; les rendus d'`AppContent` sont déjà réduits à la source (values mémoïsées, dédup GPS) |
| src/components/NavBar.tsx:72 | i18n | bouton desktop « Add Spot » codé en dur → `{t('nav.add_spot')}` (`t` déjà disponible via `useLanguage`) ; `memo(NavBar)`, dégradés et commentaires d'exception DS (l.14-17, 81-85) conservés (D-09) | corrigé | 27bf94b |
| src/components/NavBar.tsx:26,37,48,56 | DS | onglets desktop inactifs `text-slate-500 hover:bg-slate-50 hover:text-slate-900` : `text-muted` / `hover:bg-background` seraient byte-identiques | reporté | rôles d'état d'onglet, pas de texte courant ni de surface ; l'état desktop (actif `sky-50`/`sky-600`) est volontairement littéral (commentaire l.81-85, D-09) |
| src/components/ErrorBoundary.tsx:13,40-47 | i18n | repli générique non traduit (« Something went wrong. » / « Retry », `bg-sky-500`) **inatteignable** : l'unique appelant (`App.tsx:163`) passe toujours un `fallback` traduit, et le composant de classe n'a pas accès à `useLanguage` → `fallback` rendu obligatoire dans `ErrorBoundaryProps`, branche générique supprimée (`npx tsc` confirme que l'appelant fournit la prop) | corrigé | 27bf94b |
| src/ui/Header.tsx:23,40 ; src/ui/Modal.tsx:32,111 | i18n | `aria-label="Close"` en dur dans les deux maîtres (VoiceOver lisait « Close » même en français) → `aria-label={t('modal.close')}` via `useLanguage` (clé conservée par 02-02), hook appelé avant tout retour anticipé ; aucune autre ligne modifiée (D-08) | corrigé | 27bf94b |
| src/ui/Input.tsx:49 | DS | état focus du maître `Input` (surface light) en `focus:border-sky-500` : seul `sky-500` de rôle d'accent restant hors exceptions, alors que les zones 2 et 3 ont migré le même rôle (`focus:border-primary`) → `focus:border-primary` (byte-identique, `--color-primary: var(--color-sky-500)`) ; `bg-slate-50` (fond de champ, pas fond de page) et `border-slate-100` restent littéraux (02-08) | corrigé | 35558cc |

### Données / lib / utils (relecture seule)

| fichier:ligne | catégorie | constat | statut | commit/raison |
|---------------|-----------|---------|--------|---------------|
| src/lib/supabase.ts | qualité | client unique, échec explicite si `VITE_SUPABASE_URL` / `VITE_SUPABASE_KEY` manquent : relu, aucun constat | constaté corrigé | relu, aucun constat |
| src/utils/distance.ts | qualité | Haversine (km) et `formatDistance` (mètres < 1 km, sinon 0,1 km) : relu, aucun constat ; sert de référence au seuil `MIN_MOVE_KM` | constaté corrigé | relu, aucun constat |
| src/utils/offline.ts:5-33 | perf | `cacheSpotImages` écrit les images des favoris dans la Cache API (`updock-images-v1`, un `fetch` CORS par image) mais **rien ne relit ce cache** : aucun service worker, aucun `caches.match` ailleurs ; l'affichage passe par `<img src>` et le cache HTTP. Coût réseau sans bénéfice hors ligne | reporté | décision produit : retirer la fonctionnalité « cache offline des images » (validée en v1.1.x) ou la brancher (service worker / lecture du cache) |
| src/data/spots.ts:11,52 ; src/context/SpotsContext.tsx:198,261,277 | code mort | champ `height` (« For Dropstart ») encore typé, lu depuis la base et réécrit, alors que le champ a été retiré du formulaire (v1.1.3) et qu'aucun écran ne l'affiche | reporté | colonne en base lue par les versions installées : à traiter avec le refactor du type de spot (report v1.1.3) |
| src/data/spots.ts | qualité | 10 spots statiques (ids `fr-` / `ch-` / `es-`, cohérents avec la détection de `deleteSpot`), `description_fr` lu par `SpotDetail` : relu, pas d'autre constat | constaté corrigé | relu, aucun constat |
| src/data/spots.ts:3-4 | qualité | la liste des 6 types de spot existait en 3 copies inline (`AddSpotForm`, `SpotDetail`, `AdminDashboard`, dont une sans `Beachstart` avant 02-05) → constante exportée `START_TYPES: StartType[]` sous le type `StartType`, même ordre d'affichage (D-08 : constante, pas de composant) (02-08) | corrigé | 0c9685b |

## Reports

Reports hors zones (avis npm, dépendances, configuration de build), consolidés en fin de phase.

| fichier:ligne | catégorie | constat | statut | commit/raison |
|---------------|-----------|---------|--------|---------------|
| package.json (`@capacitor/ios`, `@capacitor/android`) | bug | avis npm **GHSA-rvm3-566m-v7fv** (critique) sur `@capacitor/ios` et `@capacitor/android` `>=8.0.0 <=8.3.4` (`npm audit`, 2026-10-15) | reporté | → Phase 3, avant REL-01 : montée de version interdite en Phase 2 (décision orchestrateur n°8) ; à traiter avant la release, avec recette iOS + Android |
| package-lock.json (transitifs) | bug | avis transitifs `ws`, `nanoid`, `source-map-js`, `protocol-buffers-schema` (et, côté outillage dev/CLI : `tar`, `handlebars`, `@xmldom/xmldom`, `vite` ≤ 7.3.4, `rollup`, `sharp`…, voir `npm audit`) | reporté | montées de version (directes ou transitives), interdites en Phase 2 ; à trier avec l'avis Capacitor en Phase 3 |
| src/config/mapbox.ts:2 | qualité | token Mapbox public (`pk.`) codé en dur alors que `VITE_MAPBOX_TOKEN` (déclaré dans `.env`, `.env.example`, `README.md:36`) n'est jamais lu | reporté | touche la CI Xcode Cloud et les builds (variable à fournir partout avant de lire `import.meta.env`) |
| .env | qualité | fichier `.env` suivi par git alors qu'il est listé dans `.gitignore:30` (ajouté avant la règle). Il ne contient que des clés client publiques par conception (`VITE_SUPABASE_URL`, `VITE_SUPABASE_KEY` anon, `VITE_MAPBOX_TOKEN` `pk.`), déjà embarquées dans le bundle | reporté | le dé-suivre (`git rm --cached .env`) change la façon dont la CI / les builds obtiennent la config ; à trancher avec le report du token Mapbox |

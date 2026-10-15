# Phase 2: Review complète du code - Context

**Gathered:** 2026-10-15
**Status:** Ready for planning

<domain>
## Phase Boundary

Relire et nettoyer, zone par zone, tout le code restant après le retrait des Sessions/push (Phase 1) : carte, ajout de spot, fiches/avis, profil/auth, admin, contexts/données. Livrables : un relevé de review où chaque constat porte un statut (corrigé / reporté avec raison), `npm run lint` vert et knip sans nouveau constat, un design system appliqué de façon cohérente, les re-renders et requêtes Supabase superflus éliminés (avant/après consigné), et les stats communauté rattachant chaque spot à son vrai pays (REVIEW-01..05).

**Sans changement de comportement pour l'utilisateur**, à deux exceptions près, actées ici : la correction des stats pays (REVIEW-05) et les petits bugs locaux corrigés selon D-03.

Hors périmètre : toute nouvelle feature, la fluidité de la carte au démarrage (Phase 3), le refactor du type de spot en JSON string, la suppression des tables sessions/push.

</domain>

<decisions>
## Implementation Decisions

### Organisation de la review
- **D-01:** Un plan par zone (ou par groupe de petites zones), chacun relit **puis corrige dans la foulée** — pas une passe de review globale suivie d'une passe de correction. Les zones : carte (`Map.tsx`, `FiltersModal`, `SearchModal`, `NearbySpotsList`, `config/mapbox.ts`), ajout de spot (`AddSpotForm`, `AddSpotInfoModal`), fiches/avis (`SpotDetail`, `ReviewForm`, `ReviewList`), profil/auth (`Profile`, `AuthModal`, `WelcomeScreen`, `PremiumModal`, `CommunityStatsScreen`), admin (`AdminDashboard`), contexts/données (`src/context/*`, `src/lib`, `src/utils`, `src/data`, `App.tsx`, `NavBar`, `ErrorBoundary`).
- **D-02:** Un **relevé unique** `02-REVIEW-LOG.md` dans le dossier de phase, une section par zone ; chaque constat = fichier:ligne, catégorie (code mort / DS / perf / bug / qualité), statut `corrigé` (avec commit) ou `reporté` (avec raison). C'est le livrable de REVIEW-01.

### Ligne rouge « sans changement de comportement »
- **D-03:** Les **petits bugs connus croisés pendant la review sont corrigés dans cette phase** s'ils sont locaux et sans risque — notamment : fuite mémoire `URL.createObjectURL` des aperçus photo (`AddSpotForm`), mauvaise photo affichée une fraction de seconde à l'ouverture de l'aperçu admin (`currentPhotoIndex`, `AdminDashboard`), derniers `alert()` natifs (remplacés par le pattern Toast `@capacitor/toast` + `t()` déjà établi en 1.2.0). Tout ce qui demande une vraie décision produit ou touche la base est **reporté** avec sa raison dans le relevé.
- **D-04:** La Phase 2 **ne touche pas** aux réglages globe / terrain 3D (`mapbox-dem`, exaggeration) ni à la stratégie de chargement initial des spots : la Phase 3 doit mesurer une baseline non polluée. Dans `Map.tsx`, la review se limite au code mort, au DS et aux re-renders évidents ; tout constat de perf au démarrage est consigné « reporté → Phase 3 ».

### Stats pays (REVIEW-05)
- **D-05:** Rattachement par **point-dans-polygone en local sur des frontières réelles simplifiées** (GeoJSON des pays du monde), en remplacement des 14 bounding-box de `src/utils/countryFromCoords.ts`. Sans appel réseau ni service externe.
- **D-06:** Le jeu de frontières est **chargé uniquement à l'ouverture de l'écran Stats** (import dynamique) — il ne doit pas alourdir le bundle initial ni la carte.
- **D-07:** Noms de pays **traduits FR/EN** selon la langue de l'app. Aucun emoji drapeau cassé : un spot sans pays trouvé (en mer, hors frontières simplifiées) n'affiche pas de faux drapeau `XX`.

### Design system (REVIEW-03)
- **D-08:** Harmoniser **uniquement avec l'existant** : tokens de `src/index.css` (`@theme`) et les 5 composants maîtres `src/ui/` (Button, Card, Input, Modal, Header). **Aucun nouveau composant maître** (pas de Tabs, pas d'IconButton dédié), même en cas de duplication — cohérent avec 1.2.0.
- **D-09:** Exceptions DS de 1.2.0 maintenues : coque `vaul` + `createPortal` de `SpotDetail`, icon-buttons de header natifs, carrousel plein écran et onglets de `SpotDetail` tels quels, onglets NavBar natifs.

### Outillage et vérification
- **D-10:** `npm run lint` doit être vert sur le dépôt entier : ajouter aux `globalIgnores` d'`eslint.config.js` les dossiers générés (`build/`, `android/app/build/`, `ios/**/build`…) ; `email-campaigns/` est soit ignoré, soit corrigé — à trancher au planning.
- **D-11:** knip : traiter les constats actuels (`email-campaigns/generate.mjs` signalé comme fichier inutilisé, devDependencies `@capacitor/assets` et `depcheck`) — supprimer, ou documenter l'exception dans une config knip si l'outil sert hors du graphe (ex. `@capacitor/assets` pour générer les icônes). Pas de montée de version de dépendance (règle 1.2.0).
- **D-12:** Vérifier qu'aucune dépendance orpheline sessions/push ne subsiste aussi côté natif (Podfile/SPM iOS, `build.gradle`/`google-services` Android).
- **D-13:** Avant/après des re-renders et requêtes (REVIEW-04) mesuré **dans le navigateur** (`npm run dev` + React Profiler / onglet réseau), consigné dans le relevé pour chaque correction perf.
- **D-14:** Recette de clôture = checklist de non-régression complète sur **iPhone** (installation via `scripts/install-device.sh`), sur le modèle de `01-QA-CHECKLIST.md`. Android reste couvert par la réserve existante (à clore avant REL-01).

### Claude's Discretion
- Découpage exact des plans et regroupement des zones en vagues (D-01).
- Choix de la source GeoJSON et du niveau de simplification, implémentation du point-dans-polygone (lib légère ou code maison), traduction des noms (ex. `Intl.DisplayNames`) — D-05..D-07, à valider par la recherche (poids du chunk, précision sur les spots côtiers).
- Libellé et traitement exact du cas « pays introuvable » (D-07).
- Sort de `email-campaigns/` vis-à-vis du lint et de knip (D-10/D-11).
- Seuil de ce qui est un « petit bug local » (D-03) : en cas de doute, reporter et consigner.

### Folded Todos
- **Liste de pays incomplète dans les stats communauté (« Other » + emoji drapeau cassé)** — `.planning/todos/country-list-incomplete-other-emoji.md` (`resolves_phase: 2`). Problème : 14 bounding-box codées en dur, fallback `XX` qui produit un glyphe drapeau cassé (spots en Norvège, Pologne, Maroc, Colombie, Mozambique, Tanzanie…). Résolu par D-05..D-07 (REVIEW-05). À déplacer dans `todos/completed/` en fin de phase.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Périmètre et exigences
- `.planning/ROADMAP.md` § Phase 2 — goal et 5 critères de succès
- `.planning/REQUIREMENTS.md` § REVIEW — REVIEW-01..05
- `.planning/PROJECT.md` — contraintes (zéro régression, app en production, pas de tests automatisés)
- `.planning/todos/country-list-incomplete-other-emoji.md` — todo intégré (REVIEW-05)

### Héritage Phase 1 (v1.3.0)
- `.planning/phases/01-retrait-des-sessions-des-notifications-push/01-REVIEW.md` — format de review de code existant
- `.planning/phases/01-retrait-des-sessions-des-notifications-push/01-QA-CHECKLIST.md` — modèle de checklist de recette device + réserve Android
- `.planning/phases/01-retrait-des-sessions-des-notifications-push/01-VERIFICATION.md` — ce qui a été retiré (pour la chasse aux restes sessions/push)

### Décisions design system (milestone 1.2.0)
- `.planning/archive/v1.2.0-refactor-ui-ux-perf/phases/01-audit-design-system/01-AUDIT.md` — audit DS d'origine
- `.planning/archive/v1.2.0-refactor-ui-ux-perf/phases/01-audit-design-system/01-UI-SPEC.md` — contrat DS (tokens, composants maîtres)
- `.planning/archive/v1.2.0-refactor-ui-ux-perf/phases/03-fiches-d-taill-es-profils/03-CONTEXT.md` — exceptions DS de SpotDetail (D-01..D-03)
- `.planning/archive/v1.2.0-refactor-ui-ux-perf/phases/04-formulaires-interactions/04-CONTEXT.md` — pattern d'erreur Toast, formulaires
- `.planning/archive/v1.2.0-refactor-ui-ux-perf/phases/05-recette-globale-nettoyage-final/05-CONTEXT.md` — nettoyage lint/knip, code-splitting, structure des contexts

### Carte du code
- `.planning/codebase/CONCERNS.md` — dette connue (datée de 2026-03, partiellement obsolète : à revérifier, pas à prendre pour acquis)
- `.planning/codebase/CONVENTIONS.md`, `.planning/codebase/ARCHITECTURE.md` — conventions et architecture

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/ui/{Button,Card,Input,Modal,Header}.tsx` : les 5 composants maîtres du DS, référence pour REVIEW-03.
- `src/index.css` (`@theme`) : tokens de design (typo, couleurs, rayons…).
- `@capacitor/toast` + `t()` : pattern de feedback d'erreur établi (`App.tsx:220`, `AuthModal.tsx`), à réutiliser pour remplacer les `alert()`.
- `src/context/use*.ts` : hooks déjà extraits de leurs Providers (convention 1.2.0).
- `React.lazy` / import dynamique : déjà utilisé pour Mapbox et les écrans non critiques ; même mécanisme pour le jeu de frontières (D-06).

### Established Patterns
- Contexts : erreurs propagées (rethrow) et affichées par l'appelant via Toast traduit.
- Pas d'infra de test : validation par lint, knip, build et recette device.
- i18n FR/EN dans `src/translations/{fr,en}.json` : toute nouvelle chaîne visible en a besoin.

### Integration Points
- `src/utils/countryFromCoords.ts` → seul consommateur : `src/components/CommunityStatsScreen.tsx:68` (`getCountryFromCoords`, `countryCodeToFlag`).
- Requêtes Supabase concentrées dans `SpotsContext` (5), `SpotDetail` (3), `ProfileContext` (2), `AuthModal` (1) : cibles principales de REVIEW-04.
- Plus gros fichiers à relire : `SpotDetail.tsx` (782 l.), `AdminDashboard.tsx` (525), `Map.tsx` (409), `SpotsContext.tsx` (371), `Profile.tsx` (354), `AddSpotForm.tsx` (340), `App.tsx` (330). Total `src/` ≈ 5,4 k lignes.

### État de départ mesuré (2026-10-15)
- `npm run lint` : 3 erreurs et 7 warnings, **tous dans des fichiers générés ou annexes** (`build/ios-device/.../native-bridge.js`, `android/app/build/.../native-bridge.js`, `email-campaigns/generate.mjs`) ; `src/` est propre.
- `npx knip` : fichier inutilisé `email-campaigns/generate.mjs` ; devDependencies inutilisées `@capacitor/assets`, `depcheck`.

</code_context>

<specifics>
## Specific Ideas

- Stats pays : les spots cités dans le todo (Norvège, Pologne, Maroc, Colombie, Mozambique, Tanzanie) servent de cas de vérification, ainsi que la frontière CH/FR, aujourd'hui gérée par l'ordre des rectangles.
- Les spots de pumpfoil sont souvent sur la côte ou sur un ponton : la simplification des frontières ne doit pas faire tomber les spots côtiers « en mer ». Prévoir une tolérance, ou le pays le plus proche.

</specifics>

<deferred>
## Deferred Ideas

- Perf de la carte au démarrage (globe, terrain, chargement initial) → Phase 3, après la mesure de référence FLUID-01.
- Stocker le pays en base, dans une colonne calculée à la soumission → option écartée pour cette phase (elle touche la base en production). À reconsidérer si d'autres écrans ont besoin du pays.
- Nouveaux composants maîtres du DS (Tabs, IconButton) → pas dans ce milestone.
- Refactor du type de spot stocké en JSON string → reporté (décision antérieure).

</deferred>

---

*Phase: 02-review-complete-du-code*
*Context gathered: 2026-10-15*

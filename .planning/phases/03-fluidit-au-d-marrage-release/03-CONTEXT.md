# Phase 3: Fluidité au démarrage & release - Context

**Gathered:** 2026-10-15
**Status:** Ready for planning

<domain>
## Phase Boundary

Rendre la carte fluide (zoom/pan sans lag) dès l'ouverture de l'app, avec un avant/après mesuré de façon légère, puis publier la version 1.3.0 sur l'App Store et le Play Store. Couvre FLUID-01..04 et REL-01, plus la montée de version Capacitor (avis de sécurité reporté de la Phase 2).

**Exécution légère (préférence utilisateur, cf. fin de Phase 2) :** plan court, exécution directe sur `main`, pas de vagues/worktrees parallèles, pas de relevé détaillé ni de mesures multi-scénarios. Recette iPhone ciblée.

</domain>

<decisions>
## Implementation Decisions

### Mesure avant/après (FLUID-01, FLUID-04)
- **D-01:** Mesure **légère**. Un chronométrage automatique « lancement → carte prête » (ex. `performance.now()` au démarrage et à l'événement `load`/`idle` de la carte, loggé en console et lisible via Safari Web Inspector ou un log natif), relevé sur l'iPhone avant et après. Les saccades au zoom/pan sont jugées **au ressenti par l'utilisateur**, avant puis après, sur le même iPhone, lancement à froid.
- **D-02:** Pas de protocole FPS, pas de multi-scénarios, pas de pilote CDP. Un petit tableau avant/après (temps jusqu'à carte prête + verdict ressenti) suffit.
- **D-03:** La baseline se prend **avant** toute optimisation (contrainte du ROADMAP conservée), sur iPhone uniquement : pas d'appareil Android (voir D-08).

### Compromis visuel (FLUID-02, FLUID-04)
- **D-04:** **Globe conservé, relief 3D différé** : le terrain (`mapbox-dem`, exaggeration 1.5) n'est pas activé au premier rendu ; il s'active quelques secondes après l'ouverture ou après que la carte soit idle / à la première interaction. Le choix exact du déclencheur revient à Claude, l'objectif étant qu'aucune saccade ne soit perçue dans les premières secondes.
- **D-05:** Le rendu final doit rester visuellement identique une fois le relief chargé. Le fog peut suivre la même logique s'il pèse. Validation par l'utilisateur sur iPhone.

### Mapbox
- **D-06:** **Pas de montée mapbox-gl v3** dans cette phase. On reste en v2 (`mapbox-gl ^2.15`, `react-map-gl ^7.1.7`). La v3 n'est envisagée que si les leviers simples ne suffisent pas, et dans ce cas on revient vers l'utilisateur.

### Cache local (FLUID-03)
- **D-07:** Le cache `updock_spots_cache` existe déjà (`SpotsContext`, état initial lu depuis localStorage). Il s'agit seulement de **vérifier** que le relancement affiche les spots immédiatement, sans clignotement ni doublon après le fetch, y compris depuis le re-fetch sur login/logout ajouté en `e7f38fd`, et de corriger seulement si un défaut est observé.

### Release (REL-01)
- **D-08:** **Android publié sans recette sur appareil.** Il faut installer le SDK Android (command-line tools ou Android Studio) pour compiler le bundle (`.aab`), vérifier la compilation Gradle après le retrait de google-services (02-02, IN-01) et faire un test de fumée en **émulateur** (lancement, carte, fiche, ajout). La réserve Android des Phases 1 et 2 est ainsi levée par la compilation et l'émulateur, pas par un appareil physique. Le risque est accepté par l'utilisateur.
- **D-09:** **iOS** : recette ciblée sur iPhone (installation par `scripts/install-device.sh`, faite par Claude), puis publication App Store selon `DEPLOY_IOS.md` (Xcode Cloud, `ci_scripts/ci_post_clone.sh`).
- **D-10:** Version **1.3.0** : `package.json`, `MARKETING_VERSION` iOS et `versionName` Android passent en 1.3.0 ; on incrémente le build iOS (`CURRENT_PROJECT_VERSION` 7 → 8) et le `versionCode` Android (8 → 9).
- **D-11:** **Montée Capacitor** pour l'avis GHSA-rvm3-566m-v7fv (`@capacitor/ios` et `@capacitor/android` 8.0.0–8.3.4) vers une version corrigée de la ligne 8.x, avant le build de release, avec `npx cap sync` et contrôle des deux builds natifs.

### Claude's Discretion
- Déclencheur exact du relief différé (délai, `idle`, première interaction).
- Endroit et forme du chronométrage « carte prête ».
- Découpage du plan (viser 2 à 3 plans courts au maximum).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Périmètre et exigences
- `.planning/ROADMAP.md` § Phase 3 — objectif, critères de succès et pistes (globe/terrain, cache, v3)
- `.planning/REQUIREMENTS.md` — FLUID-01..04, REL-01

### Carte et données
- `src/components/Map.tsx` (~l.259-305) — `initialViewState`, `projection: globe`, `fog`, `terrain` (mapbox-dem, exaggeration 1.5) ; D-04 de la Phase 2 interdisait d'y toucher, cette phase lève la contrainte pour le relief
- `src/context/SpotsContext.tsx` — cache `updock_spots_cache`, fetch déclenché par l'auth (`e7f38fd`)
- `src/App.tsx` — `Map` en `lazy()` + `MapSkeleton`

### Release
- `DEPLOY_IOS.md`, `DEPLOY_ANDROID.md`, `DEPLOY_CHECKLIST.md` — procédures de publication
- `ci_scripts/ci_post_clone.sh` — Xcode Cloud
- `scripts/install-device.sh` — installation sur l'iPhone (faite par Claude)
- `.planning/phases/02-review-compl-te-du-code/02-QA-CHECKLIST.md` et `.planning/phases/01-retrait-des-sessions-des-notifications-push/01-QA-CHECKLIST.md` — base de la recette, à réduire au strict nécessaire
- `.planning/STATE.md` § Deferred Items — réserve Android et avis Capacitor

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `updock_spots_cache` (SpotsContext) : cache local des spots déjà en place, ce qui couvre l'essentiel de FLUID-03.
- `MapSkeleton` + `lazy(Map)` dans App.tsx : le squelette de chargement existe déjà.
- `scripts/install-device.sh` : build, signature et installation iPhone en une commande.

### Established Patterns
- Pas d'infra de test : validation par tsc, lint, knip, build et recette sur device.
- Port 5173 occupé par un autre projet : utiliser 5174 en dev.

### Integration Points
- Le relief différé se branche dans `Map.tsx` (prop `terrain` conditionnelle ou `map.setTerrain` après `idle`).
- Le chronométrage s'appuie sur `onLoad` / `idle` de react-map-gl.

</code_context>

<specifics>
## Specific Ideas

- L'utilisateur juge le lag « au ressenti » sur son iPhone : la validation finale est son verdict, pas un chiffre.
- Process minimal : il a jugé la Phase 2 trop lourde en process pour le résultat obtenu.

</specifics>

<deferred>
## Deferred Ideas

- Migration mapbox-gl v3 : seulement si le relief différé ne suffit pas.
- Recette Android sur appareil physique : dès qu'un appareil est disponible, après publication.
- Suppression des tables sessions / push tokens, refactor du type de spot en JSON string : hors milestone (inchangé).

</deferred>

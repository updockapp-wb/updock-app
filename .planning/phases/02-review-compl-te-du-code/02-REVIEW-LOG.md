---
phase: 02-review-compl-te-du-code
created: 2026-10-15
status: in_progress
zones: [carte, ajout, fiches, profil, admin, contexts]
findings:
  corrige: 11
  reporte: 4
  constate_corrige: 0
  total: 15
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

À compléter par 02-08.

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

> Consolidé par 02-08 depuis `review-log/zone-1-carte.md`.

## Zone 2 — Ajout de spot

> Consolidé par 02-08 depuis `review-log/zone-2-ajout.md`.

## Zone 3 — Fiches / avis

> Consolidé par 02-08 depuis `review-log/zone-3-fiches.md`.

## Zone 4 — Profil / auth

> Consolidé par 02-08 depuis `review-log/zone-4-profil.md`.

### Stats pays (REVIEW-05)

> Consolidé par 02-08 depuis `review-log/zone-4b-stats-pays.md`.

## Zone 5 — Admin

> Consolidé par 02-08 depuis `review-log/zone-5-admin.md`.

## Zone 6 — Contexts / données / App

> Consolidé par 02-08 depuis `review-log/zone-6-contexts.md`.

## Reports

Alimenté par les plans de zone (reports hors zones : avis npm, dépendances, structure) et consolidé en fin de phase.

| fichier:ligne | catégorie | constat | statut | commit/raison |
|---------------|-----------|---------|--------|---------------|
| package.json (`@capacitor/ios`, `@capacitor/android`) | bug | avis npm **GHSA-rvm3-566m-v7fv** (critique) sur `@capacitor/ios` et `@capacitor/android` `>=8.0.0 <=8.3.4` (`npm audit`, 2026-10-15) | reporté → Phase 3 (avant REL-01) | montée de version interdite en Phase 2 (décision orchestrateur n°8) ; à traiter avant la release, avec recette iOS + Android |
| package-lock.json (transitifs) | bug | avis transitifs `ws`, `nanoid`, `source-map-js`, `protocol-buffers-schema` (et, côté outillage dev/CLI : `tar`, `handlebars`, `@xmldom/xmldom`, `vite` ≤ 7.3.4, `rollup`, `sharp`…, voir `npm audit`) | reporté | montées de version (directes ou transitives), interdites en Phase 2 ; à trier avec l'avis Capacitor en Phase 3 |
| src/config/mapbox.ts:2 | qualité | token Mapbox public (`pk.`) codé en dur alors que `VITE_MAPBOX_TOKEN` (déclaré dans `.env`, `.env.example`, `README.md:36`) n'est jamais lu | reporté | touche la CI Xcode Cloud et les builds (variable à fournir partout avant de lire `import.meta.env`) |
| .env | qualité | fichier `.env` suivi par git alors qu'il est listé dans `.gitignore:30` (ajouté avant la règle). Il ne contient que des clés client publiques par conception (`VITE_SUPABASE_URL`, `VITE_SUPABASE_KEY` anon, `VITE_MAPBOX_TOKEN` `pk.`), déjà embarquées dans le bundle | reporté | le dé-suivre (`git rm --cached .env`) change la façon dont la CI / les builds obtiennent la config ; à trancher avec le report du token Mapbox |

# 03-RELEVE — Fluidité au démarrage & release 1.3.0

## 1. Mesures avant/après

iPhone uniquement, pas d'appareil Android (D-03, D-08).

Protocole :
1. Build installé par `scripts/install-device.sh` (configuration Debug, console JS relayée sur la sortie native).
2. iPhone déverrouillé, posé, sans interaction pendant les mesures.
3. 3 lancements à froid via `xcrun devicectl device process launch --console --terminate-existing --device <UDID> com.updock.app.wandrille`, extraction des lignes `[perf] map-load <n>ms` et `[perf] map-idle <n>ms`.
4. Médianes de map-load et map-idle, plus verdict ressenti de l'utilisateur sur le zoom/pan des premières secondes, sur l'échelle « fluide / quelques saccades / saccades nettes ».

| Mesure | Build (hash) | map-load médiane (ms) | map-idle médiane (ms) | Ressenti zoom/pan (utilisateur) | Remarque |
|--------|--------------|-----------------------|-----------------------|---------------------------------|----------|
| Avant  | 4ed55e0      | 949                   | 4459                  | fluide (« ça me paraît bien, même plus rapide qu'avant ») | map-idle bruts : 4769 / 949 / 4459 ms (map-load bruts : 1109 / 949 / 815 ms). Au lancement 2, idle est survenu dès le load (949 ms). Globe et fog actifs ; aucun relief 3D affiché (pas de source DEM dans le style, voir constat ci-dessous). |
| Après  | d72c2b9      | 825                   | 4468                  | fluide                          | map-idle bruts : 637 / 4505 / 4468 ms (map-load bruts : 637 / 863 / 825 ms). Au lancement 1, idle est survenu dès le load (637 ms). terrain-on bruts : 5345 / 4505 / 4468 ms (médiane 4505), chaque fois avec « source mapbox-dem absente du style ». Relief différé + `fadeDuration={0}`. Validé par l'utilisateur : fluide, clusters OK, rendu globe + brume identique, cache OK. Prop `terrain` retirée ensuite (option a, 32d9c75), sans effet sur le rendu ni sur les mesures. |

Constat 03-02 (relief) : le style `mapbox://styles/mapbox/satellite-streets-v12` ne déclare aucune source `mapbox-dem` (sources : `mapbox-satellite`, `composite` ; pas de `terrain` dans le style) et le code n'ajoute aucune source DEM. Or react-map-gl 7.1.7 n'appelle `map.setTerrain` que si `map.getSource(terrain.source)` existe. Le relief 3D n'a donc jamais été affiché, y compris dans la mesure Avant (la mention « relief actif » de la ligne Avant est inexacte). Le log `terrain-on` le confirme sur l'iPhone aux 3 lancements. Différer le relief ne change rien au rendu ni au coût de démarrage.

Décision relief (utilisateur, option a) : garder la carte sans relief. La prop `terrain` et toute la mécanique de différé (`TERRAIN_DELAY_MS`, état, timer, log `terrain-on`) sont retirées de `Map.tsx` (32d9c75). Le relief n'ayant jamais été rendu, ce retrait ne change ni le comportement ni les mesures : pas de nouvelle installation ni de nouveau relevé. mapbox-gl reste en ^2.x (D-06).

Constat 03-02 (map-idle) : map-idle (~4,5 s) ne mesure pas le chargement de la carte mais la fin du `flyTo` vers la position de l'utilisateur (durée 3500 ms, lancé après la géolocalisation, juste après load). Quand l'idle tombe avant le début du `flyTo` (lancement 2 Avant, lancement 1 Après), map-idle = map-load. Avant et Après sont donc équivalents sur map-idle (4459 contre 4468 ms, écart dans le bruit) ; map-load est légèrement meilleur (949 contre 825 ms), sans cause attribuable au changement.

**Verdict FLUID-04** : le critère chiffré « map-idle Après < Avant » n'est pas atteint (4468 contre 4459 ms, écart dans le bruit, map-idle étant dominé par le `flyTo` initial de 3500 ms et non par le chargement de la carte). Le levier relief était sans objet (aucun DEM). Le verdict repose donc sur le ressenti « fluide » Avant comme Après, sur map-load (825 contre 949 ms) et sur la validation visuelle de l'utilisateur (rendu globe + brume identique, clusters sans compteur résiduel grâce à `fadeDuration={0}`). L'utilisateur a validé ce résultat (« fluide, clusters OK, rendu OK, cache OK »). FLUID-04 est considéré comme satisfait sur cette base, pas sur la baisse chiffrée de map-idle.

## 2. Cache des spots (FLUID-03)

### Observation à la baseline

Cache OK : aucun défaut de chargement, de clignotement ni de doublon des spots signalé au relancement (« ça me paraît bien »).

Artefact signalé, hors cache : transition des clusters au zoom. Quand un cluster se divise (ex. « 11 » qui devient « 8 » et « 3 »), le compteur de l'ancien cluster (« 11 ») reste visible un court instant après l'apparition des clusters enfants, puis disparaît. Verbatim : « le 11 est encore présent quand 8 et 3 sont créés pendant un tout petit instant […] C'est pas gênant, gênant, mais […] si c'est modifiable vas-y ».

Cause probable : fondu par défaut (~300 ms) des couches symbol de mapbox-gl (`fadeDuration`), alors que les cercles changent instantanément. Correction prévue dans le plan 03-02 (`fadeDuration={0}` sur `<Map>`), à vérifier visuellement par l'utilisateur à la recette Après.

### Vérification après

Lecture de `src/context/SpotsContext.tsx` : l'état initial de `spots` est lu depuis `updock_spots_cache` (affichage immédiat au relancement, repli sur les spots statiques). Aucune source de doublon : le cache stocke déjà la fusion spots statiques + lignes Supabase, et chaque fetch remplace entièrement le tableau. Le re-fetch sur login/logout (`useEffect([authLoading, userId])`, e7f38fd) ignore les réponses périmées et réécrit le cache, donc les spots en attente d'un compte disparaissent du cache après un logout (T-03-03).

Aucun défaut observé à la baseline, pas de correction (D-07) : SpotsContext.tsx n'est pas modifié.

Validation utilisateur sur le build Après (d72c2b9) : spots affichés immédiatement au relancement, sans clignotement ni doublon ; login/logout OK. Rendu globe + brume identique à l'Avant. Clusters OK : le compteur de l'ancien cluster ne persiste plus à la division (`fadeDuration={0}` validé).

## 3. Release 1.3.0

### Dépendances, version et builds iOS (Task 1, 2026-10-17)

- **Capacitor** : `@capacitor/core` 8.5.3, `@capacitor/ios` 8.5.3, `@capacitor/android` 8.5.3, `@capacitor/cli` 8.5.3 (avant : 8.0.0 / 8.0.0 / 8.0.0 / 8.2.0) ; `Podfile.lock` : `Capacitor (8.5.3)`, `CapacitorCordova (8.5.3)`. Plugins inchangés (app 8.0.1, geolocation 8.1.0, share 8.0.0, toast 8.0.0). `npm audit --json | grep -c GHSA-rvm3-566m-v7fv` = 0. Les autres alertes `npm audit` (dépendances transitives de l'outillage, ex. `ws`) sont hors périmètre : pas de `npm audit fix` global (D-11).
- **Version** : `package.json` 1.3.0, iOS `MARKETING_VERSION = 1.3.0` / `CURRENT_PROJECT_VERSION = 8` (Debug et Release), Android `versionCode 9` / `versionName "1.3.0"` (D-10). Commit f24b5c2.
- **Gates** : `npx tsc -b`, `npm run lint`, `npx knip --no-progress`, `npm run build` en code 0 ; `npx cap sync` OK (pod install) ; build iOS simulateur `** BUILD SUCCEEDED **`.
- **iPhone** : build f24b5c2 installé par `scripts/install-device.sh` (Debug, signé) ; `devicectl device info apps` affiche Updock 1.3.0 (8). Le lancement automatique a échoué car l'iPhone était verrouillé (`Locked`), sans effet sur l'installation.

### Android : compilation et test de fumée en émulateur (Task 2, 2026-10-17, D-08)

Pas d'appareil Android : la réserve Android des Phases 1 et 2 est levée par la compilation Gradle et un test de fumée en émulateur, sans appareil physique (risque accepté par l'utilisateur, D-08).

- **Environnement** : OpenJDK 21.0.12 (`openjdk@21` Homebrew), SDK `/opt/homebrew/share/android-commandlinetools` : platforms android-36 (r2), platform-tools 37.0.1, emulator 37.2.12, image `system-images;android-36;google_apis;arm64-v8a` (r7, l'image API 36 existait, pas de repli sur 35). AGP 8.13.0, Gradle 8.14.3.
- **Gradle** : `./gradlew bundleRelease assembleDebug` au HEAD f311a30 (code applicatif identique à f24b5c2, seul 03-RELEVE.md diffère) → `BUILD SUCCESSFUL in 38s`. Aucun plugin google-services appliqué (`grep -c google-services android/build.gradle android/app/build.gradle` = 0 / 0), donc la compilation après le retrait du bloc google-services (02-02, IN-01) est validée.
- **Bundle** : `android/app/build/outputs/bundle/release/app-release.aab`, 16 Mo (16 506 631 octets), non suivi par git. Signature vérifiée par `keytool -printcert -jarfile` : un signataire (`META-INF/UPDOCK-K.RSA`), certificat RSA 2048 bits SHA256withRSA, propriétaire `CN=Wallace, OU=Development, O=Updock`, valide jusqu'en 2053, SHA-256 `4A:03:15:36:…:3D:78:C5:44`. APK debug : `com.updock.app.wandrille`, versionCode 9, versionName 1.3.0.
- **Émulateur** : AVD `updock_api36` (pixel_7, 1080x2400), lancé avec `-gpu host` (rendu de la carte correct, pas besoin de `swiftshader_indirect`), démarré en ~35 s. Permission de localisation accordée, position simulée près du lac d'Aydat (`geo fix`).

| Point | Résultat |
|-------|----------|
| (a) Lancement | OK : démarrage à froid (`am start` 5,6 s), pas de crash, process vivant jusqu'à la fin du test |
| (b) Carte | OK : globe satellite, clusters (« 90 », « 2 ») et spots isolés affichés ; zoom (bouton +) et pan (swipes) sans blocage ; `flyTo` vers la position simulée effectué |
| (c) Fiche spot | OK : recherche « Aydat » → « Lac d'Aydat » (DOCKSTART) ; fiche ouverte (coordonnées, Ajouté par David, Y Aller, onglets Info / Avis 1), fermée par la croix |
| (d) Ajout | OK : le bouton + ouvre l'invite de connexion « Bon retour » (non connecté), fermée sans soumission |
| Crash log | `adb logcat -d -b crash` vide (0 ligne) |

Information (non comparée à l'iPhone) : `[perf] map-load 16145ms`, `[perf] map-idle 16148ms` au premier lancement sur un émulateur fraîchement démarré (initialisation WebView et réseau à froid de l'émulateur).

### Recette iPhone ciblée (Task 3, étape A, 2026-10-17, D-09)

Build f24b5c2 (1.3.0 / 8), installé par `scripts/install-device.sh` (code applicatif identique au HEAD à pousser, seuls les fichiers `.planning/` diffèrent). Réponse de l'utilisateur : « recette OK ».

| # | Point | Résultat |
|---|-------|----------|
| 1 | Carte : lancement à froid, carte et clusters, filtres, recherche (relief sans objet, retiré en 03-02) | OK |
| 2 | Fiche spot : ouverture, photos, fermeture par glissement | OK |
| 3 | Favoris : ajout puis retrait | OK |
| 4 | Avis : liste affichée (Lac d'Aydat) | OK |
| 5 | Ajout de spot : ouverture du formulaire | OK |
| 6 | Profil : connexion, déconnexion, stats pays visibles jusqu'en bas | OK |
| 7 | Langue : bascule FR/EN, textes traduits | OK |

### Contrôles avant push (étape B, T-03-06, T-03-07, 2026-10-17)

| Contrôle | Résultat |
|----------|----------|
| `git ls-files \| grep -cE "\.mcp\.json\|keystore\.properties\|\.jks$\|^audit/"` | 0 |
| `.env` : `grep -c service_role .env` | 0 (fichier suivi depuis l'origine, uniquement les clés publiques `VITE_SUPABASE_URL`, `VITE_SUPABASE_KEY`, `VITE_MAPBOX_TOKEN` ; non modifié par les commits à pousser) |
| `.aab` / `.apk` suivis | 0 |
| `.png` suivis | uniquement des ressources de l'app (`android/app/src/main/res/`, `ios/App/App/Assets.xcassets/`, `assets/`, `public/`) et des captures archivées de v1.2.0 ; aucun `.png`, `.aab`, `.apk`, `.jks` ajouté par les commits à pousser |
| Diff `origin/main..main` | aucun JWT (`eyJ…`), aucun jeton `sbp_…` ; les mentions `service_role` et `PRIVATE KEY` sont du texte de documentation |
| `git status --porcelain` | seulement `?? .mcp.json` et `?? audit/` (non suivis, non indexés) |

Le push est fait manuellement par l'utilisateur (`git push origin main`), il déclenche Xcode Cloud et le redéploiement Vercel.

### Push et builds Xcode Cloud (étape B, 2026-10-21)

- **Push 1** : 45935de poussé sur `origin/main` par l'utilisateur le 2026-10-21 à 17:42. La première tentative a échoué en 403 : le compte `gh` actif était `walliasse`. L'utilisateur a basculé avec `gh auth switch -u updockapp-wb`, puis a relancé le push.
- **Build Xcode Cloud 8 (45935de) : échec**. Erreur : `Unable to open base configuration reference file '/Volumes/workspace/repository/ios/App/Pods/Target Support Files/Pods-App/Pods-App.release.xcconfig'`. Cause : Xcode Cloud n'exécute que le dossier `ci_scripts/` placé à côté du `.xcodeproj` / `.xcworkspace` (ici `ios/App/`). Le script était à la racine du dépôt et a donc été ignoré : ni `npm ci`, ni build web, ni `cap sync`, ni `pod install`. 7bbefad (septembre) avait échoué de la même façon, le script n'avait donc jamais servi.
- **Correctif 32f2672** : `git mv ci_scripts/ci_post_clone.sh ios/App/ci_scripts/ci_post_clone.sh` (bit exécutable conservé) et mise à jour de DEPLOY_IOS.md. Le code applicatif n'a pas changé.
- **Push 2** : 32f2672 poussé le 2026-10-21 à 18:12:59.
- **Build Xcode Cloud 9 (32f2672) : succès**. Archive terminée à 18:24, 0 erreur, 9 avertissements. Build 10, un doublon lancé à la main, a été annulé par l'utilisateur.
- Le délai entre le push et le déclenchement de Xcode Cloud a été de plusieurs minutes.

Hash poussé et publié : **32f2672**. Son code applicatif est identique au build recetté f24b5c2 : depuis f24b5c2, seuls `.planning/`, DEPLOY_IOS.md et l'emplacement de `ci_post_clone.sh` ont changé.

### Soumissions store (étape C, 2026-10-22)

Réponse de l'utilisateur : « soumis 9 ».

| Store | Build | Statut | Date |
|-------|-------|--------|------|
| App Store | 1.3.0, build Xcode Cloud 9 (32f2672) | soumis (en review) | 2026-10-22 |
| Play Store | 1.3.0, `app-release.aab` versionCode 9 (construit depuis f24b5c2), piste Production, notes FR/EN | soumis | 2026-10-22 |

Le numéro de build Xcode Cloud (9) ne correspond pas à `CURRENT_PROJECT_VERSION = 8` dans le projet. C'est normal : Xcode Cloud attribue ses propres numéros de build.

### Notes de version 1.3.0

FR :

> Nouveautés de la version 1.3.0 :
> • Carte plus fluide au démarrage et clusters plus nets au zoom.
> • Retrait des sessions et des notifications, pour une app plus simple et centrée sur les spots.
> • Corrections de bugs et mises à jour de sécurité.

EN :

> What's new in version 1.3.0:
> • Smoother map at startup and cleaner clusters when zooming.
> • Sessions and notifications have been removed to keep the app simple and focused on spots.
> • Bug fixes and security updates.

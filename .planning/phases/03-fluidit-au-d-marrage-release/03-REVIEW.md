---
phase: 03-fluidit-au-d-marrage-release
reviewed: 2026-10-22T05:48:50Z
depth: standard
files_reviewed: 5
files_reviewed_list:
  - src/components/Map.tsx
  - package.json
  - android/app/build.gradle
  - ios/App/ci_scripts/ci_post_clone.sh
  - ios/App/App.xcodeproj/project.pbxproj
findings:
  critical: 0
  warning: 4
  info: 5
  total: 9
status: issues_found
---

# Phase 03 : rapport de revue de code

**Revu le :** 2026-10-22T05:48:50Z
**Profondeur :** standard
**Fichiers revus :** 5
**Statut :** issues_found

## Narrative Findings (AI reviewer)

## Résumé

Périmètre : `git diff 4ed55e0^ HEAD` sur les 5 fichiers listés. Cela couvre le chronométrage `[perf]` dans `Map.tsx`, `fadeDuration={0}`, le retrait de la prop `terrain`, le passage à Capacitor 8.5.3 avec la version 1.3.0 (npm, Gradle, pbxproj) et le script `ios/App/ci_scripts/ci_post_clone.sh` pour Xcode Cloud.

Je n'ai trouvé aucun bloquant dans le code livré :
- les versions sont cohérentes entre `package.json`, `package-lock.json` (8.5.3 pour core, ios, android et cli), `Podfile.lock` et `node_modules` ;
- le retrait de `terrain` est correct, puisque le style ne contient aucune source `mapbox-dem` ;
- le script est bien suivi en `100755`.

Il reste quatre points à corriger. Le plus urgent : le mode de secours (archive manuelle) est cassé par un `CURRENT_PROJECT_VERSION` inférieur au build déjà publié. Les trois autres sont l'instrument `map-idle`, qui ne mesure pas ce qu'il prétend mesurer, la fragilité du build Xcode Cloud (Node non épinglé, lockfile CocoaPods non imposé) et la dépendance implicite au fichier `.env` suivi par git.

## Warnings

### WR-01 : `map-idle` mesure la fin du `flyTo`, pas une carte prête

**Fichier :** `src/components/Map.tsx:277-279` (interaction avec `283-306`)
**Problème :** le listener `once('idle')` est posé dans `onLoad`, puis le même handler lance aussitôt un `flyTo` : celui de 2000 ms vers `selectedSpot`, ou celui de 3500 ms après `Geolocation.getCurrentPosition`. Or `idle` ne se déclenche pas tant qu'une transition de caméra est en cours ou que des tuiles restent à charger. La valeur loggée dépend donc de deux choses :
- la course entre la réponse GPS et le premier `idle` : si la carte devient idle avant le début du `flyTo`, on obtient `map-idle = map-load` ;
- sinon, la durée du `flyTo`, plus le chargement des tuiles à destination.

03-RELEVE.md le confirme : valeurs bimodales 949/4459/4769 ms, et le verdict FLUID-04 a dû écarter le critère chiffré. L'instrument reste dans le code et produira les mêmes mesures trompeuses aux prochaines phases.
**Correctif :** mesurer avant tout mouvement de caméra, ou différer le `flyTo` initial jusqu'au premier `idle`. Ce second choix améliore aussi la fluidité, car on ne lance pas une animation pendant que les tuiles du globe chargent encore.
```tsx
onLoad={(e) => {
    const map = e.target;
    const startFlights = () => { /* blocs 1. et 2. actuels */ };
    if (!hasLoggedStartupPerf) {
        hasLoggedStartupPerf = true;
        console.info('[perf] map-load ' + Math.round(performance.now()) + 'ms');
        map.once('idle', () => {
            console.info('[perf] map-idle ' + Math.round(performance.now()) + 'ms');
            startFlights();
        });
        return;
    }
    startFlights();
}}
```
Variante minimale : ajouter au log `map.isMoving()` pour distinguer les deux régimes.

### WR-02 : `CURRENT_PROJECT_VERSION = 8` est inférieur au build 9 déjà publié, ce qui casse le mode de secours

**Fichier :** `ios/App/App.xcodeproj/project.pbxproj:354, 376`
**Problème :** Xcode Cloud a publié 1.3.0 sous le build 9 (un build 10 a aussi été créé puis annulé). Le projet est resté à `CURRENT_PROJECT_VERSION = 8`. Le recours documenté (étapes 4 à 8 de DEPLOY_IOS.md, archive manuelle) produirait donc le build 8. App Store Connect le refuserait, car le numéro doit être strictement supérieur à celui des builds déjà envoyés pour la version. Une 1.3.1 archivée à la main partirait aussi avec un numéro incohérent. Enfin, l'écart iOS 8 / Android `versionCode 9` (`android/app/build.gradle:16`) brouille la traçabilité build publié ↔ commit (T-03-08).
**Correctif :** aligner le projet sur la numérotation Xcode Cloud, par exemple `CURRENT_PROJECT_VERSION = 10` dans les deux configurations, ou plus si d'autres builds ont été comptés. Indiquer ensuite dans DEPLOY_IOS.md que le build se lit dans App Store Connect avant une archive manuelle. Autre option : laisser Xcode Cloud seul maître du numéro et documenter qu'une archive manuelle doit d'abord monter `CURRENT_PROJECT_VERSION` au-dessus du dernier build Xcode Cloud.

### WR-03 : Node non épinglé dans `ci_post_clone.sh`, d'où un build non reproductible

**Fichier :** `ios/App/ci_scripts/ci_post_clone.sh:13-15`
**Problème :** `brew install node` installe la dernière version majeure de Homebrew au moment du build. Aucune contrainte n'existe ailleurs : pas de champ `engines` dans `package.json`, ni de `.nvmrc` ou `.node-version`. Or `@capacitor/cli` 8.5.3 exige `node >=22.0.0` et Vite `^20.19.0 || >=22.12.0`. Deux risques :
- une future version majeure de Node, ou un changement de npm (format de lockfile, comportement de `npm ci`), peut casser un build de release sans aucun changement dans le dépôt ;
- le build Xcode Cloud n'est pas construit avec le même Node que la recette locale.

De plus, `brew install` lance par défaut un `brew update` long et non déterministe.
**Correctif :**
```sh
export HOMEBREW_NO_AUTO_UPDATE=1
if ! command -v node > /dev/null 2>&1; then
    brew install node@22
    export PATH="$(brew --prefix node@22)/bin:$PATH"
fi
node --version
```
Ajouter aussi `"engines": { "node": ">=22.12.0" }` dans `package.json` et un `.nvmrc`.

### WR-04 : le build Xcode Cloud dépend de `.env` suivi par git malgré `.gitignore`, et peut diverger du build recetté

**Fichier :** `ios/App/ci_scripts/ci_post_clone.sh:24` (avec `src/lib/supabase.ts:3-8`)
**Problème :** `npm run build` sur Xcode Cloud ne trouve `VITE_SUPABASE_URL` et `VITE_SUPABASE_KEY` que parce que `.env` est suivi par git (`git ls-files` le liste), alors que `.gitignore` contient `.env`. Ce contrat implicite n'est écrit nulle part dans le script. Deux conséquences :
1. Si quelqu'un « corrige » le `.gitignore` avec `git rm --cached .env`, le build Xcode Cloud réussit quand même. L'app publiée lève alors `Missing Supabase environment variables` au chargement du module (`supabase.ts:7`), soit un écran blanc en production, sans aucune erreur de CI.
2. En local, il existe un `.env.local`, chargé par Vite en priorité sur `.env`. La recette iPhone (build local via `install-device.sh`) peut donc tourner avec d'autres valeurs que le build Xcode Cloud publié. Je n'ai pas vérifié le contenu de `.env.local` (lecture refusée), donc le risque reste à confirmer.

**Correctif :** faire échouer le script tôt si la configuration manque, avant `npm run build` :
```sh
for v in VITE_SUPABASE_URL VITE_SUPABASE_KEY; do
    if [ -z "$(printenv "$v")" ] && ! grep -q "^$v=" .env 2>/dev/null; then
        echo "error: $v manquant pour le build web" >&2; exit 1
    fi
done
```
Mieux encore : déclarer ces variables dans les variables d'environnement du workflow Xcode Cloud (Vite lit les `VITE_*` de `process.env`) et supprimer la ligne `.env` trompeuse du `.gitignore`, ou bien arrêter de suivre `.env`. Vérifier enfin que `.env.local` ne surcharge pas les clés Supabase.

## Info

### IN-01 : `fadeDuration={0}` s'applique à toute la carte, pas seulement aux compteurs de clusters

**Fichier :** `src/components/Map.tsx:270-271`
**Problème :** `fadeDuration` est une option globale du constructeur Mapbox. Il supprime le fondu de collision de toutes les couches `symbol`, y compris les noms de lieux et de routes du style `satellite-streets-v12`, qui apparaissent maintenant d'un coup pendant le pan et le zoom. Le commentaire ne parle que du compteur de cluster et laisse croire à un effet ciblé.
**Correctif :** préciser le commentaire (« s'applique à tous les libellés, y compris ceux du fond de carte »). Si l'apparition brutale des libellés gêne, ne rien changer globalement et masquer `cluster-count` avec le même filtre et le même zoom que `clusters`. Le défaut vient du fondu, pas du filtre, donc ce point se limite à documenter le compromis.

### IN-02 : les logs `[perf]` partent en production 1.3.0

**Fichier :** `src/components/Map.tsx:274-280`
**Problème :** `console.info` est livré dans les builds store. C'est voulu pour mesurer sur iPhone en build release, mais rien ne l'indique comme permanent ni ne le désactive.
**Correctif :** soit garder ces logs en le documentant (« instrumentation permanente »), soit les placer derrière un drapeau (`import.meta.env.VITE_PERF_LOG`) activé pour les builds de mesure.

### IN-03 : le commentaire « ms depuis le lancement de la WebView » surestime ce que mesure `performance.now()`

**Fichier :** `src/components/Map.tsx:273`
**Problème :** `performance.now()` part du `timeOrigin` du document, c'est-à-dire du début de la navigation vers `index.html`. Le démarrage natif (lancement du processus, init Capacitor, création de la WKWebView) n'est pas compté. Le « démarrage à froid » perçu est donc plus long que `map-load`.
**Correctif :** écrire « ms depuis le début de chargement du document (hors démarrage natif) ».

### IN-04 : `pod install` redondant et lockfile non imposé

**Fichier :** `ios/App/ci_scripts/ci_post_clone.sh:25-29`
**Problème :** `npx cap sync ios` lance déjà `pod install` quand CocoaPods est présent. Le second appel est redondant. Aucun des deux n'utilise `--deployment` : si `Podfile.lock` ne correspond plus au Podfile, CocoaPods le réécrit sans rien dire et le build part avec des pods non figés.
**Correctif :** remplacer la dernière étape par `pod install --deployment`, qui échoue si le lockfile est désynchronisé, ou la supprimer et s'appuyer sur `cap sync`.

### IN-05 : `CI_PRIMARY_REPOSITORY_PATH` n'est pas vérifié

**Fichier :** `ios/App/ci_scripts/ci_post_clone.sh:10, 17`
**Problème :** le script utilise `set -e` mais pas `-u`. Si la variable est vide (exécution manuelle hors Xcode Cloud), `cd ""` laisse le shell dans `ci_scripts/`, et `npm ci` échoue avec un message trompeur sur un `package.json` absent.
**Correctif :** `cd "${CI_PRIMARY_REPOSITORY_PATH:?CI_PRIMARY_REPOSITORY_PATH non défini}"`.

---

_Revu le : 2026-10-22T05:48:50Z_
_Relecteur : Claude (gsd-code-reviewer)_
_Profondeur : standard_

---
phase: 03-fluidit-au-d-marrage-release
plan: 03
subsystem: release / dépendances natives / CI
tags: [release, capacitor, security, xcode-cloud, play-store, app-store, android, rel-01]
requires:
  - "03-02 (carte fluide validée, relief retiré, fadeDuration={0})"
provides:
  - "Capacitor 8.5.3 (core, ios, android, cli) : GHSA-rvm3-566m-v7fv corrigé"
  - "Version 1.3.0 : iOS build 8 dans le projet (Xcode Cloud 9), Android versionCode 9"
  - "app-release.aab signé, test de fumée en émulateur API 36 OK"
  - "ios/App/ci_scripts/ci_post_clone.sh enfin exécuté par Xcode Cloud"
  - "1.3.0 soumise sur l'App Store et le Play Store (2026-10-22)"
affects:
  - "Vérification et clôture de la Phase 3 (orchestrateur)"
  - "Prochaines releases : Xcode Cloud dépend désormais de ios/App/ci_scripts/"
tech-stack:
  added: []
  patterns:
    - "Xcode Cloud ne lit ci_scripts/ qu'à côté du .xcodeproj/.xcworkspace (ios/App/), pas à la racine du dépôt"
key-files:
  created:
    - .planning/phases/03-fluidit-au-d-marrage-release/03-03-SUMMARY.md
  modified:
    - package.json
    - package-lock.json
    - ios/App/App.xcodeproj/project.pbxproj
    - ios/App/Podfile.lock
    - android/app/build.gradle
    - ios/App/ci_scripts/ci_post_clone.sh (déplacé depuis ci_scripts/)
    - DEPLOY_IOS.md
    - DEPLOY_ANDROID.md
    - DEPLOY_CHECKLIST.md
    - .planning/phases/03-fluidit-au-d-marrage-release/03-RELEVE.md
    - .planning/STATE.md
decisions:
  - "Capacitor monté en 8.5.3 (core/ios/android/cli) sans npm audit fix global ; les 38 autres alertes transitives restent hors périmètre (D-11)"
  - "ci_post_clone.sh déplacé dans ios/App/ci_scripts/ : à la racine, Xcode Cloud l'ignorait depuis toujours (build 8 en échec, comme 7bbefad en septembre)"
  - "Réserve Android levée par la compilation Gradle et un test de fumée en émulateur, sans appareil physique (D-08, risque accepté)"
  - "Commits de documentation postérieurs au push non poussés : les pousser déclencherait un build Xcode Cloud inutile, ils partiront avec le prochain push"
metrics:
  duration: "2026-10-17 → 2026-10-22, attente utilisateur comprise (recette, push, review store)"
  completed: 2026-10-22
  tasks: 3
  files: 11
requirements: [REL-01]
---

# Phase 3 Plan 03 : Release 1.3.0 Summary

La version 1.3.0 a été soumise le 2026-10-22 sur l'App Store (build Xcode Cloud 9, commit 32f2672) et sur le Play Store (versionCode 9). Capacitor est passé en 8.5.3, ce qui corrige l'avis GHSA-rvm3-566m-v7fv. Le bundle Android est signé et a passé un test de fumée en émulateur, et la recette iPhone ciblée est passée sur 7 points sur 7. En chemin, on a découvert que le script `ci_post_clone.sh` de Xcode Cloud n'avait jamais été exécuté. Il a été déplacé au bon endroit (32f2672).

## Tâches

| Task | Nom | Commit | Fichiers |
|------|-----|--------|----------|
| 1 | Capacitor 8.5.3, version 1.3.0, docs de déploiement | f24b5c2 | package.json, package-lock.json, project.pbxproj, Podfile.lock, build.gradle, DEPLOY_*.md |
| 1 | Versions, gates et installation iPhone consignées | f311a30 | 03-RELEVE.md |
| 2 | SDK Android, aab signé, test de fumée émulateur, STATE | 5aadcb0 | 03-RELEVE.md, STATE.md |
| 3 | Recette iPhone (7 OK), contrôles avant push, notes FR/EN | 45935de | 03-RELEVE.md |
| 3 | fix(ci) : ci_scripts à côté du workspace Xcode | 32f2672 | ios/App/ci_scripts/ci_post_clone.sh, DEPLOY_IOS.md |
| 3 | Pushes, builds Xcode Cloud, soumissions store | 8d64dbb | 03-RELEVE.md |

## Résultats

- **Sécurité** : `@capacitor/core`, `ios`, `android` et `cli` sont en 8.5.3, avec `Capacitor (8.5.3)` dans Podfile.lock. `npm audit` ne remonte plus GHSA-rvm3-566m-v7fv.
- **Version** : 1.3.0 partout. Le projet iOS a `CURRENT_PROJECT_VERSION = 8`, mais Xcode Cloud a numéroté le build 9, ce qui est normal. Android : versionCode 9.
- **Gates** : tsc, lint, knip et build web en code 0. Build iOS simulateur `BUILD SUCCEEDED`. Gradle `BUILD SUCCESSFUL`.
- **Android** : `app-release.aab` de 16 Mo, un seul signataire (RSA 2048, valide jusqu'en 2053). Émulateur `updock_api36` : lancement, carte, fiche et ajout OK, aucun crash dans logcat.
- **iPhone** : build f24b5c2 installé par `scripts/install-device.sh`. La recette passe sur 7 points sur 7 (« recette OK »).
- **Publication** :
  - Push 1 de 45935de (2026-10-21 17:42) : le build Xcode Cloud 8 a échoué, `Pods-App.release.xcconfig` était introuvable.
  - Push 2 de 32f2672 (18:12:59) : le build 9 a réussi (0 erreur, 9 avertissements). Le build 10, un doublon, a été annulé.
  - Les deux stores ont été soumis le 2026-10-22 (« soumis 9 »).
- **Correspondance code recetté / publié (T-03-08)** : 32f2672 a le même code applicatif que f24b5c2. Le Play Store a reçu l'aab construit depuis ce code.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Script Xcode Cloud jamais exécuté**
- **Trouvé pendant :** Task 3, étape B (build Xcode Cloud 8 sur 45935de)
- **Problème :** Xcode Cloud n'exécute `ci_scripts/` que s'il est placé à côté du `.xcodeproj` / `.xcworkspace`, ici `ios/App/`. Le script était à la racine, donc ni `npm ci`, ni build web, ni `cap sync`, ni `pod install` n'étaient lancés, et le build échouait sur `Pods-App.release.xcconfig`. 7bbefad avait échoué de la même façon en septembre.
- **Correctif :** `git mv` vers `ios/App/ci_scripts/ci_post_clone.sh` (bit exécutable conservé) et mise à jour de DEPLOY_IOS.md. Le plan citait `ci_scripts/ci_post_clone.sh` à la racine.
- **Fichiers modifiés :** ios/App/ci_scripts/ci_post_clone.sh, DEPLOY_IOS.md
- **Commit :** 32f2672

**2. [Rule 3 - Blocking] keytool en français**
- **Trouvé pendant :** Task 2 (vérification de la signature de l'aab)
- **Problème :** la sortie de `keytool -printcert` est localisée. Elle affiche « Propriétaire : » au lieu de « Owner: », donc le grep du critère ne trouvait rien.
- **Correctif :** contrôle fait sur « Propriétaire » (ou avec une locale anglaise). La signature est confirmée.
- **Fichiers modifiés :** aucun, contrôle seulement

**3. [Rule 3 - Blocking] `am start` à la place de `monkey`**
- **Trouvé pendant :** Task 2 (test de fumée en émulateur)
- **Correctif :** l'app a été lancée par `adb shell am start` (démarrage à froid mesuré à 5,6 s) au lieu de `monkey`. Le résultat est le même : lancement vérifié, process vivant, logcat crash vide.

### Ajustements de périmètre

**4. Relief retiré de la recette iPhone** : après l'option (a) de 03-02, il n'y a plus de relief 3D. Le point 1 de la recette porte sur la carte, les clusters, les filtres et la recherche, avec « relief sans objet ».

**5. Push fait par l'utilisateur, pas par l'agent** : le plan prévoyait un push par l'agent, mais il n'était pas autorisé dans ces sessions. L'utilisateur a poussé deux fois. La première tentative a échoué en 403 parce que le compte `gh` actif était `walliasse`, corrigé par `gh auth switch -u updockapp-wb`.

**6. Vérification `git rev-list --count origin/main..main = 0` non remplie, comme attendu** : après le push de 32f2672, trois commits de documentation sont restés locaux (8d64dbb, le commit de ce SUMMARY et celui de STATE/ROADMAP/REQUIREMENTS). Ils ne touchent que `.planning/`. Le code publié est bien sur `origin`. Pousser ces commits maintenant déclencherait un build Xcode Cloud inutile, ils partiront avec le prochain push.

## Suivis

- **38 alertes `npm audit` transitives** (outillage, ex. `ws`) : hors périmètre, pas de `npm audit fix` global (D-11). À traiter dans un chantier dédié.
- **Recette Android sur appareil physique** : toujours reportée. La réserve est levée par la compilation et l'émulateur seulement (D-08).
- **Délai de Xcode Cloud** : il faut plusieurs minutes entre le push et le début du build. Attendre avant de relancer un build à la main, sinon on crée des doublons comme le build 10.
- **Review store** : à suivre jusqu'à la publication effective de la 1.3.0 sur les deux stores.

## Threat surface

T-03-SC / T-03-05 : montée limitée aux 4 dépendances `@capacitor`, lockfile committé, GHSA corrigé. T-03-06 : `keystore.properties` et `.jks` ne sont pas suivis, et seul le certificat public a été affiché. T-03-07 : les contrôles avant push sont consignés dans 03-RELEVE.md, et `.mcp.json` et `audit/` ne sont jamais indexés. T-03-08 : le hash publié et sa correspondance avec le build recetté sont consignés. Le déplacement du script CI n'ouvre aucune nouvelle surface : c'est le même contenu, enfin exécuté.

## Known Stubs

Aucun.

## Self-Check: PASSED

- FOUND : package.json (1.3.0), android/app/build.gradle (versionCode 9), project.pbxproj (MARKETING_VERSION = 1.3.0), ios/App/ci_scripts/ci_post_clone.sh, 03-RELEVE.md (« ## 3. Release 1.3.0 », soumissions datées)
- FOUND : commits f24b5c2, f311a30, 5aadcb0, 45935de, 32f2672, 8d64dbb

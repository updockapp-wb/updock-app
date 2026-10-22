---
phase: 03-fluidit-au-d-marrage-release
verified: 2026-10-22T00:00:00Z
status: human_needed
score: 4/5 must-haves vérifiés (1 partiel : FLUID-04 ; REL-01 en attente de validation store)
overrides_applied: 0
human_verification:
  - test: "Confirmer la publication effective de la 1.3.0 sur l'App Store et le Play Store"
    expected: "App Store Connect : 1.3.0 (build 9) « Prête à la vente » ; Play Console : versionCode 9 en Production, publiée"
    why_human: "Seule la soumission (2026-10-22) est établie. L'approbation des reviews dépend d'Apple et de Google, hors dépôt."
  - test: "Accepter ou refuser le verdict FLUID-04 (critère chiffré map-idle non atteint)"
    expected: "Décision explicite de l'utilisateur : le ressenti « fluide » et map-load 949 -> 825 ms valent comme amélioration, ou une nouvelle mesure est demandée"
    why_human: "L'exigence dit « meilleure sur chaque indicateur ». map-idle est de 4459 ms Avant contre 4468 ms Après. Le verdict s'appuie sur la validation de l'utilisateur."
overrides_suggested:
  - must_have: "FLUID-04 : la mesure après optimisation est meilleure que la baseline sur chaque indicateur"
    reason: "map-idle est dominé par le flyTo initial de 3500 ms et ne mesure pas le chargement. map-load est meilleur (825 contre 949 ms), le ressenti est « fluide » et le rendu est validé. Le relief n'a jamais existé (pas de source DEM)."
    accepted_by: "à renseigner par l'utilisateur"
    accepted_at: "à renseigner"
---

# Phase 3 : Fluidité au démarrage et release, rapport de vérification

**Objectif de la phase :** l'utilisateur peut zoomer et déplacer la carte sans lag dès l'ouverture de l'app, gain mesuré par rapport à une baseline chiffrée sur device, puis la nouvelle version est publiée sur l'App Store et le Play Store.
**Statut :** human_needed
**Re-vérification :** non (vérification initiale)

Les SUMMARY ne sont pas pris pour preuve. Les points ci-dessous ont été recoupés avec le code, le git et 03-RELEVE.md. Les mesures sur device et les statuts des stores ne se vérifient pas depuis le dépôt : ils reposent sur 03-RELEVE.md et sur les réponses de l'utilisateur.

## Vérité par exigence

| Exigence | Statut | Preuve |
|----------|--------|--------|
| FLUID-01 : baseline chiffrée avant optimisation | VÉRIFIÉ (iPhone) ; Android hors périmètre | `Map.tsx` l.276-278 émet `[perf] map-load` et `[perf] map-idle`. 03-RELEVE.md consigne 3 lancements à froid sur iPhone, build 4ed55e0 : médianes 949 ms et 4459 ms. Pas d'appareil Android (D-03, D-08, risque accepté) : la baseline n'existe que sur iPhone. |
| FLUID-02 : zoom et pan sans lag juste après l'ouverture | VÉRIFIÉ sur la validation utilisateur | Ressenti « fluide » Avant et Après. `fadeDuration={0}` présent (`Map.tsx` l.271), clusters validés par l'utilisateur. Test de fumée Android en émulateur : zoom et pan sans blocage. Aucune mesure de saccades (fps) n'existe : le critère est subjectif. |
| FLUID-03 : cache local des spots au relancement | VÉRIFIÉ | `SpotsContext.tsx` lit `updock_spots_cache` à l'état initial (l.73) et le réécrit à chaque fetch (l.219). Aucun doublon ni clignotement signalé. Pas de modification de code (D-07). |
| FLUID-04 : meilleur que la baseline sur chaque indicateur | PARTIEL, non atteint à la lettre | Voir ci-dessous. |
| REL-01 : version publiée sur les deux stores après recette complète | PARTIEL : soumise, non confirmée publiée | Voir ci-dessous. |

### FLUID-04 : ce qui est mesuré et ce qui repose sur l'utilisateur

- **map-idle (médiane)** : 4459 ms (Avant) contre 4468 ms (Après). Pas d'amélioration, l'écart est dans le bruit. **Critère chiffré non atteint.**
- **Cause :** map-idle (~4,5 s) mesure surtout la fin du `flyTo` de 3500 ms lancé après la géolocalisation. Il ne mesure pas le chargement de la carte. Quand l'idle tombe avant le `flyTo`, il vaut map-load (lancement 2 Avant, lancement 1 Après).
- **map-load (médiane)** : 949 ms contre 825 ms, soit une amélioration numérique de ~13 %. Aucune cause attribuable n'a été trouvée : ce peut être du bruit (bruts Avant 1109/949/815, Après 637/863/825).
- **Levier relief :** sans objet. Le style `satellite-streets-v12` n'a pas de source `mapbox-dem`, donc le relief n'a jamais été rendu. Décision de l'utilisateur (option a) : prop `terrain` et mécanique de différé retirées (32d9c75). Grep confirmé : plus de `TERRAIN_DELAY_MS` ni de `terrain` dans `Map.tsx`. Les must_haves et greps du plan 03-02 sur `terrainEnabled` / `TERRAIN_DELAY_MS` sont donc remplacés par cette décision et ne comptent pas comme échec.
- **Ce qui repose sur l'utilisateur :** le ressenti « fluide », la validation du rendu (globe et brume identiques, clusters sans compteur résiduel, cache OK).
- **Jugement :** l'objectif utilisateur (carte fluide dès l'ouverture) est plausiblement atteint, mais le gain « mesuré par rapport à une baseline » est faible. Il se limite à map-load, sans cause attribuable, et map-idle est inchangé. Le libellé strict de FLUID-04 n'est pas satisfait. Il faut une acceptation explicite de l'utilisateur (override suggéré dans l'en-tête). Le fait que le gain réel soit faible, la baseline étant déjà « fluide », doit rester visible.

### REL-01 : soumis n'est pas publié

Vérifié dans le dépôt :
- Capacitor 8.5.3 (`package.json` : `@capacitor/core ^8.5.3`), `version` 1.3.0, Android `versionCode 9` / `versionName "1.3.0"`, iOS `MARKETING_VERSION = 1.3.0` (Debug et Release).
- `ios/App/ci_scripts/ci_post_clone.sh` existe, exécutable. Le script avait été ignoré à la racine, d'où l'échec du build 8 ; le correctif 32f2672 est sur `origin/main`.
- Le code livré (32f2672) est sur `origin/main`. Les 4 commits locaux non poussés (8d64dbb, 1e116b6, ef22407, a5e0fdc) ne portent que de la documentation `.planning/`, par choix.
- Recette iPhone 7/7 OK, build Android compilé et testé en émulateur (aab signé, logcat sans crash). Pas de recette sur appareil Android (D-08).

Non vérifiable depuis le dépôt :
- Soumission des deux stores le 2026-10-22 (App Store : build Xcode Cloud 9 ; Play Store : versionCode 9). Source : réponse de l'utilisateur « soumis 9 ».
- **Publication effective :** aucune preuve. Les reviews sont en cours. L'objectif dit « publiée ». Le statut « soumise, review en cours » ne le satisfait pas encore. C'est un item humain, pas un échec : il faut confirmer l'approbation et la mise en ligne sur les deux stores.

## Artefacts clés

| Artefact | Statut | Détail |
|----------|--------|--------|
| `src/components/Map.tsx` | VÉRIFIÉ | `fadeDuration={0}`, logs `[perf]` (l.276, 278), relief et différé retirés. |
| `src/context/SpotsContext.tsx` | VÉRIFIÉ | Lecture et écriture du cache `updock_spots_cache`. |
| `ios/App/ci_scripts/ci_post_clone.sh` | VÉRIFIÉ | Présent, exécutable, à côté du workspace. |
| `package.json`, `build.gradle`, `project.pbxproj` | VÉRIFIÉ | 1.3.0, versionCode 9. |
| `03-RELEVE.md` | VÉRIFIÉ | Tableau Avant/Après, cache, release, soumissions. |

Liens clés : le log `[perf]` d'`onLoad` / `onIdle` existe et alimente le relevé. Le cache est lu à l'init et réécrit après le fetch (l.73, l.219). Le script CI est bien exécuté depuis `ios/App/` (build 9 réussi).

## Garde-fous de régression

`tsc -b`, lint, knip, vérification i18n (168 = 168) : verts selon l'orchestrateur. Non relancés ici.

## Revue de code (03-REVIEW.md) : 0 critique, 4 avertissements (consultatifs)

| Id | Constat | Gravité |
|----|---------|---------|
| WR-01 | map-idle mesuré après le `flyTo`, donc indicateur peu fiable (cause du verdict FLUID-04) | Avertissement, lié à FLUID-04 |
| WR-02 | `CURRENT_PROJECT_VERSION = 8` contre le build Xcode Cloud 9 | Avertissement |
| WR-03 | node non épinglé dans `ci_post_clone.sh` | Avertissement |
| WR-04 | la CI dépend du `.env` suivi par git (clés publiques uniquement) | Avertissement |

Aucun marqueur de dette TBD / FIXME / XXX relevé dans les fichiers de code touchés (`Map.tsx` ; les greps sur `Map.tsx` n'en montrent pas).

## Vérification humaine requise

1. **Publication des deux stores.** Tester : consulter App Store Connect et la Play Console. Attendu : 1.3.0 en ligne (build 9 / versionCode 9). Pourquoi humain : décision d'Apple et de Google, hors dépôt.
2. **Acceptation de FLUID-04.** Tester : décider si le ressenti « fluide » et map-load 949 -> 825 ms suffisent malgré map-idle inchangé. Pourquoi humain : le critère chiffré n'est pas atteint ; seul l'utilisateur peut l'accepter (voir l'override suggéré).

## Synthèse

Livré et vérifié dans le dépôt : l'instrumentation, la baseline iPhone, le cache, la carte sans fondu de clusters, la montée Capacitor, la version 1.3.0, la correction du script CI et le code poussé. Ces éléments soutiennent FLUID-01, FLUID-03 et la part « code et soumission » de REL-01.

Deux écarts à la lettre de l'objectif :
- La fluidité repose sur la validation de l'utilisateur ; le gain chiffré est limité à map-load, avec map-idle inchangé. Il manque aussi toute baseline Android.
- La version est soumise, pas confirmée publiée.

Aucun bloqueur de code. Le statut est `human_needed` : on ne peut pas passer à `passed` avant la confirmation des stores et l'acceptation explicite du verdict FLUID-04.

---

_Vérifié : 2026-10-22_
_Vérificateur : Claude (gsd-verifier)_

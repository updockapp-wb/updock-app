---
phase: 03-fluidit-au-d-marrage-release
plan: 02
subsystem: carte / fluidité au démarrage
tags: [perf, mapbox, ios, clusters, cache, fluid-02, fluid-03, fluid-04]
requires:
  - "03-01 (chronométrage [perf] map-load / map-idle, ligne Avant, observation cache)"
provides:
  - "Map.tsx : fadeDuration={0} (compteurs de clusters sans fondu résiduel), prop terrain retirée (aucune source DEM)"
  - "03-RELEVE.md : ligne Après, constats relief et map-idle, verdict FLUID-04, vérification cache après"
affects:
  - "03-03 (release 1.3.0, test de fumée Android D-08)"
tech-stack:
  added: []
  patterns:
    - "Vérifier qu'une source de style existe (map.getSource) avant de bâtir une optimisation dessus"
key-files:
  created:
    - .planning/phases/03-fluidit-au-d-marrage-release/03-02-SUMMARY.md
  modified:
    - src/components/Map.tsx
    - .planning/phases/03-fluidit-au-d-marrage-release/03-RELEVE.md
decisions:
  - "Pas de relief 3D (option a, décision utilisateur) : le style satellite-streets-v12 ne déclare aucune source mapbox-dem, le relief n'a jamais été affiché ; prop terrain et mécanique de différé retirées"
  - "fadeDuration={0} sur <Map> : le compteur d'un cluster divisé disparaît en même temps que son cercle (validé par l'utilisateur)"
  - "Cache des spots OK, SpotsContext.tsx non modifié (D-07)"
  - "FLUID-04 validé sur ressenti fluide + map-load + validation visuelle utilisateur ; le critère chiffré map-idle Après < Avant n'est pas atteint (4468 contre 4459 ms, bruit, map-idle dominé par le flyTo initial de 3500 ms)"
  - "mapbox-gl reste en ^2.x (D-06), pas de montée v3"
metrics:
  duration: "~15 min de reprise (hors attente utilisateur ; tâches 1-2 le 2026-10-17)"
  completed: 2026-10-17
  tasks: 3
  files: 2
requirements: [FLUID-02, FLUID-03, FLUID-04]
---

# Phase 3 Plan 02 : Fluidité au démarrage (relief, clusters, cache) Summary

Carte validée « fluide » sur iPhone dès l'ouverture, compteurs de clusters sans fondu résiduel grâce à `fadeDuration={0}`, cache des spots vérifié sans correction. La prop `terrain` a été retirée : le style satellite ne fournit aucune source DEM, le relief 3D n'a donc jamais été affiché (décision utilisateur, option a).

## Tâches

| Task | Nom | Commit | Fichiers |
|------|-----|--------|----------|
| 1 | Relief 3D différé + `fadeDuration={0}` dans Map.tsx | d72c2b9 | src/components/Map.tsx |
| 2 | Vérification cache, installation iPhone, 3 lancements « Après » | d5d3ccb | 03-RELEVE.md |
| 3 | Validation utilisateur (checkpoint) puis option (a) : retrait de la prop terrain | 32d9c75 | src/components/Map.tsx |
| 3 | Ressenti Après, verdict FLUID-04, vérification cache après | 117f1c8 | 03-RELEVE.md |

## Résultats

- **Avant (4ed55e0)** : map-load médiane 949 ms, map-idle médiane 4459 ms, ressenti « fluide ».
- **Après (d72c2b9)** : map-load médiane 825 ms (bruts 637 / 863 / 825), map-idle médiane 4468 ms (bruts 637 / 4505 / 4468), ressenti « fluide ». Le log `terrain-on` a confirmé à chaque lancement « source mapbox-dem absente du style ».
- **Retour utilisateur (verbatim)** : « fluide, clusters OK, rendu OK, cache OK, (a) ». Rendu globe + brume identique ; le compteur de l'ancien cluster ne persiste plus à la division ; spots immédiats au relancement, sans clignotement ni doublon, login/logout OK.
- **Verdict FLUID-04** : critère chiffré map-idle non atteint (écart dans le bruit). map-idle mesure surtout la fin du `flyTo` initial de 3500 ms vers la position de l'utilisateur, pas le chargement de la carte ; le levier relief était sans objet. FLUID-04 est validé sur le ressenti, map-load et la validation visuelle de l'utilisateur, ce que le relevé dit explicitement.

## Pourquoi pas de nouvelle mesure après l'option (a)

react-map-gl 7.1.7 n'appelle `map.setTerrain` que si `map.getSource(terrain.source)` existe. Comme `mapbox-dem` n'existe pas dans le style, la prop `terrain` n'avait aucun effet, ni avant ni après le différé. La retirer, avec son timer et son état, ne change ni le rendu ni le coût de démarrage : pas de réinstallation sur l'iPhone ni de nouveau relevé. Gates verts après le retrait : `npx tsc -b`, `npm run lint`, `npx knip --no-progress`, `npm run build` (tous en code 0).

## Deviations from Plan

### Décision utilisateur

**1. Relief 3D retiré au lieu d'être différé (option a)**
- **Trouvé pendant :** Task 2 (log `terrain-on` sur iPhone) et lecture du style satellite-streets-v12
- **Problème :** le plan supposait que le style fournissait la source `mapbox-dem` (interfaces, D-05). Ce n'est pas le cas : sources `mapbox-satellite` et `composite` seulement, pas de `terrain` dans le style. Le relief n'a jamais été rendu, et la mention « relief actif » de la ligne Avant était inexacte (corrigée dans 03-RELEVE.md).
- **Choix :** l'utilisateur a choisi (a), garder la carte sans relief. La prop `terrain`, `TERRAIN_DELAY_MS`, `hasEnabledTerrain`, l'état `terrainEnabled`, `terrainTimerRef`, le timer dans `onLoad` et le log `[perf] terrain-on` sont retirés. Globe, fog, `fadeDuration={0}`, logs map-load/map-idle et `flyTo` sont inchangés.
- **Conséquence sur les critères :** les critères d'acceptation de la Task 1 qui cherchent `terrain={terrainEnabled ? …}`, `TERRAIN_DELAY_MS` et `[perf] terrain-on`, l'artefact `contains: "TERRAIN_DELAY_MS"` et les key_links `setTerrainEnabled(true)` / `terrain={terrainEnabled` ne s'appliquent plus. Ils étaient remplis au commit d72c2b9 et sont devenus sans objet à 32d9c75. Les points sur le rendu de la Task 3 et le verdict FLUID-04 portent sur globe + brume, sans relief.
- **Fichiers modifiés :** src/components/Map.tsx, 03-RELEVE.md
- **Commits :** 32d9c75, 117f1c8

### Écart sur le critère de succès

**2. map-idle Après non inférieur à Avant**
- Le must_have « ligne Après meilleure que la ligne Avant sur map-idle » n'est pas rempli (4468 contre 4459 ms). L'itération prévue en Task 3 (différer aussi le fog) n'a pas été lancée : le ressenti était déjà « fluide » et map-idle est dominé par le `flyTo`, donc différer le fog ne l'aurait pas fait baisser. L'utilisateur a validé le résultat en l'état.

### Ajout prévu au plan

- `fadeDuration={0}` (ajout post-03-01 inscrit dans l'objectif du plan) appliqué en Task 1 et validé visuellement par l'utilisateur.

## Threat surface

T-03-03 : SpotsContext.tsx n'est pas modifié. Le re-fetch au login/logout et la réécriture du cache (e7f38fd) restent en place, et l'utilisateur a validé le login/logout. T-03-04 : sans objet, le timer et le listener du relief ont été retirés. Aucune nouvelle surface.

## Known Stubs

Aucun. La section « Release 1.3.0 » de 03-RELEVE.md est volontairement vide et sera remplie par le plan 03-03.

## Self-Check: PASSED

- FOUND: src/components/Map.tsx, .planning/phases/03-fluidit-au-d-marrage-release/03-RELEVE.md, .planning/phases/03-fluidit-au-d-marrage-release/03-02-SUMMARY.md
- FOUND: commits d72c2b9, d5d3ccb, 32d9c75, 117f1c8
- `git diff 4ed55e0 -- src/context/SpotsContext.tsx package.json` vide (cache non modifié, mapbox-gl ^2.x)

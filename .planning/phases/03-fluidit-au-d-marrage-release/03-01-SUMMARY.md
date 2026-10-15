---
phase: 03-fluidit-au-d-marrage-release
plan: 01
subsystem: carte / mesures de performance
tags: [perf, baseline, mapbox, ios, fluid-01]
requires: []
provides:
  - "Chronométrage [perf] map-load / map-idle dans Map.tsx (une fois par session)"
  - "03-RELEVE.md : protocole de mesure + ligne Avant complète + observation cache"
affects:
  - "03-02 (optimisations + ligne Après + correction fadeDuration)"
  - "03-03 (section Release 1.3.0 du relevé)"
tech-stack:
  added: []
  patterns:
    - "Flag module (hasLoggedStartupPerf) pour logger une seule fois par session, même motif que hasFlownToUserLocation"
    - "Mesure à froid via xcrun devicectl --console + grep [perf], logs bruts dans le scratchpad"
key-files:
  created:
    - .planning/phases/03-fluidit-au-d-marrage-release/03-RELEVE.md
  modified:
    - src/components/Map.tsx
decisions:
  - "Baseline Avant (build 4ed55e0, globe+fog+relief actifs) : map-load médiane 949 ms, map-idle médiane 4459 ms, ressenti fluide"
  - "Cache des spots OK à la baseline ; artefact de fondu des compteurs de clusters au zoom (fadeDuration mapbox ~300 ms) à corriger en 03-02 par fadeDuration={0}"
metrics:
  duration: "~30 min (hors attente utilisateur)"
  completed: 2026-10-15
  tasks: 3
  files: 2
requirements: [FLUID-01]
---

# Phase 3 Plan 01 : Baseline « carte prête » Summary

Chronométrage `[perf] map-load` / `[perf] map-idle` posé dans Map.tsx sans changement de rendu, et baseline iPhone relevée avant toute optimisation : map-load médiane 949 ms, map-idle médiane 4459 ms, ressenti « fluide », cache des spots OK.

## Tâches

| Task | Nom | Commit | Fichiers |
|------|-----|--------|----------|
| 1 | Chronométrage « carte prête » dans Map.tsx + création 03-RELEVE.md | 4ed55e0 | src/components/Map.tsx, 03-RELEVE.md |
| 2 | 3 lancements à froid sur iPhone, ligne Avant remplie | fde1d55 | 03-RELEVE.md |
| 3 | Ressenti baseline + observation cache (checkpoint utilisateur) | f0c642d | 03-RELEVE.md |

## Résultats

- **Avant (4ed55e0)** : map-load bruts 1109 / 949 / 815 ms (médiane 949) ; map-idle bruts 4769 / 949 / 4459 ms (médiane 4459). Au lancement 2, idle est survenu dès le load.
- **Ressenti** : « fluide » (« ça me paraît bien, même plus rapide qu'avant »).
- **Cache (FLUID-03, entrée pour 03-02)** : aucun défaut de chargement, clignotement ou doublon des spots.
- **Artefact signalé** : au zoom, quand un cluster se divise (« 11 » vers « 8 » + « 3 »), le compteur « 11 » reste visible un court instant après l'apparition des enfants. Cause probable : fondu par défaut des couches symbol de mapbox-gl (`fadeDuration` ~300 ms) alors que les cercles changent instantanément. Correction prévue en 03-02 (`fadeDuration={0}` sur `<Map>`), à vérifier par l'utilisateur à la recette Après.

## Deviations from Plan

None - plan executed exactly as written. (L'artefact de transition des clusters est hors périmètre de ce plan, qui n'autorise aucune optimisation avant la baseline : il est consigné dans 03-RELEVE.md §2 et reporté au plan 03-02.)

## Known Stubs

Aucun. Les lignes « Après », « Vérification après » et « Release 1.3.0 » de 03-RELEVE.md sont volontairement vides et seront remplies par les plans 03-02 et 03-03.

## Self-Check: PASSED

- FOUND: src/components/Map.tsx, .planning/phases/03-fluidit-au-d-marrage-release/03-RELEVE.md
- FOUND: commits 4ed55e0, fde1d55, f0c642d

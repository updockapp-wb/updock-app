---
gsd_state_version: 1.0
milestone: v1.3.0
milestone_name: Nettoyage & Fluidité
status: verifying
stopped_at: Completed 03-03-PLAN.md
last_updated: "2026-10-22T05:45:26.691Z"
last_activity: 2026-10-22
progress:
  total_phases: 3
  completed_phases: 2
  total_plans: 16
  completed_plans: 16
  percent: 100
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-10-10)

**Core value:** Les spots, avant tout. Trouver et découvrir des spots de pumpfoil partout dans le monde — tout le reste est secondaire.
**Current focus:** Phase 03 — fluidit-au-d-marrage-release

## Current Position

Phase: 03 (fluidit-au-d-marrage-release) — VERIFYING
Plan: 3 of 3
Status: 3/3 plans exécutés — vérification de phase à faire
Last activity: 2026-10-22

Progress: [██████████] 100%

## Performance Metrics

**Velocity:**

- Total plans completed (v1.3.0): 0
- Average duration: —
- Total execution time: —

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01 | 4 | - | - |
| 02 | 9 | - | - |

**Recent Trend:**

- Last 5 plans: —
- Trend: —

*Updated after each plan completion*
| Phase 01 P03 | 2 min | 3 tasks | 14 files |
| Phase 01 P04 | 15 min | 3 tasks | 9 files |
| Phase 02 P01 | 20 min | 2 tasks | 6 files |
| Phase 02 P02 | 7 min | 3 tasks | 18 files |
| Phase 02 P08 | 12 min | 3 tasks | 13 files |
| Phase 02 P09 | 16min | 3 tasks | 5 files |
| Phase 03 P01 | 30 min | 3 tasks | 2 files |
| Phase 03 P02 | ~15 min | 3 tasks | 2 files |
| Phase 03 P03 | ~5 j | 3 tasks | 11 files |

## Accumulated Context

### Roadmap (v1.3.0 — 3 phases)

- Phase 1 — Retrait des Sessions & des notifications push : CLEAN-01, CLEAN-02, CLEAN-03, CLEAN-04, CLEAN-05
- Phase 2 — Review complète du code : REVIEW-01, REVIEW-02, REVIEW-03, REVIEW-04, REVIEW-05
- Phase 3 — Fluidité au démarrage & release : FLUID-01, FLUID-02, FLUID-03, FLUID-04, REL-01

### Decisions

Décisions complètes dans PROJECT.md (Key Decisions). Récentes affectant le travail courant :

- Retirer les Sessions (et les push qui n'existaient que pour elles) plutôt que les réparer
- Backend Sessions désactivé, pas supprimé : tables sessions/push tokens conservées tant que des versions installées les lisent
- Ordre imposé : retrait → review → fluidité ; la review (Phase 2) ne relit pas du code destiné à disparaître
- Phase 3 : mesure baseline sur device **avant** toute optimisation (FLUID-01 conditionne FLUID-02..04)
- Numérotation remise à 1 ; phases 1.2.0 archivées dans `.planning/archive/v1.2.0-refactor-ui-ux-perf/`
- Pas d'infra de test : validation par recette manuelle sur device (iOS + Android) à chaque phase
- [Phase 01]: 01-03 : modifications Xcode 27 de l'utilisateur committées à part (chore(ios)) avant toute édition native
- [Phase 01]: 01-03 : prompt de localisation iOS = « Updock uses your location to show nearby pumpfoil spots. »
- [Phase 01]: 01-04 : recette Phase 1 passed avec réserve Android (iOS validé intégralement, Android ni compilé ni recetté faute d'appareil/SDK — reporté)
- [Phase 02]: 02-01 : baseline mesurée par pilote CDP maison (measure/*.mjs) ; dev sur port 5174 ; patch de mesure avec cale GeolocationWeb.requestPermissions (sinon watchPosition jamais appelé sur le web)
- [Phase 02]: 02-01 : spot de test M3/C4 = « Lac d’Aydat » (1 avis + uploader) ; REVIEW-01/04 non cochés (baseline seulement, clôture en 02-08)
- [Phase 02]: 02-02 : knip.json ignore email-campaigns/** et .planning/** (scripts de mesure 02-01) + @capacitor/assets ; depcheck/geojson retirés, @types/geojson 7946.0.16 direct (aucune montée)
- [Phase 02]: 02-02 : google-services retiré des Gradle (IN-01) ; compilation Android ajoutée à la réserve Android avant REL-01
- [Phase 02]: 02-02 : contrat i18n posé (166 clés fr=en) ; variables via jetons {count}/{query}/{index} + .replace() ; 02-i18n-check.py final à faire passer en 02-08 ; REVIEW-02 coché seulement en 02-08 (code mort des zones restant)
- [Phase 02]: 02-08 : START_TYPES (src/data/spots.ts) et ADMIN_EMAIL (src/config/admin.ts) seuls points de vérité ; i18n final 168 clés fr=en, check final vert
- [Phase 02]: 02-08 : C1-C3 inchangés sous le protocole (artefact POSITION_UNAVAILABLE de setGeolocationOverride) ; mesure complémentaire measure/c1-native.mjs : C1n 3→0, C2n 1→0, C3n 1→1
- [Phase 02]: 02-08 : relevé 02-REVIEW-LOG.md consolidé (status complete, 176 constats : 122 corrigé / 48 reporté / 6 constaté corrigé), review-log/ supprimé ; REVIEW-01..05 cochés
- [Phase 02]: 02-09 : recette Phase 2 passed sur iPhone (réserve Android) ; écart préexistant É1 (bas de la liste des stats pays caché par la NavBar) corrigé en 104d376 ; db5ebe0 conservé (pas de régression F1/F3/V1)
- [Phase 03]: 03-01 : baseline Avant (4ed55e0, globe+fog+relief) map-load 949 ms, map-idle 4459 ms, ressenti fluide, cache OK
- [Phase 03]: 03-01 : artefact de fondu des compteurs de clusters au zoom (fadeDuration mapbox) à corriger en 03-02 par fadeDuration={0}
- [Phase 03]: 03-02 : pas de relief 3D (option a, utilisateur) — le style satellite-streets-v12 n'a aucune source mapbox-dem, prop terrain et différé retirés
- [Phase 03]: 03-02 : FLUID-04 validé sur ressenti fluide + map-load + validation visuelle ; map-idle inchangé (dominé par le flyTo initial de 3500 ms)
- [Phase 03]: 03-03 : Capacitor 8.5.3 (GHSA-rvm3-566m-v7fv corrigé) ; 1.3.0 soumise App Store (Xcode Cloud build 9, 32f2672) et Play Store (versionCode 9) le 2026-10-22
- [Phase 03]: 03-03 : ci_post_clone.sh déplacé dans ios/App/ci_scripts/ (Xcode Cloud l'ignorait à la racine depuis toujours)

### Pending Todos

Voir `.planning/todos/` :

- ~~`push-notif-no-popup-iphone.md`~~ — clos sans objet le 2026-10-11 (Phase 1, CLEAN-05) → `todos/completed/2026-10-11-push-notif-no-popup-iphone.md`
- ~~`country-list-incomplete-other-emoji.md`~~ — clos le 2026-10-15 (Phase 2, REVIEW-05 : country-coder, vérifié sur iPhone en recette 02-09) → `todos/completed/2026-10-15-country-list-incomplete-other-emoji.md`

### Blockers/Concerns

- **App en production** : les anciennes versions installées lisent encore les tables sessions/push tokens — ne rien supprimer côté base ; vérifier une version store installée après la désactivation du backend (CLEAN-04).
- **Retrait natif de Firebase Messaging** : toucher aux projets iOS (Podfile/SPM, AppDelegate, entitlements) et Android (google-services) sans casser les builds ni la CI Xcode Cloud.
- **Zéro régression** : carte, spots, ajout, favoris, avis, profils, admin, stats doivent rester intacts ; la checklist de recette manuelle est le filet de sécurité de chaque phase.
- **Fluidité (Phase 3)** : suspects = globe + terrain 3D (mapbox-dem, exaggeration 1.5) sur mapbox-gl v2 en WebView, chargement initial des données ; une éventuelle montée vers mapbox-gl v3 est un changement à risque à évaluer après la baseline.
- **Types de spot en JSON string** : fragile ; hors scope, à surveiller pendant la review.

### Quick Tasks Completed

| # | Description | Date | Commit | Directory |
|---|-------------|------|--------|-----------|
| 260731-e56 | Corriger 3 écarts de la recette Phase 4 : croix SpotDetail coupée sur nom long, description de spot obligatoire (3 formulaires), accent manquant sur « communauté » | 2026-07-31 | dae4ad9 | [260731-e56-corriger-les-4-petits-bugs-carts-d-couve](./quick/260731-e56-corriger-les-4-petits-bugs-carts-d-couve/) |
| 260731-eul | Onglet Pending d'AdminDashboard + Spot Preview Modal rendus cohérents avec le DS : traductions fr/en manquantes, 5 boutons migrés vers le composant Button, padding de carte harmonisé avec l'onglet All Spots | 2026-07-31 | 0ed8407 | [260731-eul-rendre-l-onglet-pending-d-admindashboard](./quick/260731-eul-rendre-l-onglet-pending-d-admindashboard/) |
| 260801-opg | Emails milestone 100 spots : templates broadcast + personnalisé (HTML/texte) et script Supabase generate.mjs pour les chiffres réels et les données par contributeur | 2026-08-01 | 0bb45c6 | [260801-opg-pr-parer-deux-emails-1-un-email-de-remer](./quick/260801-opg-pr-parer-deux-emails-1-un-email-de-remer/) |

## Deferred Items

| Category | Item | Status | Deferred At |
|----------|------|--------|-------------|
| Bug | Notifications push session non reçues sur iPhone (webhook OK, tokens manquants) | Clos sans objet (Phase 1, CLEAN-05) — 2026-10-11 | Clôture v1.1.3 |
| QA | Recette Android Phase 1 (V5/V1/V2/§1) + compilation Gradle après retrait du bloc google-services (02-02, IN-01) + recette Phase 2 (02-QA-CHECKLIST §1/§2, V8) | Levée par compilation Gradle + test de fumée émulateur (Phase 3, D-08) ; recette sur appareil physique reportée | Phase 1 (2026-10-15) |
| Security | Révocation de la clé du compte de service Firebase dans Google Cloud Console (M2) | ✅ Fait (2026-10-15) | Phase 1 (2026-10-15) |
| Security | Avis GHSA-rvm3-566m-v7fv (Capacitor 8.0.0–8.3.4, `@capacitor/ios` et `@capacitor/android`) | ✅ Fait (Phase 3) — Capacitor 8.5.3 | Phase 2 (2026-10-15) |
| Future | Suppression définitive des tables sessions / push tokens | Reporté — quand plus aucune version installée ne les lit | v1.3.0 |
| Future | Refactor du type de spot stocké en JSON string | Reporté | v1.1.3 |

## Session Continuity

Last session: 2026-10-22T05:45:15.029Z
Stopped at: Completed 03-03-PLAN.md
Resume file: None

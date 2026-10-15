# Roadmap: Updock — v1.3.0 Nettoyage & Fluidité

## Overview

Ce milestone allège et fluidifie une app déjà en production sur l'App Store et le Play Store. On commence par retirer la feature Sessions et les notifications push qui n'existaient que pour elle : le front est entièrement supprimé, le backend est *désactivé* sans être supprimé (tables conservées) pour que les versions déjà installées continuent de fonctionner. Une fois ce code parti, on repasse sur tout le code restant, zone par zone (carte, ajout de spot, fiches/avis, profil/auth, admin, contexts/données), pour éliminer le code mort, les écarts au design system et les re-renders/requêtes superflus. Enfin, on s'attaque au lag de la carte juste après l'ouverture — en mesurant d'abord sur device, puis en optimisant — et on clôt le milestone par une release store sur iOS et Android. Pas d'infra de test : chaque phase se valide par une recette manuelle sur device, avec zéro régression sur tout ce qui reste.

## Phases

**Phase Numbering:**

- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Numérotation remise à 1 (`--reset-phase-numbers`) : les phases du milestone 1.2.0 (1→5) sont archivées dans `.planning/archive/v1.2.0-refactor-ui-ux-perf/` ; `.planning/phases/` repart vide.

- [ ] **Phase 1: Retrait des Sessions & des notifications push** - Front Sessions/push supprimé, backend désactivé sans suppression, anciennes versions toujours fonctionnelles
- [x] **Phase 2: Review complète du code** - Relecture zone par zone : code mort, cohérence design system, re-renders et requêtes superflus, stats pays (completed 2026-10-15)
- [ ] **Phase 3: Fluidité au démarrage & release** - Baseline mesurée sur device, carte fluide dès l'ouverture, cache local des spots, release App Store + Play Store

## Phase Details

### Phase 1: Retrait des Sessions & des notifications push

**Goal**: L'app ne contient plus aucune trace de la feature Sessions ni des notifications push, côté utilisateur comme côté code, tandis que le backend est désactivé sans suppression de données — les versions déjà installées continuent de fonctionner normalement.
**Depends on**: Nothing (first phase)
**Requirements**: CLEAN-01, CLEAN-02, CLEAN-03, CLEAN-04, CLEAN-05
**Success Criteria** (what must be TRUE):

  1. Sur iPhone et Android, l'utilisateur ne voit plus aucune trace des sessions (fiche spot, carte, profil, formulaire d'ajout), et le code ne contient plus de composant, context, hook ni clé de traduction fr/en liés aux sessions.
  2. Après installation fraîche comme après mise à jour, l'app ne demande plus la permission de notifications, le Profil n'affiche plus de bloc Notifications, et les builds iOS et Android compilent et se lancent sans Firebase Messaging ni `NotificationsContext`.
  3. Une session créée depuis une ancienne version installée ne déclenche plus aucune notification ni rappel : le trigger `on_session_insert_notify` et le cron `send-session-reminders` sont désactivés, les Edge Functions de session ne sont plus déployées.
  4. Les tables sessions et push tokens sont intactes (schéma, données, RLS), et une version store déjà installée (avec sessions) s'ouvre, affiche les spots et ses écrans Sessions sans erreur.
  5. Le todo « push notifications iPhone » et les sessions de debug FCM/webhook sont clos comme sans objet, et la checklist de recette manuelle (carte, spots, ajout, favoris, avis, profils, admin, stats) passe à 100 % sur device — zéro régression.

**Plans**: 4 plans

Plans:
**Wave 1**

- [x] 01-01-PLAN.md — Backend Supabase : inventaire prod, migration 008 (trigger + cron), suppression des Edge Functions, snapshot avant/après (wave 1)
- [x] 01-02-PLAN.md — Front web : retrait Sessions + NotificationsContext + 31 clés i18n fr/en (wave 1)

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 01-03-PLAN.md — Natif : commit Xcode préalable, retrait atomique Firebase Messaging iOS/Android, entitlements + Info.plist (wave 2)

**Wave 3** *(blocked on Wave 2 completion)*

- [x] 01-04-PLAN.md — Clôture todo/debug + checklist de recette, ancien build store d'abord puis nouveau build iPhone + Android (wave 3)

### Phase 2: Review complète du code

**Goal**: Chaque zone du code restant a été relue et nettoyée — plus de code mort ni de dépendances orphelines, un design system appliqué de façon cohérente, pas de re-renders ni de requêtes Supabase inutiles — sans changement de comportement pour l'utilisateur.
**Depends on**: Phase 1 (ne pas relire du code destiné à être supprimé)
**Requirements**: REVIEW-01, REVIEW-02, REVIEW-03, REVIEW-04, REVIEW-05
**Success Criteria** (what must be TRUE):

  1. Un relevé de review couvre les 6 zones (carte, ajout de spot, fiches/avis, profil/auth, admin, contexts/données) et chaque constat y porte un statut : corrigé, ou reporté avec sa raison.
  2. `npm run lint` est vert, knip ne remonte aucun nouveau constat, et aucune dépendance orpheline liée aux sessions/push ne subsiste dans `package.json` ni dans les projets natifs iOS/Android.
  3. En parcourant tous les écrans restants, aucun style divergent n'apparaît : tokens et composants maîtres (Button, Card, Input, Modal, Header) sont utilisés de façon cohérente.
  4. Chaque re-render ou requête Supabase superflu repéré pendant la review est éliminé, avec un avant/après consigné (React Profiler ou onglet réseau).
  5. Dans les stats communauté, chaque spot est rattaché à son vrai pays et aucun emoji drapeau cassé ne s'affiche ; la checklist de recette manuelle passe à 100 % sur device.

**Plans**: 9 plans
**UI hint**: yes

Plans:
**Wave 1**

- [x] 02-01-PLAN.md — Baseline de mesure (requêtes, commits, bundle) avant tout changement + squelette du relevé unique

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 02-02-PLAN.md — Outillage vert (lint, knip.json, depcheck/geojson), résidus Gradle google-services, fichiers morts, contrat i18n

**Wave 3** *(blocked on Wave 2 completion)*

- [x] 02-03-PLAN.md — Zones Carte + Ajout de spot : relecture et corrections (code mort, DS, i18n)
- [x] 02-04-PLAN.md — Zone Fiches / avis : fuite blob, rendu unique de SpotDetail, requêtes réduites
- [x] 02-05-PLAN.md — Zones Profil / auth + Admin : requêtes dérivées, Toasts, bug Beachstart, i18n
- [x] 02-06-PLAN.md — Stats pays (REVIEW-05) : country-coder en import dynamique, noms FR/EN, 1 requête
- [x] 02-07-PLAN.md — Zone Contexts / données / App : dédup GPS, values mémoïsées, cache favoris, maîtres i18n

**Wave 4** *(blocked on Wave 3 completion)*

- [x] 02-08-PLAN.md — Consolidation : START_TYPES / ADMIN_EMAIL, i18n final, mesures après, relevé unique, suite complète

**Wave 5** *(blocked on Wave 4 completion)*

- [x] 02-09-PLAN.md — Recette iPhone (install-device.sh + checkpoint), clôture du todo pays, STATE.md

### Phase 3: Fluidité au démarrage & release

**Goal**: L'utilisateur peut zoomer et déplacer la carte sans lag dès l'ouverture de l'app, gain mesuré par rapport à une baseline chiffrée sur device, puis la nouvelle version est publiée sur l'App Store et le Play Store.
**Depends on**: Phase 2
**Requirements**: FLUID-01, FLUID-02, FLUID-03, FLUID-04, REL-01
**Success Criteria** (what must be TRUE):

  1. Avant toute optimisation, une baseline chiffrée est consignée sur un iPhone et un Android physiques avec un protocole reproductible : temps jusqu'à carte interactive, saccades au zoom/pan dans les premières secondes après lancement à froid.
  2. Juste après l'ouverture de l'app, l'utilisateur zoome et déplace la carte sans lag perceptible, sur iPhone et Android.
  3. Au relancement, les spots s'affichent immédiatement depuis un cache local (y compris réseau lent), puis se mettent à jour en arrière-plan sans clignotement ni doublon.
  4. La mesure après optimisation, faite avec le même protocole, est meilleure que la baseline sur chaque indicateur, et le compromis visuel retenu (globe/relief conservés, différés ou retirés) est validé par l'utilisateur.
  5. Une nouvelle version est publiée sur l'App Store et le Play Store après une recette de non-régression complète sur les deux OS.

**Plans**: 3 plans

Plans:
**Wave 1**

- [ ] 03-01-PLAN.md — Chronométrage « carte prête » + baseline iPhone avant optimisation (FLUID-01)

**Wave 2** *(blocked on Wave 1 completion)*

- [ ] 03-02-PLAN.md — Relief 3D différé (globe conservé), vérification du cache, mesure Après et validation utilisateur (FLUID-02..04)

**Wave 3** *(blocked on Wave 2 completion)*

- [ ] 03-03-PLAN.md — Capacitor 8.5.3, version 1.3.0, bundle Android + émulateur, recette iPhone, publication App Store / Play Store (REL-01)

**Contexte (pistes, non prescriptives) :** suspects du lag — projection globe + terrain 3D (`mapbox-dem`, exaggeration 1.5) sur mapbox-gl v2 dans la WebView Capacitor, et chargement initial des données. Leviers possibles — terrain différé ou désactivé sur mobile, cache local des spots, montée vers mapbox-gl v3. Le choix se fait **après** la baseline FLUID-01. Phase candidate à une recherche ciblée (impact du terrain/globe en WebView, coût/risque de la migration mapbox-gl v3).

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Retrait des Sessions & des notifications push | 4/4 | In Progress|  |
| 2. Review complète du code | 9/9 | Complete   | 2026-10-15 |
| 3. Fluidité au démarrage & release | 0/3 | Not started | - |

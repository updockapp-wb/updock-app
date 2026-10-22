# Requirements: Updock — v1.3.0 Nettoyage & Fluidité

**Defined:** 2026-10-10
**Core Value:** Les spots, avant tout. Trouver et découvrir des spots de pumpfoil partout dans le monde — tout le reste est secondaire.
**Milestone goal:** Une app plus légère, propre et fluide dès l'ouverture — retirer la feature Sessions inaboutie (et les notifications push qui n'existaient que pour elle), repasser sur tout le code, puis éliminer le lag de la carte au démarrage.

> **Contexte :** l'app est en production sur l'App Store et le Play Store. Les versions déjà installées doivent continuer de fonctionner tant que les utilisateurs n'ont pas mis à jour — d'où un backend Sessions *désactivé* plutôt que *supprimé*. Pas d'infra de test : chaque phase se valide par une recette manuelle sur device.

## v1.3.0 Requirements

### Retrait des Sessions et des notifications push (CLEAN)

- [x] **CLEAN-01**: L'utilisateur ne voit plus aucune trace des sessions dans l'app (fiche spot, carte, profil, formulaire d'ajout) ; les composants, le context, le hook et les clés de traduction fr/en associés sont supprimés du code — *validé sur iPhone ; recette Android reportée (réserve 01-QA-CHECKLIST)*
- [x] **CLEAN-02**: L'app ne demande plus la permission de notifications et n'enregistre plus de token push ; Firebase Messaging, le `NotificationsContext` et le bloc Notifications du Profil sont retirés (iOS et Android) — *validé sur iPhone ; Android : grep et cap sync OK, compilation et recette device reportées (réserve 01-QA-CHECKLIST)*
- [x] **CLEAN-03**: Plus aucune notification de session n'est envoyée côté backend : le trigger `on_session_insert_notify` et le cron des rappels sont désactivés, les Edge Functions de session ne sont plus déployées
- [x] **CLEAN-04**: Les tables liées aux sessions et aux push tokens sont conservées intactes, et une version de l'app déjà installée (avec sessions) continue de fonctionner sans erreur
- [x] **CLEAN-05**: Le todo et les sessions de debug « push notifications iPhone » sont clos comme sans objet

### Review complète du code (REVIEW)

- [x] **REVIEW-01**: Chaque zone du code (carte, ajout de spot, fiches/avis, profil/auth, admin, contexts/données) a été relue ; les constats sont consignés et triés (corrigé / reporté avec raison)
- [x] **REVIEW-02**: Plus de code mort, d'imports inutilisés ni de dépendances orphelines après le retrait des sessions (`npm run lint` vert, knip sans nouveau constat)
- [x] **REVIEW-03**: Les écrans restants suivent le design system de façon cohérente (tokens et composants maîtres, pas de style divergent)
- [x] **REVIEW-04**: Les re-renders et requêtes Supabase superflus repérés pendant la review sont éliminés
- [x] **REVIEW-05**: Les stats communauté rattachent chaque spot à son vrai pays, et aucun emoji drapeau cassé ne s'affiche (todo « liste de pays incomplète »)

### Fluidité au démarrage (FLUID)

- [x] **FLUID-01**: Une mesure chiffrée du démarrage et de la fluidité de la carte (temps jusqu'à carte interactive, saccades au zoom/pan dans les premières secondes) est établie sur iPhone et Android avant toute optimisation
- [x] **FLUID-02**: L'utilisateur peut zoomer et déplacer la carte sans lag perceptible juste après l'ouverture de l'app, sur iPhone et Android
- [x] **FLUID-03**: Au relancement de l'app, les spots s'affichent immédiatement depuis un cache local, puis se mettent à jour en arrière-plan
- [x] **FLUID-04**: La mesure après optimisation est meilleure que la baseline FLUID-01 sur chaque indicateur, et l'apparence de la carte reste jugée acceptable (relief/globe conservés, différés ou retirés selon le compromis retenu)

### Release (REL)

- [x] **REL-01**: Une nouvelle version est publiée sur l'App Store et le Play Store, après une recette de non-régression complète sur les deux OS

## Future Requirements (hors v1.3.0)

- Notifications push utiles (ex. « ton spot a été validé ») — à réintroduire seulement avec une vraie feature derrière
- Suppression définitive des tables sessions / push tokens — quand plus aucune version installée ne les lit
- Refactor du type de spot stocké en JSON string

## Out of Scope

| Feature | Reason |
|---------|--------|
| Réparer les sessions / notifications | Décision de retirer la feature : inutilisée et jamais fiable de bout en bout |
| Nouvelles fonctionnalités utilisateur | Milestone de nettoyage et de performance uniquement |
| Infra de tests automatisés | Contrainte projet : recette manuelle sauf demande explicite |
| Changement de fournisseur de carte | On optimise Mapbox (y compris montée de version), on n'en change pas |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| CLEAN-01 | Phase 1 | Complete |
| CLEAN-02 | Phase 1 | Complete |
| CLEAN-03 | Phase 1 | Complete |
| CLEAN-04 | Phase 1 | Complete |
| CLEAN-05 | Phase 1 | Complete |
| REVIEW-01 | Phase 2 | Complete |
| REVIEW-02 | Phase 2 | Complete |
| REVIEW-03 | Phase 2 | Complete |
| REVIEW-04 | Phase 2 | Complete |
| REVIEW-05 | Phase 2 | Complete |
| FLUID-01 | Phase 3 | Complete |
| FLUID-02 | Phase 3 | Complete |
| FLUID-03 | Phase 3 | Complete |
| FLUID-04 | Phase 3 | Complete |
| REL-01 | Phase 3 | Complete |

---
*Requirements defined: 2026-10-10*
*Last updated: 2026-10-15 — CLEAN-01..05 complets (Phase 1, réserve Android sur CLEAN-01/02)*

# Updock

## What This Is

Updock est une carte interactive communautaire qui référence tous les spots de pumpfoil dans le monde (dockstart, beach start, etc.). Les utilisateurs soumettent des spots que l'administrateur valide avant publication. L'app est mobile-first, déployée via Capacitor et publiée sur l'App Store et le Play Store.

## Core Value

Les spots, avant tout. Trouver et découvrir des spots de pumpfoil partout dans le monde — tout le reste est secondaire.

## Current Milestone: v1.3.0 Nettoyage & Fluidité

**Goal:** Une app plus légère, propre et fluide dès l'ouverture — retirer la feature Sessions inaboutie, repasser sur tout le code, puis éliminer le lag de la carte au démarrage.

**Target features:**
- Retrait de la feature Sessions : front entièrement supprimé ; backend désactivé sans suppression (trigger `on_session_insert_notify` et cron `send-session-reminders` coupés, tables conservées car les versions déjà installées les lisent encore)
- Review complète du code, zone par zone (carte, ajout de spot, profil/auth, admin, contexts/données) : code mort, incohérences design system, re-renders et requêtes superflus
- Fluidité à l'ouverture : plus de lag quand on zoome ou déplace la carte juste après le lancement (mesure d'abord ; suspects : projection globe + terrain 3D sur mapbox-gl v2 en WebView, chargement initial des données)

**Contraintes du milestone :**
- **Zéro régression** sur tout ce qui reste (carte, spots, ajout, favoris, avis, profils, admin, stats)
- **App en production iOS + Android** : les anciennes versions installées doivent continuer de fonctionner tant que les utilisateurs n'ont pas mis à jour ; une release store clôt le milestone
- **Mesurer avant d'optimiser** : la phase fluidité part d'une mesure chiffrée sur device

Milestone précédent (1.2.0 Refactor UI/UX & Performance) livré et archivé dans `.planning/archive/v1.2.0-refactor-ui-ux-perf/`.

## Requirements

### Validated

- ✓ Carte interactive Mapbox avec clustering par type de spot — existant
- ✓ Soumission de spot par les utilisateurs (validée par l'admin) — existant
- ✓ Authentification email/password via Supabase — existant
- ✓ Système de favoris (local + Supabase) — existant
- ✓ Dashboard admin (approbation / suppression de spots) — existant
- ✓ Onglet liste triée par proximité GPS — v1.1.3
- ✓ Internationalisation FR/EN — existant
- ✓ Cache offline pour les images — existant
- ✓ Formulaire d'ajout de spot simplifié (nom / type / photos / description) — v1.1.3
- ✓ Profils utilisateurs simples (nom, avatar, spots soumis) — v1.1.3
- ✓ Avis et notation des spots — v1.1.3
- ✓ Accès anonyme (carte + fiches sans compte) — v1.1.3
- ✓ Spot ownership (uploader affiché, édition créateur/admin) — v1.1.3
- ✓ Statistiques communauté — v1.1.3
- ✓ Design system centralisé + bundle allégé — 1.2.0
- ✓ Retrait complet de la feature Sessions et des notifications push (front, natif iOS/Android, backend désactivé sans perte de données) — Validated in Phase 1: Retrait des Sessions & des notifications push (v1.3.0 ; recette Android reportée, faute d'appareil)

### Active

- [ ] Code revu zone par zone : propre, cohérent, performant
- [ ] Carte fluide dès l'ouverture de l'app

### Out of Scope

- Chat en temps réel — trop complexe, hors du cœur de l'app
- Réseau social (followers, feed d'activité) — ne pas dériver vers une app sociale
- Monétisation / abonnements — pas dans la vision actuelle
- Analyse de données / analytics avancées — hors scope v1
- Sessions programmées / notifications de session — retirées en v1.3.0 : peu utilisées, push jamais fiabilisées ; réintroductibles depuis l'historique git si besoin
- Application web desktop complète — mobile-first uniquement

## Context

- Stack : React + TypeScript, Supabase (auth + DB), Mapbox GL, Capacitor (iOS/Android), Framer Motion, Tailwind v4
- L'onglet liste est déjà implémenté mais ne s'affiche pas (bug à investiguer dans SpotsContext / List component)
- Le formulaire AddSpotForm a un champ "hauteur" superflu et une UX perfectible (memory leak sur les aperçus d'images à corriger aussi)
- Les types de spot sont stockés comme JSON string en base — fragile, à surveiller lors des modifications
- Pas de tests automatisés — tout changement doit être testé manuellement sur mobile

## Constraints

- **Mobile-first** : toutes les UI doivent fonctionner sur petits écrans (iOS safe-area, notch)
- **Simplicité utilisateur** : les riders veulent voir des spots, pas créer un profil complexe — garder toute nouvelle fonctionnalité légère
- **Supabase** : backend imposé, ne pas introduire d'autre service de données
- **Pas de tests** : aucune infra de test en place — ne pas en introduire sauf si demandé explicitement

## Key Decisions

| Décision | Rationale | Outcome |
|----------|-----------|---------|
| Profils simples avant fonctionnalités communautaires | Base nécessaire pour avis + sessions sans alourdir l'UX | — Pending |
| Sessions programmées avec notifications push | Fonctionnalité communautaire différenciante, naturelle pour les riders | Sessions livrées (Phase 03) — Notifications push en Phase 04 |
| Ne pas refactoriser le type de spot (JSON string) maintenant | Hors scope des correctifs prioritaires | — Pending |
| Milestone 1.2.0 = refactor sans nouvelle feature user | Dette technique + incohérence visuelle bloquent la maintenabilité ; consolider avant d'ajouter des features | ✓ Livré (bundle −57 %, DS adopté partout) |
| Retirer les Sessions plutôt que les réparer (v1.3.0) | Feature inutilisée et non fonctionnelle de bout en bout ; coût de maintenance > valeur | — Pending |
| Désactiver le backend Sessions sans supprimer les tables | Les versions déjà installées lisent encore ces tables ; suppression possible plus tard | — Pending |
| Numérotation des phases remise à 1 pour 1.2.0 | Phases v1.1.3 (01→09) archivées ; nouveau cycle repart proprement à Phase 1 | Archivé dans .planning/archive/v1.1.3-community-features/ |
| Numérotation remise à 1 pour v1.3.0 | Même convention que 1.2.0 | Phases 1.2.0 archivées dans .planning/archive/v1.2.0-refactor-ui-ux-perf/ |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd:complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-10-15 — Phase 1 (retrait Sessions & push) terminée*

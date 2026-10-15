---
phase: 02-review-compl-te-du-code
plan: 04
subsystem: fiches / avis
tags: [spotdetail, reviews, vaul, blob-url, supabase, i18n, design-system, review-log]
requires:
  - "02-01 : baseline M3/M5/C4 (3 requêtes à l'ouverture de fiche, 2 à l'envoi d'avis, 2 titres au nom du spot)"
  - "02-02 : clés i18n spot.photos / spot.view_photos / spot.no_photos"
provides:
  - "SpotDetail sans fuite d'URL blob (aperçus mémoïsés + révoqués)"
  - "Ouverture de fiche avec avis : 2 requêtes REST au lieu de 3 (uploader inclus dans profiles.in)"
  - "Envoi d'avis : 1 requête au lieu de 2 quand useProfile().profile est chargé, repli refetch sinon"
  - "Contenu de SpotDetail monté une seule fois (commit isolé db5ebe0, réversible par 02-09)"
  - "review-log/zone-3-fiches.md : 27 constats (16 corrigés, 11 reportés), à consolider par 02-08"
affects: [02-08, 02-09]
tech-stack:
  added: []
  patterns:
    - "Aperçus blob : useMemo sur la liste de fichiers + effet dont le cleanup révoque l'ancien tableau"
    - "Effet de fetch avec garde `cancelled` testée après chaque await"
    - "Profil de l'utilisateur courant lu depuis useProfile() (alias ctxProfile), refetch seulement si null"
key-files:
  created:
    - .planning/phases/02-review-compl-te-du-code/review-log/zone-3-fiches.md
  modified:
    - src/components/SpotDetail.tsx
    - src/components/ReviewForm.tsx
    - src/components/ReviewList.tsx
key-decisions:
  - "Rendu unique conservé : vérification navigateur sans régression (390×844 : 1 titre, tiroir à 0.35, onglet Avis OK ; 1280×800 : barre latérale OK)"
  - "Fusion uploader + auteurs dans une seule requête profiles, au prix d'une ligne « Ajouté par » qui arrive après la réponse reviews (requêtes séquentielles)"
  - "Exceptions D-09 (coque vaul + createPortal, icon-buttons de header, carrousel, onglets, CTA dégradés) laissées telles quelles et consignées"
requirements-completed: [REVIEW-01, REVIEW-03, REVIEW-04]
metrics:
  duration: "~25 min"
  completed: 2026-10-15
  tasks: 3
  files: 4
---

# Phase 2 Plan 04 : Zone 3 Fiches / avis Summary

Fiche spot sans fuite d'URL blob, contenu monté une seule fois (2 → 1 titre dans le DOM), une requête `profiles` de moins à l'ouverture et à l'envoi d'un avis, chaînes et dates suivant la langue de l'app.

## Ce qui a été fait

**Task 1 (9330b45) : SpotDetail.**
- Fuite blob : `newPhotoUrls = useMemo(...)` + effet de révocation. Le rendu utilise `newPhotoUrls[i]`, il n'y a plus de `src={URL.createObjectURL` dans `src/`.
- Requêtes : `spot.user_id` est ajouté aux ids de la requête `profiles.in(...)` des avis, et l'effet uploader séparé est supprimé. M3 passe de 3 à 2 requêtes REST (lecture du code).
- Garde `cancelled` dans l'effet des avis, testée après chaque `await`.
- i18n : « 📷 Photos », « View N Photos » et « No photos available » passent par `t()`. Le repli mort `|| 'Share this spot'` est retiré.
- DS : `border-sky-500` → `border-primary` sur la sélection de l'édition inline, `text-slate-800` → `text-text` sur le titre de l'édition.
- L'e-mail admin et la liste des types n'ont pas été touchés : 02-08 les centralise.

**Task 2 (db5ebe0, commit isolé, seul fichier : `src/components/SpotDetail.tsx`) : rendu unique.**
- `isMobile` est calculé par `useState(() => window.innerWidth < 768)`. L'écoute `resize` est gardée ; l'état `mounted` et ses gardes sont supprimés.
- La barre latérale desktop n'est montée que si `!isMobile`. `Drawer.Root` reste strictement identique.
- Vérification navigateur sur Chrome headless piloté par CDP (`measure/cdp.mjs`), vite dev sur le port 5176.
  - 390×844 : 1 titre au nom du spot au lieu de 2 dans la baseline C4. Le tiroir est `open` à 35 % de la hauteur. L'onglet Avis affiche 1 avis. « Ajouté par » est présent. Un clic photo en anonyme ouvre la modale de connexion. Après fermeture, il reste 0 titre.
  - 1280×800 : 1 titre, la barre latérale de 400 px est affichée et aucun tiroir n'est monté.

**Task 3 (1ba815d) : ReviewForm / ReviewList.**
- Le profil vient de `useProfile()` (`ctxProfile`). Le refetch n'est gardé que si `ctxProfile` est null. M5 passe de 2 à 1 requête dans le cas nominal.
- Les erreurs passent par `console.error`, puis `t('error.generic')` est affiché (changement visible assumé, recette V10).
- `avatar_id` est retiré du type et la prop morte `currentUserId` est retirée.
- La date est formatée selon la langue de l'app (`fr-FR` / `en-US`).
- Tokens : `border-primary`, `text-muted`, `text-text`.

**Relevé** (6e8f1c4, dfc74aa) : `review-log/zone-3-fiches.md`, 27 lignes, toutes au statut `corrigé` ou `reporté`. La ligne « rendu unique » porte `commit db5ebe0`, avec la consigne de revert pour 02-09.

## Deviations from Plan

### Ajustements

**1. [Rule 3 - Blocage] Port du serveur de vérification**
- Le plan prévoyait 5174. Les consignes d'exécution parallèle demandent 5175 ou plus ; vite dev a été lancé sur le port 5176 (`--strictPort`).

**2. [Rule 3 - Blocage] Outils chrome-devtools indisponibles pour l'agent**
- La vérification navigateur a été faite avec le pilote CDP de la phase (`measure/cdp.mjs`), comme pour 02-01. Le script `verify-0204.mjs` est resté dans le scratchpad et n'a pas été commité.
- La lightbox ne s'ouvre pas en anonyme (photos réservées aux connectés). Elle a donc été vérifiée par lecture du code et reste à confirmer en recette F1/F3.

**3. [Rule 2 - Correction] Tokens supplémentaires de la table commune**
- En plus des `sky-500` → `primary` du plan, les substitutions byte-identiques de la table commune de la vague 3 ont été appliquées dans ces fichiers : `text-slate-800` → `text-text` (SpotDetail:548, ReviewList:58) et `text-slate-500` → `text-muted` (ReviewForm:116).

**4. Statut des exceptions D-09**
- L'ensemble de statuts autorisé ne contient pas « exception ». Les exceptions D-09 sont donc consignées en `reporté`, avec la raison « exception D-09 (…) ».

Pour le reste, le plan a été exécuté tel qu'écrit.

## Points d'attention pour 02-08 / 02-09

- **02-08** : rejouer M3 (attendu 2 requêtes) et C4 (attendu 1 titre, commits en baisse) avec le protocole. Aucune clé i18n à ajouter pour cette zone.
- **02-09** :
  - F1/F3 : gestuelle du tiroir et lightbox d'un utilisateur connecté. En cas de régression, `git revert db5ebe0`.
  - V9 : avis posté juste après la connexion, nom et avatar affichés.
  - V10 : message d'erreur d'avis traduit.
- Effet de bord accepté : sur desktop, franchir 768 px en redimensionnant remonte le contenu de la fiche (onglet remis à zéro).

## Threat Flags

Aucune nouvelle surface. T-02-11 : la garde d'édition est intacte. T-02-12, T-02-13 et T-02-14 sont mitigés comme prévu.

## Self-Check: PASSED

- FOUND : src/components/SpotDetail.tsx, src/components/ReviewForm.tsx, src/components/ReviewList.tsx, review-log/zone-3-fiches.md
- FOUND commits : 9330b45, 6e8f1c4, db5ebe0, 1ba815d, dfc74aa
- `git diff-tree` db5ebe0 → `src/components/SpotDetail.tsx` uniquement
- Vérifications automatisées des 3 tâches : vertes (tsc, eslint, greps)

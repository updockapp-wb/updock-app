---
phase: 02-review-compl-te-du-code
verified: 2026-10-15T00:00:00Z
status: passed
score: 5/5 must-haves verified (après correctif e7f38fd)
gaps:
  - truth: "Aucun changement de comportement pour l'utilisateur (objectif de phase) / REVIEW-04 sans régression"
    status: partial
    reason: "WR-01 : le compteur « Spots ajoutés » du Profil est dérivé de SpotsContext, qui ne fetch qu'au montage (useEffect [] SpotsContext.tsx:175). Après une connexion en cours de session, les spots en attente de l'utilisateur ne sont pas comptés avant relance. L'ancienne requête HEAD count le faisait. Régression introduite par 6d7791d, non consignée comme reportée."
    artifacts:
      - path: "src/components/Profile.tsx"
        issue: "spotsCount (l.39-42) dérivé de useSpots().spots, non rafraîchi au login"
      - path: "src/context/SpotsContext.tsx"
        issue: "fetchSpots ne dépend pas de la session (useEffect(..., []))"
    missing:
      - "Refetch de SpotsProvider sur userId (useAuth), ou retour au count filtré par user_id pour spotsCount"
human_verification: []
---

# Phase 02 : rapport de vérification

**Objectif :** zones relues et nettoyées (code mort, DS, perf Supabase/re-renders) sans changement de comportement.
**Statut :** gaps_found (1 écart de comportement, petit). Mode : initial.

## Vérités observables

| # | Critère ROADMAP | Statut | Preuve |
|---|---|---|---|
| 1 | Relevé couvrant 6 zones, chaque constat avec statut | VERIFIED | `02-REVIEW-LOG.md` : 40 fichiers, 177 constats (123 corrigé, 48 reporté, 6 constaté corrigé). Aucun « à faire/TODO/? » comme statut (les 2 occurrences sont la définition du format et une raison de report). Zones carte/ajout/fiches/profil/admin/contexts présentes. |
| 2 | Lint vert, knip sans constat, plus de résidus sessions/push | VERIFIED | Relancés par moi : `tsc -b` exit 0, `npm run lint` 0 erreur, `npx knip` exit 0, i18n `OK (168 = 168)`. Grep push/firebase/google-services dans package.json, Podfile, plist, entitlements, android : vide. Aucun TBD/FIXME/XXX dans `src`. |
| 3 | Design system cohérent | VERIFIED (limité) | Log : plus de `rounded-[32px]`, tokens appliqués là où le rendu est identique ; recette iPhone OK. Pas d'audit visuel exhaustif de ma part (la recette device a servi de contrôle). |
| 4 | Re-renders/requêtes superflus éliminés avec avant/après | PARTIAL | Mesures consignées (M2 4→2, M4 3→1, M7 2→0, C4 12→10, C1n 3→0), values de Providers mémoïsées. Mais M7 introduit une régression (WR-01). Le C3n montre qu'un vrai déplacement re-rend encore l'app : reporté avec raison (zone 6), acceptable. |
| 5 | Stats pays exactes, pas de drapeau cassé, recette 100 % | VERIFIED (réserve Android) | `countryFromCoords.ts` utilise country-coder en import dynamique (106/106 spots rattachés selon le log, plus de `'XX'`/`COUNTRY_BOUNDS`). Recette iPhone : tous ✅, P4 après correctif `104d376`, observée par l'utilisateur (« ios ok »). Android non recetté : réserve documentée dans STATE.md, héritée de la Phase 1, avant REL-01. |

## Couverture des exigences

| ID | Plans | Statut |
|---|---|---|
| REVIEW-01 | 02-01…02-09 | SATISFIED |
| REVIEW-02 | présent dans les plans | SATISFIED |
| REVIEW-03 | présent dans les plans | SATISFIED |
| REVIEW-04 | présent dans les plans | PARTIEL (WR-01) |
| REVIEW-05 | 02-06 | SATISFIED (iOS) |

Les 5 ID de PLAN sont tous dans REQUIREMENTS.md (cochés, « Complete ») ; aucun ID orphelin.

## Classification des constats du code review (02-REVIEW.md)

- **WR-01 : GAP (écart de comportement).** Contredit « sans changement de comportement » et touche la mesure M7 de REVIEW-04. Impact faible (compteur de profil, uniquement pour les spots en attente après connexion en cours de session), correctif d'une ligne : `useEffect(fetchSpots, [userId])`. À corriger, ou à consigner formellement comme reporté avec sa raison dans le REVIEW-LOG (le critère 1 exige un statut pour chaque constat).
- **WR-02 : non bloquant (WARNING).** Fetch de FavoritesContext sans garde d'annulation : IN-04 déjà ouvert depuis la Phase 1, corrigé seulement pour Profile et ProfileContext. Pas une régression de la phase, mais le log annonce la purge des favoris au logout comme corrigée ; une réponse tardive peut la contourner. Correctif simple (flag `cancelled`) ; à planifier avec WR-01.
- **WR-03 : non bloquant (WARNING).** Spots non publiés conservés en cache après logout : même classe que D-03, préexistant, non consigné. À ajouter au log comme reporté (ou corriger avec le refetch sur userId de WR-01).
- Les 5 constats Info ne bloquent pas.

## Anti-patterns

Aucun TBD/FIXME/XXX dans `src`. Aucun blocker de stub détecté.

## Vérification humaine

Aucune item supplémentaire : la recette iPhone est faite. La recette Android reste une réserve suivie (STATE.md), hors périmètre de cette vérification.

## Résumé

Objectif atteint pour l'essentiel : outillage vert (relancé), relevé complet, mesures consignées, stats pays corrigées et recettées sur iPhone. Un seul écart empêche le « sans changement de comportement » : WR-01. Un plan de clôture court (refetch sur userId dans SpotsContext, garde `cancelled` dans FavoritesContext, consigner WR-03, re-mesurer M6/M7 en lecture de code) suffit.

_Vérifié : 2026-10-15 — Claude (gsd-verifier)_

## Clôture de l'écart (2026-10-15)

Correction directe, sans cycle `--gaps`, sur décision de l'utilisateur : commit `e7f38fd`.
- WR-01 : la liste des spots est rechargée à chaque login/logout (1 seul fetch au lancement). Le compteur « Spots ajoutés » est de nouveau correct après une connexion en cours de session, confirmé par l'utilisateur sur l'iPhone.
- WR-02 : garde d'annulation sur le fetch des favoris.
- WR-03 : au logout, les spots non publiés sortent du state et du cache (effet du même re-fetch).

Critère 4 : vérifié. Statut : passed.

---
phase: 02-review-compl-te-du-code
plan: 09
subsystem: recette de non-régression Phase 2 (iPhone) et clôture
tags: [qa, recette, ios, device, review, stats-pays]
requires:
  - "02-08 : relevé consolidé, mesures après, i18n final, constantes partagées"
  - "scripts/install-device.sh : installation du build sur l'iPhone par l'agent"
provides:
  - "02-QA-CHECKLIST.md : §0 vert, §1/§2 passés sur iPhone, §4 verdict PASSED iOS (réserve Android)"
  - "Écart É1 (bas de la liste des stats pays caché par la NavBar) corrigé en 104d376 et re-vérifié sur device"
  - "Todo pays clos dans todos/completed/2026-10-15-country-list-incomplete-other-emoji.md"
  - "STATE.md : réserve Android étendue (Gradle après IN-01 + recette Phase 2), GHSA-rvm3-566m-v7fv reporté en Phase 3"
affects: [phase-03, REL-01]
tech-stack:
  added: []
  patterns:
    - "Écran plein `fixed inset-0` sous la NavBar `z-[1000]` : padding bas `pb-[calc(7rem+env(safe-area-inset-bottom))]` pour garder le bas du contenu atteignable"
key-files:
  created:
    - .planning/phases/02-review-compl-te-du-code/02-QA-CHECKLIST.md
    - .planning/todos/completed/2026-10-15-country-list-incomplete-other-emoji.md
  modified:
    - src/components/CommunityStatsScreen.tsx
    - .planning/phases/02-review-compl-te-du-code/02-REVIEW-LOG.md
    - .planning/STATE.md
  deleted:
    - .planning/todos/country-list-incomplete-other-emoji.md (déplacé par git mv)
decisions:
  - "Écart É1 (bas de la liste des pays caché par la NavBar) traité comme un défaut préexistant rendu visible par 02-06 (18 pays), pas comme une régression : corrigé sur place (1 ligne de mise en page, 104d376) plutôt qu'en gap closure, puis re-vérifié sur iPhone"
  - "Aucune régression gestuelle F1/F3/V1 : le commit « rendu unique » db5ebe0 est conservé, aucun revert"
  - "V7 (Safari Web Inspector) non joué, optionnel : les mesures M4-M6 restent établies par lecture du code"
  - "Verdict consigné à partir du retour global de l'utilisateur (« tout fonctionne comme avant », puis « ios ok ») ; le niveau de preuve est précisé dans §4"
metrics:
  duration: "~16 min (hors temps d'observation de l'utilisateur)"
  completed: 2026-10-15
  tasks: 3
  files: 5
---

# Phase 2 Plan 09 : recette de non-régression iPhone et clôture — Summary

La recette Phase 2 passe sur iPhone 16 (« iPhone de W ») : §0 vert, §1 et §2 validés par
l'utilisateur. Un seul écart a été trouvé. Le bas de la liste des stats pays était caché par la
NavBar. C'est un défaut préexistant, corrigé en `104d376` puis re-vérifié (« ios ok »). Le todo
pays est clos et STATE.md porte la réserve Android étendue ainsi que l'avis Capacitor reporté en
Phase 3.

## Tâches

| Tâche | Nom | Commit | Fichiers |
|-------|-----|--------|----------|
| 1 | Checklist, filet automatique, installation iPhone | `65239a9` | 02-QA-CHECKLIST.md |
| 2 | Recette iPhone (checkpoint, observation utilisateur) + écart É1 | `104d376` (correctif), `bfe554b` (verdict) | CommunityStatsScreen.tsx, 02-QA-CHECKLIST.md, 02-REVIEW-LOG.md |
| 3 | Todo pays clos, STATE.md à jour | `0e626a0` | todos/completed/2026-10-15-country-list-incomplete-other-emoji.md, STATE.md |

## Résultat de la recette

- **§0 Filet automatique** : 11/11 gates verts avant installation (tsc, lint, knip, build, i18n
  168 = 168, chunk country-coder séparé, greps `XX` / blob / push, cap sync, build simulateur).
- **§1 Scénarios** (C, F, FV, AV, A, P, AU, S, E) : ✅ sur iOS. E5 (desktop) a été vérifié par
  l'agent.
- **§2 Phase 2** : V1 à V6, V9 et V10 ✅. V7 non joué (optionnel). V8 Android non exécutable
  (réserve).
- **§4 Verdict** : `status: passed`, `executed: 2026-10-15`. REVIEW-01 à REVIEW-05 sont ✅ et
  aucune régression n'a été constatée. La réserve Android est maintenue.
- **Gestuelle du tiroir** : pas de régression, `db5ebe0` est conservé.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Bas de la liste des stats pays caché par la NavBar (écart É1)**
- **Trouvé pendant :** Tâche 2 (recette iPhone, P4/S5). L'utilisateur a signalé : « je ne peux
  pas descendre […] le bas de la liste est caché par le bandeau ».
- **Cause :** `CommunityStatsScreen` est un écran `fixed inset-0 z-50` et la NavBar
  (`z-[1000]`) recouvre son bas. Le contenu n'avait qu'un `p-6`. Le défaut existait déjà, mais il
  n'est devenu visible qu'en 02-06, quand la liste est passée à 18 pays.
- **Correctif :** le conteneur du contenu passe de `p-6` à
  `px-6 pt-6 pb-[calc(7rem+env(safe-area-inset-bottom))]`. tsc, lint, build et cap sync sont
  verts, et le build a été réinstallé via `scripts/install-device.sh`. L'utilisateur l'a
  re-vérifié (« ios ok »).
- **Fichiers modifiés :** `src/components/CommunityStatsScreen.tsx`
- **Commit :** `104d376`. Il est consigné dans `02-REVIEW-LOG.md` (Zone 4, Stats pays), ce qui
  porte le relevé à 177 constats, dont 123 corrigés.

**2. [Ajustement de consignation] Compteurs du relevé**
- La ligne É1 ajoutée au relevé fait passer le frontmatter et le Résumé de `02-REVIEW-LOG.md` de
  176 à 177 constats (122 à 123 `corrigé`). La ligne REVIEW-01 du §4 de la checklist est alignée
  sur ces chiffres.

## Known Stubs

Aucun.

## Self-Check: PASSED

- FOUND : 02-QA-CHECKLIST.md (`status: passed`, `executed: 2026-10-15`)
- FOUND : todos/completed/2026-10-15-country-list-incomplete-other-emoji.md (`status: closed`)
- FOUND : commits 65239a9, 104d376, bfe554b, 0e626a0
- Vérification automatisée de la Tâche 3 : OK

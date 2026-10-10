---
phase: 1
slug: retrait-des-sessions-des-notifications-push
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-10-10
---

# Phase 1 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.
> Source : `01-RESEARCH.md` § Validation Architecture.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Aucun framework de test (contrainte projet, ne pas en introduire). Gates outillés : `tsc`, `vite build`, `eslint`, `knip`, `xcodebuild`, `plutil`, assertions grep/python inline, requêtes SQL |
| **Config file** | `tsconfig*.json`, `eslint.config.js`, `vite.config.ts` (knip : défauts) |
| **Quick run command** | `npx tsc -b && npx eslint src` |
| **Full suite command** | `npm run build && npx eslint src && npx knip --no-progress` + assertions grep de la phase + `xcodebuild` simulateur (après la wave native) |
| **Estimated runtime** | ~20 s (quick) · ~90 s (full avec xcodebuild) |

> `npm run lint` (`eslint .`) est rouge avant la phase (artefacts `android/app/build`) : le gate de la phase est `npx eslint src`.

---

## Sampling Rate

- **After every task commit:** `npx tsc -b && npx eslint src` + l'assertion grep de la tâche
- **After every plan wave:** `npm run build && npx eslint src && npx knip --no-progress` ; après la wave native : `xcodebuild` simulateur
- **Before `/gsd:verify-work`:** toutes les assertions vertes + SQL d'inventaire post-migration + recette device 100 % (ancien build store d'abord, puis nouveau build)
- **Max feedback latency:** 90 secondes

---

## Per-Task Verification Map

*Rempli à partir des plans (`<verify>` de chaque tâche). Commandes de référence par requirement : voir `01-RESEARCH.md` § Phase Requirements → Test Map (attention : remplacer `\|` par `|` en recopiant).*

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| — | — | — | — | — | — | — | — | — | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] Aucun fichier de test à créer (contrainte projet) : les assertions sont des commandes inline dans les `<verify>` des tâches
- [ ] `01-QA-CHECKLIST.md` : checklist de recette dérivée de `.planning/archive/v1.2.0-refactor-ui-ux-perf/phases/05-recette-globale-nettoyage-final/05-QA-CHECKLIST.md` (sans §1.5 Sessions), avec l'ordre « ancien build d'abord »
- [ ] Snapshot SQL d'inventaire prod (comptes, policies, trigger, cron, colonne `notif_session_enabled`) exécuté et consigné AVANT la migration 008

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Trigger, fonction, job cron supprimés en prod | CLEAN-03 | Accès base prod (SQL Editor/MCP) | Requêtes `pg_trigger`, `pg_proc`, `cron.job` → 0 ligne |
| Edge Functions de session non déployées | CLEAN-03 | Auth Supabase CLI requise | `npx supabase functions list --project-ref pldrrgqoywiygixrtbfj` |
| Aucun appel HTTP sortant à l'insertion d'une session | CLEAN-03 | Nécessite un ancien build | Créer une session depuis le build store, puis `net._http_response` sans entrée postérieure |
| Données et RLS intactes | CLEAN-04 | Base prod | Comptes et `pg_policies` identiques au snapshot pré-migration ; `profiles.notif_session_enabled` présente |
| Ancien build store fonctionne | CLEAN-04 | Device | Build 1.2.1 : carte, spots, onglet Sessions, créer/rejoindre/annuler, Profil |
| Build Android + aucun prompt notification | CLEAN-02 | Toolchain Android absente sur ce Mac | Android Studio : Run sur device, Merged Manifest sans `POST_NOTIFICATIONS` |
| Zéro régression (recette complète) | CLEAN-05 | Device iOS + Android | `01-QA-CHECKLIST.md` à 100 % |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 90s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending

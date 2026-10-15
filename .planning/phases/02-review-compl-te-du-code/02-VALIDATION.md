---
phase: 2
slug: review-compl-te-du-code
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-10-15
---

# Phase 2 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.
> Source : `02-RESEARCH.md` § Architecture de validation. Pas d'infra de test, et interdiction d'en introduire (PROJECT.md).

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | aucun — tsc + ESLint 9 + knip 6 + build Vite + scripts grep/Node ponctuels |
| **Config file** | `eslint.config.js`, `knip.json` (créé en vague 1), `tsconfig.app.json` |
| **Quick run command** | `npx tsc -b && npx eslint src` |
| **Full suite command** | `npx tsc -b && npm run lint && npx knip --no-progress && npm run build` |
| **Estimated runtime** | ~60 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx tsc -b && npx eslint src`
- **After every plan wave:** Run `npx tsc -b && npm run lint && npx knip --no-progress && npm run build` + greps de la zone + capture avant/après si le DS a été touché
- **Before `/gsd:verify-work`:** Full suite must be green, mesures avant/après consignées, recette iPhone à 100 % (Android : réserve)
- **Max feedback latency:** 60 seconds

---

## Per-Task Verification Map

*Rempli par le planner / l'exécuteur à partir des plans. Contrôles de référence par exigence :*

| Requirement | Behavior | Test Type | Automated Command | File Exists | Status |
|-------------|----------|-----------|-------------------|-------------|--------|
| REVIEW-01 | Le relevé couvre les 6 zones, chaque constat a un statut | grep | `for z in Carte Ajout Fiches Profil Admin Contexts; do grep -q "## .*$z" 02-REVIEW-LOG.md \|\| echo "MISSING $z"; done` + aucun statut `à faire`/`TODO`/`?` | ❌ W0 | ⬜ pending |
| REVIEW-02 | Lint vert sur le dépôt | lint | `npm run lint` | ✅ | ⬜ pending |
| REVIEW-02 | knip sans constat | outil | `npx knip --no-progress` | ✅ (+ `knip.json`) | ⬜ pending |
| REVIEW-02 | Aucun résidu push | grep | `! grep -rniE "firebase\|push-notifications\|google-services" package.json ios/App/Podfile ios/App/App/*.plist ios/App/App/*.entitlements android/app/src android/capacitor.settings.gradle` | ✅ | ⬜ pending |
| REVIEW-02 | Parité i18n, aucune clé manquante ni morte | script | script Python inline (`set(fr)==set(en)`, `used ⊆ fr`, `fr ⊆ used`) | ❌ W0 | ⬜ pending |
| REVIEW-03 | Pas de littéral DS résiduel là où un token existe | grep | `! grep -rn "rounded-\[32px\]" src/components` + exceptions consignées | ✅ | ⬜ pending |
| REVIEW-03 | Pas de régression visuelle | manuel outillé | chrome-devtools `take_screenshot` avant/après, viewport 390×844 | manuel | ⬜ pending |
| REVIEW-04 | Requêtes et commits réduits | mesure | protocole de mesure RESEARCH § Protocole, consigné dans le relevé | manuel outillé | ⬜ pending |
| REVIEW-04 | Plus de `createObjectURL` dans le JSX | grep | `! grep -rn "src={URL.createObjectURL" src` | ✅ | ⬜ pending |
| REVIEW-05 | Chunk séparé, bundle initial inchangé | build + grep | `npm run build && ls dist/assets \| grep -q country-coder && ! grep -l "iso1A2Code" dist/assets/index-*.js` | ✅ | ⬜ pending |
| REVIEW-05 | Rattachement correct des points de test | script Node | script `iso1A2Code` sur les points NO/PL/MA/CO/MZ/TZ/CH/FR/ES/PT/MY/JP/GP + pleine mer → null | ✅ après install | ⬜ pending |
| REVIEW-05 | Aucun spot réel non rattaché | script Node | même import appliqué aux spots approuvés (REST public, clé anon) + 10 statiques : 0 `null` | ✅ après install | ⬜ pending |
| REVIEW-05 | Plus de `'XX'` ni de bounding-box | grep | `! grep -rn "'XX'\|COUNTRY_BOUNDS" src` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `02-REVIEW-LOG.md` — squelette (6 zones + Outillage + Mesures + Reports), format `| fichier:ligne | catégorie | constat | statut | commit/raison |`
- [ ] `knip.json`
- [ ] Baseline des mesures (requêtes + commits) **avant** tout changement de code
- [ ] `02-QA-CHECKLIST.md` (en clôture)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Non-régression complète sur iPhone | REVIEW-01..05 | pas de tests automatisés, app native | `scripts/install-device.sh`, puis `02-QA-CHECKLIST.md` (modèle `01-QA-CHECKLIST.md`) |
| Stats pays affichées correctement FR/EN, sans drapeau cassé | REVIEW-05 | rendu visuel sur device | écran Stats : Norvège, Pologne, Japon, Coppet CH, Talloires FR, bascule FR/EN |
| Gestuelle vaul de SpotDetail intacte | REVIEW-04 | interaction tactile | ouvrir/fermer/glisser la fiche spot sur iPhone |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 60s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending

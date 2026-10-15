---
phase: 2
slug: review-compl-te-du-code
status: draft
nyquist_compliant: true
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

### Carte tâche → contrôle automatisé (plans 02-01 à 02-09)

| Plan / tâche | Vague | Exigences | Contrôle automatisé (résumé) |
|--------------|-------|-----------|------------------------------|
| 02-01 T1 | 1 | REVIEW-01, REVIEW-04 | squelette du relevé (6 zones + sections) + lignes M1-M7, B1-B2 + `git status --porcelain src/` vide |
| 02-01 T2 | 1 | REVIEW-04 | patch Profiler `git apply --check` + lignes C1-C5 + aucun fichier `src/` commité |
| 02-02 T1 | 2 | REVIEW-02 | `npx tsc -b && npm run lint && npx knip --no-progress` + greps package.json/knip.json/eslint.config.js |
| 02-02 T2 | 2 | REVIEW-02 | grep résidus push natifs vide + fichiers morts absents + `npm run build` |
| 02-02 T3 | 2 | REVIEW-02 | `02-i18n-check.py contract` + tsc + lint |
| 02-03 T1-T2 | 3 | REVIEW-01/02/03 | `npx tsc -p tsconfig.app.json` + eslint des fichiers de zone + greps (chaînes en dur, replis morts, `rounded-[32px]`, Card glass) |
| 02-04 T1-T3 | 3 | REVIEW-01/03/04 | tsc + eslint + `! grep src={URL.createObjectURL` + compte `from('profiles')` + greps i18n |
| 02-05 T1-T2 | 3 | REVIEW-01/02/03/04 | tsc + eslint + greps (requêtes Profile, Toast, cancelled, Beachstart, i18n admin) |
| 02-06 T1 | 3 | REVIEW-05 | version exacte + script des 17 points de test `iso1A2Code` |
| 02-06 T2 | 3 | REVIEW-05, REVIEW-04 | tsc + eslint + greps (`'XX'`, import dynamique) + build de vérification (chunk séparé, `index-*.js` propre) |
| 02-07 T1-T3 | 3 | REVIEW-01/02/03/04 | tsc + eslint + greps (MIN_MOVE_KM, useMemo, removeItem, cancelled, aria-label) |
| 02-08 T1 | 4 | REVIEW-02/03 | `npx tsc -b && npx eslint src` + `02-i18n-check.py final` + greps START_TYPES / ADMIN_EMAIL |
| 02-08 T2 | 4 | REVIEW-04, REVIEW-05 | colonne Après remplie pour M1-M7, C1-C5, B1-B2 + chunk country-coder hors index |
| 02-08 T3 | 4 | REVIEW-01..05 | relevé `status: complete`, aucun statut interdit + suite complète + greps |
| 02-09 T1 | 5 | REVIEW-01..05 | checklist complète + §0 tout PASS + tsc/lint/knip |
| 02-09 T2 | 5 | REVIEW-01..05 | checkpoint humain (recette iPhone) |
| 02-09 T3 | 5 | REVIEW-01..05 | `status: passed|gaps-found` + todo rangé + STATE.md à jour |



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

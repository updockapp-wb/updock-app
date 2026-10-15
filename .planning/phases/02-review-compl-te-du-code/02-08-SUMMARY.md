---
phase: 02-review-compl-te-du-code
plan: 08
subsystem: consolidation de la review (constantes partagées, i18n final, mesures après, relevé unique)
tags: [review, i18n, perf, mesure, cdp, react-profiler, design-system]
requires:
  - "02-01 : baseline + protocole + patch Profiler + measure/*.mjs"
  - "02-02 : contrat i18n + 02-i18n-check.py"
  - "02-03..02-07 : fragments review-log/ et correctifs de zone"
provides:
  - "START_TYPES (src/data/spots.ts) et ADMIN_EMAIL (src/config/admin.ts), seuls points de vérité"
  - "i18n final : 168 clés fr = en, aucune clé manquante, morte ni dynamique"
  - "02-REVIEW-LOG.md consolidé (status: complete, 176 constats, Résumé + vérifications)"
  - "colonne Après de M1-M7, C1-C5, B1-B2 + mesure complémentaire C1n-C3n (measure/c1-native.mjs)"
affects: [02-09]
tech-stack:
  added: []
  patterns:
    - "Constante partagée plutôt que composant (D-08) : START_TYPES.map(tp => …)"
    - "Diagnostic de commits React par __REACT_DEVTOOLS_GLOBAL_HOOK__ injecté avant chargement (Page.addScriptToEvaluateOnNewDocument)"
key-files:
  created:
    - src/config/admin.ts
    - .planning/phases/02-review-compl-te-du-code/measure/c1-native.mjs
  modified:
    - src/data/spots.ts
    - src/components/AddSpotForm.tsx
    - src/components/SpotDetail.tsx
    - src/components/AdminDashboard.tsx
    - src/components/Profile.tsx
    - src/ui/Input.tsx
    - src/translations/fr.json
    - src/translations/en.json
    - .planning/phases/02-review-compl-te-du-code/02-REVIEW-LOG.md
  deleted:
    - .planning/phases/02-review-compl-te-du-code/review-log/ (7 fragments fusionnés)
decisions:
  - "C1-C3 consignés tels quels (inchangés) : le compteur du protocole est dominé par l'erreur POSITION_UNAVAILABLE qu'émet Emulation.setGeolocationOverride avant chaque position ; l'effet de la dédup GPS est montré par une mesure complémentaire C1n-C3n (rappel de succès appelé directement, baseline 3dbc9a5 rejouée) : C1n 3 → 0, C2n 1 → 0, C3n 1 → 1"
  - "Contrôle B2 : la seule occurrence de iso1A2Code dans index-*.js est l'appel du loader dynamique (inévitable, voir 02-06) ; le découpage est vérifié par l'absence des marqueurs du paquet (which-polygon, rbush, Liechtenstein, Guadeloupe, emojiFlag)"
  - "Lignes START_TYPES / ADMIN_EMAIL ajoutées dans les zones qui contenaient les doublons (2, 3, 4, 5) et en zone 6 pour src/data/spots.ts, au lieu des zones 1/3/5 citées par le plan (la zone 1 ne contient aucun de ces fichiers)"
  - "Statuts « reporté → Phase 3 » normalisés en « reporté » avec « → Phase 3 » dans la raison, pour respecter l'ensemble de statuts autorisés"
  - "Nouveau report zone 6 : SpotsContext traite toute erreur de watchPosition comme terminale (bascule 'unavailable' → 'granted') ; à vérifier sur device en Phase 3 avant de changer la logique"
metrics:
  duration: "~12 min"
  completed: 2026-10-15
  tasks: 3
  files: 13
---

# Phase 02 Plan 08 : consolidation de la review — Summary

La liste des types de spot et l'e-mail admin n'existent plus qu'en un seul endroit (`START_TYPES`, `ADMIN_EMAIL`). L'i18n est finale : 168 clés, parité stricte, aucune clé morte. Les mesures « après » sont rejouées avec le protocole de la baseline, et l'artefact d'émulation qui masquait la dédup GPS est identifié. Le relevé unique `02-REVIEW-LOG.md` est consolidé (`status: complete`, 176 constats), et la suite complète est verte.

## Ce qui a été fait

**Task 1 (0c9685b) : constantes partagées et i18n final**
- `src/data/spots.ts` exporte `START_TYPES: StartType[]`, dans le même ordre que les 3 listes inline. `AddSpotForm`, `SpotDetail` et `AdminDashboard` utilisent `START_TYPES.map(tp => …)`. Les casts `as StartType` et les imports `StartType` devenus inutiles sont retirés.
- `src/config/admin.ts` contient `ADMIN_EMAIL`, avec un commentaire « affichage seulement, la RLS est l'autorité ». `Profile.tsx` et `SpotDetail.tsx` comparent toujours `user?.email === ADMIN_EMAIL` : l'expression booléenne est identique. `updock.app@gmail.com` n'apparaît plus qu'une fois dans `src/`.
- i18n :
  - `photo.previous` / `photo.next` sont ajoutées (fr « Photo précédente » / « Photo suivante », en « Previous photo » / « Next photo »).
  - `add.info.tap_desc` ne parle plus d'un marqueur vert (fr « Un marqueur indique l'emplacement du spot choisi. », en « A marker will pinpoint your chosen spot location. »).
  - `02-i18n-check.py final` passe : `OK (168 clés fr = 168 clés en)`.

**Task 2 (1a5694a) : mesures « après »**
- **B1 / B2 :** index 662,43 / 197,94 kB ; chunk `country-coder-YmjXQTS3.js` séparé (620,77 / 226,51 kB) ; aucun marqueur du paquet dans `index`.
- **M1-M3 en preview :4173 :**
  - M1 : 1 requête, inchangé (scénario témoin) ;
  - M2 : 4 → 2 ;
  - M3 : 3 → 2.
- **M4-M7, par lecture du code final :**
  - M4 : 3 → 1 ;
  - M5 : 2 → 1 ;
  - M6 : « 3 à 5 » → 3 ;
  - M7 : 2 → 0.
- **C1-C5 en dev :5174 avec le patch Profiler**, appliqué tel quel puis retiré (`git status --porcelain src/` vide) ; 3 exécutions, médiane :
  - C1 6 → 6, C2 2 → 2, C3 2 → 2 ;
  - C4 12 → 10 commits, avec 2 → 1 titre au nom du spot dans le DOM ;
  - C5 9 → 9.
- **Diagnostic C1-C3.** Un hook DevTools injecté avant le chargement compare l'état des hooks de chaque composant à chaque commit. Résultat : `Emulation.setGeolocationOverride` déclenche d'abord le rappel d'erreur (`POSITION_UNAVAILABLE`, code 2), puis la position. `locationStatus` bascule donc à `'unavailable'` puis revient à `'granted'`, ce qui donne 2 commits par fix, avant comme après. C'est l'origine du « 2e commit » que 02-01 n'avait pas identifiée. Après le correctif, `userLocation` ne change plus en C1/C2.
- **Mesure complémentaire `measure/c1-native.mjs`.** Le rappel de succès est appelé directement, comme le fait le plugin natif. Le script tourne sur la baseline `3dbc9a5` (extraite par `git archive` dans le scratchpad) et sur HEAD : C1n 3 → 0, C2n 1 → 0, C3n 1 → 1 commit, 3/3 exécutions identiques de chaque côté.

**Task 3 (e633688, + 35558cc) : relevé unique**
- Les 7 fragments sont fusionnés dans leur zone, sans leur titre ni leur section « Clés i18n à ajouter ». `zone-4b` est placé sous `### Stats pays (REVIEW-05)`. Le dossier `review-log/` est supprimé avec `git rm -r`.
- Lignes passées de `reporté` à `corrigé` (0c9685b) : e-mail admin (zones 3 et 4), liste des types (zone 3) et `add.info.tap_desc` (zone 2).
- Lignes `corrigé` ajoutées : `START_TYPES` (zones 2, 5 et 6), clés `photo.previous` / `photo.next` (zone 5) et focus du maître `Input` (zone 6, 35558cc).
- Nouveaux reports : le statut de localisation qui bascule sur une erreur passagère (zone 6, Phase 3) et les variantes `sky-500` de `WelcomeScreen` (zone 4).
- Contrôles :
  - Chaque `corrigé` porte un hash et chaque `reporté` une raison, vérifié par script.
  - Total : 122 `corrigé`, 48 `reporté`, 6 `constaté corrigé`, soit 176 constats.
  - Le frontmatter indique `status: complete`, 40 fichiers relus et ces compteurs réels.
- `## Résumé` : un paragraphe, puis les « Vérifications passées », chacune avec sa commande et son résultat. On y trouve aussi les 20 `sky-500` restants (9 commentaires, 1 définition de token, 10 variantes sans token, toutes consignées) et les reports qui conditionnent la suite (réserve Android, GHSA Capacitor, Carte → Phase 3, recette 02-09).

## Vérification finale

`npx tsc -b`, `npm run lint` (0/0), `npx knip --no-progress` (0), `npm run build` et `02-i18n-check.py final` passent tous. Les greps push, `rounded-[32px]`, `src={URL.createObjectURL`, `'XX'|COUNTRY_BOUNDS` et D-04 sur `Map.tsx` reviennent vides. Les vérifications automatisées des 3 tâches sont vertes, à une exception près : le contrôle `iso1A2Code` est adapté, voir l'écart 1.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Contrôle trop strict] `iso1A2Code` dans `index-*.js`**
- **Trouvé pendant :** Task 2
- **Problème :** le contrôle `test -z "$(grep -l 'iso1A2Code' dist/assets/index-*.js)"` ne peut pas passer. La seule occurrence est l'appel `n.iso1A2Code([s,t])` du loader dynamique, déjà documenté par 02-06.
- **Correctif :** le contrôle vérifie maintenant qu'il y a exactement 1 occurrence et 0 marqueur du paquet (`which-polygon`, `rbush`, `Liechtenstein`, `Guadeloupe`, `emojiFlag`). C'est consigné en B2 et dans le Résumé.

**2. [Rule 1 - Mesure] C1-C3 ne pouvaient pas montrer l'effet de la dédup GPS**
- **Trouvé pendant :** Task 2
- **Problème :** l'émulation CDP envoie une erreur avant chaque position, ce qui fait basculer `locationStatus` et produit 2 commits par fix quel que soit le code.
- **Correctif :** les valeurs du protocole sont consignées telles quelles, sans valeur arrangée. J'ai ajouté la mesure complémentaire `measure/c1-native.mjs`, rejouée sur la baseline et sur HEAD, et une sous-section explicative dans § Mesures. Le script est commité pour pouvoir être rejoué, alors que le plan demandait de ne committer que le relevé : c'est un outil de mesure hors `src/`, que knip ignore.
- **Commit :** 1a5694a

**3. [Rule 2 - DS] `focus:border-sky-500` dans le maître `Input`**
- **Trouvé pendant :** Task 3, en comptant les `sky-500` restants
- **Problème :** c'était le dernier `sky-500` de rôle d'accent qu'aucune exception ne couvrait. Les zones 2 et 3 avaient déjà migré le même rôle.
- **Correctif :** `focus:border-primary`, rendu identique (`--color-primary: var(--color-sky-500)`). Ce n'est ni un nouveau maître ni une nouvelle variante (D-08).
- **Commit :** 35558cc

**4. [Rule 2 - Relevé] Variantes `sky-500` de `WelcomeScreen` non consignées**
- Ajout d'une ligne `reporté` (« pas de token ») en zone 4, pour que chaque `sky-500` restant renvoie à une ligne du relevé.

**5. [Précision du plan] Zones des lignes START_TYPES / ADMIN_EMAIL**
- Le plan cite les zones 1, 3 et 5. Les lignes sont posées là où vivaient les doublons : zones 2, 3, 4 et 5, plus `src/data/spots.ts` en zone 6. La zone 1 (Carte) ne contient aucun de ces fichiers.

**6. [Normalisation] Statuts « reporté → Phase 3 »**
- Ils deviennent `reporté`, avec « → Phase 3 » dans la raison (zone 1 et § Reports). Cela respecte l'ensemble de statuts autorisés.

## Points d'attention pour 02-09

- **F1 / F3** (tiroir et lightbox d'une fiche, compte connecté) : en cas de régression, `git revert db5ebe0`.
- **V9** (avis posté juste après la connexion) et **V10** (erreur d'avis traduite).
- **M6** : une seule requête `favorites` / `profiles` au lancement connecté.
- **P5** : la rangée Admin et le bouton d'édition restent visibles pour le compte admin (`ADMIN_EMAIL`).
- Le todo `country-list-incomplete-other-emoji.md` est résolu (02-06). Son déplacement dans `completed/` revient à 02-09.

## Known Stubs

Aucun.

## Threat Flags

Aucune nouvelle surface.
- T-02-25 : expression booléenne inchangée, 1 seule occurrence de l'e-mail, commentaire « RLS = autorité ».
- T-02-26 : patch Profiler retiré, `git status --porcelain src/` vide. La baseline a été rejouée hors dépôt, dans le scratchpad.
- T-02-27 : chaque `corrigé` porte un hash, aucune valeur de mesure n'est arrangée.

## Self-Check: PASSED

- FOUND : src/config/admin.ts, measure/c1-native.mjs, 02-REVIEW-LOG.md (`status: complete`)
- ABSENT (attendu) : review-log/
- FOUND commits : 0c9685b, 1a5694a, 35558cc, e633688

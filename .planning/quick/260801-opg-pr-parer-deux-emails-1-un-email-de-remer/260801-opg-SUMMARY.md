---
phase: quick-260801-opg
plan: 01
subsystem: growth
tags: [email, supabase, growth, marketing]

requires: []
provides:
  - Templates email broadcast (100 spots) et personnalisé (par contributeur), HTML + texte
  - Script email-campaigns/generate.mjs qui interroge Supabase et rend les emails avec données réelles
affects: []

tech-stack:
  added: []
  patterns:
    - "Script ops standalone .mjs (ESM natif, zéro nouvelle dépendance) séparé du code applicatif sous email-campaigns/"

key-files:
  created:
    - email-campaigns/templates/broadcast.html
    - email-campaigns/templates/broadcast.txt
    - email-campaigns/templates/personalized.html
    - email-campaigns/templates/personalized.txt
    - email-campaigns/generate.mjs
    - email-campaigns/README.md
    - .env.example
  modified:
    - .gitignore

key-decisions:
  - "Livrable = templates + script de génération de données, pas d'intégration d'envoi (envoi manuel par Wandrille)"
  - "Script en .mjs (ESM natif) plutôt que TS : repo sans runner TS installé, zéro nouvelle dépendance"
  - "Emails contributeurs récupérés via auth.admin.listUsers() + clé service_role (seule source, la clé anon ne peut pas lire auth.users)"

patterns-established:
  - "Pattern: scripts ops de croissance/marketing vivent sous email-campaigns/, hors src/, avec sorties gitignorées dans output/ (PII)"

requirements-completed: [QUICK-260801-opg]

duration: ~13min (2 tâches auto + 1 checkpoint humain)
completed: 2026-08-01
---

# Quick Task 260801-opg: Emails milestone 100 spots Summary

**Templates email broadcast + personnalisé (HTML/texte, ton chaleureux FR) et script `generate.mjs` qui interroge Supabase (spots, profiles, auth.admin.listUsers) pour produire les chiffres réels et les données par contributeur.**

## Performance

- **Tâches:** 3/3 (2 auto + 1 checkpoint humain vérifié)
- **Fichiers créés/modifiés:** 8

## Accomplissements
- 4 templates email (broadcast.html/txt, personalized.html/txt) avec placeholders `{{...}}`, ton chaleureux, CTA notation App Store / Play Store
- `email-campaigns/generate.mjs` : requêtes Supabase réelles (spots validés, profiles, emails via service_role), calcul des stats (nb spots, contributeurs, pays via reverse-geocoding Mapbox best-effort), génération des données personnalisées par contributeur (spots + statut photo), rendu des templates vers `email-campaigns/output/`
- README + `.env.example` + `.gitignore` mis à jour

## Task Commits

1. **Task 1: Rédiger les 4 templates email** - `513ac9a` (feat)
2. **Task 2: Écrire generate.mjs + README + config** - `c8504e6` (feat)
3. **Task 3: Vérification humaine** - checkpoint exécuté avec succès après ajout de `SUPABASE_SERVICE_ROLE_KEY` par l'utilisateur (aucun commit de code, juste vérification du run réel)

**Merge:** `09af58b` (merge du worktree agent dans main)

## Files Created/Modified
- `email-campaigns/templates/broadcast.html` / `.txt` - Email annonce/remerciement communauté (chiffres réels, CTA notation stores)
- `email-campaigns/templates/personalized.html` / `.txt` - Email personnalisé par contributeur (liste des spots ajoutés, statut photo, incitation à ajouter des photos)
- `email-campaigns/generate.mjs` - Script Node ESM standalone : requêtes Supabase, calcul des stats, génération des données par contributeur, rendu des templates
- `email-campaigns/README.md` - Mode d'emploi (variables d'env, commande, structure des sorties)
- `.env.example` - Variables documentées dont `SUPABASE_SERVICE_ROLE_KEY` (valeur vide)
- `.gitignore` - Ajout de `email-campaigns/output/` (contient des emails/PII, jamais commité)

## Decisions Made
- Deliverable = templates + script de génération de données réelles, sans intégration d'envoi ni déclenchement automatique (envoi 100% manuel par Wandrille via son outil d'emailing)
- Script en `.mjs` (ESM natif node) : le repo n'a pas de runner TS installé, `@supabase/supabase-js` est déjà une dépendance — zéro nouvelle dépendance ajoutée
- Stat "pays couverts" en best-effort via reverse-geocoding Mapbox (`VITE_MAPBOX_TOKEN` déjà présent) car aucune colonne ville/pays n'existe dans `spots` — le script ne plante jamais si cette stat échoue
- Emails des contributeurs récupérés via `auth.admin.listUsers()` avec la clé `service_role` (seule source possible : la clé anon ne peut pas lire `auth.users`)
- `{{app_store_url}}` / `{{play_store_url}}` laissés en placeholders (aucune URL de store dans le codebase) — à remplir par Wandrille avant envoi

## Deviations from Plan
None - plan exécuté comme prévu, y compris le checkpoint humain bloquant (récupération de la clé `service_role`).

## Issues Encountered
- Le worktree isolé de l'executor ne contenait pas `.env` (gitignoré) : le `.env` du repo principal a été copié temporairement dans le worktree pour exécuter le script, puis restauré via `git checkout -- .env` immédiatement après (aucune modification de `.env` commitée).
- Le chiffre de spots validés au moment de l'exécution était **87** (`is_approved = true`), et non 97 comme estimé initialement — l'écart vient probablement de spots non encore approuvés par l'admin. Le seuil des 100 n'est donc pas encore atteint ; le script affiche un WARNING mais génère quand même un aperçu complet. À relancer le jour où le 100e spot validé est atteint.

## User Setup Required
`SUPABASE_SERVICE_ROLE_KEY` ajoutée par l'utilisateur dans `.env` (racine du repo, gitignoré) — étape déjà réalisée pendant l'exécution de ce plan. Aucune autre configuration requise.

## Next Phase Readiness
- Le script est prêt à être relancé (`node email-campaigns/generate.mjs`) dès que le 100e spot validé est atteint, pour régénérer des chiffres à jour.
- Avant l'envoi réel : remplacer `{{app_store_url}}` / `{{play_store_url}}` dans les templates par les vraies URLs, puis copier-coller le contenu rendu (`email-campaigns/output/`) dans l'outil d'emailing de Wandrille.
- Aucun blocage.

---
*Phase: quick-260801-opg*
*Completed: 2026-08-01*

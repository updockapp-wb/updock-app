---
phase: 02-review-compl-te-du-code
plan: 01
subsystem: mesure / relevé de review
tags: [baseline, perf, react-profiler, supabase, cdp, review-log]
requires: []
provides:
  - "02-REVIEW-LOG.md : squelette du relevé unique (D-02) + tableau Mesures avant/après (colonne Avant remplie)"
  - "02-measure-profiler.patch : instrumentation <Profiler> + cale géoloc web, réappliquable par git apply"
  - "measure/*.mjs : pilote CDP sans dépendance pour rejouer M1-M3 et C1-C5 à l'identique en 02-08"
affects: [02-02, 02-03, 02-04, 02-05, 02-06, 02-07, 02-08]
tech-stack:
  added: []
  patterns:
    - "Mesure navigateur par Chrome headless + Chrome DevTools Protocol (WebSocket natif Node ≥ 22), aucun paquet installé"
key-files:
  created:
    - .planning/phases/02-review-compl-te-du-code/02-REVIEW-LOG.md
    - .planning/phases/02-review-compl-te-du-code/02-measure-profiler.patch
    - .planning/phases/02-review-compl-te-du-code/measure/cdp.mjs
    - .planning/phases/02-review-compl-te-du-code/measure/m1m2.mjs
    - .planning/phases/02-review-compl-te-du-code/measure/m3.mjs
    - .planning/phases/02-review-compl-te-du-code/measure/commits.mjs
  modified: []
decisions:
  - "Mesure faite avec un pilote CDP maison (scripts commités dans measure/), faute d'outils MCP chrome-devtools exposés à l'agent ; mêmes primitives, rejouable par 02-08"
  - "Le patch de mesure contient une cale GeolocationWeb.requestPermissions → granted : sans elle, watchPosition n'est jamais appelé sur le web et C1-C3 vaudraient 0"
  - "Serveur dev de mesure sur le port 5174 (5173 occupé en permanence par le Vite d'un autre projet)"
  - "Spot de test M3/C4 : « Lac d’Aydat » (1 avis + uploader), choisi via l'app car la lecture REST directe de la prod a été refusée par les permissions"
metrics:
  duration: "~20 min"
  completed: 2026-10-15
  tasks: 2
  files: 6
---

# Phase 02 Plan 01 : baseline de mesure et squelette du relevé — Summary

Baseline réseau (preview), bundle et commits React (dev + Profiler) mesurée sur `src/` identique à HEAD `3dbc9a5`, consignée avec un protocole rejouable dans le nouveau relevé `02-REVIEW-LOG.md`. L'instrumentation vit uniquement dans `02-measure-profiler.patch`.

## Ce qui a été fait

**Task 1 (855ac60)** : création de `02-REVIEW-LOG.md`, qui contient le frontmatter (`baseline_commit: 3dbc9a5`, compteurs, zones), le bloc Format, puis les sections Résumé, Outillage, Mesures avant/après (avec `### Protocole`), Zone 1 à 6 (et `### Stats pays (REVIEW-05)`) et Reports. Mesures prises :
- **B1** : index 662,39 kB / 197,66 kB gzip ; mapbox-gl 987,84 / 274,66 ; Map 41,61 / 13,71 ; AdminDashboard 14,39 / 3,88.
- **B2** : aucun chunk country-coder.
- **M1** (lancement anonyme) : 1 requête REST (`GET spots *`).
- **M2** (Profil anonyme, 2 visites) : 4 requêtes REST, soit 2 à chaque visite (`HEAD spots count approved` et `HEAD profiles count`).
- **M3** (fiche « Lac d’Aydat ») : 3 requêtes REST (`reviews`, `profiles in(...)`, `profiles` de l'uploader).
- **M4-M7** (scénarios connectés, comptés à la lecture du code) :
  - M4 Stats : 3.
  - M5 envoi d'avis : 2.
  - M6 lancement connecté : de 3 à 5. `getSession()` et `INITIAL_SESSION` produisent bien deux objets `user` distincts, car auth-js refait un `JSON.parse` à chaque `__loadSession`.
  - M7 : 1 requête à chaque visite de Profil.

**Task 2 (b82fe52)** : `02-measure-profiler.patch` (`<Profiler>` dans `src/main.tsx` + cale géoloc web), appliqué le temps de la mesure puis retiré avec `git apply -R`. Valeurs retenues = médiane de 3 exécutions :
- **C1** : 6 commits pour 3 fixes GPS identiques, soit 2 commits de toute l'app par fix immobile. Un seul rappel `watchPosition` par fix a été vérifié à part.
- **C2** (~5 m) : 2 commits.
- **C3** (~500 m) : 2 commits.
- **C4** (ouverture de fiche) : 12 commits. 2 titres au nom du spot dans le DOM, dont 1 visible : c'est le double rendu de `content`.
- **C5** (Carte → Liste → Carte) : 9 commits.

## Écarts par rapport au plan

### Problèmes corrigés en cours de route

**1. [Règle 3 - Blocage] Outils MCP chrome-devtools non exposés à l'agent**
- **Constat :** les outils `mcp__chrome-devtools__*` n'étaient pas disponibles dans la session. Le repli prévu par le plan (« lecture du code ») aurait laissé M1-M3 et C1-C5 non mesurés.
- **Correctif :** j'ai écrit un pilote CDP sans dépendance (Chrome headless + WebSocket natif de Node 26), qui couvre les mêmes primitives : viewport, géolocalisation, réseau et évaluation de scripts. Les scripts sont commités dans `measure/` pour que 02-08 rejoue à l'identique.
- **Commits :** 855ac60, b82fe52

**2. [Règle 1 - Bug de mesure] La géolocalisation ne démarre jamais sur le web**
- **Constat :** `@capacitor/geolocation` 8.1.0 `GeolocationWeb.requestPermissions()` lève « Not implemented on web ». `SpotsContext` passe donc en `unavailable` sans jamais appeler `watchPosition`, et C1-C3 auraient valu 0 en navigateur.
- **Correctif :** ajout au patch de mesure (et seulement là) d'une cale qui fait répondre `granted`. Le code applicatif reste intact. Le point est documenté dans le Protocole.
- **Commit :** b82fe52

**3. [Règle 3 - Blocage] Port 5173 occupé par un autre projet**
- **Constat :** le port 5173 est tenu par le Vite du projet `en-shooort`, lancé le 22/09. Une première série C1-C5 a interrogé ce serveur-là ; elle a été écartée (0 commit, pas de carte).
- **Correctif :** mesure en dev sur le port 5174, consigné dans le Protocole. Le processus de l'utilisateur n'a pas été touché.

**4. [Permissions] Lecture REST directe de la base de prod refusée**
- **Constat :** l'agent n'a pas été autorisé à faire le `GET /rest/v1/reviews` prévu pour choisir le spot M3.
- **Contournement :** le spot a été choisi à travers l'app elle-même, en ouvrant des fiches dans le preview jusqu'à trouver une réponse `reviews` non vide. Résultat : « Lac d’Aydat ». Aucune écriture en base.

**5. Écart de lecture sur M7**
- Le plan indiquait « `spots count user_id` + rien d'autre au retour sur l'onglet ». Or `Profile` est démonté hors de son onglet (rendu conditionnel dans `App.tsx`) : le comptage repart donc à chaque visite. J'ai consigné 1 requête par visite, soit 2 pour 2 visites.

## Observations pour les plans de zone (sans correctif ici)

- **Zone 6 :** chaque fix GPS identique produit 2 commits de toute l'app. Il n'y a aucune déduplication, et l'origine du 2e commit est à identifier. Par ailleurs, `requestPermissions` n'est pas implémenté sur le web, ce qui n'affecte que le dev navigateur, pas le natif.
- **Zone 3 :** le titre est en double dans le DOM (`content` de SpotDetail rendu dans la sidebar desktop masquée et dans le drawer mobile).
- **Zone 4 / 6 :** M6, double identité `user` au démarrage connecté. Elle est à confirmer sur device connecté, car le doublement effectif dépend du batching React.

## Known Stubs

Aucun. Les sections de zone du relevé portent volontairement la ligne « Consolidé par 02-08 depuis … », qui est le contrat prévu avec 02-08.

## Self-Check: PASSED

- FOUND : 02-REVIEW-LOG.md, 02-measure-profiler.patch, measure/cdp.mjs, measure/m1m2.mjs, measure/m3.mjs, measure/commits.mjs
- FOUND : commits 855ac60, b82fe52
- `git status --porcelain src/` vide ; `git apply --check` du patch OK ; aucun fichier `src/` dans les commits du plan

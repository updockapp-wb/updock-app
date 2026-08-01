---
phase: quick-260801-opg
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - email-campaigns/templates/broadcast.html
  - email-campaigns/templates/broadcast.txt
  - email-campaigns/templates/personalized.html
  - email-campaigns/templates/personalized.txt
  - email-campaigns/generate.mjs
  - email-campaigns/README.md
  - .gitignore
  - .env.example
autonomous: false
requirements: [QUICK-260801-opg]
user_setup:
  - service: supabase
    why: "Le script doit lire les emails des contributeurs, qui vivent dans auth.users et ne sont accessibles qu'avec la clé service_role (la clé anon VITE_SUPABASE_KEY ne peut pas les lire)."
    env_vars:
      - name: SUPABASE_SERVICE_ROLE_KEY
        source: "Supabase Dashboard -> Project Settings -> API -> service_role secret"

must_haves:
  truths:
    - "Wandrille dispose d'un email broadcast (HTML + texte) prêt à copier-coller : remerciement communauté, chiffres réels, CTA note App Store / Play Store"
    - "Wandrille dispose d'un email personnalisé (HTML + texte) qui liste les spots ajoutés par le destinataire et signale ceux sans photo"
    - "Lancer le script produit des données réelles : nombre de spots validés (vérification du seuil 100), liste des contributeurs avec leurs spots et le statut photo de chacun"
    - "Tous les nouveaux fichiers vivent sous email-campaigns/, pas dans src/"
    - "Le script rend les deux templates en remplaçant les placeholders et écrit les emails finaux dans email-campaigns/output/ (gitignoré, contient des emails/PII)"
  artifacts:
    - path: "email-campaigns/templates/broadcast.html"
      provides: "Template HTML de l'email broadcast avec placeholders"
      contains: "{{nb_spots}}"
    - path: "email-campaigns/templates/broadcast.txt"
      provides: "Version texte brut du broadcast"
      contains: "{{nb_spots}}"
    - path: "email-campaigns/templates/personalized.html"
      provides: "Template HTML de l'email personnalisé par contributeur"
      contains: "{{liste_spots}}"
    - path: "email-campaigns/templates/personalized.txt"
      provides: "Version texte brut du personnalisé"
      contains: "{{liste_spots}}"
    - path: "email-campaigns/generate.mjs"
      provides: "Script Node ESM qui interroge Supabase, calcule les stats, génère les données par contributeur et rend les templates"
      contains: "auth.admin.listUsers"
    - path: "email-campaigns/README.md"
      provides: "Mode d'emploi : variables d'env, commande de run, où trouver les fichiers rendus, comment envoyer"
  key_links:
    - from: "email-campaigns/generate.mjs"
      to: "supabase spots table"
      via: "select is_approved filter"
      pattern: "from\\('spots'\\)"
    - from: "email-campaigns/generate.mjs"
      to: "auth.users emails"
      via: "auth.admin.listUsers"
      pattern: "auth\\.admin\\.listUsers"
    - from: "email-campaigns/generate.mjs"
      to: "profiles display_name"
      via: "select display_name"
      pattern: "from\\('profiles'\\)"
---

<objective>
Préparer une campagne email "cap des 100 spots" pour Updock : deux templates (broadcast + personnalisé par contributeur) en HTML et texte brut, plus un script standalone qui interroge Supabase pour dériver les chiffres réels, vérifier le seuil de 100 spots validés, et générer les données personnalisées de chaque contributeur (ses spots, lesquels sont sans photo).

Purpose: Wandrille enverra lui-même les emails via son outil d'emailing quand le 100e spot sera atteint (actuellement 97). Aucun envoi automatisé — ce plan livre du contenu prêt à l'emploi + un outil de génération de données.
Output: dossier email-campaigns/ (templates + script + README) hors du code applicatif.
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/PROJECT.md
@.planning/quick/260801-opg-pr-parer-deux-emails-1-un-email-de-remer/260801-opg-CONTEXT.md

<schema_notes>
<!-- Schéma Supabase réel investigué depuis supabase/migrations/* et src/context/SpotsContext.tsx.
     L'exécuteur DOIT utiliser ces noms de champs exacts — ne pas deviner. -->

Table `spots` (colonnes réelles) :
- id (uuid), name (text)
- type (text — JSON.stringify d'un tableau, ex '["Dockstart"]', parfois tableau brut — non nécessaire pour les emails)
- lat (numeric), lng (numeric)   <!-- PAS de colonne position ; PAS de city/country -->
- description (text), difficulty (text), height (numeric|null)
- image_urls (text[]|null)  <!-- LA source photos : null ou [] => spot SANS photo -->
- is_approved (boolean)     <!-- le seuil "100 spots" = COUNT WHERE is_approved = true -->
- user_id (uuid|null -> auth.users.id)
- created_at (timestamptz)

Table `profiles` :
- id (uuid -> auth.users.id), display_name (text|null), avatar_id (smallint), avatar_url (text|null)
- display_name = le prénom/pseudo affichable. PAS d'email ici.

Emails : uniquement dans auth.users, lisibles seulement via service_role
(supabase.auth.admin.listUsers() paginé). La clé anon (VITE_SUPABASE_KEY) NE PEUT PAS les lire.

Client Supabase existant : src/lib/supabase.ts utilise VITE_SUPABASE_URL + VITE_SUPABASE_KEY.
Le script se connecte séparément avec VITE_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY (nouveau secret).

Ville/pays NON stockés en base. Pour la stat "pays couverts" du broadcast : reverse-geocoding
best-effort via VITE_MAPBOX_TOKEN (déjà dans .env) sur les lat/lng distinctes ; si le token
manque ou l'appel échoue, omettre proprement la stat pays (ne pas faire planter le script).

App déjà publiée iOS/Android (dossiers ios/ et android/ présents) mais AUCUNE URL de store
n'existe dans le code : laisser {{app_store_url}} / {{play_store_url}} en placeholders que
Wandrille remplira/vérifiera.

Repo en "type": "module" (ESM), aucun runner TS installé (pas de tsx/ts-node).
=> script en .mjs (ESM natif node), zéro nouvelle dépendance ; @supabase/supabase-js déjà installé.
</schema_notes>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Rédiger les 4 templates email (broadcast + personnalisé, HTML + texte)</name>
  <files>email-campaigns/templates/broadcast.html, email-campaigns/templates/broadcast.txt, email-campaigns/templates/personalized.html, email-campaigns/templates/personalized.txt</files>
  <action>
    Créer le dossier email-campaigns/templates/ et les 4 fichiers. Ton chaleureux/convivial (petite équipe qui remercie ses premiers utilisateurs, pas corporate), en français.

    Convention de placeholders (discrétion Claude, per CONTEXT) : doubles accolades {{...}}.

    broadcast.html + broadcast.txt (email à toute la communauté) :
    - Objet suggéré en commentaire en tête de fichier (ex : "On vient de passer les 100 spots 🎉").
    - Corps : remerciement à la communauté ; annonce du cap des 100 spots ; quelques chiffres réels via placeholders {{nb_spots}}, {{nb_contributeurs}}, et {{nb_pays}} (le bloc pays doit être facultatif — utiliser un placeholder de section {{#pays}}...{{/pays}} OU une phrase entière dans {{bloc_pays}} que le script laisse vide si la donnée pays est indisponible) ; CTA demandant une note App Store / Play Store avec {{app_store_url}} et {{play_store_url}}.
    - HTML : inline CSS simple, mobile-first, largeur max ~600px, pas de dépendance externe. Pas de JS.

    personalized.html + personalized.txt (un email par contributeur) :
    - Objet suggéré en commentaire (ex : "Merci pour tes {{nb_spots_perso}} spots sur Updock 🙌").
    - Corps : salutation {{prenom}} ; remerciement pour sa contribution ; {{liste_spots}} (le script injecte une liste rendue — <ul> en HTML, liste à puces en texte — chaque spot annoté "📷 photo(s)" ou "⚠️ sans photo") ; incitation à ajouter des photos aux spots sans photo (expliquer que les photos aident énormément les autres riders) ; mention conditionnelle du nombre {{nb_spots_sans_photo}} ; même CTA note store {{app_store_url}}/{{play_store_url}}.
    - HTML : même style inline que le broadcast pour cohérence.

    Ne PAS écrire de code applicatif ; ce sont des fichiers de contenu statiques avec placeholders. Documenter en commentaire HTML en tête de chaque template la liste des placeholders attendus.
  </action>
  <verify>
    <automated>test -f email-campaigns/templates/broadcast.html && test -f email-campaigns/templates/broadcast.txt && test -f email-campaigns/templates/personalized.html && test -f email-campaigns/templates/personalized.txt && grep -q "{{nb_spots}}" email-campaigns/templates/broadcast.html && grep -q "{{liste_spots}}" email-campaigns/templates/personalized.html && grep -q "{{app_store_url}}" email-campaigns/templates/broadcast.html && grep -q "{{prenom}}" email-campaigns/templates/personalized.html</automated>
  </verify>
  <done>Les 4 templates existent, contiennent les placeholders attendus (broadcast : nb_spots, nb_contributeurs, bloc pays optionnel, urls stores ; personnalisé : prenom, liste_spots, nb_spots_sans_photo, urls stores), ton chaleureux FR.</done>
</task>

<task type="auto">
  <name>Task 2: Écrire generate.mjs (requêtes Supabase, stats, données par contributeur, rendu) + README + config</name>
  <files>email-campaigns/generate.mjs, email-campaigns/README.md, .gitignore, .env.example</files>
  <action>
    Créer email-campaigns/generate.mjs : script Node ESM standalone (aucune nouvelle dépendance ; import { createClient } from '@supabase/supabase-js' déjà installé). Runnable via `node email-campaigns/generate.mjs`.

    Chargement config : lire VITE_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY depuis process.env. Le repo n'a pas de loader .env pour Node — charger le .env manuellement (parser simple maison : lire ./.env, split lignes KEY=VALUE, ignorer commentaires/lignes vides) OU documenter que l'utilisateur exporte les vars. Utiliser le parseur maison pour zéro dépendance. Si SUPABASE_SERVICE_ROLE_KEY absent -> message d'erreur clair pointant vers .env / dashboard, exit(1).

    Client : createClient(url, serviceRoleKey, { auth: { persistSession: false } }). La clé service_role bypasse la RLS.

    Requêtes (noms de champs EXACTS de <schema_notes>) :
    1. Spots validés : supabase.from('spots').select('id, name, image_urls, is_approved, user_id, lat, lng').eq('is_approved', true). Ne compter QUE les spots is_approved=true.
    2. Seuil : total = nb de spots validés. Vérifier >= 100 ; sinon afficher un WARNING (ex "⚠️ Seuil non atteint : X/100 spots validés — script exécuté quand même en mode aperçu") mais NE PAS bloquer (permet de tester dès aujourd'hui à 97).
    3. Profils : supabase.from('profiles').select('id, display_name'). Map id -> display_name.
    4. Emails : supabase.auth.admin.listUsers() paginé (perPage 1000, boucler sur les pages). Map id -> email. (Fallback prénom si display_name null : partie locale de l'email avant @, ou "rider".)

    Calculs broadcast :
    - nb_spots = total validés.
    - nb_contributeurs = nb de user_id distincts non-null parmi les spots validés.
    - nb_pays (best-effort, optionnel) : reverse-geocode les lat/lng distinctes via l'API Mapbox si VITE_MAPBOX_TOKEN présent (import fetch natif node) ; compter les pays distincts. Envelopper dans try/catch — en cas d'échec/token absent, laisser nb_pays indéfini et rendre le bloc pays vide dans le template. Ne jamais faire planter le script pour cette stat.

    Données par contributeur : pour chaque user_id distinct ayant >=1 spot validé, construire { user_id, email, prenom, spots: [{name, hasPhoto}], nb_spots_perso, nb_spots_sans_photo }. hasPhoto = Array.isArray(image_urls) && image_urls.length > 0.

    Rendu : fonction renderTemplate(str, data) qui remplace {{key}} par la valeur, gère le bloc pays optionnel (vider si absent), et pour {{liste_spots}} injecte le HTML/texte pré-construit (annotation photo/sans-photo par spot). Charger les 4 templates depuis email-campaigns/templates/. Écrire les sorties dans email-campaigns/output/ (créer le dossier) :
    - output/broadcast.html, output/broadcast.txt (broadcast rendu, une fois).
    - output/personalized/<email-slugifié>.html et .txt par contributeur.
    - output/contributors.json : dump des données par contributeur (email + spots + statut photo) pour vérification.
    - Log console récapitulatif : total spots, seuil OK/KO, nb contributeurs, nb pays (si dispo), nb emails générés.

    Créer email-campaigns/README.md : prérequis (SUPABASE_SERVICE_ROLE_KEY dans .env, pourquoi service_role), commande `node email-campaigns/generate.mjs`, structure des sorties, rappel que output/ contient des emails (PII) et est gitignoré, et rappel de remplacer {{app_store_url}}/{{play_store_url}} par les vraies URLs stores avant envoi. Rappel : envoi 100% manuel via l'outil d'emailing de Wandrille.

    Mettre à jour .gitignore : ajouter `email-campaigns/output/`.
    Créer/mettre à jour .env.example (ou en créer un s'il n'existe pas) : lister VITE_SUPABASE_URL, VITE_SUPABASE_KEY, VITE_MAPBOX_TOKEN, et le NOUVEAU SUPABASE_SERVICE_ROLE_KEY avec valeurs vides et commentaire — NE JAMAIS commiter de vraie clé.
  </action>
  <verify>
    <automated>node --check email-campaigns/generate.mjs && grep -q "auth.admin.listUsers" email-campaigns/generate.mjs && grep -q "from('spots')" email-campaigns/generate.mjs && grep -q "is_approved" email-campaigns/generate.mjs && grep -q "image_urls" email-campaigns/generate.mjs && test -f email-campaigns/README.md && grep -q "email-campaigns/output/" .gitignore && grep -q "SUPABASE_SERVICE_ROLE_KEY" .env.example</automated>
  </verify>
  <done>generate.mjs passe `node --check`, requête spots validés + profiles + auth.admin.listUsers, calcule nb_spots/nb_contributeurs (+ nb_pays best-effort), construit les données par contributeur avec statut photo, rend les 4 templates vers email-campaigns/output/, README + .gitignore + .env.example à jour, aucun secret commité.</done>
</task>

<task type="checkpoint:human-action" gate="blocking-human">
  <what-built>Templates email + script generate.mjs. Le script a besoin de la clé service_role Supabase (secret que Claude ne peut pas récupérer) pour lire les emails des contributeurs et générer les données réelles.</what-built>
  <how-to-verify>
    1. Récupérer la clé service_role : Supabase Dashboard -> Project Settings -> API -> copier "service_role" secret.
    2. Ajouter dans le fichier .env (à la racine, déjà gitignoré) une ligne : SUPABASE_SERVICE_ROLE_KEY=<la clé> (VITE_SUPABASE_URL y est déjà).
    3. Répondre ici avec "clé ajoutée" — Claude lancera alors `node email-campaigns/generate.mjs` et vérifiera : le récap console (total spots validés, seuil, nb contributeurs), la présence de email-campaigns/output/broadcast.html et d'au moins un email personnalisé rendu, et que output/contributors.json liste des spots avec statut photo cohérent.
    Note : seuil actuel ~97/100 -> le script affichera un WARNING seuil non atteint mais générera quand même les aperçus (normal). À relancer le jour J une fois les 100 spots atteints.
  </how-to-verify>
  <resume-signal>Répondre "clé ajoutée" (ou coller la clé en privé), ou signaler un souci d'accès Supabase.</resume-signal>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| ops script -> Supabase | Le script utilise la clé service_role (bypass RLS) : accès total en lecture aux emails/PII |
| repo git -> public/remote | Secrets et fichiers de sortie ne doivent jamais être commités |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-260801-01 | Information Disclosure | SUPABASE_SERVICE_ROLE_KEY | mitigate | Clé lue depuis .env (gitignoré) uniquement ; .env.example ne contient que des placeholders vides ; README rappelle de ne jamais la commiter |
| T-260801-02 | Information Disclosure | email-campaigns/output/ (emails/PII rendus) | mitigate | Dossier output/ ajouté à .gitignore ; README signale qu'il contient de la PII |
| T-260801-03 | Tampering | dépendances npm | accept | Aucune nouvelle dépendance ajoutée (@supabase/supabase-js déjà présent, fetch natif node) — pas d'install |
</threat_model>

<verification>
- `node --check email-campaigns/generate.mjs` OK (syntaxe ESM valide).
- Les 4 templates existent avec les placeholders attendus.
- Après ajout du secret (Task 3), `node email-campaigns/generate.mjs` s'exécute, log le récap et écrit output/broadcast.html + au moins un email perso + contributors.json.
- `git status` ne montre ni .env ni email-campaigns/output/ comme suivis.
</verification>

<success_criteria>
- Deux emails (broadcast + personnalisé) disponibles en HTML et texte brut, ton chaleureux FR, prêts à copier-coller.
- Script reproductible qui dérive les chiffres réels depuis Supabase, vérifie le seuil 100 spots validés, et génère par contributeur la liste de ses spots avec statut photo.
- Tout sous email-campaigns/, hors src/ ; aucun secret ni PII commité ; aucune nouvelle dépendance ; aucun envoi automatisé.
</success_criteria>

<output>
Create `.planning/quick/260801-opg-pr-parer-deux-emails-1-un-email-de-remer/260801-opg-SUMMARY.md` when done
</output>

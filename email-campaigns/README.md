# Campagne email — "Cap des 100 spots" 🎉

Contenu prêt à l'emploi + script de génération de données pour la campagne email Updock,
à envoyer quand le 100e spot validé sera atteint (actuellement ~97).

**Aucun envoi automatisé.** Le script prépare le contenu ; Wandrille enverra lui-même les
emails via son outil d'emailing habituel.

## Structure

```
email-campaigns/
├── templates/            # Contenu source (placeholders {{...}})
│   ├── broadcast.html    # Email à toute la communauté (HTML)
│   ├── broadcast.txt     # ... version texte brut
│   ├── personalized.html # Email par contributeur (HTML)
│   └── personalized.txt  # ... version texte brut
├── generate.mjs          # Script Node ESM : Supabase -> stats -> rendu
├── output/               # ⚠️ Généré, GITIGNORÉ (contient des emails / PII)
└── README.md
```

## Prérequis

1. **Node** (le repo tourne déjà en ESM, `@supabase/supabase-js` est déjà installé — aucune install).
2. **`SUPABASE_SERVICE_ROLE_KEY`** dans le fichier `.env.local` à la racine du repo.

### Pourquoi la clé `service_role` ?

Les emails des contributeurs vivent dans `auth.users`, accessibles uniquement via la clé
`service_role` (la clé anon `VITE_SUPABASE_KEY` ne peut pas les lire). Cette clé **bypasse la
RLS** : elle est sensible.

- **Où la trouver** : Supabase Dashboard → Project Settings → API → secret `service_role`.
- **Où la mettre** : ajoutez dans `./.env.local` (gitignoré) la ligne
  `SUPABASE_SERVICE_ROLE_KEY=<la clé>`. Surtout pas dans `./.env` : ce fichier est versionné
  (Xcode Cloud en a besoin pour les `VITE_*`). `VITE_SUPABASE_URL` est lu depuis `./.env`.
- **Ne jamais** la commiter. `.env.example` ne contient que des placeholders vides.

## Lancer le script

```bash
node email-campaigns/generate.mjs
```

Le script :

1. lit les spots **validés** (`is_approved = true`) et calcule `nb_spots` = spots DB validés
   **+ spots de démo statiques** (`src/data/spots.ts`), exactement comme l'écran "Stats
   communauté" de l'app (`CommunityStatsScreen.tsx`) — c'est ce total-là (ex. 97) que les
   utilisateurs voient dans l'app, pas le seul count DB. Vérifie ensuite le seuil de 100
   (WARNING si non atteint, mais génère quand même les aperçus) ;
2. calcule `nb_riders` = total de riders inscrits (table `profiles`, comme "Total Users" dans
   l'app) et `nb_pays` (bounding boxes locales identiques à `src/utils/countryFromCoords.ts` —
   aucun appel réseau, résultat garanti identique à l'écran Stats) ;
3. construit, par contributeur, la liste de ses spots avec statut photo (`nb_contributeurs`,
   le sous-ensemble de riders ayant ajouté ≥1 spot validé, reste dispo dans `contributors.json`
   pour vérification, mais n'est plus le chiffre affiché dans le broadcast) ;
4. rend les 4 templates dans `email-campaigns/output/`.

### Sorties (`output/`)

| Fichier | Contenu |
|---------|---------|
| `broadcast.html` / `broadcast.txt` | Email communauté rendu (une fois), à copier tel quel |
| `broadcast-recipients.csv` | Liste des 68 destinataires du broadcast (EMAIL, PRENOM) — import direct dans un outil d'emailing |
| `broadcast-recipients-bcc.txt` | Les mêmes emails, séparés par des virgules — prêt à coller dans un champ BCC (Gmail) |
| `personalized/<email-slug>.html` / `.txt` | Un email rendu par contributeur — utile pour relire/vérifier le contenu |
| `personalized-contacts.csv` | Un contact par ligne (EMAIL, PRENOM, NB_SPOTS_PERSO, LISTE_SPOTS_HTML/TEXT, BLOC_SANS_PHOTO_HTML/TEXT) — à importer dans un outil de mail-merge pour envoyer les 38 emails en une seule campagne personnalisée |
| `contributors.json` | Dump des données (email + spots + statut photo) pour vérification |

Un récapitulatif est aussi affiché en console (total spots, seuil, nb riders inscrits, nb pays,
nb emails générés).

## Avant d'envoyer

- Remplacez `{{app_store_url}}` et `{{play_store_url}}` par les **vraies URLs** des stores
  (aucune URL de store n'existe encore dans le code — à récupérer/vérifier).
- Le dossier `output/` contient des **emails réels (PII)** : il est gitignoré, ne le partagez pas.
- Le jour J (100 spots atteints), relancez le script pour des chiffres à jour.

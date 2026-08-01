# Quick Task 260801-opg: Emails milestone 100 spots - Context

**Gathered:** 2026-08-01
**Status:** Ready for planning

<domain>
## Task Boundary

Préparer deux emails pour Updock (app communautaire de spots de pumpfoil, 97 spots actuellement, seuil des 100 spots imminent) :

1. **Email broadcast** — envoyé à tous les utilisateurs quand le 100e spot est atteint. Remercie la communauté, donne quelques chiffres, demande une note App Store / Play Store.
2. **Email personnalisé par contributeur** — un email par utilisateur ayant ajouté au moins un spot. Le remercie, liste les spots qu'il a ajoutés, et lui demande d'ajouter des photos aux spots qui n'en ont pas (les photos aident beaucoup les autres utilisateurs).

</domain>

<decisions>
## Implementation Decisions

### Livrable
- Templates HTML + texte brut pour les deux emails (contenu final, prêt à copier-coller dans un outil d'emailing).
- Un script (Node/TS, cohérent avec le reste du repo) qui interroge Supabase pour :
  - compter le nombre total de spots validés (vérifier le seuil de 100),
  - lister, par utilisateur, les spots qu'il a ajoutés (nom, ville/pays si dispo, présence ou non de photos),
  - produire les données nécessaires pour générer l'email personnalisé de chaque contributeur (remplacement des placeholders).
- Pas d'intégration d'envoi (pas de Resend/Mailchimp/edge function) — hors scope.

### Déclenchement
- Envoi manuel : l'utilisateur (Wandrille) enverra lui-même les emails via son outil d'emailing quand le seuil sera atteint. Aucune automatisation de déclenchement/envoi à construire.

### Ton
- Chaleureux et convivial — ton d'une petite équipe qui remercie ses premiers utilisateurs, pas corporate.

### Claude's Discretion
- Format exact des placeholders dans les templates (ex: `{{prenom}}`, `{{liste_spots}}`).
- Choix du sujet des emails.
- Emplacement des fichiers dans le repo (proposer un dossier `email-templates/` ou similaire, hors du code applicatif).

</decisions>

<specifics>
## Specific Ideas

- Chiffres à inclure dans l'email broadcast : nombre de spots (100), éventuellement nombre de pays/villes couverts, nombre de contributeurs — à dériver des données réelles via le script.
- L'email personnalisé doit lister précisément les spots ajoutés par l'utilisateur destinataire, et signaler ceux sans photo pour l'inciter à en ajouter.
- Demande de note : liens App Store et Play Store (vérifier si l'app est déjà publiée sur les deux stores — le repo contient un dossier `android/`, donc à priori oui ou en préparation).

</specifics>

<canonical_refs>
## Canonical References

No external specs — requirements fully captured in decisions above.

</canonical_refs>

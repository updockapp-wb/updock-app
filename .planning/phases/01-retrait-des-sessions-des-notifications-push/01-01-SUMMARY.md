---
phase: 01-retrait-des-sessions-des-notifications-push
plan: 01
subsystem: backend-supabase
tags: [cleanup, supabase, push, pg_cron, edge-functions, migration]
requires: []
provides:
  - "Plus aucun envoi de notification de session côté serveur (trigger, fonction, job cron, webhook Dashboard, Edge Functions retirés)"
  - "Tables sessions/session_attendees/push_tokens/sent_reminders, policies, FK et profiles.notif_session_enabled intactes pour les builds store <= 1.2.1"
  - "Snapshot prod avant/après sans secret"
affects:
  - supabase/migrations/008_disable_session_notifications.sql
  - supabase/functions/notify-session-created/index.ts
  - supabase/functions/send-session-reminders/index.ts
tech-stack:
  added: []
  removed:
    - "Edge Function notify-session-created"
    - "Edge Function send-session-reminders"
  patterns:
    - "Migration DDL appliquée à la main (SQL Editor) comme 002/007 ; inventaire et vérification en lecture seule via MCP Supabase"
key-files:
  created:
    - supabase/migrations/008_disable_session_notifications.sql
    - .planning/phases/01-retrait-des-sessions-des-notifications-push/01-PROD-SNAPSHOT.md
  deleted:
    - supabase/functions/notify-session-created/index.ts
    - supabase/functions/send-session-reminders/index.ts
requirements: [CLEAN-03, CLEAN-04]
duration: ~20 min (hors attente utilisateur)
completed: 2026-10-11
---

# Plan 01-01 : Désactivation backend des notifications de session

**Le backend Supabase n'envoie plus aucune notification de session ; toutes les données et le contrat lu par le build store 1.2.1 sont intacts.**

## Ce qui a été fait

1. **Inventaire prod (lecture seule, MCP Supabase)** → `01-PROD-SNAPSHOT.md` § « Avant migration » : pg_cron 1.6.4 / pg_net 0.19.5, trigger `on_session_insert_notify` → `public.notify_session_created_webhook()`, job cron `send-session-reminders` (*/5, actif), 34 sessions / 36 inscriptions / 36 push_tokens / 0 sent_reminders, 13 policies, 6 contraintes, colonne `notif_session_enabled` présente, 2 Edge Functions ACTIVE. `list_migrations` vide (historique de migrations distant non utilisé).
2. **Migration `008_disable_session_notifications.sql`** : Section 1 trigger + fonction, Section 2 `cron.unschedule` dans un `DO $$` gardé, Section 3 webhook Dashboard sur `auth.sessions` (tentative SQL gardée par `EXCEPTION WHEN insufficient_privilege`, repli Dashboard). Aucun `DROP TABLE/COLUMN/POLICY/CONSTRAINT/EXTENSION`, `TRUNCATE` ni `DELETE FROM`.
3. **Checkpoint prod** : l'utilisateur a appliqué 008 dans le SQL Editor puis supprimé les 2 Edge Functions via le Dashboard (dans cet ordre).
4. **Vérification après** (MCP, lecture seule) : 12/12 contrôles OK — trigger, fonction, webhook, job cron et Edge Functions absents ; comptes, policies, contraintes et colonne identiques.
5. **Nettoyage local** : `git rm` des 2 dossiers d'Edge Functions. knip : seul `email-campaigns/generate.mjs` reste en « Unused files » (attendu).

## Commits

- `758cb71` feat(01-01): inventaire prod + migration 008
- `c3fa801` chore(01-01): retirer les Edge Functions de session (+ snapshot après)

## Écarts

- **[Découverte] Webhook Dashboard sur `auth.sessions`** : trigger `notify-session-created` (AFTER INSERT, `supabase_functions.http_request()`) posé sur la table des **sessions de connexion** Supabase Auth — chaque login appelait l'Edge Function. Non documenté dans le repo (probable cause du debug `supabase-webhook-401`). Ajouté en Section 3 de 008 ; absent après application.
- **Exécution inline par l'orchestrateur** (pas de sous-agent) : seul l'orchestrateur avait accès au MCP Supabase.
- **Application de 008 par l'utilisateur** (`applied-sql-editor`) : l'exécution DDL via MCP a été refusée par le classifieur de permissions de Claude Code malgré `approve-mcp`.
- **`supabase/functions/service-account.json` NON supprimé** : fichier gitignoré contenant la clé privée du compte de service Firebase ; la suppression disque (irréversible) a été bloquée par le classifieur de permissions. **Action utilisateur :** `rm supabase/functions/service-account.json`, et idéalement révoquer la clé dans Google Cloud Console.

## Self-Check: PASSED

- 008 existe, contient DROP TRIGGER IF EXISTS / DROP FUNCTION IF EXISTS / cron.unschedule / CLEAN-03, aucun mot-clé interdit hors commentaires
- Snapshot sans JWT / sbp_ / clé privée
- Contrôles après migration 12/12 OK ; `list_edge_functions` = []
- Commits `758cb71`, `c3fa801` présents

# Phase 1 — Snapshot production Supabase (projet pldrrgqoywiygixrtbfj)

**Date :** 2026-10-11
**Source :** MCP Supabase `execute_sql` / `list_edge_functions` / `list_migrations` (lecture seule)
**Règle T-01-03 :** aucune clé, jeton, header `apikey`/`Authorization`, valeur Vault ni commande cron complète n'est recopié ici.

## Avant migration

### (1) Extensions

| Extension | Version |
|-----------|---------|
| pg_net | 0.19.5 |
| pg_cron | 1.6.4 |

### (2) Triggers non internes sur `public.sessions`

| Trigger | Fonction | tgenabled |
|---------|----------|-----------|
| on_session_insert_notify | notify_session_created_webhook() | O |

### (3) Fonctions liées

| Fonction |
|----------|
| public.notify_session_created_webhook() |

### (4) Webhooks Dashboard (triggers dont les arguments citent « session »)

| Table | Trigger | Fonction | Événement | Cible |
|-------|---------|----------|-----------|-------|
| auth.sessions | notify-session-created | supabase_functions.http_request() | AFTER INSERT | Edge Function notify-session-created (URL `<redacted>`) |

> **Écart vs recherche :** webhook Dashboard non documenté dans le repo, posé sur `auth.sessions` (une ligne à chaque connexion utilisateur), et non sur `public.sessions`. `auth.sessions` appartient à `supabase_auth_admin` ; le rôle `postgres` n'en est pas membre → suppression SQL possiblement refusée, repli Dashboard > Database > Webhooks. Traité en Section 3 de la migration 008.

### (5) Jobs pg_cron

| jobid | jobname | schedule | active | cible send-session-reminders |
|-------|---------|----------|--------|------------------------------|
| 1 | send-session-reminders | `*/5 * * * *` | true | true |

### (6) Comptes

| Table | Lignes |
|-------|--------|
| sessions | 34 |
| session_attendees | 36 |
| push_tokens | 36 |
| sent_reminders | 0 |

### (7) Policies RLS

| Table | Policy | Cmd | Rôles |
|-------|--------|-----|-------|
| profiles | Public profiles are viewable by everyone. | SELECT | public |
| profiles | Users can insert their own profile. | INSERT | public |
| profiles | Users can update own profile. | UPDATE | public |
| push_tokens | push_tokens_own | ALL | authenticated |
| session_attendees | session_attendees_delete | DELETE | authenticated |
| session_attendees | session_attendees_insert | INSERT | authenticated |
| session_attendees | session_attendees_select | SELECT | authenticated |
| session_attendees | session_attendees_select_anon | SELECT | anon |
| sessions | sessions_delete | DELETE | authenticated |
| sessions | sessions_insert | INSERT | authenticated |
| sessions | sessions_select | SELECT | authenticated |
| sessions | sessions_select_anon | SELECT | anon |
| sessions | sessions_update | UPDATE | authenticated |

### (8) Contraintes FK / UNIQUE

| Table | Contrainte | Type | Référence |
|-------|------------|------|-----------|
| push_tokens | push_tokens_user_id_fkey | f | auth.users |
| push_tokens | push_tokens_user_id_token_key | u | - |
| session_attendees | session_attendees_session_id_fkey | f | sessions |
| session_attendees | session_attendees_user_id_fkey | f | auth.users |
| sessions | sessions_creator_id_fkey | f | auth.users |
| sessions | sessions_spot_id_fkey | f | spots |

### (9) Colonne `profiles.notif_session_enabled`

| Colonne | Type | Défaut |
|---------|------|--------|
| notif_session_enabled | boolean | true |

### (10) Edge Functions

| Slug | Statut | Version | verify_jwt |
|------|--------|---------|------------|
| notify-session-created | ACTIVE | 10 | false |
| send-session-reminders | ACTIVE | 1 | false |

### Divers

- `list_migrations` : vide → le projet n'utilise pas l'historique `supabase_migrations` (confirme l'hypothèse RESEARCH : application manuelle, comme 002/007).

## Après migration

**Date :** 2026-10-11 — migration 008 appliquée par l'utilisateur dans le SQL Editor (`applied-sql-editor`), puis Edge Functions supprimées via le Dashboard (`deleted-dashboard`). Vérification en lecture seule via MCP Supabase.

Résultats bruts : requêtes (2), (3), (4), (5) → aucune ligne ; `list_edge_functions` → `[]` ; requêtes (6) à (9) → identiques à « Avant migration » (13 policies, 6 contraintes, colonne `notif_session_enabled boolean default true`).

| Contrôle | Avant | Après | Statut |
|----------|-------|-------|--------|
| Triggers non internes sur public.sessions | 1 (on_session_insert_notify) | 0 | ✅ |
| Fonction notify_session_created_webhook | 1 | 0 | ✅ |
| Webhook Dashboard notify-session-created (auth.sessions) | 1 | 0 | ✅ |
| Job cron send-session-reminders | 1 (actif) | 0 (cron.job vide) | ✅ |
| Compte sessions | 34 | 34 | ✅ |
| Compte session_attendees | 36 | 36 | ✅ |
| Compte push_tokens | 36 | 36 | ✅ |
| Compte sent_reminders | 0 | 0 | ✅ |
| Policies RLS (5 tables) | 13 | 13 (liste identique) | ✅ |
| Contraintes FK/UNIQUE | 6 | 6 (liste identique) | ✅ |
| Colonne profiles.notif_session_enabled | présente | présente | ✅ |
| Edge Functions de session | 2 (ACTIVE) | 0 | ✅ |

Extensions `pg_cron` / `pg_net` conservées (non concernées). Secrets Vault `project_url` / `anon_key` laissés en place (inertes).

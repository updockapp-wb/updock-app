-- =====================================================
-- v1.3.0 Phase 1 (CLEAN-03) — Désactivation des notifications de session
-- Retire UNIQUEMENT les déclencheurs d'envoi. Ne touche à AUCUNE table, colonne,
-- FK ni policy RLS : sessions, session_attendees, push_tokens, sent_reminders et
-- profiles.notif_session_enabled restent lus/écrits par les builds store <= 1.2.1.
-- Rollback : réexécuter les blocs commentés de 002 et 007 (historique git) et
-- recréer le webhook Dashboard (Section 3) si besoin.
-- Noms vérifiés par l'inventaire prod du 2026-10-11 (01-PROD-SNAPSHOT.md).
-- =====================================================

-- Section 1: Trigger webhook de création de session (créé à la main depuis 007)
DROP TRIGGER IF EXISTS on_session_insert_notify ON public.sessions;
DROP FUNCTION IF EXISTS public.notify_session_created_webhook();

-- Section 2: Job pg_cron des rappels 1h (créé à la main depuis 002)
--   IF imbriqués : cron.job n'existe que si l'extension pg_cron est installée.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'send-session-reminders') THEN
      PERFORM cron.unschedule('send-session-reminders');
    END IF;
  END IF;
END $$;

-- Section 3: Webhook Dashboard "notify-session-created" sur auth.sessions
--   Révélé par l'inventaire (requête 4) : webhook créé depuis Dashboard > Database > Webhooks,
--   AFTER INSERT sur auth.sessions (connexions utilisateur, pas public.sessions), fonction
--   supabase_functions.http_request() vers l'Edge Function notify-session-created.
--   auth.sessions appartient à supabase_auth_admin : le rôle postgres peut ne pas avoir le
--   droit de supprimer le trigger. On tente sans faire échouer la migration ; si NOTICE,
--   supprimer le webhook dans Dashboard > Database > Webhooks.
--   Ne pas supprimer supabase_functions.http_request() (fonction partagée de Supabase).
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgrelid = 'auth.sessions'::regclass
      AND tgname = 'notify-session-created'
      AND NOT tgisinternal
  ) THEN
    BEGIN
      EXECUTE 'DROP TRIGGER "notify-session-created" ON auth.sessions';
    EXCEPTION WHEN insufficient_privilege THEN
      RAISE NOTICE 'Webhook notify-session-created sur auth.sessions non supprimé (droits) : le supprimer via Dashboard > Database > Webhooks';
    END;
  END IF;
END $$;

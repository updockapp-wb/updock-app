---
title: Push notifications ne s'affichent pas sur iPhone (TestFlight)
area: notifications
priority: high
captured: 2026-05-24
status: closed
resolves_phase: 1
closed: 2026-10-11
close_reason: "sans objet — sessions et push retirées en v1.3.0 Phase 1"
---

## Symptome
Session creee depuis le simulateur Mac, aucune notification push visible sur iPhone physique via TestFlight (v1.1.5).

## Contexte
- Webhook DB -> Edge Function fonctionne (HTTP 200)
- Edge Function `notify-session-created` deployee avec `--no-verify-jwt`
- Trigger `on_session_insert_notify` actif sur `public.sessions`
- Dernier test: "no recipients (all opted out)" -> verifier `notif_session_enabled` et `push_tokens`

## Pistes
1. Token FCM de l'iPhone pas enregistre dans `push_tokens`
2. `notif_session_enabled` a false pour l'utilisateur
3. L'utilisateur iPhone n'a pas le spot en favori
4. Permission notification pas accordee sur l'iPhone
5. Edge Function retourne 200 mais FCM echoue silencieusement

## Clôture

Clos sans objet le 2026-10-11 : les Sessions et les notifications push ont été retirées de l'app en v1.3.0 Phase 1. Côté backend, la migration 008 a désactivé le trigger, le job cron et le webhook de notification, et les Edge Functions `notify-session-created` / `send-session-reminders` ont été supprimées.

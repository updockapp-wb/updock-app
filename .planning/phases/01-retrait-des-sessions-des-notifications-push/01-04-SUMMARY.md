---
phase: 01-retrait-des-sessions-des-notifications-push
plan: 04
subsystem: recette-cloture
tags: [qa, recette, retro-compat, cleanup, ios, android]
requires:
  - "01-01 : backend sessions désactivé (migration 008, Edge Functions supprimées, snapshot prod)"
  - "01-02 : front web sans Sessions ni NotificationsContext"
  - "01-03 : Firebase Messaging retiré des projets natifs"
provides:
  - "Todo push iPhone et 3 sessions de debug push clos sans objet (CLEAN-05)"
  - "01-QA-CHECKLIST.md : filet automatique 13/13 PASS, recette device iOS complète, verdict passed avec réserve Android"
  - "Preuve CLEAN-04 : ancien build store 1.2.1 fonctionnel sur iPhone après désactivation du backend, aucun appel HTTP sortant en base"
  - "scripts/install-device.sh : installation du build de dev sur iPhone via xcodebuild + devicectl"
affects:
  - .planning/STATE.md
  - .planning/todos/
  - .planning/debug/
tech-stack:
  added: []
  patterns:
    - "Recette device : ancien build store d'abord, nouveau build ensuite (Pitfall 4)"
    - "Ligne non exécutée = « non exécuté » avec raison, jamais de case cochée sans exécution"
    - "Installation iPhone en ligne de commande (scripts/install-device.sh) au lieu de Xcode Run"
key-files:
  created:
    - .planning/phases/01-retrait-des-sessions-des-notifications-push/01-QA-CHECKLIST.md
    - .planning/todos/completed/2026-10-11-push-notif-no-popup-iphone.md
    - .planning/debug/resolved/fcm-push-tokens-empty.md
    - .planning/debug/resolved/fcm-third-party-auth.md
    - .planning/debug/resolved/supabase-webhook-401.md
    - scripts/install-device.sh
  modified:
    - .planning/STATE.md
    - .gitignore
decisions:
  - "Verdict de recette Phase 1 : status passed avec réserve Android (aucune ligne en échec ; Android ni compilé ni recetté faute d'appareil et de SDK)"
  - "Recette Android Phase 1 (V5/V1/V2/§1 + compilation Gradle) reportée en Deferred Items, à faire au plus tard avant la release (REL-01)"
  - "R7 vérifié par l'orchestrateur via MCP Supabase en lecture seule ; la session de test créée depuis la 1.2.1 reste en base (sans conséquence)"
metrics:
  duration: "~4 jours calendaires (checkpoint de recette device), exécution agent ~15 min"
  completed: 2026-10-15
  tasks: 3
  files: 9
requirements: [CLEAN-01, CLEAN-02, CLEAN-03, CLEAN-04, CLEAN-05]
---

# Phase 01 Plan 04 : Clôture todo/debug et recette device de la Phase 1 — Summary

Le todo et les 3 sessions de debug push sont clos sans objet. La checklist de recette a d'abord passé son filet automatique (13/13). Ensuite, sur iPhone : l'ancien build store 1.2.1 fonctionne toujours sans backend de notifications (R1-R6), aucun appel HTTP sortant en base (R7), et le nouveau build passe V1-V4, V6 et les 26 scénarios de non-régression. Android n'a pas été vérifié, faute d'appareil et de SDK : c'est reporté.

## Tâches

| # | Tâche | Commit | Fichiers |
|---|-------|--------|----------|
| 1 | Clôture du todo push iPhone et des 3 sessions de debug (sans objet) + STATE | 03518a7 | todos/completed/2026-10-11-push-notif-no-popup-iphone.md, debug/resolved/ (3), STATE.md |
| 2 | 01-QA-CHECKLIST.md + filet automatique (13 gates PASS) | ef27a08 | 01-QA-CHECKLIST.md |
| — | (ajout orchestrateur pendant le checkpoint) Script d'installation iPhone via devicectl | b09cd9c | scripts/install-device.sh, .gitignore |
| 3 | Recette device consignée ligne à ligne + verdict | c14afb1 | 01-QA-CHECKLIST.md |

## Résultats de recette

- **M1** ✅ : `supabase/functions/service-account.json` supprimé par l'utilisateur (absence vérifiée), ainsi qu'une 2e copie de la clé hors repo. Aucun de ces fichiers n'a été lu.
- **M2** ☐ : révocation de la clé dans Google Cloud Console recommandée, non confirmée.
- **Étape A, ancien build 1.2.1 store (iPhone)** : R1-R6 ✅. Android non exécuté (pas d'appareil).
- **R7** ✅ (MCP Supabase en lecture seule, 2026-10-11) : session de test à 13:44:24 UTC (sessions 34→35, session_attendees 36→37, push_tokens 36, sent_reminders 0). La dernière ligne de `net._http_response` date du 2026-10-05, avant la migration, et il n'y en a aucune après R3. `net.http_request_queue` est vide et il n'y a aucun job cron.
- **Étape B, nouveau build (iPhone 16 physique, `scripts/install-device.sh`)** : V2 (par-dessus la 1.2.1) ✅, puis désinstallation et installation fraîche V1 ✅, V3 ✅ (« …nearby pumpfoil spots »), V4 ✅, V6 ✅, §1 26/26 ✅.
- **Android** : toutes les lignes sont en « ⏭ non exécuté — pas d'appareil Android ». Le build n'a jamais été compilé localement (pas de SDK). Seuls `npx cap sync android` (sans diff) et les grep CLEAN-02 Android ont été passés.

**Verdict :** `status: passed`, avec une réserve explicite dans le frontmatter (`reserve:`). Aucune ligne exécutée n'a échoué.

## Deviations from Plan

### Ajout hors plan

**1. [Rule 3 - Blocking] Script d'installation du build de dev sur iPhone (commit orchestrateur b09cd9c)**
- **Trouvé pendant :** Task 3 (checkpoint de recette)
- **Besoin :** l'utilisateur voulait le moins d'étapes manuelles possible. Le plan prévoyait `npx cap open ios` puis Run dans Xcode.
- **Ajout :** `scripts/install-device.sh` enchaîne build web, `cap sync`, `xcodebuild` signé (workspace CocoaPods), puis installation et lancement sur le premier iPhone appairé via `devicectl`. `/build/` est ajouté à `.gitignore`.
- **Usage :** installations V2 (par-dessus la 1.2.1 store) et V1 (installation fraîche).
- **Commit :** b09cd9c

### Écart d'exécution

**2. Recette Android non exécutée**
- Le plan exigeait iPhone **et** Android. L'utilisateur n'a pas d'appareil Android, et le Mac n'a pas de SDK Android.
- Plutôt que de cocher des lignes non jouées, on note « non exécuté » avec la raison et on reporte la recette Android dans STATE.md (Deferred Items).
- CLEAN-01/02/04 sont donc validés sur iOS, avec une réserve Android.

## Known Stubs

Aucun (plan de documentation et de recette, pas de code applicatif).

## Deferred Issues

- Recette Android Phase 1 : V5 (compilation Gradle, lancement, Merged Manifest sans `POST_NOTIFICATIONS`), V1/V2/V6 Android, §1 Android et étape A Android. À faire dès qu'un appareil Android ou le SDK est disponible, et au plus tard avant REL-01.
- M2 : révocation de la clé du compte de service dans Google Cloud Console, non confirmée.

## Self-Check: PASSED

- FOUND : 01-QA-CHECKLIST.md (`status: passed`), todos/completed/2026-10-11-push-notif-no-popup-iphone.md, debug/resolved/ (3 fichiers), scripts/install-device.sh
- FOUND : commits 03518a7, ef27a08, b09cd9c, c14afb1

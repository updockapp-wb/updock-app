---
phase: 01-retrait-des-sessions-des-notifications-push
verified: 2026-10-15T00:00:00Z
status: passed
score: 5/5 must-haves verified (réserve Android documentée sur les critères 1, 2, 5)
overrides_applied: 0
re_verification: false
reserves:
  - "Android : build jamais compilé localement, aucune recette device (pas d'appareil, pas de SDK). Report accepté par l'utilisateur, consigné dans STATE.md (Deferred Items) ; à clore avant REL-01 (Phase 3)."
  - "M2 : révocation de la clé du compte de service Google Cloud recommandée, non confirmée (hors périmètre CLEAN)."
---

# Phase 1 : Retrait des Sessions et des notifications push — Rapport de vérification

**Objectif :** L'app ne contient plus aucune trace de Sessions ni de push (côté utilisateur et côté code), le backend est désactivé sans suppression de données, et les versions déjà installées continuent de fonctionner.
**Statut :** passed (avec réserve Android documentée)
**Re-vérification :** Non, vérification initiale

## Vérification des critères de succès

| # | Critère | Statut | Preuve |
|---|---------|--------|--------|
| 1 | Aucune trace des sessions (UI + code + i18n fr/en) | VERIFIE (iOS device ; Android par grep) | Aucun fichier `src/components/Session*`, `src/context/*Session*` ni `*otification*`. Le grep de `useSessions`, `SessionsContext`, `SessionForm`, `SessionList`, `fetchSessionsForSpot`, `tab_sessions` et `NotificationsContext` dans `src` et `package.json` ne renvoie rien. Les seules occurrences de « session » dans `src` sont des sessions d'authentification Supabase (`AuthContext`) et un commentaire dans `Map.tsx`, ce qui est légitime. Recette iOS : F2, P1, P2 OK sur iPhone 16. |
| 2 | Aucune permission notifications, pas de bloc Notifications, builds sans Firebase Messaging | VERIFIE pour iOS ; PARTIEL pour Android (réserve) | `package.json` et `Podfile` / `Podfile.lock` sans Firebase. `App.entitlements` est un `<dict/>` vide. Pas de `GoogleService-Info.plist` ni de `google-services.json`. `android/capacitor.settings.gradle` et `capacitor.build.gradle` sans Firebase, et aucun `POST_NOTIFICATIONS` dans `android/app/src`. Le prompt de localisation iOS est devenu « …nearby pumpfoil spots. ». Sur iPhone : V1 (installation fraîche), V2 (mise à jour sur la 1.2.1), V3, V4, V6 OK. Android : `cap sync` sans diff et grep OK, mais jamais compilé ni lancé. |
| 3 | Backend de notification désactivé | VERIFIE | `supabase/migrations/008_disable_session_notifications.sql` supprime le trigger `on_session_insert_notify`, la fonction webhook et le job `send-session-reminders`. `supabase/functions` n'existe plus dans le repo. Preuve prod : `01-PROD-SNAPSHOT.md` (12/12 avant/après, voir ci-dessous) et R7 (aucun appel dans `net._http_response` après la session de test créée depuis la 1.2.1). |
| 4 | Tables intactes ; version store installée fonctionnelle | VERIFIE | Snapshot : 34 sessions, 36 `session_attendees`, 36 `push_tokens`, 0 `sent_reminders`, avant = après. 13 policies RLS et 6 contraintes FK/UNIQUE identiques. Colonne `profiles.notif_session_enabled` présente. La migration 008 ne contient aucun DROP de table, de colonne ou de policy. Recette sur iPhone avec la 1.2.1 store, après désactivation du backend et avant le nouveau build : R1 à R6 OK. |
| 5 | Todo et debug clos ; recette sans régression | VERIFIE pour iOS ; PARTIEL pour Android (réserve) | Todo `2026-10-11-push-notif-no-popup-iphone.md` dans `todos/completed/` ; 3 sessions de debug (`fcm-push-tokens-empty`, `fcm-third-party-auth`, `supabase-webhook-401`) dans `debug/resolved/` ; plus aucun todo `pending`. Recette §1 : 26/26 lignes OK sur iPhone 16 (réponse de l'utilisateur : « ios ok »). Android non exécuté. |

**Score :** 5/5 critères atteints sur ce qui est exécutable. La part Android est un report documenté et accepté, pas un échec.

## Couverture des exigences

| Exigence | Plans | Statut | Preuve |
|----------|-------|--------|--------|
| CLEAN-01 | 01-02, 01-03, 01-04 | SATISFAITE (Android : grep seulement) | Voir critère 1 |
| CLEAN-02 | 01-02, 01-03, 01-04 | SATISFAITE (Android : grep et `cap sync`, compilation reportée) | Voir critère 2 |
| CLEAN-03 | 01-01, 01-04 | SATISFAITE | Migration 008 appliquée en prod (snapshot) ; R7 |
| CLEAN-04 | 01-01, 01-04 | SATISFAITE (ancien build Android non testé) | Snapshot ; R1 à R7 |
| CLEAN-05 | 01-04 | SATISFAITE | Fichiers rangés dans `todos/completed/` et `debug/resolved/` (commit `03518a7`) |

Les 5 IDs de REQUIREMENTS.md pour la Phase 1 sont déclarés dans les PLAN frontmatter. Aucune exigence orpheline.

## Preuve backend (fournie par l'orchestrateur, non revérifiable ici)

Je n'ai pas d'accès Supabase. Les preuves prod sont reprises de `01-PROD-SNAPSHOT.md` (12/12 contrôles avant/après, lus dans le fichier) et de R7 dans `01-QA-CHECKLIST.md`. Le drapeau « 008 non pushée » du gate de schéma est un faux positif : les migrations sont appliquées à la main (pas de `supabase db push`), et l'état appliqué est prouvé par le snapshot.

## Anti-patterns

Aucun marqueur TBD, FIXME ou XXX introduit relevé dans les fichiers vérifiés. Exception volontaire K3 : `public/suppression-compte.html` mentionne encore les sessions et le jeton push. C'est exact, grâce à `ON DELETE CASCADE`, et cette page ne doit pas être modifiée.

## Réserves (WARNING, non bloquantes)

1. **Android non vérifié.** Il n'y a ni appareil ni SDK Android. Restent à faire : compilation Gradle, Merged Manifest sans `POST_NOTIFICATIONS`, V1, V2 et V6 Android, §1 Android, et étape A (ancien build) Android. Le report est consigné dans STATE.md (Deferred Items). Il doit être clos au plus tard avant la release (REL-01, Phase 3). Il ne s'agit pas d'un item `human_needed` nouveau, c'est un report déjà accepté.
2. **M2.** La clé du compte de service Google Cloud a été retirée du repo, mais sa révocation côté Google Cloud n'est pas confirmée.

## Conclusion

Le code, le natif iOS et Android (par grep et `cap sync`), le backend (selon le snapshot prod) et la clôture administrative sont conformes à l'objectif. La recette iOS est complète. Seule la part Android de la recette device reste ouverte, par un report documenté et accepté. Statut : **passed**, avec réserve Android à solder avant la Phase 3.

_Vérifié : 2026-10-15_
_Vérificateur : Claude (gsd-verifier)_

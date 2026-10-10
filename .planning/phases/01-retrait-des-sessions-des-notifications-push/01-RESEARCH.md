# Phase 1 : Retrait des Sessions & des notifications push — Research

**Researched:** 2026-10-10
**Domain:** Suppression de feature dans une app React + Capacitor 8 (iOS CocoaPods / Android Gradle) en production, avec désactivation backend Supabase (pg_cron, pg_net, Edge Functions) sans perte de données
**Confidence:** HIGH (inventaire code exhaustif vérifié par grep/build ; état réel de la prod Supabase NON vérifié, voir Open Questions)

<user_constraints>
## User Constraints (pas de CONTEXT.md)

L'utilisateur a choisi de planifier **sans discuss-phase et sans UI-SPEC** (phase de retrait pur). Il fait confiance au jugement de Claude pour les choix techniques de ce milestone.

### Locked Decisions (issues de PROJECT.md / STATE.md / REQUIREMENTS.md)
- Retirer les Sessions (et les push qui n'existaient que pour elles) plutôt que les réparer.
- Backend Sessions **désactivé, pas supprimé** : tables sessions / push tokens conservées tant que des versions installées les lisent.
- Ordre imposé du milestone : retrait → review → fluidité ; la Phase 2 ne relit pas du code destiné à disparaître.
- Pas d'infra de test automatisé (ne pas en introduire) : validation par recette manuelle sur device iOS + Android.
- Zéro régression sur carte, spots, ajout, favoris, avis, profils, admin, stats.
- Sessions/notifications « réintroductibles depuis l'historique git si besoin » (pas d'archivage de code ailleurs).

### Claude's Discretion
- Tous les choix techniques de la phase (découpage en plans, méthode de désactivation trigger/cron, traitement des fichiers natifs, wording de remplacement).

### Deferred Ideas (OUT OF SCOPE)
- Notifications push utiles (ex. « ton spot a été validé ») — à réintroduire seulement avec une vraie feature derrière.
- Suppression définitive des tables sessions / push tokens — quand plus aucune version installée ne les lit.
- Refactor du type de spot stocké en JSON string.
- Release store (REL-01, Phase 3) — la Phase 1 ne bumpe pas de version et ne publie pas.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| CLEAN-01 | Plus aucune trace des sessions (fiche spot, carte, profil, formulaire d'ajout) ; composants, context, hook, clés fr/en supprimés | Inventaire §« Inventaire front » : 7 fichiers à supprimer, 5 fichiers à modifier, 31 clés × 2 langues, + 1 libellé `anon_profile.subtitle` et 2 chaînes `Info.plist` qui mentionnent « sessions ». Carte et AddSpotForm : **aucune** trace réelle (vérifié). |
| CLEAN-02 | Plus de demande de permission ni de token push ; Firebase Messaging, `NotificationsContext`, bloc Notifications du Profil retirés (iOS + Android) | Inventaire §« Inventaire natif » : `npm uninstall @capacitor-firebase/messaging firebase`, `npx cap sync`, AppDelegate ramené au template Capacitor, `GoogleService-Info.plist` + 4 entrées pbxproj, `aps-environment`. Android : tout est régénéré par `cap sync` (pas de `google-services.json`). |
| CLEAN-03 | Trigger `on_session_insert_notify` et cron des rappels désactivés, Edge Functions de session plus déployées | §« Backend » : migration `008_disable_session_notifications.sql` (DROP TRIGGER + `cron.unschedule`) appliquée manuellement + `supabase functions delete` × 2. Trigger et cron ont été créés **à la main** dans le SQL Editor (commentés dans 002/007) → inventaire prod obligatoire avant. |
| CLEAN-04 | Tables sessions / push tokens intactes, ancienne version installée fonctionne | §« Contrat de rétro-compatibilité » : liste exhaustive des tables, colonnes, FK, policies RLS lues/écrites par le build store 1.2.1. Aucune RPC/vue utilisée. Snapshot avant/après (counts + `pg_policies`). |
| CLEAN-05 | Todo et sessions de debug push iPhone clos comme sans objet | §« Clôture » : le todo est dans `.planning/todos/` (racine), **pas** dans `pending/` → l'auto-close GSD ne le verra pas ; à déplacer explicitement. 3 fichiers debug à archiver dans `.planning/debug/resolved/`. |
</phase_requirements>

## Project Constraints (from CLAUDE.md)

Aucun `./CLAUDE.md` à la racine du projet ; aucun dossier `.claude/skills/` ni `.agents/skills/`. Contraintes équivalentes tirées de PROJECT.md :
- Mobile-first (safe-area iOS, notch).
- Supabase backend imposé, pas d'autre service de données.
- Pas de tests automatisés, sauf demande explicite.
- Conventions (CONVENTIONS.md) : contexts `XxxContext.tsx` + hook `useXxx.ts` séparé ; commentaires en français ; `eslint-disable` toujours accompagnés d'une justification.

## Summary

La feature Sessions est très bien isolée : 3 composants (`SessionCard/Form/List`), 1 context + 1 hook (`SessionsContext`/`useSessions`), et seulement **trois points d'intégration** (`App.tsx` provider, onglet Sessions de `SpotDetail.tsx`, bloc « Sessions à venir » de `Profile.tsx`). La carte (`Map.tsx`), `AddSpotForm`, `AdminDashboard` et `CommunityStatsScreen` ne contiennent aucune référence fonctionnelle aux sessions (les seules occurrences du mot sont des commentaires sans rapport). Les push sont tout aussi isolées : `NotificationsContext`/`useNotifications`, le bloc Notifications + toggle de session du Profil, et `notif_session_enabled`/`toggleNotifSession` dans `ProfileContext`. Firebase n'est utilisé **que** pour Messaging (pas d'Analytics/Crashlytics) : le package JS `firebase` n'est importé nulle part et n'existe dans `package.json` que comme peer optionnel du plugin.

Le risque principal est natif iOS : `AppDelegate.swift` importe `FirebaseCore`/`FirebaseMessaging` et appelle `FirebaseApp.configure()`. Retirer le pod sans réécrire l'AppDelegate casse la compilation ; retirer `GoogleService-Info.plist` sans retirer `FirebaseApp.configure()` provoque un **crash au lancement** (incident déjà vécu en v1.2.0, commit `ecdabca`). Ces trois changements doivent être atomiques. Côté Android, il n'y a ni `google-services.json` ni code natif Firebase : `npx cap sync` régénère `capacitor.settings.gradle` / `capacitor.build.gradle` et la permission `POST_NOTIFICATIONS` (injectée par le manifest du plugin) disparaît d'elle-même. **Mais la toolchain Android (JDK, SDK, Android Studio) est absente de ce Mac** : la compilation Android doit être un checkpoint humain.

Côté backend, le trigger et le cron n'ont jamais été appliqués via migration versionnée : ils sont commentés dans `002_notification_triggers.sql` / `007_session_notif_webhook_and_prefs.sql` et ont été exécutés (puis modifiés lors du debug, header `apikey`) à la main dans le SQL Editor. Le plan doit donc **inventorier la prod d'abord**, puis appliquer une migration idempotente `008` qui supprime uniquement le trigger, sa fonction et le job cron — jamais de table, colonne, FK ni policy. Les anciennes versions n'appellent aucune Edge Function directement (uniquement via trigger/cron) : les supprimer n'a aucun effet visible pour elles.

**Primary recommendation :** 4 plans — (01) backend Supabase avec inventaire prod + migration 008 + suppression des Edge Functions (indépendant, wave 1) ; (02) retrait front web sessions + notifications + i18n (wave 1) ; (03) retrait natif Firebase iOS/Android atomique, précédé d'un commit séparé des modifs Xcode non commitées (wave 2, dépend de 02) ; (04) clôture todo/debug + recette device incluant un **build store 1.2.1 testé AVANT** d'installer le nouveau build sur le même appareil (wave 3).

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| UI Sessions (onglet fiche, bloc profil) | Browser / Client (React dans WebView) | — | Composants React purs ; suppression sans impact serveur |
| Demande de permission + token push | Native (plugin Capacitor + AppDelegate) | Browser (NotificationsContext) | Le prompt est natif (FirebaseMessaging / UNUserNotificationCenter / POST_NOTIFICATIONS) ; le JS ne fait que piloter |
| Envoi des notifications (création, rappel 1h) | Database (trigger pg_net, pg_cron) → API (Edge Functions Deno) | — | Déclenché côté serveur ; c'est ici que CLEAN-03 agit, indépendamment des builds |
| Données sessions / tokens / préférence | Database / Storage | — | À conserver strictement (CLEAN-04) |
| Lecture/écriture par les anciens builds | Database (RLS PostgREST) | — | Contrat à préserver : tables, colonnes, FK pour l'embedding, policies |
| Clôture todo/debug | Planning docs | — | Pas de code |

## Inventaire front (CLEAN-01, CLEAN-02 côté JS) — [VERIFIED: grep codebase]

### Fichiers à supprimer (7)
| Fichier | Rôle |
|---------|------|
| `src/components/SessionCard.tsx` | Carte de session (join/leave/cancel, bannière notif) |
| `src/components/SessionForm.tsx` | Formulaire de création + détection de conflit + bannière notif |
| `src/components/SessionList.tsx` | Liste de sessions |
| `src/context/SessionsContext.tsx` | Provider + type `Session` + toutes les requêtes `sessions`/`session_attendees` |
| `src/context/useSessions.ts` | Hook + `createContext` |
| `src/context/NotificationsContext.tsx` | Provider : `FirebaseMessaging.checkPermissions/requestPermissions/getToken`, upsert `push_tokens`, listener `tokenReceived` |
| `src/context/useNotifications.ts` | Hook + `createContext` |

### Fichiers à modifier (5)
| Fichier | Lignes (état actuel) | Modification |
|---------|-----|--------------|
| `src/App.tsx` | 26-27 imports ; 263 prop `onSpotSelect` sur `<Profile>` ; 326-330 `<NotificationsProvider><SessionsProvider>` | Retirer les 2 imports et les 2 providers (garder `<AppContent />` directement sous `ProfileProvider`). Retirer la prop `onSpotSelect` passée à `Profile` (elle ne sert qu'aux sessions à venir). `spots` reste utilisé ligne 52 → pas de variable orpheline. |
| `src/components/Profile.tsx` | 1 imports lucide `Calendar`, `Users`, `Bell` ; 9-10 imports hooks ; 21/24 prop `onSpotSelect` ; 28 `toggleNotifSession` ; 39-40 hooks ; 51-61 effets `fetchUserSessions` + `checkPermission` ; 282-312 bloc « Sessions à venir » ; 355-408 bloc Notifications + toggle | Supprimer tout cela. Attention : `Users` (icône) n'est utilisée que dans le bloc sessions (la variable `anonTotalUsers` est sans rapport) ; `ChevronRight` reste utilisée ailleurs. Vérifier que la première rangée restante après « Language » garde un `border-b` cohérent (le bloc Notifications avait `border-b`, la rangée Premium n'en a pas). |
| `src/components/SpotDetail.tsx` | 1 import `Calendar` ; 16-17, 19 imports ; 33-34 `useSessions` + `sessionCount` ; 47 union `'sessions'` ; 90 `fetchSessionsForSpot` ; 122-125 commentaire eslint ; 398-411 bouton onglet ; 544-563 contenu onglet | Supprimer. Union → `'info' \| 'reviews'`. **Garder** le `eslint-disable-next-line react-hooks/exhaustive-deps` (l'effet lit encore `spot` et `user` mais dépend de `spot?.id, user?.id`) en réécrivant le commentaire sans mention des sessions. `Lock` et `onOpenAuth` restent utilisés (avis). |
| `src/context/ProfileContext.tsx` | 9, 17, 39, 47, 104-121, 125 | Retirer `notif_session_enabled` du type, du `select` (→ `'display_name, avatar_url'`) et du mapping ; supprimer `toggleNotifSession` et sa présence dans la value + `ProfileContextType`. **La colonne en base reste** (lue par les anciens builds). |
| `src/translations/fr.json` + `en.json` | 31 clés chacune | Supprimer : `profile.notifications`, `session.*` (24 clés), `spot.tab_sessions`, `notification.active/disabled/banner`, `profile.notif_session_toggle/desc`. Reformuler `anon_profile.subtitle` (« …partage tes sessions… » / « …share your sessions… ») — clé conservée, texte sans « sessions ». |

**Vérifié sans trace fonctionnelle :** `Map.tsx` (2 commentaires « app session » sans rapport), `AddSpotForm.tsx` (1 commentaire « dernière session » sans rapport), `AdminDashboard.tsx`, `CommunityStatsScreen.tsx`, `NavBar.tsx`, `WelcomeScreen.tsx`, `PremiumModal.tsx` (`premium.btn` « Me prévenir » = liste d'attente premium, pas une notif push). `AuthContext.tsx` utilise `Session` de supabase-js (session d'auth) : **ne pas toucher**.

### Chaînes natives visibles mentionnant les sessions
- `ios/App/App/Info.plist` : `NSLocationWhenInUseUsageDescription` et `NSLocationAlwaysAndWhenInUseUsageDescription` = « Updock uses your location to show nearby skate spots and sessions. » → texte affiché dans le prompt de localisation iOS. Recommandation : « Updock uses your location to show nearby pumpfoil spots. » (corrige aussi « skate » erroné). [VERIFIED: Info.plist]
- `public/suppression-compte.html` lignes 92-93 (sessions, jeton push supprimés à la suppression de compte) : **laisser tel quel** — reste vrai pour les données héritées (cascade `ON DELETE CASCADE` sur `auth.users`).

## Inventaire natif (CLEAN-02) — [VERIFIED: fichiers du repo + Podfile.lock + sources @capacitor/cli]

### Dépendances npm
| Package | Version | Usage | Action |
|---------|---------|-------|--------|
| `@capacitor-firebase/messaging` | ^8.1.0 (installé 8.1.0) | `NotificationsContext` uniquement | `npm uninstall` |
| `firebase` | ^12.11.0 | **Aucun import** dans `src/` ; peer optionnel du plugin (`peerDependenciesMeta.firebase.optional = true`) ; c'est le chunk web `web-*.js` de 45,83 kB (54 occurrences « firebase ») | `npm uninstall` (sinon knip le signalera en Phase 2) |

Commande : `npm uninstall @capacitor-firebase/messaging firebase` (met à jour `package-lock.json`, **indispensable** car Xcode Cloud fait `npm ci`).

### iOS
| Élément | État actuel | Action |
|---------|-------------|--------|
| `ios/App/Podfile` | `pod 'CapacitorFirebaseMessaging'` dans `def capacitor_pods` | Régénéré automatiquement par `npx cap sync ios` (regex sur le bloc `capacitor_pods`) — ne pas éditer à la main [VERIFIED: node_modules/@capacitor/cli/dist/ios/update.js l.104-111] |
| `ios/App/Podfile.lock` (tracké) | FirebaseCore/CoreInternal/Installations/Messaging 12.7.0 | Mis à jour par le `pod install` que lance `cap sync` ; à committer |
| `ios/App/App/AppDelegate.swift` | `import FirebaseCore`, `import FirebaseMessaging`, `UNUserNotificationCenterDelegate`, `FirebaseApp.configure()`, `UNUserNotificationCenter.current().delegate = self`, `registerForRemoteNotifications()`, 3 méthodes `didRegister…/didFailToRegister…/didReceiveRemoteNotification` | Ramener au **template Capacitor 8** : garder uniquement les méthodes cycle de vie vides + les 2 méthodes `ApplicationDelegateProxy` (`open url` — utilisée par le deep link `updock://` d'auth — et `continue userActivity`). Supprimer `didRegisterForRemoteNotificationsWithDeviceToken` évite aussi l'avertissement Apple ITMS-90078. |
| `ios/App/App/GoogleService-Info.plist` (tracké) | Seul consommateur : `FirebaseApp.configure()` | Supprimer le fichier **et** ses 4 références dans `project.pbxproj` : `3C24DB722FBE42AF0086F40D` (PBXBuildFile + entrée Resources) et `3C24DB712FBE42AF0086F40D` (PBXFileReference + enfant du groupe App) |
| `ios/App/App/App.entitlements` | `aps-environment = development` (ajouté au commit wip `2ebed7b`) | Vider le `<dict/>` (garder le fichier pour ne pas toucher `CODE_SIGN_ENTITLEMENTS` dans le pbxproj). Un profil de provisioning peut avoir plus de capacités que l'app n'en déclare. |
| `Info.plist` | Pas de `UIBackgroundModes`, pas de `FirebaseAppDelegateProxyEnabled` | Rien à retirer côté push ; seulement reformuler les 2 chaînes de localisation (voir plus haut) |

Template de référence (extrait de `node_modules/@capacitor/cli/assets/ios-pods-template.tar.gz`) — classe `AppDelegate: UIResponder, UIApplicationDelegate`, `import UIKit` + `import Capacitor` seulement, `didFinishLaunchingWithOptions` qui `return true`. [VERIFIED: extraction locale]

### Android
| Élément | État actuel | Action |
|---------|-------------|--------|
| `android/capacitor.settings.gradle`, `android/app/capacitor.build.gradle` (trackés, « DO NOT EDIT ») | Incluent `:capacitor-firebase-messaging` | Régénérés par `npx cap sync android` [VERIFIED: @capacitor/cli/dist/android/update.js] |
| `POST_NOTIFICATIONS` + `MessagingService` | Injectés par le manifest du plugin (`node_modules/@capacitor-firebase/messaging/android/src/main/AndroidManifest.xml`), pas dans le manifest de l'app | Disparaissent automatiquement au merge après désinstallation |
| `android/app/google-services.json` | **Absent** → le plugin gms n'a jamais été appliqué ; FCM n'a jamais fonctionné sur Android | Rien |
| `android/build.gradle` classpath `com.google.gms:google-services:4.4.4` + bloc `try { apply plugin gms }` dans `app/build.gradle` | Défauts du template Capacitor | **Laisser** (inerte sans `google-services.json` ; c'est le template officiel) |
| `MainActivity.java` | `BridgeActivity` vide | Rien |

### Modifications iOS non commitées (à NE PAS écraser)
Constat [VERIFIED: git diff + plutil] :
- `Info.plist` : uniquement réordonnancement de clés — **sémantiquement identique** au HEAD (comparaison JSON via `plutil -convert json` : IDENTICAL).
- `project.pbxproj` : `LastSwiftUpdateCheck/LastUpgradeCheck 0920 → 920` (re-sérialisation Xcode 27).
- `App.xcscheme` : `version 1.7 → 1.3` (re-sérialisation Xcode).
- Non suivi : `ios/App/App.xcodeproj/xcshareddata/xcodecloud/manifest.json` (config de workflow Xcode Cloud, créée le 1er oct.).

**Recommandation planner :** première tâche du plan natif = committer ces 4 éléments tels quels dans un commit séparé `chore(ios): re-sérialisation Xcode 27 + manifest Xcode Cloud` **avant** toute édition (Info.plist et pbxproj sont précisément les fichiers que la phase modifie ; sans ce commit, le diff de la phase mélangerait bruit Xcode et vrais changements, et un `git checkout` de rattrapage détruirait le travail de l'utilisateur). `.mcp.json` et `audit/` (non suivis, hors ios/) : ne pas toucher, ne pas committer.

## Backend Supabase (CLEAN-03, CLEAN-04)

### Ce qui existe (repo) — [VERIFIED: supabase/migrations, supabase/functions]
| Objet | Défini où | Appliqué comment |
|-------|-----------|------------------|
| Tables `sessions`, `session_attendees`, `push_tokens` + RLS | `001_community_schema.sql` | Migration |
| Policies anon `sessions_select_anon`, `session_attendees_select_anon` | `003_anon_read_access.sql` | Migration |
| Table `sent_reminders` (RLS sans policy, service_role only) | `002_notification_triggers.sql` | Migration |
| Job pg_cron `send-session-reminders` (*/5 min, `net.http_post` → Edge Function) | `002` — **bloc commenté** | **Exécuté à la main** dans le SQL Editor |
| Colonne `profiles.notif_session_enabled BOOLEAN DEFAULT true` | `007_session_notif_webhook_and_prefs.sql` | Migration |
| Fonction `notify_session_created_webhook()` + trigger `on_session_insert_notify` AFTER INSERT ON `public.sessions` | `007` — **bloc commenté** | **Exécuté à la main**, puis modifié pendant le debug (header `apikey` lu depuis Vault — cf. `.planning/debug/supabase-webhook-401.md`) → la définition en prod **diffère** du fichier |
| Edge Function `notify-session-created` | `supabase/functions/notify-session-created/index.ts` | Déployée `--no-verify-jwt`, projet `pldrrgqoywiygixrtbfj` |
| Edge Function `send-session-reminders` | `supabase/functions/send-session-reminders/index.ts` | Déployée |
| `supabase/functions/service-account.json` | Clé privée du compte de service Firebase, **gitignorée**, présente sur disque, importée par les 2 fonctions | — |
| Secrets Vault `project_url`, `anon_key` | Créés à la main | — |

**Aucune RPC (`supabase.rpc`) ni vue liée aux sessions** n'est utilisée par l'app (grep `rpc(` vide ; la seule vue `spot_ratings` concerne les avis). [VERIFIED: grep]

### Contrat de rétro-compatibilité du build store 1.2.1 (CLEAN-04)
Ce que l'ancien code (identique à HEAD actuel) lit/écrit — tout doit rester :

| Opération ancien build | Objet requis |
|------------------------|--------------|
| `sessions.select('*, session_attendees(user_id)')` (anon + auth) à chaque ouverture de fiche | Table `sessions`, table `session_attendees`, **FK** `session_attendees.session_id → sessions.id` (embedding PostgREST), policies `sessions_select(_anon)`, `session_attendees_select(_anon)` |
| `sessions.select('*, session_attendees!inner(user_id), spots(name)')` (Profil) | FK `sessions.spot_id → spots.id` |
| `sessions.insert`, `.update({is_cancelled})`, `session_attendees.insert/upsert/delete` | Policies insert/update/delete |
| `profiles.select('display_name, avatar_url, notif_session_enabled').single()` à chaque login | **Colonne `profiles.notif_session_enabled`** — la supprimer ferait échouer le chargement du profil des anciens builds |
| `profiles.upsert({id, notif_session_enabled})` (toggle) | Colonne + policies profiles existantes |
| `push_tokens.select/upsert(onConflict: 'user_id,token')` | Table `push_tokens`, contrainte `UNIQUE (user_id, token)`, policy `push_tokens_own` |
| `FirebaseApp.configure()` + `FirebaseMessaging.getToken()` (natif) | **Projet Firebase `updock-app`** : ne pas le supprimer en Phase 1 (les anciens builds l'initialisent ; un échec de `getToken` est rattrapé par try/catch mais inutile de le provoquer) |

Les anciens builds n'appellent **jamais** les Edge Functions directement → leur suppression est invisible côté client. Après désactivation, une session créée depuis un ancien build est simplement insérée, sans aucun envoi.

### Migration recommandée `supabase/migrations/008_disable_session_notifications.sql`
Conserver la numérotation séquentielle du projet. Appliquer **manuellement** (SQL Editor ou outil MCP Supabase `execute_sql`/`apply_migration` si disponible pour l'exécuteur), comme les blocs 002/007 l'ont été — le projet n'utilise pas `supabase db push` (pas d'historique de migrations distant cohérent). [ASSUMED : pas de `supabase_migrations.schema_migrations` à jour côté prod — à vérifier dans l'inventaire]

```sql
-- =====================================================
-- v1.3.0 Phase 1 (CLEAN-03) — Désactivation des notifications de session
-- Retire UNIQUEMENT les déclencheurs d'envoi. Ne touche à AUCUNE table, colonne,
-- FK ni policy RLS : sessions, session_attendees, push_tokens, sent_reminders et
-- profiles.notif_session_enabled restent lus/écrits par les builds store <= 1.2.1.
-- Rollback : réexécuter les blocs commentés de 002 et 007 (historique git).
-- =====================================================

-- 1. Trigger webhook de création de session (créé à la main depuis 007)
DROP TRIGGER IF EXISTS on_session_insert_notify ON public.sessions;
DROP FUNCTION IF EXISTS public.notify_session_created_webhook();

-- 2. Job pg_cron des rappels 1h (créé à la main depuis 002)
--    IF imbriqués : cron.job n'existe que si l'extension pg_cron est installée.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'send-session-reminders') THEN
      PERFORM cron.unschedule('send-session-reminders');
    END IF;
  END IF;
END $$;
```
Choix `DROP TRIGGER` + `cron.unschedule` plutôt que `ALTER TABLE … DISABLE TRIGGER` / `cron.alter_job(active := false)` : les Edge Functions cibles sont supprimées, un trigger/job désactivé pointant vers une fonction inexistante serait un piège ; le code de restauration reste dans l'historique git. `cron.unschedule` supprime le job de `cron.job` mais conserve l'historique `cron.job_run_details`. [CITED: supabase.com/docs/guides/cron/quickstart]

**Si l'inventaire prod révèle un nom différent** (trigger ou fonction renommés pendant le debug, ou jobid sans nom), adapter les noms dans 008 avant application — ne jamais deviner.

### Edge Functions
```bash
npx supabase functions list --project-ref pldrrgqoywiygixrtbfj          # inventaire (attendu : les 2 ci-dessous)
npx supabase functions delete notify-session-created --project-ref pldrrgqoywiygixrtbfj
npx supabase functions delete send-session-reminders --project-ref pldrrgqoywiygixrtbfj
```
`functions delete` supprime le déploiement distant, pas la source locale [CITED: supabase.com/docs/reference/cli/supabase-functions-delete]. Nécessite une authentification CLI (`supabase login` ou `SUPABASE_ACCESS_TOKEN`) → **checkpoint humain** ou suppression via Dashboard > Edge Functions. CLI disponible via le cache npx (v2.101.0), pas installée globalement.

Puis supprimer la source locale : `supabase/functions/notify-session-created/`, `supabase/functions/send-session-reminders/` (knip les signale déjà comme « Unused files ») et le fichier gitignoré `supabase/functions/service-account.json` (clé privée devenue inutile).

**Ordre impératif :** (1) inventaire + snapshot, (2) migration 008 (plus aucun appel sortant), (3) suppression des Edge Functions, (4) vérification. Inverser 2 et 3 produirait des 404 pg_net entre-temps (sans impact utilisateur, mais bruit dans `net._http_response`).

### Laissés en place volontairement
Extensions `pg_cron` / `pg_net` (d'autres jobs peuvent exister — l'inventaire le dira), secrets Vault `project_url` / `anon_key` (inertes), projet Firebase + clé APNs (anciens builds). Optionnel/humain : désactiver la clé du compte de service Firebase dans Google Cloud Console une fois les fonctions supprimées (hygiène sécurité, hors critères de succès).

## Architecture Patterns

### Flux avant / après
```
AVANT
 [Ancien build ou build actuel] --insert--> public.sessions --AFTER INSERT trigger on_session_insert_notify-->
     pg_net.http_post --> Edge Fn notify-session-created --> FCM v1 --> APNs --> iPhone (jamais fiable)
 pg_cron */5 'send-session-reminders' --> pg_net --> Edge Fn send-session-reminders --> sent_reminders + FCM
 [App] login --> NotificationsContext --> FirebaseMessaging.requestPermissions (prompt OS) --> getToken --> upsert push_tokens

APRÈS
 [Nouveau build] : aucune lecture/écriture sessions, push_tokens, notif_session_enabled ; aucun prompt notif
 [Ancien build]  --insert--> public.sessions  (stocké, AUCUN trigger, AUCUN cron, AUCUNE Edge Function)
                 --upsert--> push_tokens       (stocké, jamais utilisé)
                 --select--> sessions / profiles.notif_session_enabled (inchangés, RLS intactes)
```

### Découpage recommandé
| Plan | Wave | Contenu | Dépend de |
|------|------|---------|-----------|
| 01 Backend | 1 | Inventaire prod SQL + snapshot → migration 008 → `functions delete` × 2 → vérif SQL → suppression sources locales + `service-account.json` | — |
| 02 Front web | 1 | Suppression 7 fichiers, édition 5 fichiers, i18n fr/en (31 clés + `anon_profile.subtitle`) | — |
| 03 Natif | 2 | Commit séparé des modifs Xcode existantes → `npm uninstall` → AppDelegate template + retrait plist/pbxproj + entitlements vides + chaînes de localisation Info.plist → `npm run build && npx cap sync` → `xcodebuild` simulateur ; checkpoint humain build Android | 02 (le JS ne doit plus importer le plugin avant `uninstall`, sinon `tsc` casse) |
| 04 Clôture & recette | 3 | Todo → `completed/`, 3 debug → `debug/resolved/`, checklist recette (ancien build PUIS nouveau build, iOS + Android) | 01, 02, 03 |

Plans 01 et 02 touchent des fichiers disjoints → parallélisables.

### Anti-patterns à éviter
- **Éditer `Podfile`, `capacitor.settings.gradle`, `capacitor.build.gradle` à la main** : ils sont régénérés par `cap sync` ; une édition manuelle serait écrasée ou désynchronisée.
- **Supprimer `GoogleService-Info.plist` sans retirer `FirebaseApp.configure()`** (crash au lancement) ou **retirer le pod sans réécrire l'AppDelegate** (erreur de compilation `No such module 'FirebaseCore'`).
- **« Nettoyer » la base** (DROP COLUMN `notif_session_enabled`, DROP POLICY, DROP TABLE `sent_reminders`) : casse les anciens builds — explicitement différé.
- **`git checkout -- ios/`** pour repartir propre : détruit les modifications non commitées de l'utilisateur.
- **Retirer les `eslint-disable` de `SpotDetail`** en même temps que `fetchSessionsForSpot` : la règle exhaustive-deps se déclenchera encore (l'effet lit `spot` et `user`).

## Don't Hand-Roll

| Problème | Ne pas faire | Utiliser | Pourquoi |
|----------|--------------|----------|----------|
| Retirer le plugin des projets natifs | Édition manuelle Podfile / gradle | `npm uninstall` + `npx cap sync` | Capacitor régénère Podfile (bloc `capacitor_pods`), lance `pod install`, réécrit les fichiers gradle générés |
| AppDelegate « propre » | Réécriture libre | Copie du template Capacitor 8 (`ios-pods-template.tar.gz`) en conservant les 2 méthodes `ApplicationDelegateProxy` | Garantit la compatibilité avec le bridge et le deep link `updock://` |
| Désactivation du cron | `DELETE FROM cron.job` | `cron.unschedule('send-session-reminders')` | API officielle pg_cron |
| Retrait des Edge Functions | Redéployer une fonction vide | `supabase functions delete` / Dashboard | Le critère est « plus déployées » |
| Vérif « zéro trace » | Relecture visuelle | Assertions grep + script Python sur les JSON (voir Validation) | Reproductible, < 1 s |

## Runtime State Inventory

| Catégorie | Éléments trouvés | Action requise |
|-----------|------------------|----------------|
| Stored data | Lignes dans `sessions`, `session_attendees`, `push_tokens`, `sent_reminders` ; colonne `profiles.notif_session_enabled` | **Aucune migration de données** — conserver intégralement (CLEAN-04). Snapshot des `count(*)` avant/après pour preuve. |
| Live service config | Trigger `on_session_insert_notify` + fonction (créés à la main, définition prod ≠ repo) ; job pg_cron `send-session-reminders` (créé à la main) ; 2 Edge Functions déployées ; secrets Vault `project_url`/`anon_key` ; projet Firebase `updock-app` + clé APNs .p8 dans la console Firebase | Trigger/fonction/job : migration 008. Edge Functions : `functions delete`. Vault/Firebase : laisser (documenter). |
| OS-registered state | Permission notifications déjà accordée sur les appareils des utilisateurs existants ; tokens APNs/FCM enregistrés côté Apple/Google | Rien à faire : sans code natif de registration, le nouveau build n'utilise plus la permission (elle reste visible dans Réglages iOS jusqu'à désinstallation — comportement OS normal, non contrôlable). |
| Secrets / env vars | `supabase/functions/service-account.json` (clé privée Firebase, gitignorée) ; aucune variable `VITE_*` liée à Firebase (vérifié : `.env` ne contient que Supabase/Mapbox) ; jeton d'accès Supabase en clair dans `.claude/settings.json` (gitignoré, pour le MCP) | Supprimer `service-account.json` local ; option humaine : révoquer la clé dans GCP. Ne pas toucher `.claude/settings.json`. |
| Build artifacts | `ios/App/Pods/` (FirebaseCore/Messaging), `ios/DerivedData/`, `android/app/build/`, `dist/` (chunk firebase 45,83 kB), `ios/App/App/public/` | `npx cap sync` relance `pod install` (Pods nettoyés) ; `npm run build` régénère `dist`. Faire un Clean Build Folder Xcode si erreur de module fantôme. `android/app/build/` contient des intermédiaires obsolètes (et fait échouer `npm run lint`, voir Pitfall 6). |

## Common Pitfalls

### Pitfall 1 : Crash iOS au lancement « could not find a valid GoogleService-Info.plist »
**Ce qui se passe :** `FirebaseApp.configure()` reste alors que le plist est retiré. **Déjà vécu** (05-QA-CHECKLIST §5, commit `ecdabca`).
**Comment l'éviter :** une seule tâche atomique : AppDelegate template + suppression plist + entrées pbxproj + `cap sync`, validée par `xcodebuild` puis lancement simulateur.
**Signe :** crash immédiat après le splash.

### Pitfall 2 : Désynchronisation `package-lock.json` / `Podfile.lock`
**Ce qui se passe :** Xcode Cloud exécute `npm ci` puis `npx cap sync ios` puis `pod install` (`ci_scripts/ci_post_clone.sh`). Un lock non committé fait échouer la CI.
**Comment l'éviter :** committer `package.json`, `package-lock.json`, `ios/App/Podfile`, `ios/App/Podfile.lock`, `android/capacitor.settings.gradle`, `android/app/capacitor.build.gradle` ensemble.

### Pitfall 3 : Inventaire prod ignoré
**Ce qui se passe :** trigger/fonction/cron créés à la main puis modifiés ; `DROP … IF EXISTS` sur un mauvais nom réussit silencieusement et laisse l'envoi actif.
**Comment l'éviter :** requêtes d'inventaire avant/après (section Validation) ; critère = 0 trigger non interne sur `public.sessions`, 0 job `send-session-reminders`.

### Pitfall 4 : Test de rétro-compatibilité impossible après coup
**Ce qui se passe :** installer le nouveau build (Xcode / TestFlight / APK) sur l'appareil **remplace** la version store (même bundle id `com.updock.app.wandrille`) → on ne peut plus vérifier CLEAN-04.
**Comment l'éviter :** recette « ancien build » (store 1.2.1) **après** application du backend 01 et **avant** d'installer le nouveau build ; ou utiliser un second appareil. Pour le test « mise à jour » de CLEAN-02, installer ensuite le nouveau build par-dessus et vérifier qu'aucun prompt ne s'affiche.

### Pitfall 5 : Bloc Profil mal raboté
**Ce qui se passe :** suppression du bloc Notifications sans réajuster les bordures (`border-b border-slate-50`) entre Language et Premium ; ou icônes lucide restées importées (`Calendar`, `Users`, `Bell`) → erreur `@typescript-eslint/no-unused-vars`.
**Comment l'éviter :** `npx eslint src` + vérif visuelle dans la recette (P1).

### Pitfall 6 : `npm run lint` déjà rouge avant la phase
**Constat :** `eslint .` échoue (1 erreur) sur `android/app/build/intermediates/.../native-bridge.js` (artefact gitignoré mais non ignoré par `eslint.config.js`, qui n'ignore que `dist`). `npx eslint src` est vert. [VERIFIED: exécution locale]
**Recommandation :** utiliser `npx eslint src` comme gate de la Phase 1. Option à faible risque : ajouter `'android', 'ios'` à `globalIgnores` (sinon c'est à faire en Phase 2, REVIEW-02 exige `npm run lint` vert).

### Pitfall 7 : Le todo n'est pas fermé automatiquement
**Ce qui se passe :** `close_phase_todos` (execute-phase) ne scanne que `.planning/todos/pending/` ; le todo est dans `.planning/todos/push-notif-no-popup-iphone.md`.
**Comment l'éviter :** tâche explicite : passer `status: closed` + raison « sans objet — push retirées en v1.3.0 Phase 1 », puis `mv` vers `.planning/todos/completed/2026-10-10-push-notif-no-popup-iphone.md`. Idem `mkdir -p .planning/debug/resolved` et y déplacer `fcm-push-tokens-empty.md` (status investigating), `fcm-third-party-auth.md` (awaiting_human_verify), `supabase-webhook-401.md` (déjà resolved) avec `status: resolved` + note « sans objet ». Mettre à jour STATE.md (Pending Todos, Deferred Items).

### Pitfall 8 : Build Xcode 27 parfois « failed with exit code 0 but produced no further output »
**Constat :** un premier `xcodebuild -quiet` a échoué sur cette erreur transitoire (compilation du pod Firebase), un second identique a réussi. [VERIFIED: exécution locale]
**Comment l'éviter :** ne pas utiliser `-quiet`, filtrer `BUILD SUCCEEDED|FAILED` et relancer une fois en cas d'échec sans erreur réelle.

## Code Examples

### AppDelegate cible (template Capacitor 8 + proxys conservés)
```swift
// Source : node_modules/@capacitor/cli/assets/ios-pods-template.tar.gz (App/App/AppDelegate.swift)
import UIKit
import Capacitor

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // Override point for customization after application launch.
        return true
    }

    // … applicationWillResignActive / DidEnterBackground / WillEnterForeground / DidBecomeActive / WillTerminate (vides, inchangés)

    func application(_ app: UIApplication, open url: URL, options: [UIApplication.OpenURLOptionsKey: Any] = [:]) -> Bool {
        return ApplicationDelegateProxy.shared.application(app, open: url, options: options)
    }

    func application(_ application: UIApplication, continue userActivity: NSUserActivity, restorationHandler: @escaping ([UIUserActivityRestoring]?) -> Void) -> Bool {
        return ApplicationDelegateProxy.shared.application(application, continue: userActivity, restorationHandler: restorationHandler)
    }
}
```

### Retrait des références pbxproj (scriptable, puis lint)
```bash
cd ios/App
# 4 lignes : PBXBuildFile, PBXFileReference, enfant du groupe App, entrée Resources
grep -n "GoogleService-Info.plist" App.xcodeproj/project.pbxproj   # attendu : 4 lignes (11, 23, 80, 171 actuellement)
sed -i '' '/GoogleService-Info.plist/d' App.xcodeproj/project.pbxproj
plutil -lint App.xcodeproj/project.pbxproj                          # doit répondre OK
git rm App/GoogleService-Info.plist
```
(Les 4 lignes sont chacune autonomes — une entrée par ligne — donc la suppression par motif est sûre ici ; vérifier le `grep` avant.)

### Entitlements vidés
```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict/>
</plist>
```

### App.tsx — arbre de providers cible
```tsx
<LanguageProvider>
  <AuthProvider>
    <SpotsProvider>
      <FavoritesProvider>
        <ProfileProvider>
          <AppContent />
        </ProfileProvider>
      </FavoritesProvider>
    </SpotsProvider>
  </AuthProvider>
</LanguageProvider>
```

## State of the Art

| Ancienne approche | Approche actuelle | Impact |
|-------------------|-------------------|--------|
| Trigger + cron créés à la main dans le SQL Editor (blocs commentés dans les migrations) | Migration 008 explicite, committée, idempotente | Traçabilité ; l'état prod redevient documenté |
| AppDelegate custom Firebase | Template Capacitor | Moins de surface native ; pas d'ITMS-90078 |

**Deprecated/outdated dans le repo :** `.planning/codebase/{ARCHITECTURE,INTEGRATIONS,STRUCTURE,CONVENTIONS,CONCERNS}.md` décrivent encore sessions/Firebase — à rafraîchir (ici en fin de phase, ou laissé à la Phase 2 qui refait la carte du code). `DEPLOY_IOS.md` ne mentionne pas Firebase : rien à changer.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Le trigger prod s'appelle toujours `on_session_insert_notify` sur `public.sessions`, sa fonction `public.notify_session_created_webhook()`, et le job cron `send-session-reminders` | Backend | Migration 008 inopérante silencieusement → mitigé par l'inventaire SQL préalable obligatoire |
| A2 | La prod n'utilise pas d'historique `supabase db push` ; application manuelle = pratique du projet | Backend | Faible : si un historique existe, appliquer quand même via SQL Editor reste correct |
| A3 | Seules les 2 Edge Functions de session sont déployées (pas de fonction de debug annexe) | Backend | Une fonction oubliée resterait déployée → `functions list` en inventaire |
| A4 | Aucun autre job pg_cron ne dépend de `pg_net`/Vault | Backend | On ne retire pas les extensions de toute façon |
| A5 | L'outil MCP Supabase (si disponible pour l'exécuteur) ne permet pas de supprimer une Edge Function → CLI ou Dashboard | Backend | Faible : simple choix d'outil |
| A6 | Un appareil avec le build store 1.2.1 est disponible pour la recette (iOS et/ou Android) | Recette | CLEAN-04 non vérifiable sur device → à confirmer avec l'utilisateur au début du plan 04 |
| A7 | Le texte de remplacement des chaînes de localisation iOS (« nearby pumpfoil spots ») et de `anon_profile.subtitle` convient | Front/Natif | Cosmétique ; ajustable en recette |

## Open Questions (RESOLVED)

1. **État exact de la prod Supabase (trigger, fonction, jobs, Edge Functions)**
   - Connu : définitions du repo + historique de debug.
   - Inconnu : noms/définitions effectifs (non interrogés pendant la recherche — pas d'accès MCP Supabase dans cet agent, et aucun usage du jeton personnel stocké dans `.claude/settings.json`).
   - Recommandation : tâche 1 du plan 01 = requêtes d'inventaire (section Validation), résultats consignés dans le SUMMARY.
   - RESOLVED: plan 01-01 Task 1 (inventaire prod en lecture seule + `01-PROD-SNAPSHOT.md`) ; noms de la migration 008 tirés de cet inventaire.

2. **Toolchain Android absente de ce Mac**
   - Connu : pas de JDK (`java_home` vide), pas de `~/Library/Android/sdk`, pas d'Android Studio ; pourtant `android/app/build/` existe (build antérieur).
   - Recommandation : checkpoint humain « builder et lancer sur Android » (Android Studio réinstallé ou autre machine) ; ne pas bloquer le reste de la phase dessus.
   - RESOLVED: build et lancement Android déplacés dans le checkpoint de recette device du plan 01-04 Task 3 ; le plan 01-03 vérifie seulement la régénération gradle par `cap sync`.

3. **`ci_scripts/` à la racine du repo alors que le workspace est `ios/App/`**
   - Apple exige `ci_scripts` au même niveau que le `.xcodeproj`/`.xcworkspace` [CITED: developer.apple.com/documentation/xcode/writing-custom-build-scripts]. Le post-clone pourrait donc ne pas s'exécuter sur Xcode Cloud.
   - Hors périmètre Phase 1 (préexistant) ; à signaler à l'utilisateur / Phase 3 (release). Confiance : MEDIUM.
   - RESOLVED: reporté hors phase — à traiter en Phase 3 (release), signalé à l'utilisateur.

4. **Métadonnées App Store / Play Store** (description, captures, App Privacy « Device ID / identifiants » éventuellement déclarés pour les push) peuvent mentionner sessions/notifications — hors repo, à traiter avec REL-01 (Phase 3).
   - RESOLVED: reporté à REL-01 (Phase 3).

## Environment Availability

| Dépendance | Requise par | Disponible | Version | Fallback |
|------------|-------------|-----------|---------|----------|
| Node / npm | build, uninstall | ✓ | 26.0.0 / 11.12.1 | — |
| TypeScript / Vite (devDeps) | `tsc -b`, `npm run build` | ✓ | tsc 5.9, vite 7 (build OK en 4 s) | — |
| ESLint, knip | gates qualité | ✓ | eslint 9, knip 6.29 | — |
| CocoaPods | `cap sync ios` → `pod install` | ✓ | 1.16.2 | — |
| Xcode + simulateurs | build iOS | ✓ | Xcode 27.0 ; iPhone 17 / 17 Pro | — (baseline `BUILD SUCCEEDED` vérifiée) |
| Supabase CLI | `functions list/delete` | ✓ (cache npx) | 2.101.0 | Dashboard Supabase |
| Auth Supabase CLI | `functions delete` | ? | — | `supabase login` par l'utilisateur ou Dashboard → checkpoint humain |
| SQL Editor / MCP Supabase | migration 008, inventaire | Humain / MCP utilisateur | — | Dashboard SQL Editor |
| JDK + Android SDK / Android Studio | build Android | ✗ | — | Checkpoint humain (installer Android Studio ou autre machine) |
| `psql` | — | ✗ | — | Non nécessaire (SQL Editor) |
| iPhone + Android physiques avec build store 1.2.1 | recette CLEAN-04 | ? (humain) | — | Bloquant pour CLEAN-04 si aucun appareil |

**Bloquants sans fallback automatique :** build Android, authentification Supabase, appareils physiques → tous en `checkpoint:human-*`.

**Aucun package installé par cette phase** (uniquement des désinstallations) → section Package Legitimacy Audit sans objet ; slopcheck non exécuté.

## Validation Architecture

> Pas de framework de test (contrainte projet, ne pas en introduire). La validation automatique repose sur typecheck/build/lint/knip, des assertions grep/scripts, la compilation native, et des requêtes SQL ; la validation fonctionnelle est la recette manuelle sur device.

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Aucun (pas de Vitest/Jest) — gates outillés : `tsc`, `vite build`, `eslint`, `knip`, `xcodebuild`, `plutil` |
| Config file | `tsconfig*.json`, `eslint.config.js`, `vite.config.ts` ; pas de config knip (défauts) |
| Quick run command | `npx tsc -b && npx eslint src` |
| Full suite command | `npm run build && npx eslint src && npx knip --no-progress` + assertions grep ci-dessous + `xcodebuild` simulateur |

### Baseline mesurée (avant phase) [VERIFIED: exécution locale 2026-10-10]
- `npx tsc -b` : OK. `npm run build` : OK, `index-*.js` 685,71 kB (gzip 202,93), chunk firebase `web-*.js` 45,83 kB.
- `npx eslint src` : vert. `npm run lint` (`eslint .`) : **rouge** (artefact `android/app/build`, préexistant).
- `npx knip` : 3 fichiers inutilisés (`email-campaigns/generate.mjs` + les 2 Edge Functions), 2 devDeps (`@capacitor/assets`, `depcheck`).
- `xcodebuild` simulateur Debug sans signature : `BUILD SUCCEEDED`.

### Phase Requirements → Test Map

> **Attention copie :** dans ce tableau, `\|` est l'échappement Markdown du caractère `|`. En recopiant une commande dans un `<verify>`, remplacer chaque `\|` par `|` (sinon `grep -E` cherche un pipe littéral et l'assertion passe à tort).

| Req ID | Comportement | Type | Commande automatisée | Existe ? |
|--------|--------------|------|----------------------|----------|
| CLEAN-01 | Aucun fichier/symbole session dans `src` | assertion | `test -z "$(ls src/components/Session*.tsx src/context/*Session* src/context/*otification* 2>/dev/null)" && ! grep -rnE "useSessions\|SessionsContext\|SessionsProvider\|SessionForm\|SessionList\|SessionCard\|fetchSessionsForSpot\|t\('(session\|notification)\.\|tab_sessions" src` | ❌ Wave 0 (commande inline dans le plan) |
| CLEAN-01 | Aucune clé session/notif dans fr/en, mêmes clés dans les 2 langues | script | `python3 -c "import json,re;f=json.load(open('src/translations/fr.json'));e=json.load(open('src/translations/en.json'));bad=[k for k in list(f)+list(e) if re.match(r'(session\|notification)\.\|spot\.tab_sessions$\|profile\.notif',k)];assert not bad,bad;assert set(f)==set(e),set(f)^set(e);assert not re.search(r'session',f['anon_profile.subtitle']+e['anon_profile.subtitle'],re.I)"` | ❌ Wave 0 (inline) |
| CLEAN-01 | Le build compile sans code mort | build/lint | `npx tsc -b && npx eslint src && npm run build` | ✅ |
| CLEAN-02 | Plus aucune dépendance / import Firebase | assertion | `! grep -rnE "firebase\|FirebaseMessaging\|notif_session\|toggleNotifSession\|push_tokens" src package.json && ! grep -q "firebase" dist/assets/*.js` | ❌ Wave 0 (inline) |
| CLEAN-02 | Natif iOS sans Firebase ni push | assertion | `! grep -nE "Firebase\|registerForRemoteNotifications\|UNUserNotificationCenter" ios/App/App/AppDelegate.swift && ! grep -n "Firebase\|GoogleService" ios/App/Podfile ios/App/Podfile.lock ios/App/App.xcodeproj/project.pbxproj && ! grep -q aps-environment ios/App/App/App.entitlements && plutil -lint ios/App/App.xcodeproj/project.pbxproj` | ❌ Wave 0 (inline) |
| CLEAN-02 | Natif Android sans plugin | assertion | `! grep -n "firebase" android/capacitor.settings.gradle android/app/capacitor.build.gradle` | ❌ Wave 0 (inline) |
| CLEAN-02 | Build iOS compile | build | `cd ios/App && xcodebuild -workspace App.xcworkspace -scheme App -configuration Debug -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' -derivedDataPath /tmp/updock-dd CODE_SIGNING_ALLOWED=NO build 2>&1 \| grep -E "error:\|BUILD (SUCCEEDED\|FAILED)"` (~25-60 s ; relancer une fois si échec sans `error:` réel) | ✅ |
| CLEAN-02 | Build Android compile + pas de prompt notif | manuel | Android Studio : Run sur device → aucun prompt notification ; `aapt dump permissions` ou Merged Manifest sans `POST_NOTIFICATIONS` | manual-only (toolchain absente) |
| CLEAN-03 | Trigger, fonction et job supprimés | SQL (prod) | `select tgname from pg_trigger where tgrelid='public.sessions'::regclass and not tgisinternal;` → 0 ligne ; `select proname from pg_proc where proname='notify_session_created_webhook';` → 0 ; `select jobname from cron.job where jobname='send-session-reminders';` → 0 | manuel (SQL Editor/MCP) |
| CLEAN-03 | Edge Functions plus déployées | CLI | `npx supabase functions list --project-ref pldrrgqoywiygixrtbfj` → ni `notify-session-created` ni `send-session-reminders` | manuel (auth requise) |
| CLEAN-03 | Aucun appel sortant à l'insertion | SQL (prod) | Après création d'une session depuis un ancien build : `select id, status_code, created from net._http_response order by created desc limit 5;` → aucune entrée postérieure à l'heure du test | manuel |
| CLEAN-04 | Données et RLS intactes | SQL (prod) | Avant/après : `select (select count(*) from sessions) s,(select count(*) from session_attendees) a,(select count(*) from push_tokens) t,(select count(*) from sent_reminders) r;` (égalité) ; `select tablename,policyname,cmd,roles from pg_policies where schemaname='public' and tablename in ('sessions','session_attendees','push_tokens','sent_reminders') order by 1,2;` (identique, 10 policies attendues d'après le repo) ; `select column_name from information_schema.columns where table_name='profiles' and column_name='notif_session_enabled';` → 1 ligne | manuel |
| CLEAN-04 | Ancien build fonctionne | device | Build store 1.2.1 : ouvrir l'app, carte + spots, fiche → onglet Sessions sans erreur, créer/rejoindre/annuler une session, Profil (sessions à venir, toggle) | manual-only |
| CLEAN-05 | Todo et debug clos | assertion | `test ! -e .planning/todos/push-notif-no-popup-iphone.md && ls .planning/todos/completed/*push-notif-no-popup-iphone.md && test -z "$(ls .planning/debug/*.md 2>/dev/null)" && ls .planning/debug/resolved/{fcm-push-tokens-empty,fcm-third-party-auth,supabase-webhook-401}.md` | ❌ Wave 0 (inline) |
| CLEAN-05 / SC5 | Zéro régression | device | Checklist de recette (réutiliser `.planning/archive/v1.2.0-refactor-ui-ux-perf/phases/05-recette-globale-nettoyage-final/05-QA-CHECKLIST.md` §1, sans §1.5 Sessions, F2 réduit à Info/Avis, AU3/V3 sans « notifications/token ») + nouveaux items : aucun prompt notif (installation fraîche ET mise à jour), Profil sans bloc Notifications ni Sessions, fiche sans onglet Sessions, prompt localisation iOS sans « sessions » | manual-only |

### Sampling Rate
- **Par commit de tâche :** `npx tsc -b && npx eslint src` (+ l'assertion grep de la tâche).
- **Par merge de wave :** `npm run build && npx eslint src && npx knip --no-progress` ; après la wave native : `xcodebuild` simulateur.
- **Phase gate :** toutes les assertions vertes + SQL d'inventaire post + recette device 100 % (iOS et Android, ancien build puis nouveau) avant `/gsd:verify-work`.

### Résultat knip attendu après la phase
`Unused files` : seulement `email-campaigns/generate.mjs` (les 2 Edge Functions ont disparu) ; `Unused devDependencies` : inchangé (`@capacitor/assets`, `depcheck` — traités en Phase 2) ; **aucune** nouvelle dépendance inutilisée (`firebase` est désinstallé en même temps que le plugin).

### Wave 0 Gaps
- [ ] Pas de fichier de test à créer (contrainte projet) — les assertions ci-dessus sont des commandes inline à placer dans les `<verify>` des tâches.
- [ ] Créer la checklist de recette de la phase (`01-QA-CHECKLIST.md`) dérivée de 05-QA-CHECKLIST, incluant l'ordre « ancien build d'abord ».
- [ ] Requêtes SQL d'inventaire/snapshot à exécuter AVANT la migration 008 (résultats consignés).

## Security Domain

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | non (inchangé) | Supabase Auth |
| V3 Session Management | non (les « sessions » ici = sessions de ride, pas d'auth ; `AuthContext` intact) | — |
| V4 Access Control | **oui** | RLS PostgreSQL inchangées sur les 4 tables conservées ; vérif `pg_policies` avant/après |
| V5 Input Validation | non (on retire des entrées utilisateur) | — |
| V6 Cryptography / secrets | **oui** | Suppression de la clé privée locale `service-account.json` ; option : révocation GCP ; rien de secret ne doit être committé |
| V14 Configuration | **oui** | Retrait de l'entitlement push et des permissions OS inutiles (principe de moindre privilège) |

### Known Threat Patterns
| Pattern | STRIDE | Mitigation |
|---------|--------|------------|
| Suppression accidentelle d'une policy RLS / table pendant le « nettoyage » | Tampering / DoS (anciens builds) | Migration 008 limitée à trigger + fonction + job ; diff `pg_policies` avant/après |
| Clé privée de compte de service Firebase qui traîne (disque, Edge Function) | Information Disclosure | Supprimer fichier + fonctions ; révoquer la clé (humain) |
| Fuite du jeton d'accès Supabase (`.claude/settings.json`) dans un commit | Information Disclosure | Fichier gitignoré ; ne jamais le `git add -f` ; ne pas le recopier dans les plans/SUMMARY |
| Permissions OS superflues (POST_NOTIFICATIONS, aps-environment) | Elevation (surface) | Retirées via désinstallation du plugin + entitlements vides |

## Sources

### Primary (HIGH confidence)
- Codebase (grep/lecture) : `src/**`, `supabase/migrations/*.sql`, `supabase/functions/*/index.ts`, `ios/App/**`, `android/**`, `ci_scripts/ci_post_clone.sh`, `package.json`, `Podfile.lock`.
- `node_modules/@capacitor/cli/dist/ios/update.js` (régénération Podfile + pod install), `dist/android/update.js` (fichiers gradle générés), `assets/ios-pods-template.tar.gz` (AppDelegate template).
- `node_modules/@capacitor-firebase/messaging/package.json` (peer `firebase` optionnel) et `android/src/main/AndroidManifest.xml` (POST_NOTIFICATIONS).
- Exécutions locales : `tsc`, `vite build`, `eslint`, `knip`, `xcodebuild`, `plutil` (comparaison Info.plist).
- https://supabase.com/docs/guides/cron/quickstart — `cron.unschedule`, `cron.alter_job`.
- https://supabase.com/docs/reference/cli/supabase-functions-delete — suppression distante.

### Secondary (MEDIUM confidence)
- https://developer.apple.com/forums/thread/657658 et https://developer.apple.com/forums/thread/663114 — ITMS-90078 déclenché par `didRegisterForRemoteNotificationsWithDeviceToken` sans `aps-environment`.
- https://developer.apple.com/documentation/xcode/writing-custom-build-scripts — emplacement de `ci_scripts`.

### Project history
- `.planning/debug/*.md`, `.planning/todos/push-notif-no-popup-iphone.md`, commits `2ebed7b`, `ecdabca`, `6ec508d`, `f5db108`, archive `05-QA-CHECKLIST.md` (incident GoogleService-Info.plist).

## Metadata

**Confidence breakdown:**
- Inventaire front / i18n : HIGH — grep exhaustif + build.
- Retrait natif : HIGH — sources Capacitor CLI lues, template extrait, baseline xcodebuild verte ; Android MEDIUM (non compilable ici).
- Backend : MEDIUM — repo et docs vérifiés, mais état réel de la prod non interrogé (inventaire requis en tâche 1).
- Pitfalls : HIGH — plusieurs vécus dans l'historique du projet.

**Research date:** 2026-10-10
**Valid until:** 2026-11-10 (stable ; à revalider si Capacitor ou le plugin sont mis à jour entre-temps)

---
phase: 01-retrait-des-sessions-des-notifications-push
reviewed: 2026-10-15T17:37:00Z
depth: standard
files_reviewed: 19
files_reviewed_list:
  - .gitignore
  - android/app/capacitor.build.gradle
  - android/capacitor.settings.gradle
  - ios/App/App.xcodeproj/project.pbxproj
  - ios/App/App.xcodeproj/xcshareddata/xcodecloud/manifest.json
  - ios/App/App.xcodeproj/xcshareddata/xcschemes/App.xcscheme
  - ios/App/App/App.entitlements
  - ios/App/App/AppDelegate.swift
  - ios/App/App/Info.plist
  - ios/App/Podfile
  - package.json
  - scripts/install-device.sh
  - src/App.tsx
  - src/components/Profile.tsx
  - src/components/SpotDetail.tsx
  - src/context/ProfileContext.tsx
  - src/translations/en.json
  - src/translations/fr.json
  - supabase/migrations/008_disable_session_notifications.sql
findings:
  critical: 0
  warning: 4
  info: 6
  total: 10
status: issues_found
---

# Phase 01 : rapport de revue de code

**Revue :** 2026-10-15T17:37:00Z
**Profondeur :** standard
**Fichiers revus :** 19
**Statut :** issues_found

## Narrative Findings (AI reviewer)

## Résumé

J'ai revu le diff `7258ec2..HEAD` sur les 19 fichiers listés, plus les suppressions : `src/components/Session*.tsx`, `src/context/{Sessions,Notifications}Context.tsx`, `useSessions.ts`, `useNotifications.ts`, `supabase/functions/*` et `ios/App/App/GoogleService-Info.plist`.

**Vérifications passées :**

- **Aucune référence orpheline.** Un `git grep` sur `useSessions`, `useNotifications`, `SessionsContext`, `NotificationsContext`, `Session(Form|List|Card)`, `firebase`, `FirebaseMessaging`, `PushNotifications`, `push_tokens`, `notif_session`, `session.*`, `notification.*`, `aps-environment`, `GoogleService` et `POST_NOTIFICATIONS` ne trouve plus rien dans `src/`, `ios/` et `android/`. Seuls restent les commentaires de 008 et le template Gradle google-services (voir IN-01).
- **TypeScript et ESLint passent.** `tsc -b --noEmit` ne signale rien, avec `noUnusedLocals` et `noUnusedParameters` actifs. `eslint` est propre sur `App.tsx`, `Profile.tsx`, `SpotDetail.tsx` et `ProfileContext.tsx`.
- **Les imports lucide restants sont tous utilisés.** C'est le cas de `Lock`, `ChevronRight` et `MapPin`.
- **Les traductions sont cohérentes.** `en.json` et `fr.json` ont exactement les mêmes clés, et aucune clé supprimée n'est encore appelée.
- **Firebase a disparu de toute la chaîne de build.** Plus aucune trace dans `Podfile.lock`, `package-lock.json` ou `project.pbxproj`. Le checksum du Podfile correspond, et la liste des plugins du `capacitor.config.json` iOS généré est propre.
- **Les anciens builds restent compatibles.** `ProfileContext` ne lit et n'écrit plus `notif_session_enabled`. Les `upsert({ id, display_name })` et `upsert({ id, avatar_url })` ne modifient que les colonnes qu'ils fournissent, donc la valeur que lisent les builds ≤ 1.2.1 est conservée. La migration 008 ne touche à aucune table, colonne, policy ni FK.
- **Les changements Xcode sont de la re-sérialisation sans effet.** C'est le cas de `LastUpgradeCheck 0920 → 920`, du schéma `1.7 → 1.3` et de l'ordre des clés d'Info.plist. Je ne les signale pas.

Je n'ai trouvé aucun BLOCKER. Les points restants sont de trois sortes :

- des actions opérationnelles non bouclées (la clé du compte de service FCM, et Android jamais compilé) ;
- une migration qui peut réussir sans avoir supprimé le webhook ;
- un script d'installation fragile quand plusieurs iPhone sont appairés.

## Warnings

### WR-01 : La clé privée du compte de service Firebase (FCM) n'est pas confirmée comme révoquée

**Fichier :** `.gitignore:32-33` (entrée `supabase/functions/service-account.json`), et les Edge Functions supprimées (`supabase/functions/notify-session-created/index.ts` à `7258ec2`, ligne 3 : `import serviceAccount from '../service-account.json'`)

**Problème :** la clé RSA du compte de service, avec le scope `firebase.messaging`, était intégrée au bundle des Edge Functions déployées. Elle existait aussi en au moins deux copies sur disque. 01-04-SUMMARY (M1) confirme seulement la **suppression des fichiers**, pas la **révocation** de la clé dans Google Cloud. Cette clé ne sert plus à rien, mais elle permet toujours d'envoyer des notifications FCM aux 36 tokens de `push_tokens`. Les builds 1.2.1 continuent d'ailleurs d'enregistrer de nouveaux tokens. Une copie oubliée (sauvegarde Time Machine, historique de bundle Supabase) suffirait à envoyer des pushes arbitraires aux utilisateurs.

**Correctif :** dans Google Cloud Console, aller dans IAM, puis Comptes de service, puis le compte `firebase-adminsdk-…`, onglet Clés. Supprimer la clé utilisée (ou désactiver le compte de service s'il ne sert plus à rien d'autre). Consigner ensuite la révocation dans STATE.md ou 01-04-SUMMARY.

### WR-02 : La migration 008, section 3, peut réussir sans avoir supprimé le webhook

**Fichier :** `supabase/migrations/008_disable_session_notifications.sql:34-48`

**Problème :** si le rôle n'est pas propriétaire de `auth.sessions`, `EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE ...` avale l'erreur et la migration se termine sans échec. Les NOTICE ne s'affichent pas dans `supabase db push` ni dans la plupart des pipelines. Si la migration est rejouée ailleurs (projet de branche, restauration ou staging cloné depuis la prod), le webhook sur `auth.sessions` peut donc rester actif sans que personne ne le voie. Chaque login enverrait alors une requête `pg_net` vers une Edge Function supprimée. En prod, l'absence du webhook a bien été vérifiée après application, mais le fichier lui-même ne garantit pas le résultat annoncé par son en-tête (« Plus aucun envoi »).

**Correctif :** au minimum, passer en `RAISE WARNING`. Mieux encore, ajouter une assertion finale qui fait échouer la migration si un déclencheur subsiste, puis supprimer le webhook à la main depuis le Dashboard avant de relancer :
```sql
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_trigger
             WHERE tgrelid = 'auth.sessions'::regclass
               AND tgname = 'notify-session-created' AND NOT tgisinternal)
     OR EXISTS (SELECT 1 FROM pg_trigger
             WHERE tgrelid = 'public.sessions'::regclass
               AND tgname = 'on_session_insert_notify') THEN
    RAISE EXCEPTION 'Webhook/trigger de notification de session encore présent : supprimer via Dashboard > Database > Webhooks puis relancer 008';
  END IF;
END $$;
```

### WR-03 : Android n'a jamais été compilé après la modification des fichiers Gradle

**Fichiers :** `android/capacitor.settings.gradle:5-7` (bloc supprimé), `android/app/capacitor.build.gradle:12` (dépendance supprimée)

**Problème :** le module `:capacitor-firebase-messaging` a été retiré des fichiers Gradle générés. Pourtant, 01-04-SUMMARY indique que « le build n'a jamais été compilé localement (pas de SDK) ». Pour Android, la seule vérification faite est un `npx cap sync android` sans diff. Rien ne prouve donc que l'APK compile, que le Merged Manifest ne contient plus `POST_NOTIFICATIONS` ni `FirebaseMessagingService`, ni que l'app démarre. Le report est consigné, mais c'est le code qui partira sur le Play Store.

**Correctif :** avant REL-01, lancer `cd android && ./gradlew assembleDebug`, puis inspecter `app/build/intermediates/merged_manifests/debug/.../AndroidManifest.xml` (`grep -i -E "POST_NOTIFICATIONS|firebase"` doit être vide). Idéalement, ajouter un job CI (GitHub Actions avec `setup-java` et le SDK Android) qui fait au moins `assembleDebug`, pour ne plus dépendre d'un appareil.

### WR-04 : `install-device.sh` prend le premier iPhone « paired », même s'il n'est pas joignable

**Fichier :** `scripts/install-device.sh:21-31`

**Problème :** la boucle s'arrête au premier appareil où `pairingState == "paired"`. Elle ne vérifie ni la connectivité (`connectionProperties.tunnelState` ou `transportType`) ni `deviceProperties.developerModeStatus`. Si un ancien iPhone appairé mais absent (ou un iPhone en Mode développeur désactivé) apparaît avant le bon appareil, le script le choisit. Le `npm run build` et le `cap sync` s'exécutent quand même, puis `xcodebuild -destination "id=$UDID"` échoue avec « Unable to find a destination ». Aucun moyen ne permet de forcer l'appareil voulu.

**Correctif :** accepter une variable `UDID` venue de l'environnement, et préférer les appareils connectés :
```bash
UDID="${UDID:-$(/usr/bin/python3 - "$DEVICES_JSON" <<'PY'
...
cands = []
for d in devices:
    ...
    conn = d.get("connectionProperties", {}) or {}
    if conn.get("pairingState") != "paired" or not hw.get("udid"):
        continue
    dev_mode = (d.get("deviceProperties", {}) or {}).get("developerModeStatus")
    connected = conn.get("tunnelState") == "connected" or conn.get("transportType") in ("wired", "localNetwork")
    cands.append((connected, dev_mode == "enabled", hw["udid"]))
cands.sort(reverse=True)
if cands:
    print(cands[0][2]); sys.exit(0)
...
PY
)}"
```

## Info

### IN-01 : Le plugin google-services est toujours dans le template Gradle Android

**Fichiers :** `android/app/build.gradle:64-71`, `android/build.gradle:11` (hors liste, mais c'est un résidu du retrait du push)

**Problème :** `classpath 'com.google.gms:google-services:4.4.4'` et l'application conditionnelle du plugin sont toujours là, avec un log trompeur (« Push Notifications won't work »). Tant que `google-services.json` est absent, rien ne se passe. Mais si quelqu'un remet ce fichier par erreur, le plugin Google Services se réactive sans bruit.

**Correctif :** supprimer le bloc `try { ... google-services ... }` et le `classpath`, ou au moins ajouter un commentaire indiquant que le push est retiré depuis la v1.3.0.

### IN-02 : `GoogleService-Info.plist` reste dans l'historique git

**Fichier :** `ios/App/App/GoogleService-Info.plist` (supprimé par le diff, présent à `7258ec2`)

**Problème :** le fichier contient l'`API_KEY` iOS de Firebase et l'identifiant GCM sender. Ces valeurs ne sont pas des secrets au sens strict, mais elles restent publiques dans l'historique alors que l'app iOS Firebase ne sert plus que de backend FCM pour les builds 1.2.1.

**Correctif :** dans Google Cloud Console, restreindre la clé API (bundle ID iOS, API Firebase Installations et FCM uniquement). Quand 1.2.1 ne sera plus supporté, supprimer l'app iOS du projet Firebase.

### IN-03 : Données et secrets inertes conservés côté backend

**Fichier :** `supabase/migrations/008_disable_session_notifications.sql:1-9`

**Problème :** les tables `push_tokens` (tokens FCM d'appareils), `sent_reminders` et les secrets Vault `project_url`/`anon_key` sont gardés volontairement (CLEAN-04). Les nouveaux builds ne suppriment jamais les tokens des utilisateurs qui ont fait la mise à jour. Ces données deviendront inutiles quand les builds 1.2.1 auront disparu.

**Correctif :** ajouter au ROADMAP une tâche de purge (par exemple `DELETE FROM push_tokens`, puis `DROP` des tables et des secrets Vault), à déclencher quand la part des installations 1.2.1 sera négligeable.

### IN-04 : Fetch sans annulation dans les effets dépendant de `user` (préexistant)

**Fichiers :** `src/components/Profile.tsx:36-46`, `src/context/ProfileContext.tsx:33-50`

**Problème :** les `.then(({ count }) => setSpotsCount(...))` et `fetchProfile()` n'ont pas de garde `cancelled`. Un logout suivi d'un login rapide peut laisser la réponse de l'utilisateur précédent écraser l'état du suivant. Le diff n'a touché ces blocs que pour ajouter un `eslint-disable`.

**Correctif :** ajouter `let cancelled = false; ... return () => { cancelled = true; }` et ne pas appeler `setState` si `cancelled`.

### IN-05 : La clé de traduction `add.photo` manque dans en et fr (préexistant)

**Fichiers :** `src/components/AddSpotForm.tsx:262,293`, `src/translations/en.json`, `src/translations/fr.json`

**Problème :** `t('add.photo')` n'existe dans aucun des deux dictionnaires. `LanguageContext.t` retombe sur la clé, donc l'UI affiche le texte brut « add.photo ». Je l'ai repéré en contrôlant la parité des clés après les suppressions de la phase.

**Correctif :** ajouter `"add.photo": "Photos"` / `"add.photo": "Photos"`, ou une formulation équivalente, dans les deux fichiers.

### IN-06 : Xcode Cloud ne trouvera probablement pas `ci_scripts/` placé à la racine du dépôt (hors périmètre)

**Fichiers :** `ci_scripts/ci_post_clone.sh`, `ios/App/App.xcodeproj/xcshareddata/xcodecloud/manifest.json`

**Problème :** Xcode Cloud cherche le dossier `ci_scripts` **au même niveau que le projet ou le workspace compilé**, ici `ios/App/`. Placé à la racine du dépôt, `ci_post_clone.sh` ne sera pas exécuté et les Pods ne seront pas générés. C'est justement l'erreur que le commit `7bbefad` voulait corriger. Le manifest Xcode Cloud ajouté dans cette phase et la note 01-03 (« Xcode Cloud fait npm ci ») reposent sur ce hook.

**Correctif :** vérifier dans les logs Xcode Cloud que « Run ci_post_clone.sh script » apparaît. Sinon, déplacer le dossier dans `ios/App/ci_scripts/` (le `cd "$CI_PRIMARY_REPOSITORY_PATH"` du script reste valable).

---

_Revue : 2026-10-15T17:37:00Z_
_Relecteur : Claude (gsd-code-reviewer)_
_Profondeur : standard_

---
phase: 01-retrait-des-sessions-des-notifications-push
plan: 03
subsystem: natif-ios-android
tags: [cleanup, firebase, push, ios, android, capacitor]
requires:
  - "01-02 : plus aucun import de @capacitor-firebase/messaging dans src"
provides:
  - "Dépendances npm sans @capacitor-firebase/messaging ni firebase"
  - "AppDelegate iOS = template Capacitor 8 (aucune registration APNs, aucun FirebaseApp.configure)"
  - "Entitlements iOS vides (plus d'aps-environment)"
  - "Gradle Android générés sans module capacitor-firebase-messaging"
  - "Prompt de localisation iOS sans « sessions »"
affects:
  - package.json
  - package-lock.json
  - ios/App/App/AppDelegate.swift
  - ios/App/App/App.entitlements
  - ios/App/App/Info.plist
  - ios/App/App.xcodeproj/project.pbxproj
  - ios/App/Podfile
  - ios/App/Podfile.lock
  - android/capacitor.settings.gradle
  - android/app/capacitor.build.gradle
tech-stack:
  added: []
  removed:
    - "@capacitor-firebase/messaging"
    - "firebase"
  patterns:
    - "Fichiers natifs générés (Podfile, Podfile.lock, gradle) régénérés par npx cap sync et committés avec package-lock.json (Xcode Cloud fait npm ci)"
key-files:
  created:
    - ios/App/App.xcodeproj/xcshareddata/xcodecloud/manifest.json
  modified:
    - package.json
    - package-lock.json
    - ios/App/App/AppDelegate.swift
    - ios/App/App/App.entitlements
    - ios/App/App/Info.plist
    - ios/App/App.xcodeproj/project.pbxproj
    - ios/App/App.xcodeproj/xcshareddata/xcschemes/App.xcscheme
    - ios/App/Podfile
    - ios/App/Podfile.lock
    - android/capacitor.settings.gradle
    - android/app/capacitor.build.gradle
  deleted:
    - ios/App/App/GoogleService-Info.plist
decisions:
  - "Modifications Xcode 27 de l'utilisateur committées telles quelles dans un commit chore(ios) séparé, avant toute édition native (Info.plist vérifié sémantiquement identique à HEAD)"
  - "AppDelegate.swift copié tel quel depuis ios-pods-template.tar.gz de @capacitor/cli (identique au contenu cible de 01-PATTERNS.md)"
  - "Prompt de localisation iOS : « Updock uses your location to show nearby pumpfoil spots. »"
metrics:
  duration: "~2 min"
  completed: 2026-10-10
  tasks: 3
  files: 14
requirements: [CLEAN-01, CLEAN-02]
---

# Phase 01 Plan 03 : Retrait de Firebase Messaging des projets natifs iOS et Android — Summary

Firebase Messaging retiré en un seul commit des dépendances npm, d'iOS (AppDelegate revenu au template Capacitor 8, GoogleService-Info.plist et ses 4 références pbxproj supprimés, pods régénérés) et d'Android (gradle régénérés). Les entitlements push sont vidés et le prompt de localisation ne parle plus de sessions. Le build simulateur est vert et l'app démarre sans crash.

## Tâches

| # | Tâche | Commit | Fichiers |
|---|-------|--------|----------|
| 1 | Commit à part des modifications Xcode 27 non commitées de l'utilisateur | 17d8af0 | project.pbxproj, App.xcscheme, Info.plist, xcodecloud/manifest.json |
| 2 | Retrait atomique de Firebase Messaging (npm uninstall, AppDelegate template, plist et pbxproj, cap sync) + build iOS | 6373b68 | package.json, package-lock.json, AppDelegate.swift, GoogleService-Info.plist (supprimé), project.pbxproj, Podfile, Podfile.lock, capacitor.settings.gradle, capacitor.build.gradle |
| 3 | Entitlements vidés, prompts de localisation reformulés, build et lancement sur simulateur | afd06ad | App.entitlements, Info.plist |

## Vérification

- Task 1 : le JSON de `Info.plist` (via `plutil -convert json`) est identique à celui de HEAD, le diff ne faisait que réordonner des clés. Le commit `chore(ios)` contient uniquement les 4 chemins sous `ios/`. `.mcp.json` et `audit/` ne sont pas suivis.
- Task 2 :
  - Plus de `@capacitor-firebase` ni de `"firebase"` dans package.json ou package-lock.json.
  - AppDelegate sans `Firebase`, `registerForRemoteNotifications` ni `UNUserNotificationCenter`. Les 2 appels `ApplicationDelegateProxy` sont toujours là, dont `open url` qui sert au deep link `updock://`.
  - Plus de `Firebase` ni de `GoogleService` dans Podfile, Podfile.lock et project.pbxproj. `plutil -lint` du pbxproj : OK.
  - Plus de `firebase` dans les 2 gradle Android.
  - `npx tsc -b`, `npx eslint src` et `npm run build` : OK.
  - `xcodebuild` simulateur Debug : `BUILD SUCCEEDED` du premier coup.
- Task 3 :
  - `plutil -lint` OK pour App.entitlements (`<dict/>`) et pour Info.plist.
  - Le mot « session » n'apparaît plus dans Info.plist, et la nouvelle chaîne y figure 2 fois.
  - Rebuild : `BUILD SUCCEEDED`.
  - Lancement sur iPhone 17 Pro : `simctl launch` renvoie le PID 45521, et le processus est toujours listé par `launchctl list` après le contrôle des logs.
  - Les 1279 lignes de `log show --last 2m` du processus `App` ne contiennent aucune occurrence de `GoogleService`, `FirebaseApp` ou `Terminating app`.
- Côté Android, seule la régénération des fichiers gradle a pu être vérifiée (pas de toolchain Android sur ce Mac). La compilation Android est prévue au plan 04.

## Écarts par rapport au plan

Aucun. Le plan a été exécuté tel qu'écrit.

## Stubs connus

Aucun.

## Notes

- `android/build.gradle` (classpath `google-services`) et le `try { apply plugin gms }` de `android/app/build.gradle` sont restés en place, comme prévu. Ils viennent du template Capacitor et n'ont aucun effet sans `google-services.json`.
- Le projet Firebase `updock-app` n'a pas été touché, car les builds store 1.2.1 l'initialisent encore (CLEAN-04).

## Self-Check: PASSED

- FOUND : ios/App/App/AppDelegate.swift, ios/App/App/App.entitlements, ios/App/App/Info.plist, ios/App/App.xcodeproj/xcshareddata/xcodecloud/manifest.json
- ABSENT (attendu) : ios/App/App/GoogleService-Info.plist
- FOUND commits : 17d8af0, 6373b68, afd06ad

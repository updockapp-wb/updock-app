---
phase: 01-retrait-des-sessions-des-notifications-push
plan: 02
subsystem: front-web
tags: [cleanup, sessions, notifications, i18n, react]
requires: []
provides:
  - "Front web sans feature Sessions ni logique de notifications push"
  - "Arbre de providers LanguageProvider > AuthProvider > SpotsProvider > FavoritesProvider > ProfileProvider > AppContent"
  - "Plus aucun import de @capacitor-firebase/messaging dans src (préalable au npm uninstall du plan 03)"
affects:
  - src/App.tsx
  - src/components/Profile.tsx
  - src/components/SpotDetail.tsx
  - src/context/ProfileContext.tsx
  - src/translations/fr.json
  - src/translations/en.json
tech-stack:
  added: []
  patterns:
    - "eslint-disable justifié en français au-dessus de la directive (reset au logout)"
key-files:
  created: []
  modified:
    - src/App.tsx
    - src/components/Profile.tsx
    - src/components/SpotDetail.tsx
    - src/context/ProfileContext.tsx
    - src/translations/fr.json
    - src/translations/en.json
  deleted:
    - src/components/SessionCard.tsx
    - src/components/SessionForm.tsx
    - src/components/SessionList.tsx
    - src/context/SessionsContext.tsx
    - src/context/useSessions.ts
    - src/context/NotificationsContext.tsx
    - src/context/useNotifications.ts
decisions:
  - "Wording anon_profile.subtitle : fr « Découvre les spots, partage tes bons plans et retrouve la communauté. » / en « Discover spots, share your favorite places and join the community. »"
  - "Reset de spotsCount au logout dans Profile.tsx conservé tel quel avec un eslint-disable react-hooks/set-state-in-effect justifié (même pattern que ProfileContext T-05-01) plutôt qu'une refonte de l'effet"
metrics:
  duration: "~10 min"
  completed: 2026-10-10
  tasks: 3
  files: 13
requirements: [CLEAN-01, CLEAN-02]
---

# Phase 01 Plan 02 : Retrait des Sessions et des notifications push du front web — Summary

Front React purgé de la feature Sessions (onglet fiche spot, bloc « Sessions à venir », 5 fichiers) et de toute la logique de notifications push (NotificationsContext, bloc Notifications et toggle de session du Profil, lecture de `notif_session_enabled`), avec 31 clés i18n supprimées par langue et un build web sans aucun code Firebase.

## Tâches

| # | Tâche | Commit | Fichiers |
|---|-------|--------|----------|
| 1 | Retrait de la feature Sessions (SpotDetail, Profile, App) + suppression de 5 fichiers | e85968c | SpotDetail.tsx, Profile.tsx, App.tsx, Session*.tsx, SessionsContext.tsx, useSessions.ts |
| 2 | Retrait des notifications push (Profile, ProfileContext, App) + suppression de NotificationsContext/useNotifications | c8452be | Profile.tsx, ProfileContext.tsx, App.tsx, NotificationsContext.tsx, useNotifications.ts |
| 3 | Purge des 31 clés i18n fr/en + reformulation de `anon_profile.subtitle` + build complet | 56f9ac0 | fr.json, en.json |

## Vérification

- `npx tsc -b` : OK
- `npx eslint src` : OK
- `npm run build` : OK (le warning existant sur la taille des chunks `index`/`mapbox-gl` est sans rapport)
- Aucun fichier `dist/assets/*.js` ne contient `FirebaseMessaging` ni `@capacitor-firebase`
- Le grep CLEAN-01 (`useSessions|SessionsContext|SessionsProvider|SessionForm|SessionList|SessionCard|fetchSessionsForSpot|userUpcomingSessions|fetchUserSessions`) ne renvoie rien dans `src`
- Le grep CLEAN-02 volet JS (`useNotifications|NotificationsProvider|NotificationsContext|FirebaseMessaging|capacitor-firebase|notif_session|toggleNotifSession|push_tokens|checkPermission|permissionStatus`) ne renvoie rien dans `src`
- Script Python i18n : aucune clé session/notification, `set(fr) == set(en)` (158 clés chacun), le sous-titre ne contient pas « session », et `spot.tab_info`, `spot.tab_reviews`, `premium.btn` sont toujours présentes
- `onSpotSelect={handleSpotSelect}` (AdminDashboard) toujours présent dans App.tsx ; `AuthContext.tsx` n'a pas été modifié

## Écarts par rapport au plan

### Corrections automatiques

**1. [Règle 1 - Bug] Erreur lint `react-hooks/set-state-in-effect` exposée dans Profile.tsx**
- **Trouvé pendant :** Task 1
- **Problème :** l'effet sessions supprimé portait un `// eslint-disable-next-line react-hooks/exhaustive-deps`. Le plugin react-hooks (règles basées sur le React Compiler) ignore toute l'analyse d'un composant qui contient une suppression de règle react-hooks. En retirant cette directive, une erreur latente est apparue sur l'effet `spotsCount` existant (`if (!user) { setSpotsCount(0); return; }`). J'ai vérifié que le fichier d'origine passait bien le lint (`git show HEAD:… | eslint --stdin`).
- **Correction :** ajout d'un `// eslint-disable-next-line react-hooks/set-state-in-effect` précédé d'une justification en français (reset au logout, même pattern que ProfileContext). Le comportement est inchangé.
- **Fichier modifié :** src/components/Profile.tsx
- **Commit :** e85968c

### Environnement

- Le worktree n'avait pas de `node_modules`. J'ai créé un lien symbolique vers `node_modules` du checkout principal pour lancer tsc, eslint et vite. Rien n'a été installé, et le lien est ignoré par git (`.gitignore` : `node_modules`).
- La base du worktree (7bbefad) était en retard sur la base attendue : HEAD a été recalé sur 7258ec2 avec `git reset --hard`, comme le prévoit le contrôle de démarrage.

## Stubs connus

Aucun.

## Self-Check: PASSED

- FOUND: src/App.tsx, src/components/Profile.tsx, src/components/SpotDetail.tsx, src/context/ProfileContext.tsx, src/translations/fr.json, src/translations/en.json
- ABSENT (attendu) : les 7 fichiers supprimés
- FOUND commits : e85968c, c8452be, 56f9ac0

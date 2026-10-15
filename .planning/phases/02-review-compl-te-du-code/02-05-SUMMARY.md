---
phase: 02-review-compl-te-du-code
plan: 05
subsystem: profil / auth / admin
tags: [review, profile, auth, admin, i18n, a11y, design-tokens, supabase-requests, dead-code]
requires:
  - "02-01 : baseline M2/M7 et format du relevé"
  - "02-02 : contrat i18n (profile.beta/spots_added/logout, community_stats.riders_count, admin.photos, photo.alt/thumb_alt, modal.close)"
provides:
  - "Profile : compteurs de spots dérivés de useSpots(), une seule requête restante (profiles count) avec garde cancelled"
  - "Profile : Toast traduit sur échec avatar / nom, code mort de la branche connectée retiré, i18n complète, LanguageToggle local"
  - "AdminDashboard : Beachstart éditable, t non masqué, i18n / aria-label complets, tokens DS"
  - "review-log/zone-4-profil.md et review-log/zone-5-admin.md (consolidés par 02-08)"
affects: [02-08, 02-09]
tech-stack:
  added: []
  patterns:
    - "Compteur dérivé d'un context (useMemo sur useSpots().spots) au lieu d'une requête count relancée à chaque montage"
    - "Rejet de context awaité dans un handler : try/catch + Toast.show({ text: t('error.generic') })"
    - "Ligne de relevé `corrigé` : hash posé après le commit de la tâche, commité avec la tâche suivante / le SUMMARY"
key-files:
  created:
    - .planning/phases/02-review-compl-te-du-code/review-log/zone-4-profil.md
    - .planning/phases/02-review-compl-te-du-code/review-log/zone-5-admin.md
  modified:
    - src/components/Profile.tsx
    - src/components/AuthModal.tsx
    - src/components/WelcomeScreen.tsx
    - src/components/PremiumModal.tsx
    - src/components/AdminDashboard.tsx
decisions:
  - "Profile : anonTotalSpots = spots.filter(is_approved).length (spots statiques inclus) remplace count + 10 en dur ; l'aperçu anonyme attend !spotsLoading pour garder la même apparition après chargement"
  - "AuthModal : la recopie prénom -> nom affiché passe de useEffect au onChange du prénom (même condition displayNameTouched, un rendu de moins par frappe)"
  - "AdminDashboard : flash photo constaté corrigé sans changement (ouverture unique, setCurrentPhotoIndex(0) batché par React 19)"
  - "AdminDashboard : clés photo.previous / photo.next utilisées pour les flèches de galerie, à ajouter par 02-08 (listées dans le fragment)"
  - "Bouton Approuver (danger + !bg-emerald-500), bouton Se connecter anonyme, input du nom, boutons icône admin : reportés (migration non identique / D-08)"
metrics:
  duration: "~25 min"
  completed: 2026-10-15
  tasks: 2
  files: 7
---

# Phase 02 Plan 05 : review zones Profil / auth et Admin — Summary

Onglet Profil sans requêtes `spots count` (M2 : 2 → 1 requête par visite anonyme, M7 : 1 → 0 par visite connectée, compteurs dérivés de `useSpots()`), échecs avatar / nom signalés par Toast traduit, code mort et chaînes en dur retirés ; tableau de bord admin avec `Beachstart` éditable, `t` non masqué, i18n et `aria-label` complets, tokens DS byte-identiques ; 33 constats consignés dans deux fragments de relevé.

## Tâches

| # | Tâche | Commit | Fichiers |
|---|-------|--------|----------|
| 1 | Zone 4 Profil / auth : requêtes dérivées, code mort, Toasts, i18n, garde d'annulation, DS | 6d7791d | Profile.tsx, AuthModal.tsx, WelcomeScreen.tsx, PremiumModal.tsx, review-log/zone-4-profil.md |
| 2 | Zone 5 Admin : Beachstart, masquage de t, i18n / a11y, flash photo constaté, code mort, DS | 6889e71 | AdminDashboard.tsx, review-log/zone-5-admin.md (+ hash tâche 1 dans zone-4-profil.md) |

## Ce qui a changé

**Profile.tsx**
- Requêtes : suppression de `spots count user_id` et `spots count is_approved` (+ le `+ 10` en dur) ; `spotsCount` et `anonTotalSpots` dérivés par `useMemo` de `useSpots().spots` (même ensemble, même RLS). Seule la requête `profiles` count reste, dans un effet `[user]` avec garde `cancelled` (IN-04, volet Profile). Avant → après : M2 4 → 2 requêtes sur 2 visites, M7 2 → 0.
- Code mort : `'Guest'`, bouton « Sign In / Join » + import `LogIn`, `{user && …}` ×3 et `user?.` redondants de la branche connectée retirés.
- Toasts : `uploadAvatar` et `updateDisplayName` dans `try/catch` → `Toast.show({ text: t('error.generic'), duration: 'short' })`.
- i18n : spots / riders / (Beta) ×2 / Spots Added / Favorites / Log Out passés en `t()`.
- Sélecteur FR/EN : composant local non exporté `LanguageToggle`, classes identiques.
- `isAdmin` (`updock.app@gmail.com`) laissé intact (centralisé par 02-08).

**AuthModal.tsx** : effet de synchro prénom → nom affiché remplacé par la mise à jour dans le `onChange`. Constat `profiles.upsert` après `signUp` sans session reporté (touche la base et le trigger `handle_new_user`).

**WelcomeScreen.tsx** : `rounded-[32px]` → `rounded-4xl`, `bg-slate-900` → `bg-secondary`. **PremiumModal.tsx** : `aria-label={t('modal.close')}`.

**AdminDashboard.tsx** : liste de types avec `Beachstart` typée `StartType[]`, paramètre `tp` ; alias `allSpots` et commentaires d'hésitation supprimés ; badge `Pending`, titre `Photos (n)`, alts photo / miniature traduits ; `aria-label` sur fermeture (×3), édition, suppression, flèches de galerie ; `border-sky-500` des états sélectionnés → `border-primary`, `text-rose-500` → `text-accent`, plus les substitutions byte-identiques de la table de tokens.

## Vérifications

- `npx tsc -p tsconfig.app.json` : 0 erreur (après chaque tâche).
- `npx eslint` sur les 5 composants : 0 erreur, 0 warning.
- Greps automatisés des deux tâches du plan : verts (aucun `from('spots')`, exactement un `from('profiles')`, plus de `'Guest'` / `Sign In / Join` / `Log Out` / `Spots Added` / `(Beta)` / `+ 10`, `Toast.show` et `cancelled` présents, e-mail admin intact ; `Beachstart` présent, plus de `.map(t =>`, `allSpots`, `aria-label="Close"`, `>Pending<`, `Thumb ${`, `Photos ({`).
- Flash photo : `grep -n "setPreviewSpot(spot"` → une seule ouverture (l.122 après correctif), suivie de `setCurrentPhotoIndex(0)` dans le même handler.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - a11y manquante] aria-label sur les autres boutons icône de l'admin**
- **Trouvé pendant :** tâche 2
- **Problème :** les fermetures de l'édition et de l'aperçu et les flèches de la galerie (icônes seules) n'avaient pas d'`aria-label` (hors liste du plan).
- **Correctif :** `aria-label={t('modal.close')}` sur les deux fermetures ; `t('photo.previous')` / `t('photo.next')` sur les flèches, nouvelles clés listées dans `zone-5-admin.md` sous « Clés i18n à ajouter » (fr / en fournis) pour 02-08.
- **Fichiers :** src/components/AdminDashboard.tsx — **Commit :** 6889e71

**2. [Rule 1 - qualité] Tokens byte-identiques au-delà de ceux nommés par le plan**
- **Trouvé pendant :** tâches 1 et 2
- **Problème :** `bg-slate-900`, `bg-slate-50`, `text-slate-800`, `text-slate-500`, `bg-rose-500`, `bg-sky-500` (soulignement d'onglet actif), `text-sky-500` (icône interactive) restaient littéraux alors que la table commune de la vague 3 les mappe sur des tokens strictement équivalents.
- **Correctif :** substitution dans `AdminDashboard.tsx` et `WelcomeScreen.tsx` (`bg-secondary`), en respectant la règle « primary uniquement pour un rôle d'accent » (couleurs de type Dockstart non touchées).
- **Commits :** 6d7791d, 6889e71

**3. [Rule 1 - perf] Effet de synchronisation dans AuthModal**
- **Trouvé pendant :** tâche 1 (relecture AuthModal)
- **Problème :** `useEffect([firstName])` recopiait le prénom dans `displayName` : rendu supplémentaire à chaque frappe.
- **Correctif :** recopie faite dans le `onChange` du prénom, même condition `!displayNameTouched.current` ; comportement identique.
- **Commit :** 6d7791d

## Known Stubs

Aucun. Les clés `photo.previous` / `photo.next` n'existent pas encore dans `fr.json` / `en.json` (fichiers interdits à ce plan) : jusqu'à leur ajout par 02-08, `t()` renvoie la clé comme `aria-label` des flèches de galerie (aucun texte visible concerné).

## Threat Flags

Aucune nouvelle surface. T-02-15 : `isAdmin` et la RLS inchangés (grep `updock.app@gmail.com` présent). T-02-17 : échecs avatar / nom désormais visibles par Toast, `console.error` + rethrow conservés côté contexte.

## Self-Check: PASSED

- FOUND: src/components/Profile.tsx, AuthModal.tsx, WelcomeScreen.tsx, PremiumModal.tsx, AdminDashboard.tsx
- FOUND: review-log/zone-4-profil.md, review-log/zone-5-admin.md
- FOUND: commits 6d7791d, 6889e71

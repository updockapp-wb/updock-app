---
phase: 02-review-compl-te-du-code
reviewed: 2026-10-15T20:28:33Z
depth: standard
diff_base: 3dbc9a5
files_reviewed: 37
files_reviewed_list:
  - android/app/build.gradle
  - android/build.gradle
  - email-campaigns/generate.mjs
  - eslint.config.js
  - knip.json
  - package.json
  - src/App.tsx
  - src/components/AddSpotForm.tsx
  - src/components/AddSpotInfoModal.tsx
  - src/components/AdminDashboard.tsx
  - src/components/AuthModal.tsx
  - src/components/CommunityStatsScreen.tsx
  - src/components/ErrorBoundary.tsx
  - src/components/FiltersModal.tsx
  - src/components/Map.tsx
  - src/components/NavBar.tsx
  - src/components/NearbySpotsList.tsx
  - src/components/PremiumModal.tsx
  - src/components/Profile.tsx
  - src/components/ReviewForm.tsx
  - src/components/ReviewList.tsx
  - src/components/SearchModal.tsx
  - src/components/SpotDetail.tsx
  - src/components/WelcomeScreen.tsx
  - src/config/admin.ts
  - src/context/AuthContext.tsx
  - src/context/FavoritesContext.tsx
  - src/context/LanguageContext.tsx
  - src/context/ProfileContext.tsx
  - src/context/SpotsContext.tsx
  - src/data/spots.ts
  - src/translations/en.json
  - src/translations/fr.json
  - src/ui/Header.tsx
  - src/ui/Input.tsx
  - src/ui/Modal.tsx
  - src/utils/countryFromCoords.ts
findings:
  critical: 0
  warning: 3
  info: 5
  total: 8
status: issues_found
---

# Phase 02 : rapport de code review

**Relu le :** 2026-10-15T20:28:33Z
**Profondeur :** standard (diff `3dbc9a5..HEAD`, fichiers relus en entier quand le diff touchait la logique)
**Fichiers relus :** 37
**Statut :** issues_found

## Synthèse

La relecture porte sur les changements de la phase 02 : mémoïsation des Providers, dédup GPS, dérivation des compteurs depuis `useSpots()`, chargement à la demande de country-coder, rendu unique de `SpotDetail`, i18n, tokens DS et nettoyage de l'outillage. `npx tsc -b` et `npx eslint src` passent tous les deux (relancés pendant la review). Les constats marqués `reporté` dans `02-REVIEW-LOG.md` ne sont pas repris ici.

Je n'ai trouvé aucun bloquant. Il reste trois problèmes de correction :

- **Régression introduite par 6d7791d.** `spotsCount` vient maintenant de `SpotsContext`, qui ne charge les spots qu'une fois, au montage, avec la session de ce moment-là. Après une connexion en cours de session, les spots en attente de l'utilisateur ne sont pas comptés.
- **IN-04 n'est réglé qu'à moitié.** Le fetch de `FavoritesContext` n'a pas de garde d'annulation. Une réponse tardive peut réécrire dans le state et dans le `localStorage` les favoris du compte précédent, ce qui annule le correctif D-03 (purge du cache au logout).
- **Les spots non publiés restent après le logout.** Ils restent dans `spots` et dans `updock_spots_cache` : c'est la même fuite sur appareil partagé que celle corrigée pour les favoris (D-03), mais côté spots, et elle n'est pas consignée.

## Constats structurels (fallow)

Aucun constat structurel n'a été fourni pour cette review.

## Constats narratifs (relecteur IA)

### Warnings

#### WR-01 : `spotsCount` du profil sous-compte après une connexion en cours de session (régression 6d7791d)

**Fichiers :** `src/components/Profile.tsx:39-42`, `src/context/SpotsContext.tsx:175-177`

**Problème :** avant la phase, le compteur « Spots ajoutés » venait d'une requête `HEAD spots count user_id=eq.<moi>` envoyée avec la session courante. Elle comptait donc aussi les spots en attente de validation, visibles par leur auteur. Il vient désormais de `useSpots().spots`. Or `fetchSpots()` ne tourne qu'une fois, dans `useEffect(() => { fetchSpots(); }, [])`, et ne dépend pas de l'utilisateur. Prenons l'app lancée en anonyme (ou après un logout), puis une connexion via `AuthModal`. `spots` ne contient alors que ce que le rôle `anon` voit, c'est-à-dire les spots approuvés. Les spots en attente de l'utilisateur ne sont pas comptés tant que l'app n'est pas relancée. Les spots créés pendant la session sont bien comptés, car `addSpot` les ajoute localement. Le relevé (ligne M7) part du principe que c'est « la même RLS que les anciens `count` ». C'est vrai à froid, faux après un changement de session.

Le défaut existait déjà dans `AdminDashboard` : la liste « En attente » reste vide si l'admin se connecte sans relancer l'app. La phase a branché une surface de plus sur cette liste non liée à la session.

**Correctif :** rendre `SpotsProvider` sensible à la session. Il est déjà sous `AuthProvider` (`App.tsx:323-324`) :

```tsx
// SpotsContext.tsx
const { user } = useAuth();
const userId = user?.id ?? null;
useEffect(() => {
    fetchSpots();
}, [userId]); // refetch au login / logout / changement de compte
```

`stableUser` garde la même référence entre `getSession()` et `INITIAL_SESSION`, donc il n'y aura pas de double fetch au lancement. Si un refetch est jugé trop coûteux, il faut au moins revenir au `count` filtré par `user_id` pour `spotsCount`.

#### WR-02 : IN-04 n'est pas corrigé dans `FavoritesContext`, et une réponse tardive annule la purge D-03

**Fichier :** `src/context/FavoritesContext.tsx:39-71`

**Problème :** IN-04 (fetch sans annulation dans les effets `[user]`) a été corrigé dans `Profile.tsx` et `ProfileContext.tsx`, mais pas ici. `fetchFavorites` n'a ni drapeau `cancelled` ni cleanup. Deux scénarios posent problème :

- **Logout pendant le fetch.** La branche `!user` vide le cache (`removeItem`) et le state. Puis la réponse de A arrive et exécute `setFavorites(favIds)` et `localStorage.setItem('updock_favorites_cache', …)`. Les favoris de A sont de nouveau en mémoire et sur disque pour l'utilisateur suivant. C'est précisément ce que T-02-21 voulait empêcher.
- **Changement de compte rapide (A → B).** Si la réponse de A arrive après celle de B, B voit les favoris de A.

**Correctif :**

```tsx
useEffect(() => {
    if (!user) { localStorage.removeItem('updock_favorites_cache'); setFavorites([]); return; }
    let cancelled = false;
    const fetchFavorites = async () => {
        const { data, error } = await supabase.from('favorites').select('spot_id');
        if (cancelled) return;
        // … inchangé
    };
    fetchFavorites();
    return () => { cancelled = true; };
}, [user]);
```

#### WR-03 : les spots non publiés restent visibles et en cache après le logout (même classe que D-03, non consignée)

**Fichiers :** `src/context/SpotsContext.tsx:71-81,205-207`, `src/components/Map.tsx:142-154`

**Problème :** `fetchSpots` écrit dans `updock_spots_cache` tout ce que la session courante peut lire. Pour le compte admin, cela inclut les spots en attente des autres utilisateurs : c'est la source de l'onglet « En attente » d'`AdminDashboard` (`spots.filter(s => s.is_approved === false)`). Au logout, rien ne vide ni `spots` ni le cache, et la carte affiche tous les `spots` sans filtre sur `is_approved` (en orange pour les spots en attente). Sur un appareil partagé, l'utilisateur anonyme suivant voit donc les spots non publiés, même après un redémarrage hors ligne, puisque le cache est relu à l'initialisation. La phase a corrigé exactement ce scénario pour les favoris (D-03, T-02-21), mais pas pour les spots, et le relevé n'en parle pas.

**Correctif :** à traiter avec WR-01. Refetcher au changement de `user?.id`. Au logout, filtrer immédiatement `spots` sur `is_approved` et réécrire le cache avec cette liste filtrée :

```tsx
useEffect(() => {
    if (!userId) {
        setSpots(prev => {
            const pub = prev.filter(s => s.is_approved);
            localStorage.setItem('updock_spots_cache', JSON.stringify(pub));
            return pub;
        });
    }
    fetchSpots();
}, [userId]);
```

### Info

#### IN-01 : `String.replace` interprète les motifs `$` saisis par l'utilisateur dans le message « aucun résultat »

**Fichier :** `src/components/SearchModal.tsx:73`

**Problème :** dans `t('search.no_results').replace('{query}', query)`, la requête utilisateur sert de chaîne de remplacement. Les motifs `$&`, `` $` `` et `$'` y sont donc interprétés. C'est vérifié : la saisie `$'` affiche « Aucun spot trouvé pour «  » » ». Il n'y a pas d'injection (React échappe le texte), mais le message affiché est faux. Les autres `.replace('{count}'|'{index}', String(n))` ne sont pas concernés, car leur remplacement est numérique.

**Correctif :** `t('search.no_results').replace('{query}', () => query)`, ou `split('{query}').join(query)`.

#### IN-02 : il reste des libellés en dur alors que l'i18n est annoncée complète

**Fichiers :** `src/components/SpotDetail.tsx:744`, `src/components/Profile.tsx:145`

**Problème :**

- **`SpotDetail.tsx:744`.** L'alt de la lightbox vaut toujours `` `${spot.name} - Photo ${currentPhotoIndex + 1}` ``, alors que le même texte a été migré vers `t('photo.alt')` dans `AdminDashboard.tsx:373`.
- **`Profile.tsx:145`.** `alt="Avatar"` est en dur.

Ces deux libellés ne figurent pas dans le relevé.

**Correctif :** `` alt={`${spot.name} - ${t('photo.alt').replace('{index}', String(currentPhotoIndex + 1))}`} `` ; pour l'avatar, une clé dédiée ou `alt=""` (image décorative à côté du nom).

#### IN-03 : `stableUser` garde un objet `User` périmé lors d'un `USER_UPDATED` qui ne change ni l'id ni l'e-mail

**Fichier :** `src/context/AuthContext.tsx:19-21`

**Problème :** la référence précédente est conservée dès que `id` et `email` sont identiques. Un `updateUser({ data })` change `user_metadata`, et une confirmation d'e-mail change `email_confirmed_at`. Dans ces cas, le contexte continue d'exposer l'ancien objet, et les nouveaux champs ne sont jamais vus. L'app ne lit aujourd'hui que `id` et `email`, donc il n'y a pas de bug visible, mais c'est un piège pour la prochaine lecture de `user_metadata`.

**Correctif :** ajouter `prev.updated_at === next.updated_at` à la comparaison. Le champ est identique entre `getSession()` et `INITIAL_SESSION` (même JSON stocké), donc la dédup M6 reste valable, et il change à chaque mise à jour du compte.

#### IN-04 : effet de bord (`URL.createObjectURL`) dans un `useMemo`

**Fichier :** `src/components/SpotDetail.tsx:65-70`

**Problème :** React ne garantit pas qu'un `useMemo` est calculé une seule fois. En dev, StrictMode appelle la fonction deux fois : les URL blob du premier appel sont jetées sans être révoquées, ce qui fait une fuite en développement. La révocation par l'effet ne vaut que pour le tableau retenu.

**Correctif :** créer les URL au moment de la sélection du fichier et les garder dans le state à côté du `File`, sur le modèle d'`AddSpotForm` (`previewsRef` plus révocation explicite). Autre option : un `useState` alimenté dans un `useEffect([newPhotoFiles])`, qui crée et révoque dans le même effet.

#### IN-05 : les totaux de l'écran Stats sont plafonnés par la limite de lignes PostgREST

**Fichiers :** `src/components/CommunityStatsScreen.tsx:48,73`, `src/components/Profile.tsx:43`

**Problème :** avant, `count: 'exact', head: true` donnait un total exact. Maintenant, `totalSpots` et `anonTotalSpots` comptent `spots`, chargé par un `select('*')` sans pagination. Ce chargement est plafonné par `max-rows`, 1000 par défaut sur Supabase. Il n'y a aucun effet aujourd'hui (106 spots), mais au-delà de ce seuil, le total serait faux sans que personne ne le voie.

**Correctif :** le noter comme limite connue. Si le volume grandit, revenir à un `count` exact pour le total et garder la dérivation pour la répartition par pays.

---

_Relu le : 2026-10-15T20:28:33Z_
_Relecteur : Claude (gsd-code-reviewer)_
_Profondeur : standard_

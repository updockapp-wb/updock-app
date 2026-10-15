---
phase: 02-review-compl-te-du-code
plan: 07
subsystem: contexts / données / App
tags: [react-context, useMemo, useCallback, geolocation, favorites, auth, i18n, design-system, review-log]
requires:
  - "02-01 : baseline C1-C3 et M6 (double objet user au lancement connecté)"
  - "02-02 : contrat i18n (nav.add_spot, modal.close)"
provides:
  - "Dédup GPS 10 m (MIN_MOVE_KM) : un fix immobile ne crée plus de userLocation ni de re-rendu"
  - "Les 5 Providers exposent une value mémoïsée et des fonctions stables ; t stable par langue"
  - "user stable pour un même compte (id + email) : effets [user] de Favorites et Profile non relancés"
  - "review-log/zone-6-contexts.md : 38 constats (23 corrigés, 11 reportés, 4 relus sans constat)"
affects: [02-08, 02-09]
tech-stack:
  added: []
  patterns:
    - "Fix GPS dédupliqué par setUserLocation fonctionnel (même référence si < 10 m de la dernière position retenue)"
    - "Référence user conservée par AuthContext quand id et email sont identiques ; session toujours mise à jour"
key-files:
  created:
    - .planning/phases/02-review-compl-te-du-code/review-log/zone-6-contexts.md
  modified:
    - src/context/SpotsContext.tsx
    - src/context/FavoritesContext.tsx
    - src/context/ProfileContext.tsx
    - src/context/AuthContext.tsx
    - src/context/LanguageContext.tsx
    - src/App.tsx
    - src/components/NavBar.tsx
    - src/components/ErrorBoundary.tsx
    - src/ui/Header.tsx
    - src/ui/Modal.tsx
decisions:
  - "M6 établi par 02-01 (deux objets user distincts) : stabilisation de user appliquée dans AuthContext, comparaison sur id + email (seuls champs lus par l'app)"
  - "parseSpotType reprend à l'identique la sémantique de fetchSpots ; pour addSpot, la ligne relue est toujours un tableau JSON, résultat identique"
  - "Commentaire du seuil GPS corrigé : formatDistance affiche des mètres sous 1 km, l'écart affiché reste donc de 10 m au plus (pas « invisible »)"
  - "Tokens byte-identiques appliqués à tout App.tsx (background, text, muted, accent), pas seulement aux sky-500 listés"
  - "Cache des images (offline.ts) écrit mais jamais relu, cache des favoris jamais visible : reportés en décision produit"
metrics:
  duration: "~30 min"
  completed: 2026-10-15
  tasks: 3
  files: 11
---

# Phase 02 Plan 07 : zone 6, contexts, données et App — Summary

Les fix GPS immobiles ne re-rendent plus l'app (seuil de 10 m dans `SpotsContext`). Les 5 Providers exposent des `value` mémoïsées et des fonctions stables. Au lancement connecté, `user` n'est plus recréé pour le même compte, ce qui supprime les requêtes `favorites` et `profiles` en double. Côté bugs : cache des favoris vidé au logout (D-03), garde `cancelled` dans `ProfileContext` (IN-04), types des favoris séparés par « • ». Côté i18n, « Add Spot » et les `aria-label` « Close » des maîtres sont traduits.

## Ce qui a été fait

**Task 1 (571cb3e, ebdf5a8 ; relevé ddff247) : SpotsContext et FavoritesContext.**
- `MIN_MOVE_KM = 0.01` : `setUserLocation(prev => prev && getDistance(prev…) < MIN_MOVE_KM ? prev : [lat, lng])`. Avec la même référence et `setLocationStatus('granted')` déjà à cette valeur, React n'a plus rien à rendre.
- `addSpot`, `approveSpot`, `deleteSpot` et `updateSpot` passent en `useCallback(…, [])`, et la `value` en `useMemo` avec un commentaire qui justifie le choix.
- Le parsing du type est regroupé dans `parseSpotType`, qui ne contient plus qu'un seul `JSON.parse(raw`. La signature de `addSpot` est alignée sur `Omit<Spot, 'id' | 'user_id'>`, et le commentaire « step 1384 » est supprimé.
- D-04 : `fetchSpots`, `updock_spots_cache` et l'initialiseur de `spots` ne changent pas, à l'exception de l'appel à `parseSpotType`.
- Favorites :
  - `localStorage.removeItem('updock_favorites_cache')` est appelé au logout (T-02-21).
  - La lecture passe par `spotsRef.current.find`.
  - `toggleFavorite` et `isFavorite` sont en `useCallback`, et la `value` est mémoïsée. Le revert optimiste et le rethrow sont conservés.
  - En plus, `JSON.parse` du cache est protégé (ebdf5a8).

**Task 2 (6d4b308 ; relevé ef6c8c0) : ProfileContext, AuthContext, LanguageContext.**
- Profile :
  - Garde `cancelled` dans l'effet `[user]` (IN-04, T-02-23).
  - `isLoading` est remis à `false` au logout, puisqu'un fetch annulé ne le fait plus.
  - Fonctions en `useCallback([user])` et `value` mémoïsée.
- Auth :
  - `stableUser(prev, next)` est appliqué aux deux `setUser` : on garde la même référence si `id` et `email` sont identiques (T-02-22).
  - `signOut` est en `useCallback` et la `value` est mémoïsée.
  - Effet sur M6, établi à la lecture du code : on passe de 3 à 5 requêtes à 3.
- Language :
  - `t` est en `useCallback([language])` et garde le repli `|| key`. La `value` est mémoïsée.
  - Une langue stockée inconnue retombe sur `fr`. Avant, elle aurait fait planter `t()`.

**Task 3 (27bf94b ; relevé 3691a82) : App, NavBar, ErrorBoundary, Header, Modal.**
- App :
  - Alias `useLayoutEffect` supprimé et `spot.type.join(' • ')` ajouté.
  - Toutes les classes `sky-500` sont remplacées par `primary`, et les tokens `background`, `text`, `muted` et `accent` sont appliqués là où ils sont byte-identiques.
  - Le bouton de version sans action devient un `<p>`.
  - La carte favori garde son rendu custom, avec un commentaire d'exception (Piège 7).
- NavBar : `t('nav.add_spot')`, et `memo(NavBar)` est conservé.
- ErrorBoundary : `fallback` devient obligatoire et la branche générique, non traduite et inatteignable, est supprimée.
- Header et Modal : `aria-label={t('modal.close')}`, sans autre modification.
- Relecture de `lib`, `utils` et `data` : les constats sont dans le relevé.

## Vérification

- `npx tsc -p tsconfig.app.json` est vert, de même que `npx eslint` sur les 10 fichiers et `npm run lint` sur tout le dépôt.
- Les greps automatisés des 3 tâches sont verts (VERIFY-OK).
- Aucun `Toast` ni `t(` n'apparaît dans `src/context/` en dehors des commentaires.
- Aucun Profiler n'a été utilisé dans ce plan, comme prévu : la mesure « après » (C1-C3, M6) revient à 02-08.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Le cache des favoris, s'il était corrompu, faisait planter l'app au démarrage**
- **Trouvé pendant :** Task 1
- **Problème :** l'initialiseur de `FavoritesProvider` appelait `JSON.parse(cached)` sans `try/catch`. Une exception à cet endroit fait tomber le Provider racine, donc toute l'app.
- **Correctif :** j'ai appliqué la même garde que pour le cache des spots : log, puis `[]`.
- **Fichiers :** src/context/FavoritesContext.tsx. **Commit :** ebdf5a8

**2. [Rule 1 - Bug] `isLoading` restait bloqué à `true` après la garde `cancelled`**
- **Trouvé pendant :** Task 2
- **Problème :** si le logout annule un fetch en cours, plus rien ne remet `isLoading` à `false`.
- **Correctif :** `setIsLoading(false)` est ajouté dans la branche `!user`. La prop n'a aucun consommateur aujourd'hui ; le constat de code mort est reporté, car le type public est figé.
- **Commit :** 6d4b308

**3. [Rule 1 - Bug] Une langue stockée inconnue faisait planter `t()`**
- **Trouvé pendant :** Task 2
- **Problème :** `(saved as Language) || 'fr'` acceptait n'importe quelle chaîne. Dans ce cas, `dictionaries[language]` valait `undefined`.
- **Correctif :** seules `fr` et `en` sont acceptées, sinon on utilise `fr`. Le défaut ne change pas.
- **Commit :** 6d4b308

**4. [Précision] Commentaire du seuil GPS**
- Le plan proposait « invisible à l'affichage (formatDistance arrondit à 0,1 km) ». C'est inexact : sous 1 km, `formatDistance` affiche des mètres.
- Le commentaire dit maintenant que l'écart affiché reste de 10 m au plus, sous la précision d'un fix GPS. La valeur du seuil ne change pas.

**5. [Portée DS] Tokens byte-identiques au-delà des `sky-500` listés dans App.tsx**
- `bg-slate-50` devient `bg-background`, `text-slate-800` devient `text-text`, `text-slate-500` devient `text-muted`, et `rose-500` devient `accent`.
- J'ai appliqué la table commune de la vague 3 (02-03 § interfaces), dont le rendu est identique. Les onglets desktop de NavBar sont volontairement laissés en littéral (reporté, D-09).

## Known Stubs

Aucun.

## Threat Flags

Aucun nouveau. T-02-21, T-02-22 et T-02-23 sont mitigés comme prévu. T-02-24 est accepté : un vrai déplacement de plus de 10 m met toujours la position à jour.

## Self-Check: PASSED

- FOUND : review-log/zone-6-contexts.md et les 10 fichiers source modifiés
- FOUND commits : 571cb3e, ebdf5a8, ddff247, 6d4b308, ef6c8c0, 27bf94b, 3691a82

# Phase 2 : Review complète du code — Carte des patterns

**Établie le :** 2026-10-15
**Fichiers analysés :** 34 (nouveaux ou modifiés, toutes zones confondues)
**Analogues trouvés :** 33 / 34. Seul `knip.json` n'a pas d'analogue : c'est le premier fichier de config knip du dépôt.

> Phase de review : la plupart des fichiers sont **modifiés**, pas créés. L'« analogue » est donc souvent un **autre endroit du même dépôt qui applique déjà le bon pattern**. Exemples : la révocation `createObjectURL` d'`AddSpotForm` pour corriger `SpotDetail`, la garde `cancelled` de `SpotsContext` pour `Profile`/`ProfileContext`, `useCallback` stables d'`App.tsx` pour la mémoïsation des Providers. Les numéros de ligne datent du 2026-10-15 (HEAD `1bf1e7f`).

## Classification des fichiers

| Fichier nouveau / modifié | Rôle | Flux de données | Analogue le plus proche | Qualité |
|---------------------------|------|-----------------|-------------------------|---------|
| `src/utils/countryFromCoords.ts` (réécrit) | utility | transform + chargement dynamique | `App.tsx:11,30` (`lazy(() => import(...))`), `Profile.tsx:10` ; forme actuelle du fichier | rôle identique |
| `src/components/CommunityStatsScreen.tsx` | component (écran) | request-response → dérivé du contexte | lui-même (structure conservée) + `NearbySpotsList.tsx:13` (consomme `useSpots`) | exact |
| `src/context/SpotsContext.tsx` | provider | event-driven (GPS) + CRUD | `App.tsx:90-103` (`useCallback` stables), `SpotsContext.tsx:69-72,135-146` (déjà `useCallback`/`useMemo`) | exact |
| `src/context/FavoritesContext.tsx` | provider | CRUD optimiste | `SpotsContext` (après mémoïsation) ; `spotsRef` déjà en place (l.25-28) | exact |
| `src/context/ProfileContext.tsx` | provider | CRUD | garde `cancelled` de `SpotsContext.tsx:76-131` | exact |
| `src/context/AuthContext.tsx`, `LanguageContext.tsx` | provider | pub-sub / config | même pattern de `value` mémoïsée | exact |
| `src/context/use*.ts` | hook | — | `src/context/useSpots.ts` (inchangés : à ne pas toucher) | exact |
| `src/components/Profile.tsx` | component | request-response | Toast `Profile.tsx:332`, `cancelled` `SpotsContext.tsx:77-131`, `useSpots` | exact |
| `src/components/SpotDetail.tsx` | component | CRUD + file-I/O (aperçus) | révocation `AddSpotForm.tsx:40-75` | exact |
| `src/components/ReviewForm.tsx` | component | CRUD | `AuthModal.tsx:34-39,77-80` (`setError(t(...))`), `useProfile()` | exact |
| `src/components/ReviewList.tsx` | component | rendu | `CommunityStatsScreen.tsx:87-88` (locale explicite) | exact |
| `src/components/AddSpotForm.tsx` | component (form) | CRUD + file-I/O | `FiltersModal.tsx:31` (`<Header surface="light" onClose>`) | exact |
| `src/components/AddSpotInfoModal.tsx` | component (modal) | rendu | i18n `t()` de n'importe quel composant ; `rounded-4xl` de `Card.tsx:24` | rôle identique |
| `src/components/AdminDashboard.tsx` | component | CRUD | Toast `AdminDashboard.tsx:52,163,465` ; liste de types `AddSpotForm.tsx:207` | exact |
| `src/components/Map.tsx` | component | event-driven | lui-même (code mort, DS) ; D-04 interdit le reste | exact |
| `src/components/FiltersModal.tsx` | component | rendu | tokens `index.css:13-21` | exact |
| `src/components/SearchModal.tsx` | component | transform | i18n | exact |
| `src/components/NearbySpotsList.tsx` | component | rendu | `src/ui/Card.tsx:24` (variante `glass` verbatim) | exact |
| `src/components/WelcomeScreen.tsx` | component | rendu | `rounded-4xl` (`index.css:21`) | exact |
| `src/components/NavBar.tsx` | component | rendu | i18n `t('nav.*')` du même fichier | exact |
| `src/components/ErrorBoundary.tsx` | component (classe) | rendu | prop `fallback` déjà traduite par l'appelant (`App.tsx:164-174`) | exact |
| `src/App.tsx` | component racine | rendu | `SearchModal.tsx:87` (`spot.type.join(' • ')`) ; tokens | exact |
| `src/ui/Header.tsx` (aria-label) | component maître | rendu | i18n via `useLanguage` | rôle identique |
| `src/data/spots.ts` (constante `START_TYPES`, option) | model / config | — | `StartType` l.1 du même fichier | exact |
| `src/config/*` ou constante `ADMIN_EMAIL` (option) | config | — | `src/config/mapbox.ts:1-4` (objet de config exporté) | rôle identique |
| `src/translations/fr.json`, `en.json` | config (i18n) | — | clés existantes par namespace (`community_stats.*` l.140-145) | exact |
| `eslint.config.js` | config | — | lui-même, l.9 `globalIgnores(['dist'])` | exact |
| `knip.json` (nouveau) | config | — | **aucun** (voir « Aucun analogue ») | — |
| `package.json` / `package-lock.json` | config | — | — (ajout de country-coder, retrait de `depcheck`, option `geojson`) | — |
| `email-campaigns/generate.mjs` | script | batch | suppression d'une ligne (l.247) | — |
| `android/app/build.gradle`, `android/build.gradle` | config native | — | `01-REVIEW.md` IN-01 | — |
| `.planning/phases/02-…/02-REVIEW-LOG.md` (nouveau) | doc (relevé) | — | `01-REVIEW.md` (frontmatter + constats par ID) | rôle identique |
| `.planning/phases/02-…/02-QA-CHECKLIST.md` (nouveau) | doc (recette) | — | `01-QA-CHECKLIST.md` | exact |
| `.planning/todos/country-list-incomplete-other-emoji.md` → `todos/completed/` | doc | — | déplacement | — |

---

## Affectation des patterns

### `src/utils/countryFromCoords.ts` (utility, chargement dynamique)

**Analogue import dynamique :** `src/App.tsx` lignes 9-11 et 29-30, `src/components/Profile.tsx` lignes 9-10. Le dépôt n'utilise aujourd'hui `import()` que pour des **composants** via `React.lazy`. Pour un module de données, c'est un `import()` brut dans une fonction `async`, avec le même commentaire de justification au-dessus :
```tsx
// App.tsx:9-11
// Code-split the large, conditionally-visible surfaces (D-06/D-07/D-08) so their
// chunks stay off the initial parse path. Mapbox GL alone is ~54.5% of gzip JS.
const Map = lazy(() => import('./components/Map'));
// App.tsx:29-30
// Gated lazy mount: the ~490-line admin chunk is never fetched for non-admins (D-08, T-05-06).
const AdminDashboard = lazy(() => import('./components/AdminDashboard'));
```

**À garder tel quel** (lignes 40-46). Ne l'appeler qu'avec un code renvoyé par country-coder, jamais `'XX'` :
```ts
export function countryCodeToFlag(code: string): string {
    return code
        .toUpperCase()
        .split('')
        .map((c) => String.fromCodePoint(0x1f1e6 + c.charCodeAt(0) - 65))
        .join('');
}
```

**À supprimer :** `COUNTRY_BOUNDS` (l.1-24) et `getCountryFromCoords` (l.26-38), y compris le repli `{ code: 'XX', name: 'Other' }` (l.37).

**Forme cible** (RESEARCH § Pattern 1, pas encore dans le code) : `loadCountryLookup()` en `async` avec `await import('@rapideditor/country-coder')`, puis `codeAt(lat, lng)` qui appelle `cc.iso1A2Code([lng, lat])`. **Attention à l'inversion lat/lng** : `Spot.position` vaut `[lat, lng]`, voir `data/spots.ts:7` (`position: [number, number]`) et `SpotsContext.tsx:187` (`position: [s.lat, s.lng]`). Ajouter aussi `countryName(code, language, fallbackEn)` avec `Intl.DisplayNames` dans un `try/catch`.

**Contrainte :** aucun `import` statique de `@rapideditor/country-coder` dans ce fichier ni ailleurs. Un `import type` reste permis. Le fichier est importé statiquement par `CommunityStatsScreen`, lui-même importé statiquement par `Profile.tsx:11`, donc par le bundle initial.

---

### `src/components/CommunityStatsScreen.tsx` (component, dérivé du contexte + 1 requête)

**Analogue :** le fichier lui-même, en gardant la structure. Il faut conserver :

**Imports** (l.1-7). On remplace `staticSpots`, `getCountryFromCoords` et les 3 requêtes par `useSpots` et le loader :
```tsx
import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useLanguage } from '../context/useLanguage';
import { supabase } from '../lib/supabase';
import { spots as staticSpots } from '../data/spots';
import { getCountryFromCoords, countryCodeToFlag } from '../utils/countryFromCoords';
import Card from '../ui/Card';
```
Pour consommer les spots, suivre `NearbySpotsList.tsx:3,13` :
```tsx
import { useSpots } from '../context/useSpots';
const { spots, nearbySpots, userLocation, locationStatus, retryLocation } = useSpots();
```
Le filtre « approuvés » existe déjà sous cette forme : `spots.filter(s => s.is_approved)` (`NearbySpotsList.tsx:31`, `SpotsContext.tsx:139`).

**Effet de chargement à l'ouverture** (l.27-33). Garder le reset du spinner et son `eslint-disable` commenté :
```tsx
useEffect(() => {
    if (!isOpen) return;

    // Remise en état de chargement à chaque ouverture avant le fetch (comportement voulu).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
```
Ajouter une garde `cancelled` (voir les patterns partagés). La seule requête restante est le comptage `profiles` (l.45-49) :
```tsx
const { count: usersCount } = await supabase
    .from('profiles')
    .select('id', { count: 'exact', head: true });
setTotalUsers(usersCount ?? 0);
```

**Formatage selon la locale de l'app** (l.87-88). C'est aussi le modèle pour `ReviewList` :
```tsx
const fmt = (n: number) =>
    new Intl.NumberFormat(language === 'fr' ? 'fr-FR' : 'en-US').format(n);
```

**Rendu d'une ligne pays** (l.134-146). Le drapeau devient conditionnel. Le seau « inconnu » s'affiche sans drapeau, en dernier, avec le libellé `t('community_stats.unknown_country')` :
```tsx
{countryCounts.map(({ code, name, count }) => (
    <div key={code} className="flex items-center justify-between p-4 border-b border-slate-50 last:border-b-0">
        <span className="text-sm font-medium text-slate-700">
            {countryCodeToFlag(code)} {name}
        </span>
        <span className="text-sm font-bold text-muted">
            {fmt(count)} {t('community_stats.spots_count')}
        </span>
    </div>
))}
```
Le type `CountryCount` (l.14-18) devient `{ code: string | null; count: number }` dans l'état. Le nom est dérivé au rendu par `useMemo([counts, language])`. Il n'existe pas encore de `useMemo` dans ce fichier ; l'analogue est `SearchModal.tsx:19` (`const filteredSpots = useMemo(() => {...})`).

**DS :** l'en-tête custom avec flèche retour (l.93-101) n'est pas couvert par `Header` (aucune forme « retour »). Le consigner « reporté » dans le relevé, sans le migrer.

---

### `src/context/SpotsContext.tsx` (provider, event-driven GPS + CRUD)

**Analogue `useCallback` sans dépendances**, dans le même fichier (l.68-72) :
```tsx
// Relance une tentative de localisation (bouton « Activer la position »).
const retryLocation = useCallback(() => {
    setLocationStatus('pending');
    setLocationAttempt((n) => n + 1);
}, []);
```
**Analogue `useMemo`**, même fichier (l.135-146) : `const nearbySpots = useMemo(() => {...}, [spots, userLocation]);`. Les imports sont déjà là (l.1) : `import { useState, useEffect, useCallback, type ReactNode, useMemo } from 'react';`.

**Justification déjà rédigée dans le dépôt** (`App.tsx:90-92`) : reprendre ce style de commentaire en tête de la `value` mémoïsée.
```tsx
// NavBar props must stay referentially stable so that memo(NavBar) can skip re-renders
// triggered by non-nav state changes (selectedSpot, isAuthModalOpen…) — PERF-01.
// React state setters are themselves stable, so these callbacks never change identity.
```

**Point de dédup GPS** (l.108-110). Passer à la forme fonctionnelle avec `getDistance`, déjà importé l.4 (`utils/distance.ts:4`, résultat en km) :
```tsx
clearTimeout(timeoutId);
setUserLocation([pos.coords.latitude, pos.coords.longitude]);
setLocationStatus('granted');
```

**`value` à mémoïser** (l.355-367). Envelopper `addSpot`/`approveSpot`/`deleteSpot`/`updateSpot` (l.209, 289, 303, 332) dans `useCallback(…, [])` : ils n'utilisent que `setSpots` et `supabase`.
```tsx
<SpotsContext.Provider value={{
    spots, nearbySpots, userLocation, locationStatus, retryLocation,
    loading, addSpot, approveSpot, deleteSpot, updateSpot
}}>
```

**Gestion d'erreur à conserver**, convention des contexts (l.210-211, 283-286) : log puis rethrow, aucun Toast dans un context.
```tsx
// Le context n'a pas d'accès i18n (Pitfall 4) : on rethrow vers l'appelant
// (AddSpotForm) qui affiche le feedback traduit via t(). Aucun Toast codé en dur ici.
} catch (error) {
    console.error('Error adding spot:', error);
    throw error;
}
```

**Helper local de parsing du type** : fusionner l.164-181 et l.260-266 en une fonction locale **non exportée** (pas de nouveau module ; le format JSON-string reste inchangé). Supprimer le commentaire mort « step 1384 » (l.8-9). Aligner `addSpot(newSpotData: Omit<Spot,'id'>)` (l.209) sur le type déclaré l.44 `Omit<Spot, 'id' | 'user_id'>`.

---

### `src/context/FavoritesContext.tsx` (provider, CRUD optimiste)

**Pattern ref déjà présent** (l.22-28), à réutiliser pour que `toggleFavorite` ne dépende pas de `spots` :
```tsx
const spotsRef = useRef(spots);
useEffect(() => {
    spotsRef.current = spots;
}, [spots]);
```
Aujourd'hui, `toggleFavorite` lit `spots` directement (l.99 : `const spot = spots.find(...)`) → remplacer par `spotsRef.current.find(...)`. Ensuite, `useCallback(toggleFavorite, [user, favorites])` (ou mise à jour fonctionnelle) et `isFavorite` en `useCallback(…, [favorites])`.

**Bug de cache au logout** (l.31-35 et 61-66). L'effet ne vide jamais le cache :
```tsx
if (!user) {
    setFavorites([]);
    return;
}
// …
useEffect(() => {
    if (favorites.length > 0) {
        localStorage.setItem('updock_favorites_cache', JSON.stringify(favorites));
    }
}, [favorites]);
```
Ajouter `localStorage.removeItem('updock_favorites_cache')` dans la branche `!user`. Le reset au logout a déjà un analogue commenté dans `ProfileContext.tsx:25-30`.

**Rethrow après revert** (l.102-113) : à conserver tel quel.

---

### `src/context/ProfileContext.tsx`, `AuthContext.tsx`, `LanguageContext.tsx` (providers, basse fréquence)

**`value` inline actuelles** à mémoïser par cohérence :
- `ProfileContext.tsx:102` : `value={{ profile, isLoading, updateDisplayName, uploadAvatar }}`
- `AuthContext.tsx:49` : `value={{ user, session, loading, signOut }}`
- `LanguageContext.tsx:27-32` : `t` est recréé à chaque rendu, alors qu'il est consommé partout. Le passer en `useCallback((key) => dictionaries[language][key] || key, [language])`. **Le repli `|| key` est l'invariant** sur lequel s'appuie la suppression des `t('…') || "…"` morts.

**Garde `cancelled` pour `ProfileContext.tsx:33-50`** (IN-04 Phase 1). L'analogue se trouve dans `SpotsContext.tsx:76-131` (voir les patterns partagés). Le reset au logout l.25-30, avec son `eslint-disable` commenté, est à garder.

**Hooks `use*.ts`** (`useSpots.ts:1-12`, modèle identique pour les 5) : **ne pas les modifier**. Le Provider importe le contexte depuis le hook (`import { SpotsContext } from './useSpots';`, `SpotsContext.tsx:6`) :
```ts
export const SpotsContext = createContext<SpotsContextType | undefined>(undefined);
export function useSpots() {
    const context = useContext(SpotsContext);
    if (context === undefined) {
        throw new Error('useSpots must be used within a SpotsProvider');
    }
    return context;
}
```

---

### `src/components/Profile.tsx` (component, request-response)

**Toast + `t()` sur un rejet de context**, dans le même fichier (l.332). C'est le modèle pour `uploadAvatar` (l.178-183) et `updateDisplayName` (l.229-233) :
```tsx
<Button variant="secondary" size="lg" onClick={() => signOut().catch(() => Toast.show({ text: t('error.generic'), duration: 'short' }))} className="w-full mb-8">
```
En forme `async/await`, l'analogue est `AdminDashboard.tsx:47-55` :
```tsx
try {
    await updateSpot(editingSpot);
    setEditingSpot(null);
} catch {
    // updateSpot rethrows on failure (04-02) — keep overlay open, data preserved (D-07)
    Toast.show({ text: t('form.error.submit_failed'), duration: 'long' });
} finally {
    setIsSaving(false);
}
```

**Requêtes à dériver de `useSpots`** (l.36-59). Le `count user_id` devient `spots.filter(s => s.user_id === user.id).length`. Le `count approved + 10` (l.54) devient `spots.filter(s => s.is_approved).length`, ou au minimum `staticSpots.length` à la place de `+ 10`. **Garder** la requête `profiles` count (l.55-58).

**Code mort de la branche connectée** (l.192-209) : la branche `user ? … : 'Guest'` et le bouton « Sign In / Join » sont inatteignables, car le `return` anonyme a déjà eu lieu.

**Chaînes en dur à passer en `t()`** : `(Beta)` l.140/339, `Log Out` l.334, « spots », « riders », « Spots Added », « Favorites ».

**Sélecteur de langue dupliqué** (l.290-303 et sa copie anonyme). L'extraction locale **non exportée** est permise. Classes actuelles à conserver (`text-sky-600` → pas de token, garder) :
```tsx
<button onClick={() => setLanguage('fr')}
    className={`px-3 py-1 rounded-md text-sm font-bold transition-all ${language === 'fr' ? 'bg-white shadow text-sky-600' : 'text-slate-400'}`}>FR</button>
```

**E-mail admin** l.145 (`const isAdmin = user?.email === 'updock.app@gmail.com';`), en double avec `SpotDetail.tsx:283`. Pour une constante partagée, suivre le modèle d'export de config `src/config/mapbox.ts:1-4` (`export const mapboxConfig = {...}`). **La garde RLS reste l'autorité ; ne retirer aucune vérification.**

---

### `src/components/SpotDetail.tsx` (component, CRUD + aperçus fichiers)

**Bug actuel** (l.617-620) : une URL blob est créée à chaque rendu, sans révocation :
```tsx
{newPhotoFiles.map((file, i) => (
    <div key={`new-${i}`} className="relative aspect-square rounded-lg overflow-hidden">
        <img src={URL.createObjectURL(file)} className="w-full h-full object-cover" alt="" />
```
**Analogue de correction :** `AddSpotForm.tsx:40-75` (ref miroir + `revokeAll` idempotent + cleanup au démontage), avec ses commentaires :
```tsx
// Miroir de `imagePreviews` dans un ref — SANS cleanup. L'ancien effet révoquait les
// URLs à chaque changement de `imagePreviews` (son cleanup se rejoue avant chaque re-run),
// ce qui révoquait des aperçus ENCORE AFFICHÉS dès qu'une nouvelle image était ajoutée.
const previewsRef = useRef<string[]>([]);
useEffect(() => {
    previewsRef.current = imagePreviews;
}, [imagePreviews]);

// Libère toutes les object URLs encore vivantes. Idempotent : le ref est vidé après coup,
// un second appel ne re-révoque rien.
const revokeAll = useCallback(() => {
    previewsRef.current.forEach(url => URL.revokeObjectURL(url));
    previewsRef.current = [];
}, []);
// …
useEffect(() => () => revokeAll(), [revokeAll]);
```
Variante plus simple, adaptée à `SpotDetail` : `const newPhotoUrls = useMemo(() => newPhotoFiles.map(f => URL.createObjectURL(f)), [newPhotoFiles]);` avec `useEffect(() => () => newPhotoUrls.forEach(URL.revokeObjectURL), [newPhotoUrls]);`. Garder en tête le piège décrit en commentaire ci-dessus (ne pas révoquer une URL encore affichée). Contrôle : `! grep -n "src={URL.createObjectURL" -r src`.

**`mounted`/`isMobile` par effet** (l.33-41, 60-62) → initialiseur synchrone :
```tsx
const [mounted, setMounted] = useState(false);
const [isMobile, setIsMobile] = useState(false);
useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
}, []);
```
L'initialiseur paresseux sur `useState` existe déjà dans le dépôt : `LanguageContext.tsx:18-21`, `SpotsContext.tsx:52-62`, `App.tsx:63` (`useState(isEmailConfirmRedirect)`). **D-09 : la coque vaul + `createPortal` ne bouge pas.**

**Requête uploader** (l.121-133). C'est une option : l'inclure dans le `profiles.in(userIds)` des avis (l.95-98). Chaque requête suit le même modèle : `select` étroit puis `.then(({ data }) => …)`.

**Toast déjà conforme** l.326 : `toggleFavorite(spot.id).catch(() => Toast.show({ text: t('fav.error.revert'), duration: 'short' }));`.

**Chaînes en dur** l.412, 446, 453 (« 📷 Photos », « View N Photos », « No photos available ») → nouvelles clés `spot.*`.

---

### `src/components/ReviewForm.tsx` (component, CRUD)

**Erreur brute non traduite** (l.67-68, 91-92) :
```tsx
if (submitError) {
  setError(submitError.message);
```
**Analogue :** `AuthModal.tsx:34-39` et `77-80`, qui affichent une erreur inline traduite avec `t('error.generic')` en repli :
```tsx
const mapAuthError = (message: string) => {
    if (message.includes('Invalid login credentials')) return t('error.invalid_credentials');
    // …
    return t('error.generic');
};
// …
} catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    setError(mapAuthError(message));
}
```
→ `setError(t('error.generic'))`, avec un `console.error` de l'erreur brute.

**Refetch du profil** (l.70-76). Le remplacer par `useProfile().profile`, en suivant `Profile.tsx:7,25` (`import { useProfile } from '../context/useProfile';` / `const { profile, … } = useProfile();`). Retirer `avatar_id` du `select` et du type `Review.profiles` (l.15-19).

**DS** : `ring-sky-500`, `border-sky-500` et le spinner `border-sky-500` deviennent `primary`, uniquement quand c'est un rôle d'accent.

---

### `src/components/ReviewList.tsx` (component, rendu)

**Date selon la locale de l'appareil** (l.60-61) :
```tsx
{new Date(review.created_at).toLocaleDateString()}
```
**Analogue :** `CommunityStatsScreen.tsx:87-88` (`language === 'fr' ? 'fr-FR' : 'en-US'`). Récupérer `language` via `const { t, language } = useLanguage();`, comme dans `SpotDetail.tsx:28`. Supprimer la prop morte `currentUserId` (l.9, 12).

---

### `src/components/AddSpotForm.tsx` (component formulaire, CRUD + fichiers)

**En-tête custom** (l.184-189), identique à `Header surface="light"` :
```tsx
<div className="flex justify-between items-center mb-6">
    <h2 className="text-2xl font-bold text-slate-800">{t('add.title')}</h2>
    <button onClick={onClose} className="p-2 bg-slate-100 rounded-full hover:bg-slate-200">
        <X size={20} className="text-slate-600" />
    </button>
</div>
```
**Analogue :** `FiltersModal.tsx:31` → `<Header surface="light" title={t('filters.title')} onClose={onClose} />`. Le rendu correspond verbatim à `ui/Header.tsx:33-43` (`text-text` = `slate-800`, byte-identique). Import : `import Header from '../ui/Header';` (cf. `AuthModal.tsx:7`). Si l'import de `X` devient inutile, le retirer (tsc `noUnusedLocals`).

**La révocation `createObjectURL` est déjà en place** (l.40-75, 165-169) : à consigner « constaté corrigé (1.2.0) », sans y toucher.

**Clé manquante `add.photo`** (l.262, 293) : à ajouter dans `fr.json`/`en.json`, dans le namespace `add.*` (après `add.sending`, l.25). « Max 5 photos » (l.294) → nouvelle clé `add.*`.

**DS :** `text-sky-500` (l.194 `<MapPin className="text-sky-500" />`), `border-sky-500` (l.214, 229) → `primary`.

---

### `src/components/AddSpotInfoModal.tsx` (component modal, rendu)

Tout le texte est en dur, en anglais (l.29-75) : nouvelles clés `add.info.*`, avec `en.json` = texte actuel mot pour mot. `rounded-[32px]` (l.19) → `rounded-4xl` (`index.css:21`, `--radius-4xl: 2rem`, déjà consommé par `Card.tsx:24`). `bg-[#1c1c1e]` n'a pas de token : le garder et le consigner.

---

### `src/components/AdminDashboard.tsx` (component, CRUD)

**Toast déjà conforme** (l.52, 163, 465, 507) :
```tsx
approveSpot(previewSpot.id).catch(() => Toast.show({ text: t('error.generic'), duration: 'short' }));
```

**Liste de types sans `Beachstart`, et `t` masqué** (l.256-271) :
```tsx
{['Dockstart', 'Rockstart', 'Dropstart', 'Deadstart', 'Rampstart'].map(t => (
    <button key={t} onClick={() => { const sType = t as StartType; … }}
```
**Analogue correct :** `SpotDetail.tsx:554`, qui renomme la variable (`tp`) et a la liste complète :
```tsx
{(['Dockstart', 'Rockstart', 'Dropstart', 'Deadstart', 'Rampstart', 'Beachstart'] as StartType[]).map(tp => (
```
On peut aussi exporter `START_TYPES` depuis `src/data/spots.ts`, à côté de `StartType` (l.1). Elle serait consommée par `AddSpotForm.tsx:207`, `SpotDetail.tsx:554` et `AdminDashboard.tsx:256`.

**Flash photo** (l.124-128) : les deux setters sont dans le même handler, donc batchés. À vérifier au navigateur, puis `key={previewSpot.id}` si besoin :
```tsx
onClick={() => {
    setPreviewSpot(spot);
    setCurrentPhotoIndex(0);
}}
```

**DS** : la surcharge `variant="danger"` + `!bg-emerald-500` (l.155, 177, 463) est reportée (aucune variante « success », D-08).

---

### `src/components/NearbySpotsList.tsx` (component, rendu)

**3 conteneurs** (l.21, 36, 46) :
```tsx
<div className="bg-white/95 backdrop-blur-md rounded-[32px] p-6 shadow-xl border border-white/20">
```
**Analogue :** `src/ui/Card.tsx:22-25`. La variante `glass` a été extraite **de ce fichier** et ne diffère que par le token de radius (identique en pixels) :
```tsx
variant === 'glass'
    ? 'bg-white/95 backdrop-blur-md rounded-4xl p-6 shadow-xl border border-white/20'
```
Remplacer par `<Card variant="glass">…</Card>` (import `import Card from '../ui/Card';`, cf. `CommunityStatsScreen.tsx:7`). Repli mort l.52 : `(t('nearby.title') || "Nearest Spots")` → `t('nearby.title')`. `text-sky-500` / `bg-sky-500/10` (l.48-49) → `primary`.

---

### `src/components/Map.tsx`, `FiltersModal.tsx`, `SearchModal.tsx`, `WelcomeScreen.tsx`, `NavBar.tsx`

- **FiltersModal** (extrait l.30-60 du fichier). `border-sky-500 bg-sky-50` et `bg-sky-500` (état sélectionné) → `border-primary`, `bg-primary`. **Ne pas** toucher à `bg-sky-100 text-sky-600` / `text-sky-700` sans vérifier le rôle (UI-SPEC : les couleurs de type de spot ne sont pas des accents). Repli mort l.34 : `{t('filters.start_type') || "Start Type"}`. Le commentaire d'exception DS déjà présent est le **modèle de justification à recopier** pour chaque divergence gardée :
  ```tsx
  {/* Filter rows stay custom: no src/ui/Button variant matches this shape
      (border-2 selected state + icon chip + check pill). */}
  ```
- **SearchModal** : séparateur de types de référence l.87 → `{spot.type.join(' • ')}` (à recopier dans `App.tsx:210`). Chaînes en dur l.58, 67, 71 → `search.*` (le namespace existe, 1 clé).
- **Map** : seulement le code mort (prop `onSpotSelect` l.104, commentaires l.119 et 180-182, replis `|| "…"` l.345-346) et les tokens DS. **D-04 : aucun changement** sur globe, terrain, `fog`, `initialViewState` ou `getCurrentPosition` de `onLoad` (l.289) → « reporté → Phase 3 ».
- **WelcomeScreen** l.46 : `rounded-[32px]` → `rounded-4xl`.
- **NavBar** l.72 : « Add Spot » → `t('nav.*')`. Le `memo` (l.153-156) et le commentaire d'exception DS (l.14-17) restent tels quels.

---

### `src/App.tsx` (racine)

- l.1 : `useEffect as useLayoutEffect` → `useEffect` (renommer aussi les appels l.66 et 73).
- l.210 : `{spot.type}` → `{spot.type.join(' • ')}` (analogue `SearchModal.tsx:87`).
- l.39, 119, 169 : `border-sky-500` / `bg-sky-500` → `primary` (spinners et bouton réessayer). Analogue déjà migré : `CommunityStatsScreen.tsx:107` `border-2 border-primary border-t-transparent rounded-full animate-spin`.
- l.146-150 : `<button>` de version sans action → `<p>`/`<span>`.
- Le Toast de référence est l.220 (`toggleFavorite(...).catch(() => Toast.show({ text: t('fav.error.revert'), duration: 'short' }))`).

### `src/components/ErrorBoundary.tsx` (classe)

Le composant de classe n'a pas accès à `useLanguage`. **Le pattern existant** veut que l'appelant passe un `fallback` traduit (`App.tsx:164-174`). Garder le repli générique l.47-58, mais neutre (une icône, ou une prop `fallbackText`). Le commentaire l.47 documente déjà l'intention : `// Generic non-translated safety net (call sites pass a translated fallback).` `bg-sky-500` (l.53) → `bg-primary`.

### `src/ui/Header.tsx` (maître, i18n seulement)

l.38 `aria-label="Close"` en dur. Composant maître : seul le libellé change, aucune modification visuelle (D-08). Ajouter `const { t } = useLanguage();` et une clé `modal.close`. **Attention :** `modal.close` figure parmi les 22 clés « mortes » de RESEARCH § Outillage 6. Si on la réutilise ici, la retirer de la liste de suppression.

---

### `src/translations/fr.json`, `en.json` (config i18n)

**Structure :** objet JSON plat, clés `namespace.sous_cle`, 4 espaces d'indentation, 158 clés de chaque côté, regroupées par namespace. Exemple (`fr.json:140-145`) :
```json
    "community_stats.title": "La communauté",
    "community_stats.total_spots": "Spots publies",
    "community_stats.total_users": "Riders inscrits",
    "community_stats.spots_by_country": "Spots par pays",
    "community_stats.spots_count": "spots",
    "community_stats.nav_label": "Statistiques communauté",
```
**Règles :**
- Insérer chaque nouvelle clé **à côté de son namespace**, jamais en fin de fichier : `community_stats.unknown_country` après `community_stats.nav_label` (l.145), `add.photo` dans le bloc `add.*` (l.15-25 ou 90-93), etc. Cela évite les conflits entre plans parallèles.
- Garder `set(fr) == set(en)`. `en.json` reprend le texte anglais actuellement en dur, mot pour mot.
- `LanguageContext.t` renvoie la clé si elle manque (l.27-29). Une clé absente se voit donc à l'écran : c'est le bug `add.photo`.
- Suppression des 22 clés mortes listées dans RESEARCH § Outillage 6, en tenant compte de l'exception `modal.close` ci-dessus.

---

### `eslint.config.js` (config)

**Ligne à modifier** (l.9). Le reste est inchangé :
```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
```
→ `globalIgnores(['dist', 'build', 'android', 'ios'])` (motifs relatifs à la racine). La config ne vise que `**/*.{ts,tsx}` : les `.mjs` d'`email-campaigns/` ne reçoivent aucune règle. D'où la recommandation de supprimer simplement la directive morte `generate.mjs:247` (`// eslint-disable-next-line no-constant-condition`) plutôt que d'ignorer le dossier.

---

### `.planning/phases/02-…/02-REVIEW-LOG.md` (doc, relevé unique — D-02)

**Analogue :** `.planning/phases/01-retrait-des-sessions-des-notifications-push/01-REVIEW.md`.

**Frontmatter YAML** (l.1-31), à adapter (ajouter `zones` et les compteurs par statut) :
```yaml
---
phase: 01-retrait-des-sessions-des-notifications-push
reviewed: 2026-10-15T17:37:00Z
depth: standard
files_reviewed: 19
files_reviewed_list:
  - src/App.tsx
  - …
findings:
  critical: 0
  warning: 4
  info: 6
  total: 10
status: issues_found
---
```
**En-tête et résumé** (l.33-55) : titre `# Phase 0X : rapport de revue de code`, bloc gras **Revue / Profondeur / Fichiers revus / Statut**, puis `## Résumé` avec une liste « **Vérifications passées :** » (une puce en gras par contrôle, plus la commande et son résultat).

**Format d'un constat** (l.57-63, 76-82) : identifiant préfixé, puis **Fichier(s) :** avec `chemin:lignes`, **Problème :**, **Correctif :** :
```markdown
### IN-04 : Fetch sans annulation dans les effets dépendant de `user` (préexistant)

**Fichiers :** `src/components/Profile.tsx:36-46`, `src/context/ProfileContext.tsx:33-50`

**Problème :** …

**Correctif :** ajouter `let cancelled = false; ... return () => { cancelled = true; }` …
```
**Adaptation imposée par D-02 et RESEARCH § Validation :** une section `## Zone N — …` par zone (Carte, Ajout, Fiches, Profil, Admin, Contexts), plus `## Outillage`, `## Mesures avant/après` et `## Reports`. Dans chaque zone, un tableau `| fichier:ligne | catégorie | constat | statut | commit/raison |`, avec un statut ∈ {`corrigé`, `reporté`, `constaté corrigé`}. Le check REVIEW-01 interdit `à faire`, `TODO` et `?` dans la colonne statut. Les constats importants peuvent garder le format long (ID + Problème/Correctif) sous le tableau. Les IDs 01-REVIEW encore ouverts (IN-01 Gradle, IN-04 cancelled, IN-05 `add.photo`) sont repris par leur ID d'origine.

---

### `.planning/phases/02-…/02-QA-CHECKLIST.md` (doc, recette iPhone — D-14)

**Analogue :** `01-QA-CHECKLIST.md`, structure à recopier :
- **Frontmatter** (l.1-11) : `phase`, `plan`, `type: qa-checklist`, `status`, `reserve: "Android non vérifié — …"`, `created`, `executed`, `platforms_executed: [ios]`, `requirements: [REVIEW-01, …, REVIEW-05]`.
- **Encadré d'intro** (l.15-36) : phase gate, contrainte zéro régression, plateformes, garde-fous, et la **règle de saisie** (« ne jamais passer une case ☐ à ✅ sans l'avoir réellement exécutée »).
- **§0 Filet automatique** (l.40-61) : tableau `| Gate | Commande | Attendu | Résultat |`. Lignes à reprendre : `npx tsc -b`, `npm run lint` (**passe dans le gate** en Phase 2, alors qu'il était hors gate en Phase 1), `npx knip --no-progress` (attendu : 0 constat), `npm run build`, `npx cap sync`, build iOS simulateur (commande xcodebuild l.53 verbatim). Ajouter les greps REVIEW-0x (chunk country-coder, pas de `'XX'`, pas de `src={URL.createObjectURL`, parité i18n). Phrase de sortie l.61 : « **Si un gate est FAIL :** on s'arrête… ».
- **§1 Scénarios** (l.101-180) : sous-sections `### 1.x — Zone` et tableau `| # | Scénario | Étapes | Résultat attendu | iOS | Android |`. Garder les IDs C1-C4, F1-F4, A1-A5, P1-P5…, avec la colonne Android à `⏭ non exécuté — pas d'appareil Android`. Ajouter une section **stats pays** (Norvège, Pologne, Japon, Taïwan, Maurice, Coppet CH, Talloires FR, bascule FR/EN, aucun drapeau cassé) et une section **i18n EN** (les écrans qui avaient des chaînes en dur).
- **§2 Vérifications spécifiques** (l.~174) : tableau `| # | Vérification | Pourquoi (Phase 2) | Attendu | iOS | Android |`.
- **§3 Exclusions connues** (l.~187) : `| # | Point connu | Source | Nature | Statut |`. K2 (liste de pays) passe à « résolu ».
- **§4 Verdict de recette.**
- Installation : `scripts/install-device.sh`, lancé par l'agent (mémoire utilisateur). L'utilisateur n'a qu'à observer.

---

## Patterns partagés

### Feedback d'erreur : Toast + `t()` (D-03)
**Source :** `src/App.tsx:3,220`, `src/components/Profile.tsx:2,332`, `src/components/AdminDashboard.tsx:52,465`
**S'applique à :** tout rejet de promesse de context dans un composant (Profile avatar/nom, nouvelles corrections). **Remplace tout `alert()`** (il n'en reste aucun dans `src/` : à constater dans le relevé).
```tsx
import { Toast } from '@capacitor/toast';
// forme .catch (actions fire-and-forget)
toggleFavorite(spot.id).catch(() => Toast.show({ text: t('fav.error.revert'), duration: 'short' }));
// forme try/catch (actions awaitées, AdminDashboard.tsx:47-55)
try { await updateSpot(editingSpot); } catch { Toast.show({ text: t('form.error.submit_failed'), duration: 'long' }); }
```
Clés disponibles : `error.generic`, `fav.error.revert`, `form.error.submit_failed`. Durée : `'short'` pour un échec d'action, `'long'` pour un échec de soumission de formulaire.
**Erreur inline** (dans un formulaire, et non par Toast) : `setError(t('…'))`, comme `AuthModal.tsx:79` et `AdminDashboard.tsx:41-45` (`setEditError(t('form.error.*'))`).

### Contexts : log + rethrow, aucun i18n
**Source :** `src/context/AuthContext.tsx:36-46`, `SpotsContext.tsx:210-211,283-286`, `FavoritesContext.tsx:102-113`
**S'applique à :** toute modification de context. Aucun `Toast` ni `t()` dans `src/context/*`.
```tsx
// Le context n'a pas d'accès i18n (Pitfall 4) : on log puis rethrow vers l'appelant
} catch (err) {
    console.error('Error signing out:', err);
    throw err;
}
```

### Garde d'annulation des effets asynchrones
**Source :** `src/context/SpotsContext.tsx:75-131`
**S'applique à :** `Profile.tsx:36-59`, `ProfileContext.tsx:23-51`, le nouvel effet de `CommunityStatsScreen` (le loader et la requête `profiles` partent en parallèle).
```tsx
useEffect(() => {
    let cancelled = false;
    (async () => {
        const perm = await Geolocation.requestPermissions();
        if (cancelled) return;
        // …
    })();
    return () => {
        cancelled = true;
        // …
    };
}, [locationAttempt]);
```

### Stabilité référentielle (mémoïsation)
**Source :** `src/App.tsx:90-103` (commentaire PERF-01 + `useCallback`), `src/components/NavBar.tsx:153-156` (`memo`), `SpotsContext.tsx:69-72,135-146`
**S'applique à :** les 5 Providers (`value` en `useMemo`, fonctions en `useCallback`).
```tsx
const handleOpenAuth = useCallback(() => setIsAuthModalOpen(true), [setIsAuthModalOpen]);
```

### `eslint-disable` toujours justifié
**Source :** `CommunityStatsScreen.tsx:30-31`, `ProfileContext.tsx:26-28`, `AddSpotForm.tsx:64-67`, `SpotDetail.tsx:~115-118`
**S'applique à :** tout `set-state-in-effect` / `exhaustive-deps` conservé ou ajouté. Une ligne de commentaire en français explique pourquoi, juste au-dessus de la directive.
```tsx
// Remise en état de chargement à chaque ouverture avant le fetch (comportement voulu).
// eslint-disable-next-line react-hooks/set-state-in-effect
setLoading(true);
```

### Tokens DS (substitution byte-identique)
**Source :** `src/index.css:13-21`
```css
--color-primary: var(--color-sky-500);
--color-secondary: var(--color-slate-900);
--color-accent: var(--color-rose-500);
--color-text: var(--color-slate-800);
--color-muted: var(--color-slate-500);
--color-background: var(--color-slate-50);
--radius-4xl: 2rem;          /* renders 32px */
```
**S'applique à :** tous les fichiers des zones 1 à 6. `*-sky-500` → `*-primary` **seulement pour les rôles d'accent** (CTA, focus, actif, lien). `text-slate-800` → `text-text`, `text-slate-500` → `text-muted`, `bg-slate-50` → `bg-background`, `bg-slate-900` → `bg-secondary`, `*-rose-500` → `*-accent`, `rounded-[32px]` → `rounded-4xl`. Les variantes sans token (`sky-400`, `sky-600`, `sky-50`, `sky-500/20`…) **restent littérales** : c'est déjà le cas dans `Button.tsx:22` (`hover:bg-sky-400 … shadow-sky-500/20`, commenté « No --color-primary-hover/shadow token exists yet, so those stay literal »).

### Composants maîtres `src/ui/` (D-08)
**Source :** `src/ui/Button.tsx`, `Card.tsx`, `Input.tsx`, `Modal.tsx`, `Header.tsx`. Imports par défaut, chemin relatif `'../ui/X'`.
| Maître | API | Variantes | Extrait de |
|--------|-----|-----------|------------|
| `Button` | `variant`, `size`, `loading`, `disabled`, `iconOnly` (+ `aria-label` obligatoire), `type`, `onClick`, `className` | `primary` / `secondary` / `ghost` / `danger` ; `sm` `py-2`, `md` `py-3`, `lg` `py-4` (défaut `lg`) | `Button.tsx:3-37` |
| `Card` | `variant`, `interactive`, `className` | `glass` (rounded-4xl, p-6) / `light` (défaut, rounded-2xl, p-4) ; `interactive` seulement en light | `Card.tsx:3-30` |
| `Header` | `title`, `subtitle?`, `onClose?`, `surface` | sans `onClose` : forme empilée (titre + sous-titre) ; avec `onClose` : rangée avec bouton fermer (`subtitle` ignoré) | `Header.tsx:3-55` |
| `Input` | `label` (obligatoire), `value`, `onChange`, `icon?`, `surface`, `multiline`, `maxLength`, `error` | `glass` (défaut, AuthModal) / `light` (AddSpotForm) | `Input.tsx:4-17` |
| `Modal` | `isOpen`, `onClose`, `surface`, `layout` | `light+center`, `light+sheet`, `glass+center` (glass+sheet non supporté) | `Modal.tsx:6-34` |

**Règle (Piège 7) :** migrer vers `Button` ajoute `shadow-lg shadow-sky-500/20 active:scale-[0.98]` et `flex items-center justify-center`. Il faut une capture avant/après, sinon on garde le code custom avec un commentaire d'exception (modèles `FiltersModal.tsx:36-37` et `NavBar.tsx:14-17`). Exceptions D-09 à ne pas migrer : coque vaul + `createPortal` de `SpotDetail`, icon-buttons de header, carrousel et onglets de `SpotDetail`, onglets de `NavBar`.

### i18n
**Source :** `src/context/useLanguage.ts` + `LanguageContext.tsx:27-29`
```tsx
import { useLanguage } from '../context/useLanguage';
const { t, language } = useLanguage();
```
Les replis `t('…') || "…"` sont **morts** (`t` renvoie la clé, jamais `''`) : les supprimer (Map:345-346, FiltersModal:34, SearchModal:49, NearbySpotsList:52, SpotDetail:191). Locale des formats : `language === 'fr' ? 'fr-FR' : 'en-US'` (`CommunityStatsScreen.tsx:88`).

---

## Aucun analogue trouvé

| Fichier | Rôle | Flux | Raison |
|---------|------|------|--------|
| `knip.json` | config | — | Premier fichier de config knip du dépôt : knip tourne aujourd'hui avec sa config par défaut. Utiliser le contenu de RESEARCH § Outillage 3 (`$schema` knip@6, `ignoreFiles: ["email-campaigns/**"]`, `ignoreDependencies: ["@capacitor/assets"]`). Ne pas redéfinir `entry`. Vérifier avec `npx knip --no-progress` (hypothèse A2) |
| Chargement dynamique d'un **module de données** (`import()` hors `React.lazy`) | utility | lazy | Partiel : le dépôt n'a que des `lazy(() => import(...))` de composants. Le mécanisme Vite est le même (chunk séparé), seule la forme diffère. Suivre RESEARCH § Pattern 1 |

## Notes pour le planner

- **Ne pas lancer** `npm install @rapideditor/country-coder@5.6.1` ni `slopcheck` hors de la tâche dédiée. Après installation, vérifier que le diff du lockfile ne fait qu'ajouter des paquets (5). `package.json` ne contient aujourd'hui ni `@rapideditor/country-coder` ni `@types/geojson` en direct ; `geojson@^0.5.0` et `depcheck@^1.4.7` y sont en devDependencies.
- **Résidus Gradle** (D-12) : `android/app/build.gradle:64-71` (bloc `try { … google-services … }`, log « Push Notifications won't work ») et `android/build.gradle:11` (`classpath 'com.google.gms:google-services:4.4.4'`). Aucun SDK Android sur le Mac, donc toute suppression rejoint la réserve Android.
- **Conflits en vague parallèle** : `fr.json`, `en.json` et `02-REVIEW-LOG.md` sont partagés. Créer le squelette du relevé dès la vague 1 et insérer les clés i18n par namespace.

## Métadonnées

**Périmètre de recherche des analogues :** `src/` (components, context, ui, utils, data, config, translations), `eslint.config.js`, `vite.config.ts`, `package.json`, `email-campaigns/generate.mjs`, `android/*.gradle`, `.planning/phases/01-…/{01-REVIEW.md, 01-QA-CHECKLIST.md}`
**Fichiers lus :** 34
**Date d'extraction :** 2026-10-15

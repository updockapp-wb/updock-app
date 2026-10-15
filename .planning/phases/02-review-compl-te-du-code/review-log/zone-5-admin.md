## Zone 5 — Admin

Fichier relu en entier : `src/components/AdminDashboard.tsx` (525 lignes). Les numéros de ligne renvoient au fichier **avant** correctif (HEAD `1c448ad`). Aucun `alert()` ni `confirm()` (la confirmation de suppression passe déjà par le `Modal` de l'app, D-05). Gardes d'accès inchangées : l'ouverture du tableau de bord reste décidée par `isAdmin` côté `Profile`, et la RLS (`admin_permissions.sql`) reste l'autorité.

| fichier:ligne | catégorie | constat | statut | commit/raison |
|---------------|-----------|---------|--------|---------------|
| src/components/AdminDashboard.tsx:256 | bug | la liste de types de l'édition admin n'avait pas **`Beachstart`** (présent dans `SpotDetail.tsx:554` et `AddSpotForm.tsx:207`) : un admin ne pouvait ni ajouter ni retirer ce type → `(['Dockstart', 'Rockstart', 'Dropstart', 'Deadstart', 'Rampstart', 'Beachstart'] as StartType[])`, même ordre que SpotDetail. 02-08 remplacera la liste inline par la constante partagée `START_TYPES` | corrigé | 02-05-T2 |
| src/components/AdminDashboard.tsx:256-271 | qualité | le paramètre de `.map(t => …)` **masquait** la fonction de traduction `t` dans tout le bloc → renommé `tp` ; casts `t as StartType` ×2 et variable `sType` supprimés (liste typée `StartType[]`) | corrigé | 02-05-T2 |
| src/components/AdminDashboard.tsx:24,126-127 | bug | « flash » de la photo précédente à l'ouverture de l'aperçu (CONCERNS.md 2026-03) : `grep -n "setPreviewSpot(spot"` → **une seule** ouverture (l.126), qui appelle `setCurrentPhotoIndex(0)` dans le même handler (l.127). React 19 (`^19.2.0`) batche les deux mises à jour : aucun rendu intermédiaire avec l'ancien index. Les 5 autres `setPreviewSpot` passent `null` (fermeture). Aucun changement de code | constaté corrigé | batching automatique React 18+ (projet en React 19.2), ouverture unique l.126-127 |
| src/components/AdminDashboard.tsx:32-35 | code mort | 3 lignes de commentaires d'hésitation (« Sort all spots by date created or just name? … ») et alias `const allSpots = spots;` → supprimés, usages (l.104, 190, 197) remplacés par `spots` | corrigé | 02-05-T2 |
| src/components/AdminDashboard.tsx:202 | i18n | badge `Pending` en dur dans la liste « Tous » → `{t('admin.tab_pending')}` (fr « En attente ») | corrigé | 02-05-T2 |
| src/components/AdminDashboard.tsx:369,373,413 | i18n | titre `Photos ({n})`, alt `${name} - Photo ${i + 1}` et alt `Thumb ${idx + 1}` en dur → `t('admin.photos').replace('{count}', …)`, `${name} - ${t('photo.alt').replace('{index}', …)}`, `t('photo.thumb_alt').replace('{index}', …)` | corrigé | 02-05-T2 |
| src/components/AdminDashboard.tsx:79-80 | i18n | `aria-label="Close"` en dur sur la fermeture du tableau de bord → `aria-label={t('modal.close')}` | corrigé | 02-05-T2 |
| src/components/AdminDashboard.tsx:240,356 | i18n | boutons de fermeture de l'édition et de l'aperçu (icône `X` seule) **sans** `aria-label` → `aria-label={t('modal.close')}` | corrigé | 02-05-T2 |
| src/components/AdminDashboard.tsx:210-221 | i18n | boutons icône édition / suppression de la liste « Tous » sans `aria-label` → `aria-label={t('spot.edit')}` et `aria-label={t('admin.delete')}` | corrigé | 02-05-T2 |
| src/components/AdminDashboard.tsx:380-395 | i18n | flèches précédente / suivante de la galerie (icônes seules) sans `aria-label` → `aria-label={t('photo.previous')}` / `aria-label={t('photo.next')}` (nouvelles clés, voir plus bas) | corrigé | 02-05-T2 |
| src/components/AdminDashboard.tsx:210-221 | DS | boutons icône édition / suppression bruts (`p-2 rounded-lg`) : aucune variante `Button` ne reproduit ce rendu (danger = `rounded-xl` + fond plein, ghost = surface sombre) → gardés avec un commentaire d'exception | reporté | migration non identique (Piège 7) |
| src/components/AdminDashboard.tsx:218 ; 177 | DS | `text-rose-500` (bouton suppression liste « Tous ») et `!text-rose-500` (bouton suppression de la carte en attente) → `text-accent` / `!text-accent` (`bg-rose-50`, `hover:bg-rose-100` restent : pas de token) | corrigé | 02-05-T2 |
| src/components/AdminDashboard.tsx:410 ; 268 ; 291 | DS | `border-sky-500` des états sélectionnés (vignette active, type et difficulté choisis dans l'édition) → `border-primary` (rôle d'état actif ; `bg-sky-50`, `text-sky-600` restent littéraux) | corrigé | 02-05-T2 |
| src/components/AdminDashboard.tsx:62,70,90,95,97,101,105,111,132,134,138,142,147,200,212,239,351,423-428,437,497-498 | DS | substitutions de tokens byte-identiques (table `src/index.css:13-21`) : `bg-slate-50` → `bg-background`, `bg-slate-900` → `bg-secondary`, `text-slate-800` → `text-text`, `text-slate-500` → `text-muted`, `bg-rose-500` (pastille « en attente ») → `bg-accent`, `bg-sky-500` (soulignement d'onglet actif) → `bg-primary`, `text-sky-500` (icône `Eye`) → `text-primary`. Couleurs de type (`bg-sky-100 text-sky-700` = Dockstart) non touchées | corrigé | 02-05-T2 |
| src/components/AdminDashboard.tsx:155,177,463 | DS | « Approuver » rendu avec `variant="danger"` détourné en vert par `!bg-emerald-500 hover:!bg-emerald-600` (surcharge `!important`) | reporté | aucune variante « success » dans `Button` ; en créer une = nouveau maître / extension du DS, exclu en Phase 2 (D-08) |
| src/components/AdminDashboard.tsx:287-293,352,425 | i18n | libellés de difficulté `Easy` / `Medium` / `Hard` / `Extreme` affichés tels quels (valeur stockée en base), non traduits — même constat dans `AddSpotForm` et `SpotDetail` | reporté | décision produit : traduire l'affichage sans toucher la valeur stockée, à trancher pour les 3 écrans ensemble |
| src/components/AdminDashboard.tsx:464-466 | qualité | « Approuver » dans l'aperçu : `approveSpot(...).catch(Toast)` puis `setPreviewSpot(null)` sans attendre la promesse. Comportement voulu (optimiste : l'aperçu se ferme tout de suite, Toast traduit en cas d'échec). Constat sans action | reporté | comportement voulu (mise à jour optimiste), aucun changement prévu |

### Clés i18n à ajouter (consolidées par 02-08)

| clé | fr | en |
|-----|----|----|
| `photo.previous` | Photo précédente | Previous photo |
| `photo.next` | Photo suivante | Next photo |

Tant que 02-08 ne les a pas ajoutées, `t()` renvoie la clé elle-même comme `aria-label` (aucun texte visible concerné).

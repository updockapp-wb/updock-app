## Zone 2 — Ajout de spot

Fichiers relus en entier : `src/components/AddSpotForm.tsx`, `src/components/AddSpotInfoModal.tsx`, et l'appelant `src/components/Map.tsx` (`handleSpotSubmit`, l.228, usage l.374). Les numéros de ligne correspondent à l'état après correction (commit b06cc14). Aucune règle de validation n'a changé (nom ≤ 100, description ≤ 2000, au moins 1 type ; T-02-08).

| fichier:ligne | catégorie | constat | statut | commit/raison |
|---------------|-----------|---------|--------|---------------|
| src/components/AddSpotForm.tsx:37-72,88,160-164 | bug | fuite `URL.createObjectURL` (D-03) : déjà corrigée en 1.2.0. Le ref miroir `previewsRef` et `revokeAll` (idempotent) révoquent à chaque retrait (l.88), au reset (l.50), à `onExitComplete` (l.164) et au démontage (l.72). Code vérifié, non modifié (T-02-09) | constaté corrigé | 1.2.0 (révocation par ref miroir, toujours en place) |
| src/components/AddSpotForm.tsx:252,285 | i18n | **IN-05** (repris de 01-REVIEW) : `t('add.photo')` n'avait pas de clé, l'UI affichait « add.photo (0/5) ». La clé a été ajoutée par le contrat i18n ; le câblage était déjà correct | corrigé | adfd06a (contrat i18n 02-02) |
| src/components/AddSpotForm.tsx:286 | i18n | « Max 5 photos » en dur → `t('add.max_photos')` (fr « 5 photos max ») | corrigé | b06cc14 |
| src/components/AddSpotForm.tsx:259 | i18n | alt d'aperçu `` `Photo ${index + 1}` `` en dur → `t('photo.alt').replace('{index}', String(index + 1))` | corrigé | b06cc14 |
| src/components/AddSpotForm.tsx:16,121 ; src/components/Map.tsx:228,374 | qualité | `onSubmit({ name, type, description, position })` passait une donnée que l'unique appelant (`handleSpotSubmit` de Map) ignore → prop typée `onSubmit: () => void`, appel `onSubmit()` ; Map inchangé | corrigé | b06cc14 |
| src/components/AddSpotForm.tsx:93-100 | code mort | 3 lignes de commentaires d'hésitation dans `toggleType` remplacées par une ligne qui décrit le comportement réel (« au moins un type reste sélectionné ») ; logique inchangée | corrigé | b06cc14 |
| src/components/AddSpotForm.tsx:93-100,197-207 | qualité | le paramètre `t` de `toggleType` et de la boucle des types masquait le `t` de `useLanguage` → renommé `startType` | corrigé | b06cc14 |
| src/components/AddSpotForm.tsx:179 | DS | en-tête titre + bouton fermer identique à la forme « row-with-close » de `Header` (`flex justify-between items-center mb-6`, `text-2xl font-bold` slate-800, `p-2 bg-slate-100 rounded-full hover:bg-slate-200`, `X` 20 px slate-600) → `<Header surface="light" title={t('add.title')} onClose={onClose} />` ; import `X` retiré. Le bouton gagne l'`aria-label` de Header (« Close » en dur dans `src/ui/Header.tsx`, traité par le plan qui reprend Header) | corrigé | b06cc14 |
| src/components/AddSpotForm.tsx:184,204,219 | DS | icône `MapPin` `text-sky-500` → `text-primary` ; bordure du type sélectionné `border-sky-500` → `border-primary` ; focus du select `focus:border-sky-500` → `focus:border-primary` (`bg-sky-50 text-sky-600` et `hover:border-sky-300` restent littéraux, sans token) | corrigé | b06cc14 |
| src/components/AddSpotForm.tsx:307-308 | DS | dialogue « pas de photo » : `text-slate-800` → `text-text`, `text-slate-500` → `text-muted` | corrigé | b06cc14 |
| src/components/AddSpotForm.tsx:261-265 | bug | bouton de suppression d'une photo en `opacity-0 group-hover:opacity-100` : invisible au toucher (pas de survol sur mobile) → `opacity-100 md:opacity-0 md:group-hover:opacity-100` (toujours visible sur mobile, inchangé sur desktop) ; `bg-rose-500` → `bg-accent` (`hover:bg-rose-600` reste) ; `aria-label={t('admin.delete')}` ajouté (bouton icône seule) | corrigé | b06cc14 |
| src/components/AddSpotForm.tsx:258 | bug | aperçus clés par `index` : après un retrait, React réutilisait le nœud d'une autre photo → `key={preview}` (l'object URL est unique par fichier sélectionné) | corrigé | b06cc14 |
| src/components/AddSpotForm.tsx:300-301 | qualité | `)` / `}` orphelins et `</AnimatePresence >` mal formatés → remis en forme (aucun changement de rendu) | corrigé | b06cc14 |
| src/components/AddSpotForm.tsx:221-224 | i18n | options de difficulté « Easy / Medium / Hard / Extreme » affichées en anglais (la valeur stockée en base est la même chaîne ; aussi dans SpotDetail et AdminDashboard) | reporté | décision produit : traduire l'affichage sans toucher la valeur stockée, à faire d'un coup sur les 3 écrans |
| src/components/AddSpotForm.tsx:292 | DS | encadré d'erreur en `bg-red-50 border-red-200 text-red-600` : aucun token (le token `accent` est `rose-500`, pas `red`) | reporté | pas de token ; passer en rose changerait le rendu |
| src/components/AddSpotInfoModal.tsx:12,33-75 | i18n | modal entièrement en anglais → `useLanguage()` + `t('add.info.title')`, `add.info.{zoom,tap,visibility,images,review}_{title,desc}` et `t('add.info.continue')` (12 clés) | corrigé | b06cc14 |
| src/components/AddSpotInfoModal.tsx:22 | DS | `rounded-[32px]` → `rounded-4xl` (2rem, rendu identique) | corrigé | b06cc14 |
| src/components/AddSpotInfoModal.tsx:22 | DS | fond `bg-[#1c1c1e]` (gris iOS) : aucun token correspondant | reporté | pas de token |
| src/components/AddSpotInfoModal.tsx:74 | DS | CTA « Continuer » `bg-sky-500` → `bg-primary` (`hover:bg-sky-400` reste littéral) | corrigé | b06cc14 |
| src/components/AddSpotInfoModal.tsx:25-30 | qualité | bouton fermer (icône `X` seule) sans nom accessible → `aria-label={t('modal.close')}` | corrigé | b06cc14 |
| src/translations/{fr,en}.json (`add.info.tap_desc`) | i18n | le texte annonce un marqueur **vert** (« Un marqueur vert… » / « A green marker… ») alors que l'aperçu posé par `Map.tsx:326` est un rond **blanc cerclé de noir** (`bg-white border-4 border-slate-900`) | reporté | les fichiers de traduction sont réservés à 02-08 : valeur à corriger ci-dessous |

### Clés i18n à ajouter (consolidées par 02-08)

Aucune clé nouvelle : toutes les clés utilisées existent (contrat 02-02).

**Valeur à corriger (pour 02-08)** : `add.info.tap_desc` décrit un marqueur vert qui n'existe pas. Proposition :
- fr : « Un marqueur indique l'emplacement du spot choisi. »
- en : « A marker will pinpoint your chosen spot location. »

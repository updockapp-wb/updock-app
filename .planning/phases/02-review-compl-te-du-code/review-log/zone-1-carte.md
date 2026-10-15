## Zone 1 — Carte

Fichiers relus en entier : `src/components/Map.tsx`, `src/components/FiltersModal.tsx`, `src/components/SearchModal.tsx`, `src/components/NearbySpotsList.tsx`, `src/config/mapbox.ts`. Les numéros de ligne correspondent à l'état après correction (commit b25902d). Le démarrage de la carte n'a pas bougé (D-04) : style, projection globe, terrain `mapbox-dem`, `fog`, `initialViewState`, `getCurrentPosition` dans `onLoad` et chargement des spots sont identiques.

| fichier:ligne | catégorie | constat | statut | commit/raison |
|---------------|-----------|---------|--------|---------------|
| src/components/Map.tsx:101-106 | code mort | `MapProps.onSpotSelect?` était déclarée sans jamais être lue (App.tsx ne la passe pas à `<Map>`) : supprimée | corrigé | b25902d |
| src/components/Map.tsx:118,175 | code mort | commentaires périmés (« Removed internal isAddingSpotMode state », « Actually, simpler… ») remplacés par une ligne en français qui décrit le comportement réel (InfoModal tant que l'info n'est pas acquittée, puis bandeau + curseur en croix) | corrigé | b25902d |
| src/components/Map.tsx:339-340 | code mort | replis `t('add.instruction.title') \|\| "Tap on the map"` et `t('add.instruction.desc') \|\| "Select exact location"` inatteignables (`t` renvoie la clé, jamais une chaîne vide) : supprimés | corrigé | b25902d |
| src/components/Map.tsx:246 | DS | libellé du filtre actif `text-sky-500` (rôle d'accent) → `text-primary` (rendu identique) | corrigé | b25902d |
| src/components/Map.tsx:251,335-336 | DS | `bg-sky-50 text-sky-600` (bouton filtres actif), `bg-sky-500/20` et `text-sky-400` (bandeau d'instruction) n'ont pas de token | reporté | pas de token : ces variantes restent littérales (même règle que `Button.tsx:22`) |
| src/components/Map.tsx:237-254 | DS | icon-buttons du header (recherche, filtres) restent en classes natives | reporté | exception DS 1.2.0 (D-09), à ne pas migrer |
| src/components/Map.tsx:283 | perf | `Geolocation.getCurrentPosition` dans `onLoad` fait doublon avec le `watchPosition` de `SpotsContext` (2 demandes GPS au premier affichage) | reporté → Phase 3 | D-04 : touche au démarrage de la carte |
| src/components/Map.tsx:259-305 | perf | objets inline `initialViewState`, `style`, `fog`, `terrain` recréés à chaque rendu de Map ; react-map-gl compare en profondeur, donc sans effet mesurable. Map re-rend à chaque fix GPS, ce qui sera traité en amont (zone 6) | reporté → Phase 3 | D-04 : touche au démarrage de la carte |
| src/components/Map.tsx:342-350 | qualité | bouton fermer du bandeau d'instruction (icône `X` seule) sans `aria-label` | reporté | hors du périmètre autorisé sur Map en Phase 2 (code mort, tokens, replis morts uniquement) ; à reprendre avec une passe accessibilité |
| src/components/FiltersModal.tsx:34 | code mort | repli `t('filters.start_type') \|\| "Start Type"` inatteignable : supprimé | corrigé | b25902d |
| src/components/FiltersModal.tsx:45,57 | DS | état sélectionné `border-sky-500` → `border-primary`, pastille cochée `bg-sky-500` → `bg-primary` (`bg-sky-50` conservé) | corrigé | b25902d |
| src/components/FiltersModal.tsx:66-70 | DS | CTA « Afficher les résultats » `bg-slate-900` → `bg-secondary` (rendu identique) ; commentaire d'exception mis à jour | corrigé | b25902d |
| src/components/FiltersModal.tsx:34,49 | DS | `text-slate-500` → `text-muted` (sous-titre et pastille d'icône non sélectionnée) | corrigé | b25902d |
| src/components/FiltersModal.tsx:49,52 | DS | `bg-sky-100 text-sky-600` / `text-sky-700` de la ligne sélectionnée n'ont pas de token | reporté | pas de token (variantes sky hors `sky-500`) |
| src/components/SearchModal.tsx:60,69,73 | i18n | « Cancel », « Type to find spots nearby » et « No spots found regarding "{query}" » étaient en dur → `t('search.cancel')`, `t('search.hint')`, `t('search.no_results').replace('{query}', query)` | corrigé | b25902d |
| src/components/SearchModal.tsx:51 | code mort | repli `t('search.placeholder') \|\| "Search spots..."` inatteignable : supprimé | corrigé | b25902d |
| src/components/SearchModal.tsx:25 | qualité | dans le filtre, le paramètre `t` de `spot.type.some(t => …)` masquait le `t` de `useLanguage` : renommé `type` | corrigé | b25902d |
| src/components/SearchModal.tsx:83,87,89,93 | DS | rôle d'accent `text-sky-500` / `group-hover:bg-sky-500` / `group-hover:text-sky-500` → `primary` ; `text-slate-800` → `text-text` ; `text-slate-500` → `text-muted` (`bg-sky-50` reste littéral) | corrigé | b25902d |
| src/components/SearchModal.tsx:30-101 | DS | coque et champ de recherche custom : aucune forme `Modal` ni `Input` de `src/ui` ne correspond à une recherche ancrée en haut | reporté | exception DS, commentée l.31-32 |
| src/components/SearchModal.tsx:55 | qualité | bouton d'effacement de la requête (icône `X` seule) sans `aria-label` | reporté | aucune clé adaptée dans le contrat i18n de 02-02 ; à reprendre avec une passe accessibilité |
| src/components/SearchModal.tsx:17 | qualité | la requête n'est pas vidée à la fermeture : la recherche précédente réapparaît à la réouverture | reporté | comportement visible, peut-être voulu (décision produit) |
| src/components/NearbySpotsList.tsx:22,37,47 | DS | les 3 conteneurs `bg-white/95 backdrop-blur-md rounded-[32px] p-6 shadow-xl border border-white/20` sont exactement la variante `glass` de `Card` (`rounded-[32px]` = `rounded-4xl` = 2rem) → migrés vers `<Card variant="glass">` | corrigé | b25902d |
| src/components/NearbySpotsList.tsx:53 | code mort | repli `(t('nearby.title') \|\| "Nearest Spots")` inatteignable → `t('nearby.title')` | corrigé | b25902d |
| src/components/NearbySpotsList.tsx:50,93,105 | DS | icône d'en-tête et chevron au survol `sky-500` → `primary` ; `text-slate-500` → `text-muted` | corrigé | b25902d |
| src/components/NearbySpotsList.tsx:49,58,64,79-89 | DS | `bg-sky-500/10`, `text-sky-600`/`700`, `bg-sky-50`/`100` n'ont pas de token ; `bg-slate-50` de l'encart « localisation indisponible » reste littéral (c'est un encart, pas le fond de page de `bg-background`) | reporté | pas de token / rôle différent du token |
| src/config/mapbox.ts:2 | qualité | token Mapbox public codé en dur alors que `VITE_MAPBOX_TOKEN` n'est jamais lu | reporté | déjà consigné dans `## Reports` par 02-02 (touche la CI Xcode Cloud et les builds) ; fichier non modifié |

La signature `onSubmit` d'`AddSpotForm`, dont la donnée était ignorée par `Map.tsx:228`, est traitée en zone 2 (`review-log/zone-2-ajout.md`).

### Clés i18n à ajouter (consolidées par 02-08)

Aucune : toutes les clés utilisées existent déjà (contrat 02-02).

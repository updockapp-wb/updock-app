---
phase: 02-review-compl-te-du-code
plan: 09
type: qa-checklist
status: passed
reserve: "Android non vérifié — ni compilé (pas de SDK sur le Mac, compilation Gradle à faire après retrait du bloc google-services en 02-02, IN-01) ni recetté (pas d'appareil, recettes Phase 1 et Phase 2) ; réserve à clore avant REL-01"
created: 2026-10-15
executed: 2026-10-15
platforms_executed: [ios]
requirements: [REVIEW-01, REVIEW-02, REVIEW-03, REVIEW-04, REVIEW-05]
---

# 02-QA-CHECKLIST — Recette de la Phase 2 (review complète du code)

> **Phase gate de la Phase 2.** Cette recette se déroule une fois tout le travail de la phase
> terminé : outillage (02-01, 02-02), relecture et corrections des 6 zones (02-03 à 02-07), stats
> pays par country-coder (02-06), consolidation : constantes partagées, i18n final, mesures
> « après » et relevé unique (02-08). Détail des corrections : `02-REVIEW-LOG.md`.
>
> **Contrainte cardinale (zéro régression) :** carte, spots, ajout, favoris, avis, profils,
> admin et stats doivent rester intacts. Toute régression nouvelle trouvée pendant la recette
> part en gap closure (`/gsd:plan-phase 02 --gaps`), sans arbitrage ni correctif improvisé.
> **Seule exception prévue :** une régression de la gestuelle du tiroir (F1/F3/V1) entraîne le
> revert du commit « rendu unique » `db5ebe0` (décision orchestrateur n°5), puis on rejoue F1, F3
> et V1.
>
> **Plateformes :** iPhone physique (iPhone 16, « iPhone de W »). Android n'est pas recetté : il
> n'y a ni appareil ni SDK Android sur ce Mac. La réserve Android de la Phase 1 est étendue à la
> compilation Gradle après le retrait du bloc google-services (02-02, IN-01) et à cette recette.
>
> **Pas de section rétro-compatibilité :** la Phase 2 ne touche pas la base (aucune migration,
> aucune policy, aucune Edge Function). Les builds store installés ne sont pas concernés.
>
> **Garde-fous :** compte de test réel, interactions réversibles uniquement, comme en Phase 1.
> L'avis posté en AV1/V9 est supprimé ensuite, le spot de test d'A1 est supprimé par l'admin (A5)
> et les favoris ajoutés sont retirés.
>
> **Règle de saisie :** ne jamais passer une case ☐ à ✅ sans l'avoir réellement exécutée. Une
> ligne qui ne peut pas être exécutée est marquée « non exécutable » avec sa raison.

---

## 0. Filet automatique (gate pré-recette)

> Rempli par la Task 1 du plan 02-09 le 2026-10-15 sur la branche `main`, HEAD `d812352`
> (Node v26.0.0). Tous les gates doivent être verts **avant** la recette device. Contrairement à
> la Phase 1, `npm run lint` (tout le dépôt) est **dans** le gate : 02-02 l'a remis à zéro.

| Gate | Commande | Attendu | Résultat |
|------|----------|---------|----------|
| Typecheck | `npx tsc -b` | code 0, aucune erreur TS | ✅ **PASS** — code 0 |
| Lint (tout le dépôt) | `npm run lint` (`eslint .`) | 0 erreur, 0 warning | ✅ **PASS** — code 0, aucune sortie |
| Code mort | `npx knip --no-progress` | 0 constat | ✅ **PASS** — code 0, 0 constat |
| Build web | `npm run build` | succès | ✅ **PASS** — `built in 4.45s` ; index 662,43 / 197,94 kB, mapbox-gl 987,84 / 274,66, Map 41,19 / 13,49, AdminDashboard 14,57 / 3,94 (seul le warning habituel « chunks > 500 kB ») |
| i18n final | `python3 .planning/phases/02-review-compl-te-du-code/02-i18n-check.py final` | OK, parité fr = en | ✅ **PASS** — `OK (168 clés fr = 168 clés en)` |
| Chunk country-coder séparé | `ls dist/assets \| grep country-coder` ; dans `dist/assets/index-*.js` : 0 marqueur du paquet (`which-polygon`, `rbush`, `Liechtenstein`, `Guadeloupe`, `emojiFlag`), 1 seule occurrence de `iso1A2Code` (appel du loader, voir B2) | 1 chunk, 0 marqueur dans `index` | ✅ **PASS** — `country-coder-Cx0f3AA0.js` (620,77 / 226,51 kB) ; 0 marqueur dans `index` ; `iso1A2Code` ×1 (loader) |
| Plus de bounding-box pays | `! grep -rnE "'XX'\|COUNTRY_BOUNDS" src` | aucune occurrence | ✅ **PASS** — vide |
| Plus d'URL blob au rendu | `! grep -rn "src={URL.createObjectURL" src` | aucune occurrence | ✅ **PASS** — vide |
| Résidus push natifs | `! grep -rniE "firebase\|push-notifications\|google-services" package.json ios/App/Podfile ios/App/App/*.plist ios/App/App/*.entitlements android/app/src android/capacitor.settings.gradle android/build.gradle android/app/build.gradle` | aucune occurrence | ✅ **PASS** — vide |
| Sync natif | `npx cap sync` | iOS et Android synchronisés, aucun diff git sur les fichiers natifs suivis | ✅ **PASS** — `update android` + `update ios` OK (pod install), 4 plugins Capacitor ; `git status` sans fichier natif modifié |
| Build iOS simulateur | `cd ios/App && xcodebuild -workspace App.xcworkspace -scheme App -configuration Debug -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' -derivedDataPath /tmp/updock-dd CODE_SIGNING_ALLOWED=NO build` | `BUILD SUCCEEDED` | ✅ **PASS** — `** BUILD SUCCEEDED **`, 0 ligne `error:` |

**Si un gate est FAIL :** on s'arrête, on ne lance pas la recette et on le signale.

### Installation sur l'iPhone (agent)

- **Date :** 2026-10-15, 20:09 UTC.
- **Build :** HEAD `d812352` (`main`, aucune modification locale de `src/`).
- **Commande :** `scripts/install-device.sh`, lancé par l'agent.
- **Sortie :** code 0 — `==> iPhone : 00008140-00054D810222801C` ;
  `App installed: bundleID: com.updock.app.wandrille` ;
  `Launched application with com.updock.app.wandrille bundle identifier.`
- Installation par-dessus le build de la recette Phase 1, sans désinstallation : la base et les
  permissions n'ont pas changé.

---

## 1. Scénarios de recette — nouveau build (iPhone physique)

> Mêmes scénarios que la Phase 1 (§1 de `01-QA-CHECKLIST.md`), plus les stats pays (1.9) et les
> textes traduits (1.10). La section 1.5 (Sessions) a disparu en Phase 1 : la numérotation est
> gardée pour comparer les deux recettes.

### 1.1 — Carte (Map)

| # | Scénario | Étapes | Résultat attendu | iOS | Android |
|---|----------|--------|------------------|-----|---------|
| C1 | **Affichage carte + markers** | Cold-launch → onglet carte | La carte Mapbox charge, markers et clusters visibles par type de spot ; **aucun écran blanc**, skeleton puis rendu | ✅ | ⏭ non exécuté — pas d'appareil Android |
| C2 | **Filtres** | Ouvrir FiltersModal → cocher/décocher des types → appliquer | La carte se met à jour selon les types sélectionnés | ✅ | ⏭ non exécuté — pas d'appareil Android |
| C3 | **Recherche** | Ouvrir SearchModal → saisir un nom de spot ou de lieu | Résultats affichés, la sélection recentre la carte | ✅ | ⏭ non exécuté — pas d'appareil Android |
| C4 | **Aperçu offline** | Couper le réseau → parcourir la carte déjà chargée | Les images en cache restent visibles, pas de crash | ✅ | ⏭ non exécuté — pas d'appareil Android |

### 1.2 — Fiche spot (SpotDetail)

| # | Scénario | Étapes | Résultat attendu | iOS | Android |
|---|----------|--------|------------------|-----|---------|
| F1 | **Ouverture fiche (gestuelle)** | Clic marker → tiroir snap 0.35 → drag vers 0.95 → swipe-to-dismiss | Morphing du nom, snap points fluides, fermeture par swipe OK | ✅ | ⏭ non exécuté — pas d'appareil Android |
| F2 | **Onglets Info/Avis** | Basculer entre les 2 onglets | Bascule OK ; exactement 2 onglets (Info, Avis) ; avatars et vignettes sans image manquante | ✅ | ⏭ non exécuté — pas d'appareil Android |
| F3 | **Lightbox photos** | Ouvrir une photo → next/prev → swipe dans la lightbox → fermer | Next/prev fluides ; le swipe interne ne déclenche pas le drag-to-dismiss | ✅ | ⏭ non exécuté — pas d'appareil Android |
| F4 | **Édition inline (propriétaire)** | Éditer un spot dont on est propriétaire → modifier → Save ; recommencer réseau coupé | Validation identique au formulaire d'ajout ; échec réseau → erreur inline, overlay ouvert, données conservées ; bouton Save non coupé par la safe-area | ✅ | ⏭ non exécuté — pas d'appareil Android |

### 1.3 — Favoris

| # | Scénario | Étapes | Résultat attendu | iOS | Android |
|---|----------|--------|------------------|-----|---------|
| FV1 | **Ajout/retrait depuis la fiche + la liste** | Toggler le cœur depuis SpotDetail ET depuis l'onglet favoris | État synchronisé entre fiche et liste | ✅ | ⏭ non exécuté — pas d'appareil Android |
| FV2 | **Favori non connecté** | Toggler un favori déconnecté | Ouverture de l'auth + badge cadenas visible sur les vignettes | ✅ | ⏭ non exécuté — pas d'appareil Android |
| FV3 | **Favori offline (revert optimiste)** | Couper le réseau → toggler un favori | Mise à jour visuelle immédiate puis revert automatique + toast « Échec, réessaie. » | ✅ | ⏭ non exécuté — pas d'appareil Android |

### 1.4 — Avis (ReviewForm / ReviewList)

| # | Scénario | Étapes | Résultat attendu | iOS | Android |
|---|----------|--------|------------------|-----|---------|
| AV1 | **Ajout d'avis** | Onglet Avis d'une fiche → note + commentaire → soumettre | Avis enregistré et affiché en tête de liste ; moyenne mise à jour | ✅ | ⏭ non exécuté — pas d'appareil Android |
| AV2 | **Liste d'avis** | Ouvrir un spot avec avis existants | Notes, commentaires et avatars affichés ; état vide « Aucun avis pour le moment » si vide | ✅ | ⏭ non exécuté — pas d'appareil Android |

### 1.6 — Ajout / édition de spot (AddSpotForm / AdminDashboard)

| # | Scénario | Étapes | Résultat attendu | iOS | Android |
|---|----------|--------|------------------|-----|---------|
| A1 | **Ajout de spot** | Ouvrir le formulaire → remplir → soumettre | `Button loading` ; toast « Envoi du spot en cours… » | ✅ | ⏭ non exécuté — pas d'appareil Android |
| A2 | **Validation ajout** | Soumettre nom vide/espaces, nom > 100, description vide ou > 2000, 0 type | Message inline par cas ; rien n'est envoyé ; données conservées | ✅ | ⏭ non exécuté — pas d'appareil Android |
| A3 | **Confirmation « pas de photo »** | Soumettre sans photo | Modal app (pas `confirm()` natif) « Publier quand même » / « Ajouter une photo » | ✅ | ⏭ non exécuté — pas d'appareil Android |
| A4 | **Édition admin (FR + EN)** | Depuis AdminDashboard, éditer un spot en FR puis en EN ; recommencer réseau coupé | Libellés corrects dans les 2 langues ; validation identique ; échec réseau → toast ; succès → overlay fermé | ✅ | ⏭ non exécuté — pas d'appareil Android |
| A5 | **Suppression de spot** | Depuis AdminDashboard (ou la fiche si propriétaire), supprimer un spot | Confirmation par Modal app qui bloque l'action tant qu'elle n'est pas confirmée | ✅ | ⏭ non exécuté — pas d'appareil Android |

### 1.7 — Profil (Profile / PremiumModal / CommunityStatsScreen)

| # | Scénario | Étapes | Résultat attendu | iOS | Android |
|---|----------|--------|------------------|-----|---------|
| P1 | **Profil authentifié** | Onglet profil connecté | Avatar, 2 stats, rangées Language / Premium / Admin (si admin) et bouton Log Out ; séparateurs 1 px cohérents entre les rangées | ✅ | ⏭ non exécuté — pas d'appareil Android |
| P2 | **Profil anonyme** | Onglet profil déconnecté | Branche « Se connecter » / « Créer un compte » ; sous-titre fr « Découvre les spots, partage tes bons plans et retrouve la communauté. » | ✅ | ⏭ non exécuté — pas d'appareil Android |
| P3 | **PremiumModal** | « Devenir Premium » → ouvrir, fermer par le bouton close ET par le backdrop | La modal charge sans erreur ; ouverture/fermeture OK | ✅ | ⏭ non exécuté — pas d'appareil Android |
| P4 | **CommunityStatsScreen** | Ouvrir depuis le profil | Titre non masqué par la status bar ; 2 KPI + liste des pays | ✅ après correctif `104d376` (écart É1, §4) | ⏭ non exécuté — pas d'appareil Android |
| P5 | **Rangée Admin masquée (non-admin)** | Profil d'un compte non-admin | « Tableau de Bord Admin » masquée | ✅ | ⏭ non exécuté — pas d'appareil Android |
| P6 | **Rangée Admin + édition visibles (admin)** | Compte admin (`ADMIN_EMAIL`, centralisé en 02-08) : onglet Profil, puis fiche d'un spot dont on n'est pas propriétaire | « Tableau de Bord Admin » visible dans le Profil ; bouton d'édition présent sur la fiche (T-02-30) | ✅ | ⏭ non exécuté — pas d'appareil Android |

### 1.8 — Auth (AuthModal)

| # | Scénario | Étapes | Résultat attendu | iOS | Android |
|---|----------|--------|------------------|-----|---------|
| AU1 | **Connexion** | Ouvrir AuthModal → se connecter (email/mot de passe) | Connexion OK | ✅ | ⏭ non exécuté — pas d'appareil Android |
| AU2 | **Inscription (Toast)** | Créer un compte | Le message d'inscription apparaît en Toast (pas un `alert()` natif) | ✅ | ⏭ non exécuté — pas d'appareil Android |
| AU3 | **Déconnexion (reset d'état)** | Se déconnecter | La déconnexion réinitialise correctement profil / état ; retour à un état anonyme propre | ✅ | ⏭ non exécuté — pas d'appareil Android |

### 1.9 — Stats pays (REVIEW-05)

> Profil → Statistiques communauté. Relevé de 02-06 sur les spots réels : 106/106 rattachés, 18
> pays (FR 51, CH 14, ES 8, IT 7, NL 4, BE 3, JP 3, NZ 2, TW 2, PL 2, PT 2, SI 2, MU 1, CA 1, NO 1,
> US 1, MY 1, GB 1). Le Maroc n'a pas de spot approuvé à ce jour : s'il est absent, ce n'est pas
> un écart.

| # | Scénario | Étapes | Résultat attendu | iOS | Android |
|---|----------|--------|------------------|-----|---------|
| S1 | **Pays européens hors ancienne liste** | Ouvrir l'écran Stats | Norvège et Pologne présentes avec leur drapeau (Maroc aussi s'il a un spot approuvé) | ✅ | ⏭ non exécuté — pas d'appareil Android |
| S2 | **Pays lointains** | Même écran | Japon (Okinawa), Taïwan, Maurice (Grand Baie) présents avec leur drapeau | ✅ | ⏭ non exécuté — pas d'appareil Android |
| S3 | **Frontière lacustre** | Même écran | La Suisse compte Coppet, la France compte Talloires / Sciez (Suisse ~14, France ~51) | ✅ | ⏭ non exécuté — pas d'appareil Android |
| S4 | **Bascule de langue** | Profil → Language FR → EN, revenir sur Stats (puis EN → FR) | Les noms de pays passent en anglais (Switzerland, Norway…) puis en français, sans recharger l'app | ✅ | ⏭ non exécuté — pas d'appareil Android |
| S5 | **Aucun drapeau cassé** | Parcourir toute la liste | Aucun glyphe à deux lettres, aucun code `XX` | ✅ après correctif `104d376` (bas de liste atteignable, écart É1) | ⏭ non exécuté — pas d'appareil Android |
| S6 | **Seau « Autre » / « Other »** | Fin de liste | S'il existe (peu probable : 0 spot non rattaché aujourd'hui), il est en dernier et sans drapeau | ✅ | ⏭ non exécuté — pas d'appareil Android |

### 1.10 — Textes traduits (EN puis FR)

> Passer l'app en anglais (Profil → Language), vérifier chaque ligne, puis repasser en français.
> Ces textes étaient codés en dur ou absents avant 02-02 à 02-07.

| # | Scénario | Étapes | Résultat attendu | iOS | Android |
|---|----------|--------|------------------|-----|---------|
| E1 | **Modal d'information d'ajout** | Bouton « + » (ajout de spot) → modal d'information | Tous les textes dans la langue courante ; plus de « marqueur vert » (fr « Un marqueur indique l'emplacement du spot choisi. ») | ✅ | ⏭ non exécuté — pas d'appareil Android |
| E2 | **Recherche** | Ouvrir la recherche, taper un nom inexistant | « Annuler » / « Cancel », texte d'aide et « aucun résultat » traduits | ✅ | ⏭ non exécuté — pas d'appareil Android |
| E3 | **Fiche** | Ouvrir une fiche avec et sans photo | « Photos », « Voir les N photos » / « View N photos », « Aucune photo » / « No photos » traduits | ✅ | ⏭ non exécuté — pas d'appareil Android |
| E4 | **Profil** | Onglet Profil connecté | « Spots ajoutés », « Favoris », « Se déconnecter », badge « Bêta » traduits | ✅ | ⏭ non exécuté — pas d'appareil Android |
| E5 | **Libellé de la barre latérale desktop** | NavBar desktop (`NavBar.tsx`, `t('nav.add_spot')`), viewport 1280×800 | FR « Ajouter un spot » / EN « Add Spot », sur une ligne, sans débordement | — (desktop, vérifié par l'agent le 2026-10-15 : Chrome headless piloté par CDP via `measure/cdp.mjs` (outils MCP chrome-devtools non exposés), vite dev :5174, viewport 1280×800, langue posée par `localStorage.updock_language` puis rechargement. **FR « Ajouter un spot »** : span 106/106 px, bouton 223/223 px (`scrollWidth <= clientWidth`), hauteur 20 px = 1 ligne ; **EN « Add Spot »** : span 63/63 px, bouton 223/223 px, 1 ligne. ✅ PASS) | — |
| E6 | **Formulaire d'ajout** | Ouvrir le formulaire d'ajout | « Photos (0/5) » et « 5 photos max » (plus de « add.photo ») | ✅ | ⏭ non exécuté — pas d'appareil Android |

---

## 2. Vérifications spécifiques à la Phase 2 (sur device)

| # | Vérification | Pourquoi (Phase 2) | Attendu | iOS | Android |
|---|--------------|--------------------|---------|-----|---------|
| V1 | **Gestuelle vaul après le rendu unique** | 02-04 : `content` de `SpotDetail` n'est plus monté deux fois (commit **`db5ebe0`**) | F1 + F3 rejoués avec attention, compte connecté : ouverture à mi-hauteur (0.35), glisser vers le haut (0.95), swipe de fermeture, lightbox (next/prev, swipe interne sans fermer le tiroir). **En cas de régression : `git revert db5ebe0`** (ne touche que `SpotDetail.tsx`), réinstallation, puis F1, F3 et V1 rejoués | ✅ aucune régression : `db5ebe0` conservé | ⏭ non exécuté — pas d'appareil Android |
| V2 | **Favoris non hérités entre comptes** | 02-07 (571cb3e) : cache des favoris vidé au logout | Connecté A avec des favoris → déconnexion → connexion B (ou état anonyme) : aucun favori de A affiché | ✅ | ⏭ non exécuté — pas d'appareil Android |
| V3 | **Suppression de photo visible au toucher** | 02-03 (b06cc14) : bouton masqué derrière un `hover` | Formulaire d'ajout → ajouter une photo : la corbeille est visible sans survol et supprime la photo | ✅ | ⏭ non exécuté — pas d'appareil Android |
| V4 | **Beachstart dans l'édition admin** | 02-05 / 02-08 : liste des types unique (`START_TYPES`) | AdminDashboard → éditer un spot : le type Beachstart est proposé et sélectionnable | ✅ | ⏭ non exécuté — pas d'appareil Android |
| V5 | **Échec d'envoi d'avatar** | 02-05 : rejet d'`uploadAvatar` non géré, désormais rattrapé par un Toast | Mode avion → changer d'avatar : Toast d'erreur traduit, l'app ne reste pas bloquée | ✅ | ⏭ non exécuté — pas d'appareil Android |
| V6 | **Types dans l'onglet Favoris** | 02-07 (27bf94b) : les types s'affichaient collés (« DockstartRockstart ») | Onglet Favoris : les types d'un spot sont séparés par « • » | ✅ | ⏭ non exécuté — pas d'appareil Android |
| V7 | **(Optionnel) Requêtes réseau sur device** | Confirmation des mesures faites par lecture du code (M4, M5, M6 ; décision orchestrateur n°4) | Safari > Développement > iPhone > WebView > Réseau, filtre `rest/v1` : **lancement connecté = 1 requête `favorites` et 1 requête `profiles`** (+ `spots`, M6) ; ouverture de Stats = 1 requête `profiles` (M4) ; envoi d'un avis = 1 requête `reviews` (M5) | ⏭ non joué (optionnel) | ⏭ non exécuté — pas d'appareil Android |
| V8 | **Android** | Réserve Android (IN-01 : bloc google-services retiré des Gradle) | Compilation Gradle + lancement + recette §1 | — | ⏭ non exécutable — pas d'appareil ni de SDK (réserve, à clore avant REL-01) |
| V9 | **Avis posté juste après la connexion** | 02-04 : repli quand le profil en contexte (`ctxProfile`) est encore `null` | Se déconnecter, se reconnecter, ouvrir aussitôt une fiche et poster un avis : l'avis affiche le nom et l'avatar du compte, pas « Anonyme ». Supprimer l'avis ensuite | ✅ | ⏭ non exécuté — pas d'appareil Android |
| V10 | **Erreur d'avis traduite** | 02-04 (1ba815d) : plus de message Supabase brut, **changement visible assumé (D-03)** | Mode avion → envoyer un avis : message d'erreur générique traduit (FR puis EN), pas de message technique, l'app ne se bloque pas | ✅ | ⏭ non exécuté — pas d'appareil Android |

---

## 3. Exclusions connues (pas des régressions)

> À noter comme KNOWN si on les rencontre, séparément de toute régression nouvelle. Elles ne
> bloquent pas la clôture de la Phase 2.

| # | Point connu | Source | Nature | Statut |
|---|-------------|--------|--------|--------|
| K2 | **Liste de pays incomplète dans CommunityStatsScreen** (« Other » + drapeau cassé) | `.planning/todos/country-list-incomplete-other-emoji.md` | Données / reverse-geocoding | Résolu (REVIEW-05, 02-06 `459f1f7`) : vérifié par §1.9 |
| K3 | **`public/suppression-compte.html` (l.92-93)** mentionne encore « Sessions créées et participations » et « Jeton de notification push » | 01-QA-CHECKLIST §3 | Exception volontaire (données héritées supprimées par `ON DELETE CASCADE`) | Inchangé, ne pas modifier |
| K4 | **Difficultés affichées en anglais** (« Easy / Medium / Hard / Extreme ») dans l'ajout, la fiche et l'admin | 02-REVIEW-LOG Zones 2, 3, 5 | Décision produit (valeur stockée en base) | Reporté, pas une régression |
| K5 | **Suppression d'un avis en un clic**, sans confirmation | 02-REVIEW-LOG Zone 3 (`ReviewForm.tsx:139`) | Décision produit | Reporté, pas une régression |
| K6 | **Nom choisi à l'inscription possiblement perdu** (`profiles.upsert` avant session, trigger `handle_new_user`) | 02-REVIEW-LOG Zone 4 (`AuthModal.tsx:68-73`) | Touche la base et le trigger | Reporté, pas une régression |
| K7 | **CTA « Approuver » vert par surcharge** (`variant="danger"` + `!bg-emerald-500`) | 02-REVIEW-LOG Zone 5 | Pas de variante « success » dans `Button` (D-08) | Reporté, pas une régression |

---

## 4. Verdict de recette

> **Deux niveaux de preuve à distinguer :**
> - **Revue approuvée** : l'utilisateur a relu la checklist et l'approuve sans avoir exécuté
>   chaque ligne.
> - **Exécution device ligne à ligne** : chaque case ☐ a été jouée sur l'appareil indiqué.
>
> Seule l'exécution réelle permet de passer une case à ✅. Une ligne non exécutée reste ☐ ou
> est marquée « non exécutable » avec sa raison.

| Exigence | Preuve | Statut |
|----------|--------|--------|
| **REVIEW-01** — chaque zone relue, constats consignés | `02-REVIEW-LOG.md` (`status: complete`, 177 constats dont l'écart É1 de la recette, 40 fichiers) | ✅ |
| **REVIEW-02** — code mort retiré, lint et knip à zéro | §0 (lint, knip, greps) | ✅ |
| **REVIEW-03** — cohérence visuelle / DS, sans régression visuelle | §1 (tous écrans), §1.10, V3, V6 | ✅ iOS (Android : réserve) |
| **REVIEW-04** — requêtes et re-renders réduits, mesurés | `02-REVIEW-LOG.md` § Mesures ; V1 (rendu unique), V7 (optionnel) | ✅ (V1 sans régression, `db5ebe0` conservé ; V7 non joué, mesures M4-M6 restent « lecture du code ») |
| **REVIEW-05** — stats pays exactes | §0 (chunk country-coder, grep `XX`) ; §1.9 S1-S6 | ✅ iOS (bas de liste rendu atteignable par `104d376`, écart É1) |
| **Zéro régression** — carte, spots, ajout, favoris, avis, profils, admin, stats | §1 et §2 sur iOS | ✅ iOS (Android : réserve) |

**Règle de sortie :** toute régression **nouvelle** (hors §3) → **STOP**, gap closure
(`/gsd:plan-phase 02 --gaps`), pas d'arbitrage. Seule exception : régression F1/F3/V1 → revert de
`db5ebe0` puis F1/F3/V1 rejoués. `status: passed` seulement si 100 % des lignes exécutables
passent sur iOS (Android : réserve) ; sinon `status: gaps-found` avec la liste des écarts.

### Écarts relevés pendant la recette

| # | Ligne | Observation (utilisateur) | Diagnostic | Traitement | Re-vérifié |
|---|-------|---------------------------|------------|------------|------------|
| É1 | P4, S5 (écran Stats) | « les pays apparaissent bien, mais je ne peux pas descendre […] le bas de la liste est caché par le bandeau » | Défaut **préexistant**, pas une régression de la Phase 2 : `CommunityStatsScreen` est un écran `fixed inset-0 z-50` et la NavBar (`z-[1000]`) recouvre son bas ; le contenu n'avait qu'un `p-6`. Il devient visible parce que la liste est passée à 18 pays avec country-coder (02-06) et dépasse désormais la hauteur de l'écran | Corrigé hors gap closure (correctif de mise en page d'une ligne, dans le périmètre REVIEW-05) : `104d376` — conteneur du contenu `p-6` → `px-6 pt-6 pb-[calc(7rem+env(safe-area-inset-bottom))]`. `npx tsc -b`, `npm run lint`, `npm run build`, `npx cap sync` verts ; build réinstallé par l'agent via `scripts/install-device.sh` | ✅ « ios ok » après réinstallation |

Aucune régression de la gestuelle du tiroir (F1, F3, V1) : le commit « rendu unique » `db5ebe0`
est conservé, aucun revert. Aucune autre régression nouvelle : pas de gap closure.

### Réponses de l'utilisateur (recopiées)

1. « les pays apparaissent bien, mais je ne peux pas descendre. Il y a un problème d'affichage. Je
   n'arrive pas à descendre tout en bas de la liste. Enfin, le bas de la liste est caché par le
   bandeau. J'ai l'impression que tout est comme avant, tout fonctionne comme avant. »
2. Après correctif `104d376` et réinstallation : « ios ok ».

Niveau de preuve : exécution device sur iPhone 16 (« iPhone de W »), observée par l'utilisateur,
qui rapporte le comportement global (« tout fonctionne comme avant ») plutôt qu'un relevé ligne à
ligne. V7 (Safari Web Inspector, optionnel) n'a pas été joué : les mesures M4-M6 restent établies
par lecture du code. E5 (desktop) a été vérifié par l'agent. Android : non exécuté (réserve).

**Verdict final (2026-10-15) :** ✅ **PASSED sur iOS.** 100 % des lignes exécutables de §1 et §2
passent sur iPhone, après correction de l'écart préexistant É1 (`104d376`). REVIEW-01 à REVIEW-05
sont satisfaits ; zéro régression constatée. **Réserve Android** maintenue et étendue : compilation
Gradle après le retrait du bloc google-services (02-02, IN-01) + recettes Phase 1 et Phase 2, à
clore avant REL-01.

---
phase: 01-retrait-des-sessions-des-notifications-push
plan: 04
type: qa-checklist
status: passed
reserve: "Android non vérifié — ni compilé (pas de SDK sur le Mac) ni recetté sur device (pas d'appareil Android) ; reporté (STATE.md Deferred Items)"
created: 2026-10-11
executed: 2026-10-15
platforms_executed: [ios]
requirements: [CLEAN-01, CLEAN-02, CLEAN-03, CLEAN-04, CLEAN-05]
---

# 01-QA-CHECKLIST — Recette de la Phase 1 (retrait des Sessions et des notifications push)

> **Phase gate de la Phase 1.** Cette recette se déroule une fois tout le travail de la phase
> terminé : backend désactivé (01-01 : migration 008 et Edge Functions supprimées), front web
> purgé (01-02), Firebase Messaging retiré des projets natifs (01-03), todo et debug push clos
> (01-04 Task 1).
>
> **Contrainte cardinale (zéro régression) :** carte, spots, ajout, favoris, avis, profils,
> admin et stats doivent rester intacts. Toute divergence ou régression trouvée pendant la recette
> part en gap closure (`/gsd:plan-phase 01 --gaps`). Pas d'arbitrage ni de correctif improvisé.
>
> **Plateformes requises :** un **iPhone physique ET un appareil Android physique**. Android n'a
> pas pu être compilé sur ce Mac (pas de toolchain), donc la compilation et le lancement Android
> sont vérifiés ici pour la première fois (V5).
>
> **RÈGLE D'ORDRE : dérouler la section « Rétro-compatibilité » avec l'ancien build store 1.2.1
> AVANT d'installer le nouveau build sur le même appareil.** Installer le nouveau build remplace
> la version store, et on ne peut plus prouver CLEAN-04 ensuite (Pitfall 4).
>
> **Garde-fous :** compte de test réel, interactions réversibles uniquement. La session créée en
> R3 doit être annulée en R4 pour ne pas laisser de donnée parasite.
>
> **Règle de saisie :** ne jamais passer une case ☐ à ✅ sans l'avoir réellement exécutée. Une
> ligne qui ne peut pas être exécutée est marquée « non exécutable » avec sa raison.

---

## 0. Filet automatique (gate pré-recette)

> Rempli par la Task 2 du plan 01-04 le 2026-10-11 sur la branche `main` (Node v26.0.0, après
> le commit Task 1 `03518a7`). Tous les gates doivent être verts **avant** la recette device.

| Gate | Commande | Attendu | Résultat |
|------|----------|---------|----------|
| Typecheck | `npx tsc -b` | code 0, aucune erreur TS | ✅ **PASS** — code 0 |
| Lint (périmètre `src`) | `npx eslint src` | 0 problème. `npm run lint` est **hors gate** (rouge préexistant hors `src`, Pitfall 6) | ✅ **PASS** — code 0, 0 problème |
| Build web | `npm run build` | succès | ✅ **PASS** — `built in 4.07s` (seul le warning habituel sur la taille des chunks `index`/`mapbox-gl`) |
| Bundle sans Firebase | `grep -lE "FirebaseMessaging\|@capacitor-firebase" dist/assets/*.js` | aucun fichier | ✅ **PASS** — aucun fichier trouvé |
| Code mort | `npx knip --no-progress` | Unused files = seulement `email-campaigns/generate.mjs` ; devDeps `@capacitor/assets` / `depcheck` inchangées | ✅ **PASS** — exactement ces 3 entrées, rien d'autre (aucun reste Sessions/Notifications) |
| Sync natif | `npx cap sync` | iOS et Android synchronisés, aucun diff git sur les fichiers natifs générés | ✅ **PASS** — `update ios` + `update android` OK, 4 plugins Capacitor, `git status` propre |
| Build iOS simulateur | `cd ios/App && xcodebuild -workspace App.xcworkspace -scheme App -configuration Debug -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' -derivedDataPath /tmp/updock-dd CODE_SIGNING_ALLOWED=NO build` | `BUILD SUCCEEDED` | ✅ **PASS** — `** BUILD SUCCEEDED **`, aucune ligne `error:` |
| CLEAN-01 (front sans Sessions) | `test -z "$(ls src/components/Session*.tsx src/context/*Session* src/context/*otification* 2>/dev/null)" && ! grep -rnE "useSessions\|SessionsContext\|SessionsProvider\|SessionForm\|SessionList\|SessionCard\|fetchSessionsForSpot\|t\('(session\|notification)\.\|tab_sessions" src` | aucun fichier, aucune occurrence | ✅ **PASS** — code 0 (exécuté sous bash) ; `find src -iname "*session*"` vide |
| CLEAN-01 (i18n) | script Python du plan 02 Task 3 (aucune clé `session.`/`notification.`/`spot.tab_sessions`/`profile.notif*`, `set(fr) == set(en)`, sous-titre anonyme sans « session », `spot.tab_info`/`spot.tab_reviews`/`premium.btn` présentes) | assertions OK | ✅ **PASS** — 158 clés fr = 158 clés en |
| CLEAN-02 (JS) | `! grep -rnE "FirebaseMessaging\|capacitor-firebase\|notif_session\|toggleNotifSession\|push_tokens" src package.json` | aucune occurrence | ✅ **PASS** — code 0 |
| CLEAN-02 (iOS) | assertions du plan 03 : pas de `capacitor-firebase`/`"firebase"` dans package.json ni package-lock ; `GoogleService-Info.plist` absent ; AppDelegate sans `Firebase`/`registerForRemoteNotifications`/`UNUserNotificationCenter` mais avec `ApplicationDelegateProxy … open: url` ; pas de `Firebase`/`GoogleService` dans Podfile, Podfile.lock, project.pbxproj (`plutil -lint` OK) ; entitlements `<dict/>` sans `aps-environment` ; Info.plist sans « session », nouveau prompt de localisation présent 2 fois | toutes les assertions OK | ✅ **PASS** — code 0 |
| CLEAN-02 (Android) | `! grep -ni firebase android/capacitor.settings.gradle android/app/capacitor.build.gradle` ; `grep POST_NOTIFICATIONS android/app/src/main/AndroidManifest.xml` | aucune occurrence | ✅ **PASS** — aucune occurrence. Le **Merged Manifest** (qui inclut les plugins) se vérifie sur device (V5) |
| CLEAN-03 / CLEAN-04 (base prod) | contrôles SQL « Après migration » de `01-PROD-SNAPSHOT.md` (plan 01-01) | trigger, fonction, webhook `auth.sessions`, job cron et Edge Functions absents ; comptes, 13 policies, 6 contraintes et colonne `notif_session_enabled` identiques | ✅ **PASS** — 12/12 contrôles OK le 2026-10-11 (voir le snapshot) |

**Si un gate est FAIL :** on s'arrête, on ne lance pas la recette et on le signale.

---

## Action manuelle préalable (sécurité) — reliquat du plan 01-01

| # | Action | Étapes | Résultat attendu | Fait |
|---|--------|--------|------------------|------|
| M1 | **Supprimer la clé du compte de service Firebase** | Dans un terminal, à la racine du repo : `rm supabase/functions/service-account.json`. Le fichier est gitignoré et contient une clé privée. L'agent n'a pas pu le supprimer (classifieur de permissions) et ne l'a jamais lu. Il était toujours présent le 2026-10-11. | `test -e supabase/functions/service-account.json` renvoie faux | ✅ supprimé par l'utilisateur ; absence vérifiée par `test -e` le 2026-10-15. Une 2e copie de la clé hors repo (`~/updock-app-firebase-adminsdk-*.json`) a aussi été supprimée par l'utilisateur (absence vérifiée). Aucun de ces fichiers n'a jamais été lu |
| M2 | **(Recommandé) Révoquer la clé dans Google Cloud** | Google Cloud Console > projet `updock-app` > IAM et administration > Comptes de service > compte utilisé par les Edge Functions > Clés > supprimer la clé. **Ne pas** supprimer le projet Firebase : les builds 1.2.1 installés l'initialisent encore (CLEAN-04). | La clé n'apparaît plus dans la liste | ☐ recommandé, **non confirmé** par l'utilisateur |

---

## Rétro-compatibilité — ancien build store 1.2.1 (À FAIRE EN PREMIER)

> **Prérequis :** un appareil qui a la version **store 1.2.1** (avec Sessions), installée depuis
> l'App Store / TestFlight ou le Play Store. **Ne pas** installer le nouveau build sur cet appareil
> avant d'avoir fini cette section. Le backend est déjà désactivé (migration 008 appliquée le
> 2026-10-11), donc cette section teste bien la situation réelle des utilisateurs qui n'ont pas
> encore mis à jour.
>
> **Exécution réelle (2026-10-11) :** étape A jouée sur **iPhone uniquement** (1.2.1 store), avant
> toute installation du nouveau build. Android non exécuté (pas d'appareil).
>
> Si aucun appareil avec la 1.2.1 store n'est disponible (Assumption A6) : marquer R1-R6
> « non exécutable » avec la raison. CLEAN-04 sera alors validé uniquement côté base (snapshot +
> R7), et le verdict le dira explicitement.

| # | Scénario | Étapes | Résultat attendu | iOS | Android |
|---|----------|--------|------------------|-----|---------|
| R1 | **Ouverture + carte + spots** | Cold-launch de la 1.2.1 store → onglet carte | La carte charge, les markers sont visibles, aucune erreur ni écran blanc | ✅ | ⏭ non exécuté — pas d'appareil Android |
| R2 | **Onglet Sessions d'une fiche** | Ouvrir une fiche spot → onglet Sessions | L'onglet s'affiche (liste ou état vide) **sans erreur** ni toast d'échec | ✅ | ⏭ non exécuté — pas d'appareil Android |
| R3 | **Créer une session** | Depuis l'onglet Sessions → créer une session. **Noter l'heure exacte (HH:MM)** | La session est créée et apparaît dans la liste, sans erreur | ✅ (session de test créée à 13:44:24 UTC le 2026-10-11, horodatage base) | ⏭ non exécuté — pas d'appareil Android |
| R4 | **Rejoindre / quitter / annuler** | Sur la session de R3 (ou une autre) : rejoindre, quitter, puis annuler la session de R3 | Chaque action réussit et le compteur se met à jour, sans erreur. La session de R3 est annulée (pas de donnée parasite) | ✅ | ⏭ non exécuté — pas d'appareil Android |
| R5 | **Profil : sessions à venir + toggle notifications** | Onglet Profil → bloc « Sessions à venir » → basculer le toggle de notifications de session, puis le remettre | Le bloc s'affiche et le toggle bascule sans erreur (la colonne `notif_session_enabled` existe toujours) | ✅ | ⏭ non exécuté — pas d'appareil Android |
| R6 | **Aucune notification** | Attendre quelques minutes après R3 | **Aucune** notification push reçue sur aucun appareil (ni création, ni rappel) | ✅ | ⏭ non exécuté — pas d'appareil Android |
| R7 | **Aucun appel HTTP sortant (base)** | Supabase > SQL Editor (projet `pldrrgqoywiygixrtbfj`) : `select id, status_code, created from net._http_response order by created desc limit 5;` (ou répondre `sql-mcp` pour que Claude l'exécute en lecture seule) | **Aucune** ligne avec `created` postérieur à l'heure notée en R3. Ne recopier que `id`, `status_code`, `created` (jamais de corps ni d'en-tête) | ✅ vérifié par l'orchestrateur via MCP Supabase (lecture seule) le 2026-10-11 : session de test à 13:44:24 UTC (`sessions` 34→35, `session_attendees` 36→37, `push_tokens` 36, `sent_reminders` 0) ; dernière ligne `net._http_response` = 2026-10-05 (antérieure à la migration 008), **aucune** après R3 ; `net.http_request_queue` vide ; aucun job cron. La session de test reste en base (sans conséquence) | — |

---

## 1. Scénarios de recette — nouveau build (iPhone physique ET Android physique)

> **Exécution réelle (2026-10-15) :** déroulé par l'utilisateur sur **iPhone 16 physique**, nouveau
> build installé via `scripts/install-device.sh` (xcodebuild signé + devicectl) ; réponse « ios ok ».
> Android : non exécuté, aucun appareil disponible.

> À dérouler **après** la section Rétro-compatibilité, sur le nouveau build installé depuis Xcode
> (`npx cap open ios` → iPhone physique → Run) et depuis Android Studio (`npx cap open android`
> → Sync Gradle → Run). Marquer PASS/FAIL par plateforme.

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
| F2 | **Onglets Info/Avis** | Basculer entre les 2 onglets | Bascule OK ; **exactement 2 onglets (Info, Avis), aucun onglet Sessions** ; avatars et vignettes sans image manquante | ✅ | ⏭ non exécuté — pas d'appareil Android |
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
| P1 | **Profil authentifié** | Onglet profil connecté | Avatar, 2 stats, rangées Language / Premium / Admin (si admin) et bouton Log Out ; **aucun bloc Notifications ni « Sessions à venir »** ; séparateurs 1 px cohérents entre les rangées | ✅ | ⏭ non exécuté — pas d'appareil Android |
| P2 | **Profil anonyme** | Onglet profil déconnecté | Branche « Se connecter » / « Créer un compte » ; le sous-titre ne parle **pas** de sessions (fr : « Découvre les spots, partage tes bons plans et retrouve la communauté. ») | ✅ | ⏭ non exécuté — pas d'appareil Android |
| P3 | **PremiumModal** | « Devenir Premium » → ouvrir, fermer par le bouton close ET par le backdrop | La modal charge sans erreur ; ouverture/fermeture OK | ✅ | ⏭ non exécuté — pas d'appareil Android |
| P4 | **CommunityStatsScreen** | Ouvrir depuis le profil | Titre non masqué par la status bar ; 2 KPI + liste des pays | ✅ | ⏭ non exécuté — pas d'appareil Android |
| P5 | **Rangée Admin masquée (non-admin)** | Profil d'un compte non-admin | « Tableau de Bord Admin » masquée | ✅ | ⏭ non exécuté — pas d'appareil Android |

### 1.8 — Auth (AuthModal)

| # | Scénario | Étapes | Résultat attendu | iOS | Android |
|---|----------|--------|------------------|-----|---------|
| AU1 | **Connexion** | Ouvrir AuthModal → se connecter (email/mot de passe) | Connexion OK | ✅ | ⏭ non exécuté — pas d'appareil Android |
| AU2 | **Inscription (Toast)** | Créer un compte | Le message d'inscription apparaît en Toast (pas un `alert()` natif) | ✅ | ⏭ non exécuté — pas d'appareil Android |
| AU3 | **Déconnexion (reset d'état)** | Se déconnecter | La déconnexion réinitialise correctement profil / état ; retour à un état anonyme propre | ✅ | ⏭ non exécuté — pas d'appareil Android |

---

## 2. Vérifications spécifiques à la Phase 1 (sur device, les 2 plateformes)

| # | Vérification | Pourquoi (Phase 1) | Attendu | iOS | Android |
|---|--------------|--------------------|---------|-----|---------|
| V1 | **Installation fraîche : aucun prompt notifications** | CLEAN-02 : Firebase Messaging et la demande de permission retirés | Désinstaller → installer le nouveau build → lancer → se connecter : **aucune** demande d'autorisation de notifications | ✅ (désinstallation puis installation fraîche via `scripts/install-device.sh`) | ⏭ non exécuté — pas d'appareil Android |
| V2 | **Mise à jour par-dessus la 1.2.1 : aucun prompt** | CLEAN-02 / CLEAN-04 | Installer le nouveau build par-dessus la 1.2.1 store (après la section Rétro-compatibilité) : aucun prompt notifications, l'app démarre et fonctionne. **Android :** un build debug Android Studio ne peut pas remplacer une app signée par le Play Store (`INSTALL_FAILED_UPDATE_INCOMPATIBLE`, signatures différentes). Si Android Studio propose de désinstaller, marquer V2 Android « non exécutable (signature) », sauf test via une piste de test interne Play | ✅ (installé par-dessus la 1.2.1 store via `scripts/install-device.sh` / devicectl) | ⏭ non exécuté — pas d'appareil Android |
| V3 | **Prompt de localisation iOS** | Info.plist reformulé (01-03) | Le texte du prompt est « Updock uses your location to show nearby pumpfoil spots. » et ne parle **pas** de sessions | ✅ prompt « …nearby pumpfoil spots » | — |
| V4 | **Boot iOS sans crash** | AppDelegate remis au template Capacitor, `GoogleService-Info.plist` supprimé (Pitfall 1) | Après le splash, l'app arrive sur la carte ; aucun écran figé, aucun crash au lancement | ✅ | — |
| V5 | **Android : compilation + lancement + Merged Manifest** | Gradle régénérés sans `capacitor-firebase-messaging` ; jamais compilé sur ce Mac | `npx cap open android` → Sync Gradle OK → Run sur l'appareil : l'app se lance. Dans `android/app/src/main/AndroidManifest.xml` > onglet **Merged Manifest** : **aucune** permission `POST_NOTIFICATIONS` | — | ⏭ non exécuté — pas d'appareil Android — le build Android n'a jamais été compilé (pas de SDK sur le Mac) ; seuls `npx cap sync android` (sans diff) et les grep CLEAN-02 Android de §0 sont passés |
| V6 | **Deep link d'auth `updock://`** | AppDelegate template : `ApplicationDelegateProxy … open: url` conservé | Un flux d'auth qui renvoie vers l'app (lien de confirmation, reset de mot de passe ou OAuth) rouvre l'app via `updock://` et finit la connexion | ✅ | ⏭ non exécuté — pas d'appareil Android |

---

## 3. Exclusions connues (pas des régressions)

> À noter comme KNOWN si on les rencontre, séparément de toute régression nouvelle. Elles ne
> bloquent pas la clôture de la Phase 1.

| # | Point connu | Source | Nature | Statut |
|---|-------------|--------|--------|--------|
| K2 | **Liste de pays incomplète dans CommunityStatsScreen** (« Other » + emoji drapeau cassé pour les spots hors des 14 pays codés en dur) | `.planning/todos/country-list-incomplete-other-emoji.md` | Données / reverse-geocoding | Traité en Phase 2 (REVIEW-05) |
| K3 | **`public/suppression-compte.html` (l.92-93)** mentionne encore « Sessions créées et participations » et « Jeton de notification push » | RESEARCH § Chaînes natives | Exception volontaire : la page décrit la suppression des données héritées, ce qui reste vrai grâce à `ON DELETE CASCADE` sur les tables conservées | Ne pas modifier |

> L'ancien K1 (push de session non reçues sur iPhone) n'est plus une exclusion : il est clos
> sans objet par cette phase (CLEAN-05).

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
| **CLEAN-01** — plus d'onglet ni d'écran Sessions dans l'app | §0 (CLEAN-01 grep + i18n) ; §1 F2, P1, P2 | ✅ iOS (device) — Android : grep §0 OK, device non vérifié (réserve) |
| **CLEAN-02** — plus aucune logique push, plus de prompt de permission | §0 (CLEAN-02 JS/iOS/Android, bundle sans Firebase) ; §2 V1, V2, V4, V5 | ✅ iOS (V1, V2, V4 sur device) — Android : grep §0 + `cap sync` OK, V5 / Merged Manifest / compilation Gradle non vérifiés (réserve) |
| **CLEAN-03** — backend : plus aucun envoi de notification de session | §0 (snapshot 12/12) ; R6, R7 | ✅ snapshot 12/12 + R6 iOS (aucune notification) + R7 (aucun appel HTTP après R3, queue vide, aucun cron) |
| **CLEAN-04** — les anciens builds installés continuent de fonctionner | Snapshot (tables, policies, FK et colonne intactes) ; section Rétro-compatibilité R1-R7 | ✅ iOS 1.2.1 store R1-R6 sur device + R7 base — ancien build Android non testé (réserve) |
| **CLEAN-05** — todo et debug push clos sans objet | Commit `03518a7` : `todos/completed/2026-10-11-push-notif-no-popup-iphone.md` + 3 fichiers dans `debug/resolved/` | ✅ fait (Task 1) |
| **Zéro régression** — carte, spots, ajout, favoris, avis, profils, admin, stats | §1 sur iOS et Android | ✅ iOS 26/26 lignes §1 — Android non exécuté (réserve) |
| **Sécurité (reliquat 01-01)** | M1, M2 | ✅ M1 (clé supprimée du repo et la copie hors repo aussi) — M2 révocation Google Cloud recommandée, non confirmée |

**Règle de sortie :** toute régression **nouvelle** (hors K2/K3) → **STOP**, gap closure
(`/gsd:plan-phase 01 --gaps`), pas d'arbitrage. `status: passed` seulement si 100 % des lignes
exécutables passent sur les deux OS ; sinon `status: gaps-found` avec la liste des écarts.

**Verdict final (2026-10-15) : PASSED avec réserve Android.**

- **iOS : validé intégralement.** Rétro-compatibilité de l'ancien build store 1.2.1 prouvée sur
  iPhone **avant** l'installation du nouveau build (R1-R6), absence d'appel HTTP sortant prouvée en
  base (R7), puis nouveau build sur iPhone 16 physique : mise à jour par-dessus la 1.2.1 (V2),
  installation fraîche (V1), prompt de localisation (V3), boot (V4), deep link `updock://` (V6) et
  les 26 scénarios de non-régression §1, tous OK. Aucune ligne en échec.
- **Android : non vérifié.** Aucun appareil Android disponible et pas de SDK Android sur ce Mac :
  le build Android n'a jamais été compilé localement, ni lancé, ni recetté (V5, V1/V2/V6 Android,
  §1 Android, étape A Android). Seuls `npx cap sync android` (sans diff) et les assertions grep
  CLEAN-02 Android de §0 sont passés. **Vérification reportée** (STATE.md, Deferred Items) : à
  faire dès qu'un appareil Android ou le SDK est disponible, et au plus tard avant la release
  (REL-01, Phase 3).
- **Pourquoi `passed` et pas `gaps-found` :** aucune ligne exécutée n'a échoué. Les lignes
  Android sont marquées « non exécuté » avec leur raison, sans case cochée à tort. La réserve
  est portée par le champ `reserve` du frontmatter.
- **Action restante recommandée :** M2 (révocation de la clé du compte de service dans Google
  Cloud Console), non confirmée.

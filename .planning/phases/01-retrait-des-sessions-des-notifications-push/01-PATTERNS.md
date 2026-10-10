# Phase 1 : Retrait des Sessions & des notifications push - Pattern Map

**Mapped:** 2026-10-10
**Files analyzed:** 36 (13 à supprimer, 15 à modifier dont 6 régénérés par outil, 3 à créer, 4 à déplacer/clore)
**Analogs found:** 3 / 3 fichiers créés (+ état cible exact pour chaque fichier modifié)

> Phase de **retrait** : pour les fichiers modifiés, l'« analog » est l'état actuel du fichier
> lui-même ; on donne les plages exactes à retirer et l'état cible. Numéros de ligne relevés le
> 2026-10-10 sur `main` (HEAD `935c37c`). **Toujours éditer de bas en haut** dans un même fichier
> (ou re-grepper) pour que les numéros restent valides.

## File Classification

### Fichiers à SUPPRIMER (aucun pattern à copier)

| Fichier | Rôle | Commande |
|---------|------|----------|
| `src/components/SessionCard.tsx` | component | `git rm` |
| `src/components/SessionForm.tsx` | component | `git rm` |
| `src/components/SessionList.tsx` | component | `git rm` |
| `src/context/SessionsContext.tsx` | provider | `git rm` |
| `src/context/useSessions.ts` | hook | `git rm` |
| `src/context/NotificationsContext.tsx` | provider | `git rm` |
| `src/context/useNotifications.ts` | hook | `git rm` |
| `ios/App/App/GoogleService-Info.plist` | config native | `git rm` (même tâche que AppDelegate + pbxproj) |
| `supabase/functions/notify-session-created/` | edge function | `git rm -r` (après `functions delete` distant) |
| `supabase/functions/send-session-reminders/` | edge function | `git rm -r` (après `functions delete` distant) |
| `supabase/functions/service-account.json` | secret (gitignoré) | `rm` simple (non suivi par git) |

### Fichiers à MODIFIER

| Fichier | Rôle | Data Flow | Référence d'état cible | Qualité |
|---------|------|-----------|------------------------|---------|
| `src/App.tsx` | component racine / provider tree | — | lui-même (l.26-27, 263, 326-330) | exact |
| `src/components/Profile.tsx` | component | request-response (Supabase) | lui-même | exact |
| `src/components/SpotDetail.tsx` | component | request-response | lui-même | exact |
| `src/context/ProfileContext.tsx` | provider | CRUD | `updateDisplayName` du même fichier | exact |
| `src/translations/fr.json` / `en.json` | config i18n | — | lui-même | exact |
| `ios/App/App/AppDelegate.swift` | native entrypoint | — | template Capacitor `ios-pods-template.tar.gz` | exact |
| `ios/App/App/App.entitlements` | config native | — | plist vide | exact |
| `ios/App/App.xcodeproj/project.pbxproj` | config native | — | 4 lignes à retirer | exact |
| `ios/App/App/Info.plist` | config native | — | 2 chaînes à reformuler | exact |
| `package.json` / `package-lock.json` | config | — | `npm uninstall` | outil |
| `ios/App/Podfile` / `Podfile.lock` | config générée | — | `npx cap sync ios` | outil |
| `android/capacitor.settings.gradle` / `android/app/capacitor.build.gradle` | config générée | — | `npx cap sync android` | outil |
| `.planning/STATE.md` | doc | — | — | — |

### Fichiers à CRÉER

| Nouveau fichier | Rôle | Data Flow | Closest Analog | Qualité |
|-----------------|------|-----------|----------------|---------|
| `supabase/migrations/008_disable_session_notifications.sql` | migration | batch (DDL) | `supabase/migrations/007_session_notif_webhook_and_prefs.sql` + `002_notification_triggers.sql` | exact |
| `.planning/phases/01-.../01-QA-CHECKLIST.md` | doc recette | — | `.planning/archive/v1.2.0-refactor-ui-ux-perf/phases/05-recette-globale-nettoyage-final/05-QA-CHECKLIST.md` | exact |
| `.planning/todos/completed/2026-10-10-push-notif-no-popup-iphone.md` (déplacement) | doc | — | `.planning/todos/completed/2026-07-31-*.md` (convention de nommage `YYYY-MM-DD-slug.md`) | exact |
| `.planning/debug/resolved/*.md` (déplacement ×3, dossier à créer) | doc | — | `.planning/debug/supabase-webhook-401.md` (frontmatter `status: resolved` + `resolved:`) | exact |

---

## Pattern Assignments

### `src/App.tsx` (component racine, provider tree)

**À retirer — imports (l.25-28) :**
```tsx
import { ProfileProvider } from './context/ProfileContext';
import { NotificationsProvider } from './context/NotificationsContext';   // l.26 SUPPRIMER
import { SessionsProvider } from './context/SessionsContext';             // l.27 SUPPRIMER
import AuthModal from './components/AuthModal';
```

**À retirer — prop `onSpotSelect` passée à `<Profile>` (l.260-264) :**
```tsx
<Profile
  onOpenAuth={() => setIsAuthModalOpen(true)}
  onAdminClick={() => setIsAdminOpen(true)}
  onSpotSelect={(spotId) => { const spot = spots.find(s => s.id === spotId); if (spot) setSelectedSpot(spot); }}   // l.263 SUPPRIMER
/>
```
`spots` reste utilisé l.52 (`favoritesSpots`), `setSelectedSpot` reste utilisé (l.275 etc.), `handleSpotSelect` (l.111) reste utilisé par `AdminDashboard` l.303 → **aucune variable orpheline**.

**État actuel de l'arbre (l.319-337) — noter l'indentation irrégulière existante :**
```tsx
export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <SpotsProvider>
            <FavoritesProvider>
              <ProfileProvider>
                <NotificationsProvider>
                  <SessionsProvider>
                    <AppContent />
                  </SessionsProvider>
                </NotificationsProvider>
              </ProfileProvider>
            </FavoritesProvider>
          </SpotsProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
```

**État cible (indentation normalisée, ordre des providers inchangé) :**
```tsx
export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <SpotsProvider>
          <FavoritesProvider>
            <ProfileProvider>
              <AppContent />
            </ProfileProvider>
          </FavoritesProvider>
        </SpotsProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
```

---

### `src/components/Profile.tsx` (component, request-response)

**Imports — l.1 :** retirer `Calendar`, `Users`, `Bell` de l'import lucide.
```tsx
// AVANT
import { User, CreditCard, ChevronRight, Globe, LogOut, LogIn, Shield, Camera, Calendar, Users, Bell, MapPin, BarChart2 } from 'lucide-react';
// APRÈS
import { User, CreditCard, ChevronRight, Globe, LogOut, LogIn, Shield, Camera, MapPin, BarChart2 } from 'lucide-react';
```
Toutes les icônes restantes sont utilisées (User l.177, CreditCard l.415, ChevronRight l.325/418/430, Globe, LogOut, LogIn l.221, Shield, Camera, MapPin l.87, BarChart2 l.322). `useEffect`/`useRef` restent utilisés (l.42, l.64, l.34).

**Imports — l.9-10 SUPPRIMER :**
```tsx
import { useSessions } from '../context/useSessions';
import { useNotifications } from '../context/useNotifications';
```

**Props — l.18-24 :**
```tsx
// APRÈS
interface ProfileProps {
    onOpenAuth?: () => void;
    onAdminClick?: () => void;
}

export default function Profile({ onOpenAuth, onAdminClick }: ProfileProps) {
```

**l.28 :** `const { profile, updateDisplayName, uploadAvatar } = useProfile();` (retirer `toggleNotifSession`).

**l.39-40 SUPPRIMER** (+ la ligne vide l.38 qui les précède) :
```tsx
    const { userUpcomingSessions, fetchUserSessions } = useSessions();
    const { permissionStatus, checkPermission } = useNotifications();
```

**l.51-62 SUPPRIMER** (2 effets entiers, y compris leur `eslint-disable` qui n'a plus d'objet) :
```tsx
    useEffect(() => {
        if (user) {
            fetchUserSessions();
        }
        // fetchUserSessions vient du SessionsContext (non mémoïsé) : on ne dépend que de `user`
        // pour ne récupérer les sessions qu'au changement d'utilisateur (pas de boucle de fetch).
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user]);

    useEffect(() => {
        checkPermission();
    }, [checkPermission]);
```
Après retrait : l'effet `spotsCount` (l.42-49) est directement suivi de l'effet anonyme `anonTotalSpots` (l.64-75). Les deux restent intacts.

**l.282-313 SUPPRIMER** — bloc `{/* Upcoming Sessions */}` entier (de `{/* Upcoming Sessions */}` jusqu'au `)}` qui précède `{/* Community Stats Nav Row */}`). Après retrait, le `{/* Stats Grid */}` (l.271-280, `mb-8`) est directement suivi de `{/* Community Stats Nav Row */}` (l.316, `mb-6`) : espacement correct, rien à ajuster.

**l.355-408 SUPPRIMER** — `{/* Notification Status */}` (l.355-383) et `{/* Session Notification Toggle ... */}` (l.385-408).

**Carte Réglages — état cible (bordures déjà cohérentes, aucune classe à changer) :**
```tsx
<div className="bg-white rounded-3xl border border-slate-100 overflow-hidden mb-6">
    {/* Language Toggle */}
    <div className="flex items-center justify-between p-4 border-b border-slate-50 hover:bg-background transition-colors">
        ...FR / EN...
    </div>

    <div
        onClick={() => setIsPremiumOpen(true)}
        className="flex items-center justify-between p-4 hover:bg-background transition-colors cursor-pointer"
    >
        ...go_premium...
    </div>

    {isAdmin && (
        <div ... className="... border-t border-slate-50">   {/* inchangé */}
    )}
</div>
```
Vérifié : Language porte `border-b border-slate-50` (sépare de Premium), Premium n'en porte pas, Admin porte `border-t` → séparateurs 1 px uniques entre chaque rangée. Pitfall 5 de la recherche : **aucune modif de classe nécessaire**, seulement vérification visuelle (P1).

Branche anonyme (l.77-159) : **non touchée** ; seul le texte de `anon_profile.subtitle` change (i18n).

---

### `src/components/SpotDetail.tsx` (component, request-response)

**l.1 — retirer `Calendar` uniquement** (`Lock` reste utilisé l.343/460/531, `MessageSquare` l.390) :
```tsx
import { X, Heart, Wind, Waves, MapPin, ChevronLeft, ChevronRight, Share2, Star, MessageSquare, Lock, Pencil, Save, Plus, Trash2, User as UserIcon } from 'lucide-react';
```

**l.16-17 et l.19 SUPPRIMER :**
```tsx
import SessionForm from './SessionForm';
import SessionList from './SessionList';
import { useSessions } from '../context/useSessions';
```

**l.33-34 SUPPRIMER :**
```tsx
    const { sessions, isLoadingSessions, fetchSessionsForSpot } = useSessions();
    const sessionCount = sessions.length;
```

**l.47 :**
```tsx
    const [activeTab, setActiveTab] = useState<'info' | 'reviews'>('info');
```

**l.90 SUPPRIMER** (`fetchSessionsForSpot(spot.id);` + ligne vide l.91).

**l.122-125 — GARDER le `eslint-disable`, réécrire la justification** (convention projet : tout `eslint-disable` est justifié en français, cf. `ProfileContext.tsx` l.28-30) :
```tsx
        fetchReviews();
        // On ne relance le fetch des avis qu'au changement de spot ou d'utilisateur.
        // `spot` est stable tant que son id ne change pas : dépendre des primitives
        // (spot?.id, user?.id) évite une boucle de fetch.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [spot?.id, user?.id]);
```

**l.398-411 SUPPRIMER** (bouton onglet Sessions). **État cible de la barre d'onglets (l.370-412) :**
```tsx
                {/* Tab Navigation */}
                <div className="flex gap-2 mb-6">
                    <button
                        onClick={() => setActiveTab('info')}
                        className={`px-4 py-2 text-sm font-bold rounded-full transition-colors ${
                            activeTab === 'info'
                                ? 'bg-sky-100 text-sky-700'
                                : 'text-slate-400 hover:text-slate-600'
                        }`}
                    >
                        {t('spot.tab_info')}
                    </button>
                    <button
                        onClick={() => setActiveTab('reviews')}
                        className={`px-4 py-2 text-sm font-bold rounded-full transition-colors flex items-center gap-1.5 ${
                            activeTab === 'reviews'
                                ? 'bg-sky-100 text-sky-700'
                                : 'text-slate-400 hover:text-slate-600'
                        }`}
                    >
                        <MessageSquare size={14} />
                        {t('spot.tab_reviews')}
                        {reviewCount > 0 && (
                            <span className="text-xs bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded-full">
                                {reviewCount}
                            </span>
                        )}
                    </button>
                </div>
```

**l.544-564 SUPPRIMER** (`{activeTab === 'sessions' && (...)}`). État cible : le bloc `{activeTab === 'reviews' && (...)}` qui se termine l.542 `)}` est directement suivi de `</div>` (l.565) puis de `{/* Edit Overlay */}`.

---

### `src/context/ProfileContext.tsx` (provider, CRUD)

**État cible complet des parties touchées :**
```tsx
interface ProfileData {
    display_name: string | null;
    avatar_url: string | null;
}

export interface ProfileContextType {
    profile: ProfileData | null;
    isLoading: boolean;
    updateDisplayName: (name: string) => Promise<void>;
    uploadAvatar: (file: File) => Promise<void>;
}
...
            const { data, error } = await supabase
                .from('profiles')
                .select('display_name, avatar_url')
                .eq('id', user.id)
                .single();

            if (data && !error) {
                setProfile({
                    display_name: data.display_name ?? null,
                    avatar_url: data.avatar_url ?? null,
                });
            }
...
    // (l.104-122 toggleNotifSession SUPPRIMÉ en entier, + ligne vide l.123)

    return (
        <ProfileContext.Provider value={{ profile, isLoading, updateDisplayName, uploadAvatar }}>
            {children}
        </ProfileContext.Provider>
    );
```
`src/context/useProfile.ts` importe `type ProfileContextType` depuis ce fichier → **aucune modif** nécessaire dans `useProfile.ts`. Ne pas toucher le reset logout l.27-32 (eslint-disable justifié T-05-01). **Colonne `profiles.notif_session_enabled` conservée en base** (CLEAN-04).

---

### `src/translations/fr.json` + `en.json` (config i18n)

Chargés tels quels dans `src/context/LanguageContext.tsx` l.3-4 (pas de type dérivé des clés → pas d'impact TS). Toutes les lignes à supprimer sont **au milieu** du fichier (dernière clé = `fav.add` l.189) → aucun problème de virgule finale.

**Lignes à supprimer (identiques dans fr et en) — 31 clés :**
| Lignes | Clés |
|--------|------|
| 5 | `profile.notifications` |
| 125-145 | `session.tab` … `session.create_error` (21 clés) |
| 146 | `spot.tab_sessions` |
| 147-149 | `notification.active`, `notification.disabled`, `notification.banner` |
| 172-174 | `session.conflict_message`, `session.conflict_join`, `session.conflict_create_anyway` |
| 175-176 | `profile.notif_session_toggle`, `profile.notif_session_desc` |

Commande sûre (de bas en haut, sur les deux fichiers) : `sed -i '' -e '172,176d' -e '125,149d' -e '5d' src/translations/{fr,en}.json` — **vérifier d'abord** par `grep -nE '"(session\.|notification\.|spot\.tab_sessions|profile\.notif)' src/translations/*.json` que les numéros n'ont pas bougé, puis valider avec le script Python de la VALIDATION (CLEAN-01).

**Reformulation `anon_profile.subtitle` (l.151, clé conservée) :**
```json
// fr — AVANT
"anon_profile.subtitle": "Découvre les spots, partage tes sessions et retrouve la communauté.",
// fr — APRÈS (proposition)
"anon_profile.subtitle": "Découvre les spots, partage tes bons plans et retrouve la communauté.",
// en — AVANT
"anon_profile.subtitle": "Discover spots, share your sessions and join the community.",
// en — APRÈS (proposition)
"anon_profile.subtitle": "Discover spots, share your favorite places and join the community.",
```
(Wording à discrétion — contrainte : ne pas contenir « session », cf. assertion `re.search(r'session', …)`.)

**Contexte conservé :** `spot.tab_info` l.123, `spot.tab_reviews` l.124, `anon_profile.title` l.150 — ne pas toucher. `premium.btn` « Me prévenir » = liste d'attente premium, **pas** une notif push → ne pas toucher.

---

### `ios/App/App/AppDelegate.swift` (native entrypoint)

**Analog :** `node_modules/@capacitor/cli/assets/ios-pods-template.tar.gz` → `App/App/AppDelegate.swift` (extrait et vérifié le 2026-10-10). Le fichier actuel est **le template + 5 ajouts Firebase**. La cible est **le template à l'identique, byte pour byte** (les 2 méthodes `ApplicationDelegateProxy` — `open url` utilisée par le deep link `updock://` et `continue userActivity` — font déjà partie du template).

**Diff à appliquer :**
| Lignes actuelles | Contenu | Action |
|------------------|---------|--------|
| 3-4 | `import FirebaseCore` / `import FirebaseMessaging` | supprimer |
| 7 | `class AppDelegate: UIResponder, UIApplicationDelegate, UNUserNotificationCenterDelegate {` | → `class AppDelegate: UIResponder, UIApplicationDelegate {` |
| 12-14 | `FirebaseApp.configure()` / `UNUserNotificationCenter.current().delegate = self` / `application.registerForRemoteNotifications()` | → `// Override point for customization after application launch.` |
| 52-64 | ligne vide + `didRegisterForRemoteNotificationsWithDeviceToken`, `didFailToRegisterForRemoteNotificationsWithError`, `didReceiveRemoteNotification` | supprimer (garder une ligne vide avant `}` final) |

**Contenu cible complet (copier tel quel — c'est le template) :**
```swift
import UIKit
import Capacitor

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // Override point for customization after application launch.
        return true
    }

    func applicationWillResignActive(_ application: UIApplication) {
        // Sent when the application is about to move from active to inactive state. This can occur for certain types of temporary interruptions (such as an incoming phone call or SMS message) or when the user quits the application and it begins the transition to the background state.
        // Use this method to pause ongoing tasks, disable timers, and invalidate graphics rendering callbacks. Games should use this method to pause the game.
    }

    func applicationDidEnterBackground(_ application: UIApplication) {
        // Use this method to release shared resources, save user data, invalidate timers, and store enough application state information to restore your application to its current state in case it is terminated later.
        // If your application supports background execution, this method is called instead of applicationWillTerminate: when the user quits.
    }

    func applicationWillEnterForeground(_ application: UIApplication) {
        // Called as part of the transition from the background to the active state; here you can undo many of the changes made on entering the background.
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        // Restart any tasks that were paused (or not yet started) while the application was inactive. If the application was previously in the background, optionally refresh the user interface.
    }

    func applicationWillTerminate(_ application: UIApplication) {
        // Called when the application is about to terminate. Save data if appropriate. See also applicationDidEnterBackground:.
    }

    func application(_ app: UIApplication, open url: URL, options: [UIApplication.OpenURLOptionsKey: Any] = [:]) -> Bool {
        // Called when the app was launched with a url. Feel free to add additional processing here,
        // but if you want the App API to support tracking app url opens, make sure to keep this call
        return ApplicationDelegateProxy.shared.application(app, open: url, options: options)
    }

    func application(_ application: UIApplication, continue userActivity: NSUserActivity, restorationHandler: @escaping ([UIUserActivityRestoring]?) -> Void) -> Bool {
        // Called when the app was launched with an activity, including Universal Links.
        // Feel free to add additional processing here, but if you want the App API to support
        // tracking app url opens, make sure to keep this call
        return ApplicationDelegateProxy.shared.application(application, continue: userActivity, restorationHandler: restorationHandler)
    }

}
```
Alternative mécanique et vérifiable : `tar -xzf node_modules/@capacitor/cli/assets/ios-pods-template.tar.gz -C "$TMP" && cp "$TMP"/App/App/AppDelegate.swift ios/App/App/AppDelegate.swift` (vérifier le chemin exact avec `find "$TMP" -name AppDelegate.swift`).

**Atomicité (Pitfall 1) :** même tâche/commit que suppression `GoogleService-Info.plist` + 4 lignes pbxproj + `npm uninstall` + `cap sync`.

---

### `ios/App/App/App.entitlements` (config native)

**Actuel (8 lignes) :**
```xml
<dict>
	<key>aps-environment</key>
	<string>development</string>
</dict>
```
**Cible :** garder le fichier (référencé par `CODE_SIGN_ENTITLEMENTS = App/App.entitlements;` pbxproj l.356 et l.378, et par le groupe App l.79 — ne pas toucher ces lignes) :
```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict/>
</plist>
```
Vérif : `plutil -lint ios/App/App/App.entitlements`.

---

### `ios/App/App.xcodeproj/project.pbxproj` (config native)

**Exactement 4 lignes** à retirer (une entrée autonome par ligne → `sed '/GoogleService-Info.plist/d'` sûr) :
```
11:		3C24DB722FBE42AF0086F40D /* GoogleService-Info.plist in Resources */ = {isa = PBXBuildFile; fileRef = 3C24DB712FBE42AF0086F40D /* GoogleService-Info.plist */; };
23:		3C24DB712FBE42AF0086F40D /* GoogleService-Info.plist */ = {isa = PBXFileReference; lastKnownFileType = text.plist.xml; path = "GoogleService-Info.plist"; sourceTree = "<group>"; };
80:				3C24DB712FBE42AF0086F40D /* GoogleService-Info.plist */,
171:				3C24DB722FBE42AF0086F40D /* GoogleService-Info.plist in Resources */,
```
**État cible du groupe App (l.76-89) :**
```
		504EC3061FED79650016851F /* App */ = {
			isa = PBXGroup;
			children = (
				3C24DB732FC308580086F40D /* App.entitlements */,
				50379B222058CBB4000EE86E /* capacitor.config.json */,
				504EC3071FED79650016851F /* AppDelegate.swift */,
				...
```
**État cible de la phase Resources (l.165-172) :** se termine par `2FAD9763203C412B000D30F8 /* config.xml in Resources */,` puis `);`.

**Préalable impératif :** le diff non commité actuel de ce fichier (`LastSwiftUpdateCheck/LastUpgradeCheck = 920` l.130-131, re-sérialisation Xcode 27) doit être committé **avant** (commit séparé `chore(ios): …` avec `Info.plist`, `App.xcscheme`, `xcodecloud/manifest.json`). Ne jamais `git checkout -- ios/`.

Vérif : `grep -c GoogleService ios/App/App.xcodeproj/project.pbxproj` → `0` ; `plutil -lint` → OK.

---

### `ios/App/App/Info.plist` (config native)

**l.36-39 actuel :**
```xml
	<key>NSLocationAlwaysAndWhenInUseUsageDescription</key>
	<string>Updock uses your location to show nearby skate spots and sessions.</string>
	<key>NSLocationWhenInUseUsageDescription</key>
	<string>Updock uses your location to show nearby skate spots and sessions.</string>
```
**Cible (2 `<string>` uniquement, ne pas réordonner les clés) :**
```xml
	<string>Updock uses your location to show nearby pumpfoil spots.</string>
```
Aucune clé push à retirer (pas de `UIBackgroundModes`, pas de `FirebaseAppDelegateProxyEnabled`). Faire l'édition **après** le commit de re-sérialisation (le diff non commité actuel n'est qu'un réordonnancement de clés).

---

### `package.json`, `package-lock.json`, `ios/App/Podfile`, `Podfile.lock`, `android/capacitor.settings.gradle`, `android/app/capacitor.build.gradle` (config générée)

**Ne pas éditer à la main.** Pattern : outil puis commit groupé (Pitfall 2 — Xcode Cloud fait `npm ci` + `npx cap sync ios` + `pod install`, cf. `ci_scripts/ci_post_clone.sh`).
```bash
npm uninstall @capacitor-firebase/messaging firebase   # package.json l.13 et l.24 disparaissent
npm run build && npx cap sync                          # régénère Podfile + pod install + gradle
```
Lignes qui doivent disparaître :
- `ios/App/Podfile` l.14 : `pod 'CapacitorFirebaseMessaging', :path => '../../node_modules/@capacitor-firebase/messaging'`
- `ios/App/Podfile.lock` : `CapacitorFirebaseMessaging`, `FirebaseCore`, `FirebaseCoreInternal`, `FirebaseInstallations`, `FirebaseMessaging` (+ GoogleDataTransport/GoogleUtilities/nanopb/PromisesObjC transitifs le cas échéant)
- `android/capacitor.settings.gradle` l.5-6 : `include ':capacitor-firebase-messaging'` + `projectDir`
- `android/app/capacitor.build.gradle` l.12 : `implementation project(':capacitor-firebase-messaging')`

**Laisser :** `android/build.gradle` classpath `com.google.gms:google-services` et le `try { apply plugin gms }` de `android/app/build.gradle` (template Capacitor, inertes sans `google-services.json`).

---

### `supabase/migrations/008_disable_session_notifications.sql` (migration, DDL) — CRÉER

**Analog :** `supabase/migrations/007_session_notif_webhook_and_prefs.sql` (header encadré, sections numérotées, commentaires d'intention) et `002_notification_triggers.sql` (même structure). Les objets qu'elle annule sont exactement les blocs commentés de ces deux fichiers.

**Convention d'en-tête (007 l.1-5) :**
```sql
-- =====================================================
-- Session Notification Webhook + Notification Preferences
-- Adds notif_session_enabled preference column on profiles
-- and database webhook trigger for session creation notifications
-- =====================================================
```
**Convention de sections (007 l.7, 002 l.7/19) :** `-- Section N: <titre>` suivi d'un commentaire d'explication, idempotence via `IF NOT EXISTS` / `IF EXISTS` (007 l.10 `ADD COLUMN IF NOT EXISTS`, 002 l.8 `CREATE TABLE IF NOT EXISTS`). 006 utilise aussi `-- 1. …` / `-- 2. …` : les deux styles coexistent.

**Objets créés à annuler (source de vérité des noms) :**
- 007 l.19 : `CREATE OR REPLACE FUNCTION notify_session_created_webhook()` (schéma `public` implicite)
- 007 l.35-38 : `CREATE TRIGGER on_session_insert_notify AFTER INSERT ON public.sessions … EXECUTE FUNCTION notify_session_created_webhook();`
- 002 l.26-27 : `SELECT cron.schedule('send-session-reminders', '*/5 * * * *', …)`

**Contenu cible** (repris de RESEARCH.md §« Migration recommandée », conforme aux conventions ci-dessus) :
```sql
-- =====================================================
-- v1.3.0 Phase 1 (CLEAN-03) — Désactivation des notifications de session
-- Retire UNIQUEMENT les déclencheurs d'envoi. Ne touche à AUCUNE table, colonne,
-- FK ni policy RLS : sessions, session_attendees, push_tokens, sent_reminders et
-- profiles.notif_session_enabled restent lus/écrits par les builds store <= 1.2.1.
-- Rollback : réexécuter les blocs commentés de 002 et 007 (historique git).
-- =====================================================

-- Section 1: Trigger webhook de création de session (créé à la main depuis 007)
DROP TRIGGER IF EXISTS on_session_insert_notify ON public.sessions;
DROP FUNCTION IF EXISTS public.notify_session_created_webhook();

-- Section 2: Job pg_cron des rappels 1h (créé à la main depuis 002)
--   IF imbriqués : cron.job n'existe que si l'extension pg_cron est installée.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'send-session-reminders') THEN
      PERFORM cron.unschedule('send-session-reminders');
    END IF;
  END IF;
END $$;
```
Interdits dans ce fichier : `DROP TABLE`, `DROP COLUMN`, `DROP POLICY`, `ALTER TABLE … DROP CONSTRAINT`. Si l'inventaire prod révèle d'autres noms, **adapter avant application**. Application manuelle (SQL Editor / MCP), comme 002/007.

---

### `.planning/phases/01-retrait-des-sessions-des-notifications-push/01-QA-CHECKLIST.md` (doc recette) — CRÉER

**Analog :** `.planning/archive/v1.2.0-refactor-ui-ux-perf/phases/05-recette-globale-nettoyage-final/05-QA-CHECKLIST.md` (216 lignes).

**Frontmatter (analog l.1-10) — adapter :**
```yaml
---
phase: 01-retrait-des-sessions-des-notifications-push
plan: 04
type: qa-checklist
status: pending
created: 2026-10-10
requirements: [CLEAN-01, CLEAN-02, CLEAN-03, CLEAN-04, CLEAN-05]
---
```

**Squelette de sections à reprendre (numérotation de l'analog) :**
| § analog | Lignes | Reprise pour 01 |
|----------|--------|-----------------|
| Titre + encadré `>` de contexte | 12-30 | Phase gate Phase 1 ; contrainte zéro régression ; **iOS ET Android physiques** ; règle « ancien build d'abord » (Pitfall 4) |
| §0 Filet automatique (tableau Gate / Commande / Attendu / Résultat) | 34-43 | Gates : `npx tsc -b`, `npx eslint src` (pas `npm run lint`, Pitfall 6), `npm run build`, `npx knip --no-progress`, `npx cap sync`, `xcodebuild` simulateur, assertions grep CLEAN-01/02, requêtes SQL post-migration CLEAN-03/04 |
| §1 Scénarios (tableaux `# \| Scénario \| Étapes \| Résultat attendu \| iOS \| Android` avec ☐) | 81-147 | Reprendre 1.1 Carte (C1-C4), 1.2 Fiche (F1, **F2 réduit à « Onglets Info/Avis » — 2 onglets**, F3, F4), 1.3 Favoris, 1.4 Avis, 1.6 Ajout/édition, 1.7 Profil, 1.8 Auth ; **supprimer §1.5 Sessions** ; **AU3** : « réinitialise profil / état » (retirer « token / état notifications ») |
| §2 Vérifications spécifiques (tableau V#) | 151-162 | Remplacer par vérifs Phase 1 : aucun prompt notif (installation fraîche ET mise à jour par-dessus 1.2.1) ; Profil sans bloc Notifications ni Sessions à venir ; fiche sans onglet Sessions ; prompt localisation iOS sans « sessions » ; boot iOS sans crash Firebase (Pitfall 1) ; V3 sans « notifications/token » |
| (nouveau) Rétro-compat ancien build | — | Section dédiée **à dérouler AVANT d'installer le nouveau build** : build store 1.2.1 → carte, fiche → onglet Sessions sans erreur, créer/rejoindre/annuler une session, Profil (sessions à venir, toggle) ; puis contrôle SQL `net._http_response` sans entrée postérieure |
| §3 Exclusions connues (tableau K#) | 166-176 | **Retirer K1** (push iPhone — clos sans objet par la phase) ; garder K2 (liste de pays) |
| §4 Verdict (tableau Exigence / Preuve / Statut + règle de sortie gap closure) | 180-198 | Exigences CLEAN-01..05 ; règle de sortie `/gsd:plan-phase 01 --gaps` |

**Exemple de ligne de scénario (analog l.95, à adapter) :**
```markdown
| F2 | **Onglets Info/Avis** | Basculer entre les 2 onglets | Bascule OK ; **aucun onglet Sessions** ; avatars/vignettes sans image manquante | ☐ | ☐ |
```
**Leçon de l'analog (l.55-72) à reprendre :** distinguer explicitement « revue approuvée » vs « exécution device ligne à ligne » dans le verdict ; ne pas cocher ☐ sans exécution réelle.

---

### Clôture CLEAN-05 (todo + debug)

**Todo — analog de nommage :** `.planning/todos/completed/2026-07-31-<slug>.md`.
Source : `.planning/todos/push-notif-no-popup-iphone.md` (frontmatter actuel l.1-8 : `status: active`, `resolves_phase: 1`).
```yaml
---
title: Push notifications ne s'affichent pas sur iPhone (TestFlight)
area: notifications
priority: high
captured: 2026-05-24
status: closed
resolves_phase: 1
closed: 2026-10-10
close_reason: "sans objet — sessions et push retirées en v1.3.0 Phase 1"
---
```
Puis `git mv .planning/todos/push-notif-no-popup-iphone.md .planning/todos/completed/2026-10-10-push-notif-no-popup-iphone.md`. **Ne pas** toucher `country-list-incomplete-other-emoji.md`.

**Debug — analog de frontmatter résolu :** `.planning/debug/supabase-webhook-401.md` l.1-7 :
```yaml
---
slug: supabase-webhook-401
status: resolved
trigger: manual
created: 2026-05-24
resolved: 2026-05-24
---
```
Appliquer à `fcm-push-tokens-empty.md` (actuel `status: investigating`) et `fcm-third-party-auth.md` (actuel `status: awaiting_human_verify`, pas de `slug`, a `updated:`) : `status: resolved`, `resolved: 2026-10-10`, + une ligne `resolution: "sans objet — push retirées en v1.3.0 Phase 1"`. Puis `mkdir -p .planning/debug/resolved && git mv .planning/debug/{fcm-push-tokens-empty,fcm-third-party-auth,supabase-webhook-401}.md .planning/debug/resolved/`.

---

## Shared Patterns

### Justification des `eslint-disable`
**Source :** `src/context/ProfileContext.tsx` l.28-30
**Apply to :** `SpotDetail.tsx` (commentaire l.122-125 à réécrire) ; tout `eslint-disable` conservé
```tsx
            // Reset au logout : on efface le profil local quand l'utilisateur se déconnecte
            // (comportement T-05-01 validé par la recette — ne pas retirer).
            // eslint-disable-next-line react-hooks/set-state-in-effect
```
Règle : commentaire en français, 1-3 lignes **au-dessus** de la directive, expliquant pourquoi. Supprimer la directive **et** sa justification quand l'effet disparaît (Profile l.55-57).

### Fichiers natifs générés : outil, jamais à la main
**Source :** en-tête `android/capacitor.settings.gradle` l.1 / `android/app/capacitor.build.gradle` l.1 : `// DO NOT EDIT THIS FILE! IT IS GENERATED EACH TIME "capacitor update" IS RUN` ; Podfile bloc `def capacitor_pods` l.11-19.
**Apply to :** Podfile, Podfile.lock, gradle générés → `npm uninstall` + `npm run build && npx cap sync`, puis commit groupé avec `package*.json`.

### Rétro-compatibilité base (CLEAN-04)
**Apply to :** migration 008, `ProfileContext.tsx`
Le nouveau code **cesse de lire** `notif_session_enabled` / `sessions` / `push_tokens`, mais **rien n'est supprimé en base**. Aucune migration ne doit contenir `DROP TABLE|COLUMN|POLICY`.

### Préservation du travail Xcode non commité
**Apply to :** première tâche du plan natif
`git add ios/App/App.xcodeproj/project.pbxproj ios/App/App.xcodeproj/xcshareddata/xcschemes/App.xcscheme ios/App/App/Info.plist ios/App/App.xcodeproj/xcshareddata/xcodecloud/` → commit `chore(ios): re-sérialisation Xcode 27 + manifest Xcode Cloud` **avant** toute édition. `.mcp.json` et `audit/` : ne pas ajouter.

### Gate de vérification par tâche
**Apply to :** toutes les tâches front
`npx tsc -b && npx eslint src` (et non `npm run lint`, rouge à cause de `android/app/build/` — `eslint.config.js` l.9 n'ignore que `dist`).

## No Analog Found

| Fichier | Rôle | Raison |
|---------|------|--------|
| — | — | Tous les fichiers créés ont un analog exact ; les fichiers modifiés ont leur état cible explicité ci-dessus. |

## Metadata

**Analog search scope :** `src/` (App, components, context, translations), `ios/App/` (AppDelegate, entitlements, pbxproj, Info.plist, Podfile*), `android/` (gradle générés), `supabase/migrations/`, `supabase/functions/`, `ci_scripts/`, `node_modules/@capacitor/cli/assets/ios-pods-template.tar.gz`, `.planning/archive/…/05-QA-CHECKLIST.md`, `.planning/todos/`, `.planning/debug/`
**Files scanned :** 24
**Pattern extraction date :** 2026-10-10

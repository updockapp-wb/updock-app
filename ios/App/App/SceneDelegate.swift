import UIKit
import Capacitor

// Cycle de vie par scènes (UIScene), obligatoire pour les apps compilées avec le SDK iOS 27.
// La fenêtre et le CAPBridgeViewController sont créés par Main.storyboard (UISceneStoryboardFile
// dans Info.plist) : ne pas les instancier ici, cela créerait un second bridge.
class SceneDelegate: UIResponder, UIWindowSceneDelegate {

    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}

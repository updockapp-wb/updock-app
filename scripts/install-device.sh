#!/usr/bin/env bash
# Construit Updock (web + cap sync), le signe (Team du projet Xcode, signature automatique),
# l'installe sur le premier iPhone physique appairé puis le lance, via `xcrun devicectl`.
# L'iPhone doit être appairé avec ce Mac, en Mode développeur, déverrouillé, branché ou sur le même Wi-Fi.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

BUILD_DIR="$ROOT/build/ios-device"
DEVICES_JSON="$BUILD_DIR/devices.json"
mkdir -p "$BUILD_DIR"

# 1. Trouver l'iPhone physique appairé (les simulateurs ont reality=simulated).
xcrun devicectl list devices --json-output "$DEVICES_JSON" >/dev/null

UDID="$(/usr/bin/python3 - "$DEVICES_JSON" <<'PY'
import json, sys

devices = json.load(open(sys.argv[1])).get("result", {}).get("devices", [])
seen = []
for d in devices:
    hw = d.get("hardwareProperties", {}) or {}
    if hw.get("reality") == "simulated" or hw.get("deviceType") != "iPhone":
        continue
    pairing = (d.get("connectionProperties", {}) or {}).get("pairingState")
    name = (d.get("deviceProperties", {}) or {}).get("name", "?")
    seen.append(f"{name} ({pairing})")
    if pairing == "paired" and hw.get("udid"):
        print(hw["udid"])
        sys.exit(0)

sys.stderr.write("Aucun iPhone physique appairé.\n")
if seen:
    sys.stderr.write("iPhone détectés : " + ", ".join(seen) + "\n")
sys.stderr.write("Appairer l'iPhone avec ce Mac (« Se fier à cet ordinateur »), activer le Mode développeur "
                 "(Réglages › Confidentialité et sécurité), le brancher ou le mettre sur le même Wi-Fi.\n")
sys.exit(1)
PY
)"

echo "==> iPhone : $UDID"

# 2. Build web puis copie dans le projet natif.
npm run build
npx cap sync ios

# 3. Build signé pour l'appareil (workspace : les plugins Capacitor viennent de CocoaPods).
xcodebuild \
    -workspace ios/App/App.xcworkspace \
    -scheme App \
    -configuration Debug \
    -destination "id=$UDID" \
    -derivedDataPath "$BUILD_DIR/DerivedData" \
    -allowProvisioningUpdates \
    -allowProvisioningDeviceRegistration \
    build -quiet

APP_PATH="$BUILD_DIR/DerivedData/Build/Products/Debug-iphoneos/App.app"
if [ ! -d "$APP_PATH" ]; then
    echo "App construite introuvable : $APP_PATH" >&2
    exit 1
fi
BUNDLE_ID="$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$APP_PATH/Info.plist")"

# 4. Installation puis lancement.
echo "==> Installation de $BUNDLE_ID"
xcrun devicectl device install app --device "$UDID" "$APP_PATH"
echo "==> Lancement"
xcrun devicectl device process launch --device "$UDID" "$BUNDLE_ID"

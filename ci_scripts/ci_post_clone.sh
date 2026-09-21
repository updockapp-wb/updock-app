#!/bin/sh

# Xcode Cloud post-clone hook.
#
# The runner only gets what git tracks. node_modules/, dist/ and ios/App/Pods/
# are all gitignored, and Podfile resolves every pod through ../../node_modules,
# so none of the Capacitor chain exists when Xcode Cloud starts building.
# Without this script the build dies on the missing Pods-App.release.xcconfig.

set -e

# Node ships with neither the Xcode Cloud image nor Xcode itself.
if ! command -v node > /dev/null 2>&1; then
    brew install node
fi

cd "$CI_PRIMARY_REPOSITORY_PATH"

# Pods point into node_modules, so dependencies come first.
npm ci

# dist/ is gitignored; cap sync copies it into ios/App/App/public and refreshes
# the native plugin list the Podfile reads.
npm run build
npx cap sync ios

# Generates Pods/ and the xcconfig files App.xcodeproj references.
cd ios/App
pod install

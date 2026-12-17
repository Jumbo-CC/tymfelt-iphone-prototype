# Path to native iOS and the App Store

## Tymfelt 1.0.0 (1) internal TestFlight record

Apple accepted the upload for App Store Connect record `6848823775` on 2026-12-17 at 22:36:45 UTC. Delivery UUID `a2f5a566-b395-4cc1-9eb8-11c47fcfc5e5`. Xcode reported no upload errors and confirmed processing had begun. Tester availability was not verified. No App Store review submission was made.

The release branch is `release/1.0`. The approved scope for Build 1 is internal TestFlight only. Xcode's `testFlightInternalTestingOnly` setting restricts this build to internal testing. External testing or App Store release requires a separate build and approval.

- The iOS layout clears the floating status display on folded iPhone Duo, keeps Close and Export accessible and resets scroll position between tabs.
- Native reminders request permission and serialize scheduling and cancellation. The elapsed-time deadline persists through relaunch. The iOS settings sheet describes device storage and background reminders.
- The approved icon is identical in Expo and the native catalog. A clean Expo prebuild preserved the original pixels and produced an opaque 1024 × 1024 icon.
- All 53 tests and TypeScript passed. On an iPhone 17 simulator the timer retained 46 seconds across backgrounding and termination, excluding a 10-second pause. A second launch retained the saved entry. Pending notification intervals were 1,500 and 1,480 seconds with cancellation on pause and stop. The exported CSV had nine fields and preserved embedded quotes and commas.
- Physical-device notification delivery, permission denial, long background sessions and saving to Files still need verification.

### Signing and symbols for this build

Apple reported no registered development devices. Xcode automatically exported the Release build locally with a cloud-managed Apple Distribution certificate and an App Store profile. The initial export omitted the push entitlement. The corrected export used a temporary signing input carrying the production entitlement. The Organizer archive combines that signed app with the original matching Release symbols. Verify the final signature, production push entitlement, team, bundle ID and disabled debugging before using a future archive.

The archive needed nine additional arm64 dSYMs. ExpoImage came from the device XCFramework in Pods. SDWebImage, its AVIF, SVG and WebP coders, and libavif came from the installed expo-image release XCFrameworks. React and ReactNativeDependencies came from the React Native 0.88.1 release dSYM packages on Maven Central. Hermes came from the hermes-ios 260318099.0.5 release framework dSYM package. Download checksums were verified. Compare every framework UUID with its matching DWARF file using `dwarfdump --uuid` before copying symbols into the archive. The signed app and all 15 frameworks matched for Build 1.

Organizer validation succeeded on December 17, 2026. The approved upload uses automatic signing, symbol upload and a fixed build number. Keep signed binaries, profiles, signing keys and raw distribution logs outside Git.

The prototype uses native React Native controls with Expo. It can generate a normal Xcode project; it is not a web page embedded in an iPhone shell.

## Reproduce the 1.0 iOS workspace

Use branch `release/1.0`, Xcode with iOS support, CocoaPods and Node 22.13 or later. Run the following from the repository root in a fresh checkout. Preserve local native work before regenerating anything.

```sh
npm ci
npm run check
npx expo prebuild --platform ios --no-install
(cd ios && pod install)
open ios/Tymfelt.xcworkspace
```

`app.json` supplies version 1.0.0, local build 1, bundle ID `com.tymfelt.app`, Apple team `QFA9L6N5H4`, the encryption declaration, fonts and notifications. Expo generates the native target and CocoaPods integrates React Native and privacy manifests. Check that Automatically manage signing is enabled for both configurations in the Tymfelt target. The production profile in `eas.json` uses remote build numbers with auto-increment and App Store Connect record `6848823775`. Verify the next available build number before local distribution.

The command generates the iOS project locally. Development signing and device trust/Developer Mode may require actions on your Mac and iPhone. No signing certificates or private keys belong in Git.

Run `npm start` for Debug, then run Tymfelt on an iPhone simulator from Xcode. Finish the simulator build before starting a Release archive because the Pods scripts replace shared Debug and Release frameworks.

## Local archive checks

Select a generic iOS device and Product → Archive with the Release configuration. Xcode needs an account for the team, an applicable profile for the app identifier and entitlements, and signing credentials. Verify the selected team and capabilities in Signing & Capabilities if the profile is missing. Do not include credentials in source control.

For a local packaging check without signing, run this from the repository root.

```sh
out=$(mktemp -d)
xcodebuild -workspace ios/Tymfelt.xcworkspace -scheme Tymfelt -configuration Release \
  -destination 'generic/platform=iOS' -archivePath "$out/Tymfelt.xcarchive" \
  CODE_SIGNING_ALLOWED=NO archive
app="$out/Tymfelt.xcarchive/Products/Applications/Tymfelt.app"
plutil -lint "$app/Info.plist" "$app/PrivacyInfo.xcprivacy"
file "$app/Tymfelt" "$app/main.jsbundle"
dwarfdump --uuid "$app/Tymfelt" "$out/Tymfelt.xcarchive/dSYMs/Tymfelt.app.dSYM"
```

Expect arm64, a Hermes bundle and matching symbol UUIDs. An unsigned build cannot be distributed. Complete signed validation separately. Keep uploads, distribution and publication gated on explicit approval.

## TestFlight, then release

1. Validate physical-device lifecycle, notifications, accessibility, keyboard/safe areas, CSV sharing, and data retention.
2. Decide production data storage, backup/restore, privacy policy, export/deletion experience, and whether accounts or sync are needed.
3. Preserve the approved 1024 × 1024 opaque PNG at `assets/Tymfelt-AppIcon-1024.png`. Expo uses `expo.icon` to regenerate the iOS AppIcon catalog. Verify launch artwork, product copy, screenshots, third-party licenses and Apple platform-symbol usage before shipping.
4. Verify the configured identifiers, version and build number against the App Store Connect record.
5. Validate the signed archive. Obtain explicit approval before upload or TestFlight distribution.
6. Address tester feedback, complete App Store privacy and review information, and submit only after explicit release approval.

Official references: [Expo development builds](https://docs.expo.dev/develop/development-builds/introduction/), [Expo iOS device builds](https://docs.expo.dev/tutorial/eas/ios-development-build-for-devices/), [Apple TestFlight](https://developer.apple.com/testflight/).

No public hosting, EAS Update channel, automatic submission or production release workflow is included.

# Path to native iOS and the App Store

The prototype uses native React Native controls with Expo. It can generate a normal Xcode project; it is not a web page embedded in an iPhone shell.

## Private development build

Install Xcode and its iOS platform support. Run `npm ci`, then `npx expo run:ios --device`. Choose an available signing team when Xcode asks, and review the bundle identifier (`com.tymfelt.prototype`) before registering it. This identifier is a prototype default, not a verified production identifier.

The command generates the iOS project locally. Development signing and device trust/Developer Mode may require actions on your Mac and iPhone. No signing certificates or private keys belong in Git.

If using Expo's cloud builds later, install `expo-dev-client`, configure an Expo project and EAS deliberately, and choose internal distribution. Cloud device builds require Apple signing credentials and may incur service costs; none has been configured or initiated here.

## TestFlight, then release

1. Validate physical-device lifecycle, notifications, accessibility, keyboard/safe areas, CSV sharing, and data retention.
2. Decide production data storage, backup/restore, privacy policy, export/deletion experience, and whether accounts or sync are needed.
3. Add approved app icon, launch artwork, product copy, and screenshots. Recheck third-party licenses and Apple platform-symbol usage before shipping artwork.
4. Set the production bundle identifier, signing team, app version/build number and App Store Connect record.
5. Archive a release build and distribute to invited testers through TestFlight. Do not enable a public testing link unless requested.
6. Address tester feedback, complete App Store privacy and review information, and submit only after explicit release approval.

Official references: [Expo development builds](https://docs.expo.dev/develop/development-builds/introduction/), [Expo iOS device builds](https://docs.expo.dev/tutorial/eas/ios-development-build-for-devices/), [Apple TestFlight](https://developer.apple.com/testflight/).

No public hosting, EAS Update channel, automatic submission or production release workflow is included.

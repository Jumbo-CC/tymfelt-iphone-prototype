# Tymfelt — private iPhone prototype

> Upload status (December 7, 2026): This GitHub copy is incomplete. The complete tested prototype is saved locally, but src/, assets/, tests/, and docs/ have not yet uploaded because of access and upload-tool failures. Do not run this checkout until those folders are present.

No public deployment is enabled. The existing Tymfelt project was not changed.

## Prototype

Built from the new [Figma design](https://www.figma.com/design/xoxQKjH4Uieg3OiPmVJ9FC/Time-tracking-app?node-id=105-7053) with Expo SDK 58, React Native, and TypeScript for a future native iOS release. Data stays on the device.

Includes start/pause/resume/stop tracking, manual activities, categories, notes, tags, feelings, history, search, editing, CSV export, and daily reflection and summaries.

## Private testing

Use the complete local source delivered in the Codex chat until upload is completed. With Node.js 24 LTS and npm, run these commands from that full source folder:

```sh
npm ci
npm run web
```

The browser preview runs only on localhost. For a real iPhone on the same trusted Wi-Fi, run `npm run iphone` and open its QR code in a compatible Expo Go installation. The installed Expo Go version must support SDK 58. If it does not, install full Xcode and use `npx expo run:ios --device` with your signing team. Do not use a public tunnel.

## Validation

The complete local source passed 28 automated tests, TypeScript checks, and web and iOS JavaScript/Hermes bundle exports. Browser flows were exercised at an iPhone-sized viewport. An iOS bundle export is not an Xcode build or physical-device test. Native notifications, signing, and installation still need an actual iPhone and Xcode.

No cloud database, analytics, public hosting workflow, or automatic over-the-air updates are configured. No App Store or TestFlight submission has been made.

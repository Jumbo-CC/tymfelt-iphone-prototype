# Tymfelt — private iPhone prototype

A functional prototype of the new Tymfelt design, built in a **separate repository**. No public deployment, hosting workflow, cloud database, analytics, or automatic over-the-air updates are configured.

Repository: https://github.com/Jumbo-CC/tymfelt-iphone-prototype

Design: [Figma · For ChaiChai](https://www.figma.com/design/xoxQKjH4Uieg3OiPmVJ9FC/Time-tracking-app?node-id=105-7053)

## Try it privately

Use Node.js 24 LTS with npm. From this repository:

```sh
npm ci
npm run web
```

Open the localhost address printed in the terminal. This preview is available on your Mac only. Stop it with Ctrl+C. It does not publish a website.

For a real iPhone on your trusted Wi-Fi network:

```sh
npm run iphone
```

Open the project in a compatible Expo Go installation, using the QR code. Expo SDK 58 support must match the Expo Go version on your phone. Follow [Expo's current physical-iOS setup guide](https://docs.expo.dev/get-started/set-up-your-environment/?platform=ios&device=physical&mode=expo-go); Expo Go availability and account requirements can vary by release. Use the same Expo account in the CLI and Expo Go if prompted. The Mac must remain on and reachable. This shares the development server on the local network, not on a public URL. Do not use `--tunnel` for private testing.

If the App Store's Expo Go does not support SDK 58, use an iOS development build. Install full Xcode, select your signing team, connect your iPhone, and run:

```sh
npx expo run:ios --device
```

This project has not yet been signed or installed on a physical iPhone. See [the private testing guide](docs/TESTING.md) for the full checklist and [iOS release path](docs/IOS-RELEASE.md) for development-build and TestFlight options.

## What works

- Start without naming an activity; pause/resume; stop and add details afterward.
- Timer and saved history survive reloads and app restarts; elapsed time catches up after backgrounding.
- Activity title, seven design categories, notes, preset/custom tags, optional energy, satisfaction, and engagement ratings.
- Past activity with start/end dates and times; duration calculation and rejection of future, reversed, or overlapping entries.
- Browse days, search all saved activities, edit details, delete with confirmation, and export CSV.
- Daily energy reflection, notes, category totals, logged/unlogged time, and a completed-day marker.
- Local 25-minute notifications in an iPhone build, after notification permission. Browser preview explains that notifications require the iPhone build.
- Reset prototype data through Activities → options, with confirmation.

## Technology and structure

Expo SDK 58, React Native 0.88, React 19, TypeScript, AsyncStorage, local Inter fonts, original Figma SVG artwork, native iOS date pickers and sliders.

- `src/core`: platform-independent timing, validation, daily summaries, CSV, and serialized storage transactions.
- `src/ui`: reusable components and activity form with Figma-derived colors, fonts, artwork, and layout.
- `src/platform`: iOS/browser implementations for dates, sliders, reminders, and export.
- `App.tsx`: navigation and connected screens.
- `tests`: 28 automated behavior and persistence checks.

```sh
npm test
npm run typecheck
npx expo export --platform web --platform ios
```

The export command builds local artifacts only; it does not deploy. The iOS export verifies the JavaScript/Hermes bundle, **not** an Xcode compile, signing, or physical-device behavior.

## Data and prototype limits

Data stays in local app/browser storage, under `tymfelt.prototype.v1`. No login or synchronization is implemented. Deleting the app or clearing browser storage can remove it. CSV exports activities; it is not a complete backup/restore format for daily reflections. Unsaved form text is not retained after closing a sheet. Edit preserves the recorded timing; delete and re-add a manual entry to correct its time. Small typography/layout adaptations and native controls are documented in [design decisions](docs/DECISIONS.md).

The `minimatch` override updates Expo's build-time fingerprint dependency to the patched 11.x release. The lockfile pins the installed tree. The final dependency audit reported zero known vulnerabilities.

No license granting redistribution is included. Figma artwork belongs to its respective owner; Inter retains its bundled open-font license.

# Talent One

IMFORCE's recruitment CRM. One codebase per platform, one set of shared data and design tokens.

| Folder | What | Built with |
| --- | --- | --- |
| `apps/web` | Web app, also the **desktop app** (`apps/web/src-tauri`) | React, Vite, Tailwind, Tauri 2 |
| `apps/mobile` | **Phone app** for iOS and Android | React Native, Expo, Expo Router |
| `packages/shared` | Types, sample data, helpers and colours used by both apps | Plain TypeScript |

## Requirements

- Node.js 22 LTS
- For the desktop app: Rust (https://rustup.rs) and the Tauri system packages for your OS (https://tauri.app/start/prerequisites/)
- For the phone app: the **Expo Go** app on your phone, or Android Studio / Xcode for emulators

## Run it

Each app has its own `package.json`, so install inside the app's folder.

### Web (browser)
```
cd apps/web
npm install
npm run dev          # http://localhost:5173
```

### Desktop (Tauri window)
```
cd apps/web
npm install
npm run desktop          # opens the app in a desktop window, with hot reload
npm run desktop:build    # builds an installer into src-tauri/target/release/bundle
```
The first run compiles the Rust side and takes a few minutes. Later runs are quick.

### Phone (React Native)
```
cd apps/mobile
npm install
npm start            # scan the QR code with Expo Go (Android) or the Camera app (iPhone)
```
Press `a` for an Android emulator, `i` for the iOS simulator (Mac only) or `w` to preview in a browser.

## Where the data comes from

Everything on screen comes from `packages/shared/src/recruiter-dashboard.ts`. Screens only call its `get...()` and `searchTalent()` functions, so when the API and database are added, only those functions change.

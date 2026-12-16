# Talent One · phone app

React Native app built with Expo SDK 58 and Expo Router.

```
npm install
npm start          # then scan the QR code with Expo Go
npm run typecheck  # TypeScript check
```

- Screens live in `src/app/` (one file per screen; `(tabs)/_layout.tsx` is the bottom tab bar).
- The recruiter dashboard is `src/features/dashboard/DashboardScreen.tsx`.
- Shared data and colours come from `packages/shared` and are imported as `@shared/...` (see `tsconfig.json` and `metro.config.js`).
- Add packages with `npx expo install <name>` so versions match the Expo SDK.

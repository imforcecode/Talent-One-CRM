# @talent-one/shared

Plain TypeScript used by every Talent One app:

- `apps/web` (browser and the Tauri desktop app) imports it as `@shared/...` (alias in `vite.config.ts` and `tsconfig.app.json`).
- `apps/mobile` (React Native / Expo) imports it as `@shared/...` too (alias in `babel.config.js`, `metro.config.js` watches this folder).

Rules: no dependencies, no React, no DOM or React Native code. Only types, data and pure functions, so the same file works on every platform.

The sample data in `recruiter-dashboard.ts` stands in for the API until the database is added. Screens should only read it through the exported functions, so swapping in real API calls later touches one place.

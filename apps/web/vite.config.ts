import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      // Plain TypeScript shared with the mobile app (packages/shared).
      '@shared': path.resolve(import.meta.dirname, '../../packages/shared/src'),
    },
  },
  server: {
    // Tauri's devUrl points here, so keep the port fixed.
    port: 5173,
    strictPort: true,
    // Let the dev server read packages/shared, which sits outside apps/web.
    fs: { allow: [path.resolve(import.meta.dirname, '../..')] },
  },
  // Keep Rust errors from Tauri visible in the terminal.
  clearScreen: false,
})

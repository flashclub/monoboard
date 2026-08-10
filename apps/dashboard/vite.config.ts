import path from 'path'
import { defineConfig } from 'vite'

// NOTE: @vitejs/plugin-react 6.x fails to inject the $RefreshSig$ preamble
// under Vite 8 + React 19, causing a blank page (and disabling fastRefresh
// does not help). Vite's built-in esbuild transform already uses React's
// automatic JSX runtime by default for .tsx files, so no plugin is needed.
// https://vite.dev/config/
export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  // In dev mode the Vite server (5173) proxies API + WS to the backend (1709),
  // so the frontend can talk to the API via same-origin relative URLs even
  // before the production single-port setup kicks in.
  server: {
    proxy: {
      '/api': 'http://localhost:1709',
      '/ws': {
        target: 'ws://localhost:1709',
        ws: true,
      },
    },
  },
})

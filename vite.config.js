import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Vendor chunks by PACKAGE PATH, not by name. The object form this replaced
// (`'vendor-ui': ['framer-motion', 'lucide-react']`) loads each named package
// as a chunk entry, and an entry keeps every export: all ~1,300 lucide icons
// (~625 KB of the 757 KB vendor-ui chunk) shipped to every SPA page, and
// modulepreloaded ahead of the stylesheet, to draw the ~100 the app imports.
// The function form assigns only modules that survive tree-shaking. Icons are
// deliberately left out, so each one lands with the code that draws it.
// Measured 2026-09-27: docs/SCORECARD.md work order #9.
const VENDOR_CHUNKS = [
  ['vendor-react', /\/node_modules\/(react|react-dom|react-router|react-router-dom|@remix-run\/router|scheduler)\//],
  ['vendor-supabase', /\/node_modules\/@supabase\//],
  ['vendor-ui', /\/node_modules\/framer-motion\//],
]

// The recording lists (src/data/curricula/<level>.audio.js) carry two columns only the checks read: the
// fingerprint of the words and the voice. The browser gets the lists without them, at a third of the size.
const slimRecordings = {
  name: 'slim-recordings',
  apply: 'build',
  transform: (code, id) => (/\/data\/curricula\/a\d\d\.audio\.js$/.test(id)
    ? { code: code.replace(/,"(?:sha1|voice)":"[^"]*"/g, ''), map: null } : null),
}

export default defineConfig({
  plugins: [react(), slimRecordings],
  // The telc pilot's sale switch is ONE builds-scope variable read by both
  // front ends (docs/telc-pilot/README.md). Astro exposes PUBLIC_* by itself;
  // the SPA gets exactly this one name next to its VITE_* vars, so a single
  // flip opens or closes the sale on every surface at once.
  envPrefix: ['VITE_', 'PUBLIC_TELC_B1_ON_SALE'],
  server: {
    port: 5173,
    host: true
  },
  build: {
    // dist/.vite/manifest.json: which chunk each page module became. The
    // prerender step (scripts/prerender-spa-routes.mjs) modulepreloads a
    // prerendered route's own page chunk from it, then deletes the file.
    manifest: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          return VENDOR_CHUNKS.find(([, pattern]) => pattern.test(id))?.[0]
        },
      },
    },
  },
})

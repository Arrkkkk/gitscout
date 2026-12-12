import { tanstackStart } from "@tanstack/react-start/plugin/vite"
import { paraglideVitePlugin } from "@inlang/paraglide-js"
import babel from "@rolldown/plugin-babel"
import tailwindcss from "@tailwindcss/vite"
import viteReact, { reactCompilerPreset } from "@vitejs/plugin-react"
import { nitro } from "nitro/vite"
import { defineConfig } from "vite"

// Files in public/ keep their names across deployments, so they are never immutable: a day in the browser, then a
// background refresh. Vercel's CDN already keeps them per deployment.
const STATIC_CACHE = {
  headers: { "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800" }
}

const config = defineConfig({
  resolve: { tsconfigPaths: true },
  // The resvg that draws the preview image is a native (.node) module; it is not bundled and is loaded directly by Node.
  optimizeDeps: {
    exclude: ["@resvg/resvg-js"],
    // Only imported on a click; listed so the dev server doesn't stop to re-bundle deps on the first capture.
    include: ["html-to-image"]
  },
  ssr: { external: ["@resvg/resvg-js"] },
  plugins: [
    tailwindcss(),
    tanstackStart(),
    // Produces the server output suited to the hosting environment (Vercel). Since the build produces Vercel's
    // own output format, the cron definitions are written to config.json from here.
    nitro({
      routeRules: {
        "/crests/**": STATIC_CACHE,
        "/icons/**": STATIC_CACHE,
        "/og-pages/**": STATIC_CACHE,
        "/og.png": STATIC_CACHE,
        "/og-tr.png": STATIC_CACHE,
        "/favicon.ico": STATIC_CACHE,
        "/icon-192.png": STATIC_CACHE,
        "/icon-512.png": STATIC_CACHE,
        "/icon-maskable-512.png": STATIC_CACHE,
        "/apple-touch-icon.png": STATIC_CACHE,
        "/logo.svg": STATIC_CACHE,
        "/llms.txt": STATIC_CACHE
      },
      vercel: {
        config: {
          version: 3,
          // UTC. Every two minutes on the 1st: the month's refresh, then the snapshot, the year-end cards and
          // the season freeze. Eleven runs each morning from the 2nd: verified owners' cards and any card the
          // 1st missed. Never both on the 1st, so the two can't run at once.
          crons: [
            { path: "/api/cron/refresh", schedule: "*/2 * 1 * *" },
            { path: "/api/cron/refresh", schedule: "0-20/2 3 2-31 * *" }
          ]
        }
      }
    }),
    viteReact(),
    babel({ presets: [reactCompilerPreset()] }),
    paraglideVitePlugin({
      project: "./project.inlang",
      outdir: "./src/paraglide",
      // The URL alone decides the language: no redirect ever comes from a cookie or a header.
      strategy: ["url", "baseLocale"],
      urlPatterns: [
        // Without this entry, the Turkish home page comes out as `/tr/`, which the router redirects.
        {
          pattern: "/",
          localized: [
            ["tr", "/tr"],
            ["en", "/"]
          ]
        },
        {
          pattern: "/:path(.*)?",
          localized: [
            ["tr", "/tr/:path(.*)?"],
            ["en", "/:path(.*)?"]
          ]
        }
      ]
    })
  ]
})

export default config

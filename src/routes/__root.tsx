import type { QueryClient } from "@tanstack/react-query"
import {
  createRootRouteWithContext,
  HeadContent,
  Outlet,
  ScriptOnce,
  Scripts
} from "@tanstack/react-router"
import displayLatin from "@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2?url"
import displayCss from "@fontsource-variable/bricolage-grotesque/index.css?url"
import sansLatinExt from "@fontsource-variable/geist/files/geist-latin-ext-wght-normal.woff2?url"
import sansLatin from "@fontsource-variable/geist/files/geist-latin-wght-normal.woff2?url"
import sansCss from "@fontsource-variable/geist/index.css?url"
import monoCss from "@fontsource-variable/jetbrains-mono/index.css?url"

import { seoHeadMeta } from "@/config/seo.config"
import { siteConfig } from "@/config/site.config"

import appCss from "@/styles/tailwind.css?url"
import { signedInHintScript } from "@/helpers/signed-in-hint"

import { Providers } from "@/providers/Providers"
import { usePageViewLogging } from "@/hooks/use-page-view-logging"

import { DefaultCatchBoundary } from "@/components/shared/DefaultCatchBoundary"
import { NotFound } from "@/components/shared/NotFound"
import { SiteFooter } from "@/components/shared/SiteFooter"
import { SiteHeader } from "@/components/shared/SiteHeader"
import { SkipLink } from "@/components/shared/SkipLink"
import { getLocale } from "@/paraglide/runtime.js"

interface RouterContext {
  queryClient: QueryClient
}

export const Route = createRootRouteWithContext<RouterContext>()({
  head: ({ matches }) => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      // The mobile browser bar matches the site's dark ground.
      { name: "theme-color", content: "#0a0a0a" },
      ...seoHeadMeta(),
      // Pages that know a cleaner address (lowercase logins) set their own `og:url`, which wins over this one.
      // Index routes match with a trailing slash; canonical addresses have none.
      {
        property: "og:url",
        content: `${siteConfig.url}${(matches.at(-1)?.pathname ?? "").replace(/\/+$/, "") || "/"}`
      }
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      // The body font's Latin file is preloaded so the text does not shift on first paint.
      {
        rel: "preload",
        href: sansLatin,
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous"
      },
      // The home headline is the largest paint; its font loads with the document, not after the CSS.
      {
        rel: "preload",
        href: displayLatin,
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous"
      },
      // Turkish body text needs ş, ğ and İ, which live in the latin-ext file.
      ...(getLocale() === "tr"
        ? [
            {
              rel: "preload",
              href: sansLatinExt,
              as: "font",
              type: "font/woff2",
              crossOrigin: "anonymous" as const
            }
          ]
        : []),
      { rel: "stylesheet", href: sansCss },
      { rel: "stylesheet", href: monoCss },
      { rel: "stylesheet", href: displayCss },
      { rel: "icon", href: "/favicon.ico", sizes: "48x48" },
      { rel: "icon", href: "/logo.svg", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "manifest", href: "/site.webmanifest" }
    ]
  }),
  errorComponent: DefaultCatchBoundary,
  notFoundComponent: () => <NotFound />,
  shellComponent: RootDocument,
  component: RootComponent
})

function RootComponent() {
  usePageViewLogging()

  return (
    <Providers>
      <SkipLink />
      <SiteHeader />
      <Outlet />
      <SiteFooter />
    </Providers>
  )
}

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    // The site is dark-only: the card design and stat colours are tuned for a dark ground.
    // The head script may add an attribute to `<html>` before React starts.
    <html
      lang={getLocale()}
      className="dark h-full"
      style={{ colorScheme: "dark" }}
      suppressHydrationWarning
    >
      <head>
        <ScriptOnce>{signedInHintScript}</ScriptOnce>
        <HeadContent />
      </head>
      <body
        className="flex min-h-full flex-col font-sans tabular-nums antialiased"
        suppressHydrationWarning
      >
        {children}
        <Scripts />
      </body>
    </html>
  )
}

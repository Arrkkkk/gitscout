import { createFileRoute } from "@tanstack/react-router"

import { topOgResponse } from "@/features/og/server/og-image.server"

/** A top page's link preview image (PNG), for a country or a language. The language comes from the address prefix. */
export const Route = createFileRoute("/{-$lang}/og/top/$country")({
  server: {
    handlers: {
      GET: ({ params, request }) => topOgResponse(params.country, new URL(request.url))
    }
  }
})

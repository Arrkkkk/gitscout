import { createFileRoute } from "@tanstack/react-router"

import { leagueOgResponse } from "@/features/og/server/og-image.server"

/** A friend league's link preview image (PNG). The language comes from the address prefix. */
export const Route = createFileRoute("/{-$lang}/og/league/$code")({
  server: {
    handlers: {
      GET: ({ params, request }) => leagueOgResponse(params.code, new URL(request.url))
    }
  }
})

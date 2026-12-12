import { createFileRoute } from "@tanstack/react-router"

import { recapOgResponse } from "@/features/og/server/og-image.server"

/** The recap page's link preview (PNG). The language comes from the address's prefix. */
export const Route = createFileRoute("/{-$lang}/og/recap/$username")({
  server: {
    handlers: {
      GET: ({ params, request }) => recapOgResponse(params.username, new URL(request.url))
    }
  }
})

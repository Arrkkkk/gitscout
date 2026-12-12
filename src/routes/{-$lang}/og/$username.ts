import { createFileRoute } from "@tanstack/react-router"

import { playerOgResponse } from "@/features/og/api/og-image.api"

/** Link preview image (PNG) of the player page. The language comes from the prefix in the address. */
export const Route = createFileRoute("/{-$lang}/og/$username")({
  server: {
    handlers: {
      GET: ({ params, request }) => playerOgResponse(params.username, new URL(request.url))
    }
  }
})

import { createFileRoute } from "@tanstack/react-router"

import { duelOgResponse } from "@/features/og/server/og-image.server"

/** Link preview image (PNG) of the duel page. The language comes from the prefix in the address. */
export const Route = createFileRoute("/{-$lang}/og/vs/$left/$right")({
  server: {
    handlers: {
      GET: ({ params, request }) => duelOgResponse(params.left, params.right, new URL(request.url))
    }
  }
})

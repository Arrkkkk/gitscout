import { createFileRoute } from "@tanstack/react-router"

import { openDuelOgResponse } from "@/features/og/server/og-image.server"

/** Link preview (PNG) for a duel with only the left side picked. The language comes from the path prefix. */
export const Route = createFileRoute("/{-$lang}/og/vs/$left")({
  server: {
    handlers: {
      GET: ({ params, request }) => openDuelOgResponse(params.left, new URL(request.url))
    }
  }
})

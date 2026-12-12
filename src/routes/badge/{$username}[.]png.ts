import { createFileRoute } from "@tanstack/react-router"

import { badgeCardSizeSchema, badgeLocaleSchema } from "@/schemas/badge.schema"

import { playerBadgeCardResponse } from "@/features/og/server/badge-card.server"

/**
 * The README card badge: `?size=medium` (default) or `?size=full`, language chosen with `?lang=tr`.
 * The address is permanent and does not depend on a language prefix; unrecognised values fall back to the medium
 * card and English so the README does not break.
 */
export const Route = createFileRoute("/badge/{$username}.png")({
  server: {
    handlers: {
      GET: ({ params, request }) => {
        const url = new URL(request.url)
        // Unknown values are dropped (and redirected away) instead of failing, so READMEs never break.
        const size = badgeCardSizeSchema
          .optional()
          .catch(undefined)
          .parse(url.searchParams.get("size") ?? undefined)
        const locale = badgeLocaleSchema
          .optional()
          .catch(undefined)
          .parse(url.searchParams.get("lang") ?? undefined)
        return playerBadgeCardResponse(params.username, url, { size, locale })
      }
    }
  }
})

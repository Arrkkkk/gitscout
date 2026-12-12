import { createFileRoute } from "@tanstack/react-router"

import { badgeLocaleSchema, badgeTypeSchema, codeBadgeSizeSchema } from "@/schemas/badge.schema"

import { playerBadgeResponse } from "@/features/og/server/badge.server"

/**
 * The badge added to profile READMEs; the address is permanent and does not depend on a language prefix. The language is chosen with `?lang=tr`;
 * a missing or unrecognised language falls back to English. `?type=code` draws the code badge, `?size=full` scales it up;
 * unknown values fall back to the defaults so the README does not break.
 */
export const Route = createFileRoute("/badge/{$username}.svg")({
  server: {
    handlers: {
      GET: ({ params, request }) => {
        const url = new URL(request.url)
        const locale = badgeLocaleSchema
          .optional()
          .catch(undefined)
          .parse(url.searchParams.get("lang") ?? undefined)
        const type = badgeTypeSchema
          .optional()
          .catch(undefined)
          .parse(url.searchParams.get("type") ?? undefined)
        const size = codeBadgeSizeSchema
          .optional()
          .catch(undefined)
          .parse(url.searchParams.get("size") ?? undefined)
        return playerBadgeResponse(params.username, url, { locale, type, size })
      }
    }
  }
})

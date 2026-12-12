import type { ListPlayer } from "@/types/player.types"
import { LEGO_GRID } from "@/constants/lego-card.constants"
import { PIXEL_GRID } from "@/constants/pixel-card.constants"
import type { BadgeLocale, BadgeType, CodeBadgeSize } from "@/schemas/badge.schema"
import { usernameSchema } from "@/schemas/player.schema"

import { codeBadgeSvg, unrankedCodeBadgeSvg } from "@/helpers/card/code-badge-svg"
import { playerCountry } from "@/helpers/player-country"
import { playerBadgeSvg, unrankedBadgeSvg } from "@/helpers/scoring/player-badge"

import { ogFlagSrc } from "@/features/og/components/OgFlag"
import { canonicalUrl } from "@/features/og/helpers/canonical-url"
import { legoBadgeSvg, pixelBadgeSvg } from "@/features/og/helpers/style-badge-svg"
import { loadAvatarCells } from "@/features/og/server/avatar-cells.server"
import { badgeCacheHeaders } from "@/features/og/server/badge-cache.server"
import { redirectTo } from "@/features/og/server/og-image.server"
import { getBadgePlayer } from "@/server/player-reads.server"

/**
 * Since usernames stay in READMEs for years, an unknown or invalid name also returns 200 and
 * the "not ranked" badge; a 404 would show as a broken image on GitHub.
 */
type SvgBadgeOptions = {
  locale?: BadgeLocale | undefined
  /** `card` (default) is the mini strip; `code` is the code snippet; `pixel` and `lego` the style cards. */
  type?: BadgeType | undefined
  /** Only the code badge has sizes; the strip drops it from the address. */
  size?: CodeBadgeSize | undefined
}

/** README badge. The TTL is short because GitHub caches the image in its own proxy. */
export async function playerBadgeResponse(
  username: string,
  url: URL,
  { locale: requestedLocale, type = "card", size }: SvgBadgeOptions = {}
): Promise<Response> {
  const parsed = usernameSchema.safeParse(username)
  const entry = parsed.success ? await getBadgePlayer(parsed.data) : null
  // Only the stored login and a non-English `lang` make a cacheable URL; see the PNG badge.
  // An invalid name keeps its path; only valid logins are rewritten, so nothing odd lands in Location.
  const login = entry?.player.login ?? (parsed.success ? parsed.data.toLowerCase() : null)
  // Defaults are left out, so the pasted snippet (see `readmeBadgeParts`) is canonical as it is.
  const isCode = type === "code"
  const canonical = canonicalUrl(
    url,
    {
      type: type === "card" ? undefined : type,
      size: isCode && size !== "medium" ? size : undefined,
      lang: requestedLocale === "en" ? undefined : requestedLocale
    },
    login ? `/badge/${login}.svg` : url.pathname
  )
  if (canonical) return redirectTo(canonical)

  const locale = requestedLocale ?? "en"
  if (type === "pixel" || type === "lego") {
    // An unknown name has no card to draw: it gets the plain "not ranked" strip.
    if (!entry) return svgResponse(unrankedBadgeSvg(locale), login, null)
    const avatar = await loadAvatarCells(
      entry.player.avatarUrl,
      type === "pixel" ? PIXEL_GRID : LEGO_GRID
    )
    const country = playerCountry(entry.player)
    const input = {
      player: entry.player,
      avatar,
      flag: country ? ogFlagSrc(country) : undefined,
      locale
    }
    // Drawn without the photo, it is kept only briefly, so the next request tries the photo again.
    return svgResponse(
      type === "pixel" ? pixelBadgeSvg(input) : legoBadgeSvg(input),
      login,
      avatar ? entry.player : null
    )
  }
  const svg = isCode
    ? entry
      ? codeBadgeSvg(entry.player, { size, locale })
      : unrankedCodeBadgeSvg({ size, locale })
    : entry
      ? playerBadgeSvg({ ...entry.player, locale })
      : unrankedBadgeSvg(locale)
  return svgResponse(svg, login, entry?.player ?? null)
}

/** `player` sets how long the CDN keeps it; `null` keeps it as briefly as an unknown name. */
function svgResponse(svg: string, login: string | null, player: ListPlayer | null): Response {
  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      ...badgeCacheHeaders(login, player)
    }
  })
}

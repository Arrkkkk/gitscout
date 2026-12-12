import type { ListPlayer } from "@/types/player.types"
import { BADGE_CARD_SIZES, BADGE_SIGNATURE } from "@/constants/badge.constants"
import type { BadgeCardSize, BadgeLocale } from "@/schemas/badge.schema"
import { usernameSchema } from "@/schemas/player.schema"

import { OG_FONT_FAMILY, renderOgPng } from "@/lib/og-image"
import { playerCountry } from "@/helpers/player-country"

import { OgPlayerCard } from "@/components/shared/player/OgPlayerCard"
import { OgPlayerCardMedium } from "@/components/shared/player/OgPlayerCardMedium"
import { OgBadgeUnranked } from "@/features/og/components/OgBadgeUnranked"
import { ogFlagSrc } from "@/features/og/components/OgFlag"
import { canonicalUrl } from "@/features/og/helpers/canonical-url"
import { badgeCacheHeaders } from "@/features/og/server/badge-cache.server"
import {
  cachedImage,
  drawnCard,
  imageCacheHeader,
  INCOMPLETE_IMAGE_CACHE_CONTROL
} from "@/features/og/server/image-cache.server"
import { runWithLocale } from "@/features/og/server/locale-scope.server"
import { loadAvatar, redirectTo } from "@/features/og/server/og-image.server"
import { getBadgePlayer } from "@/server/player-reads.server"

/** Drawn at 2x so it stays sharp on retina screens in a README; Markdown `width` scales it down. */
const SCALE = 2

function CardFor({
  size,
  player,
  avatar
}: {
  size: BadgeCardSize
  player: ListPlayer
  avatar: string | null
}) {
  const country = playerCountry(player)
  const flag = country ? ogFlagSrc(country) : undefined
  return (
    <div style={{ display: "flex", fontFamily: OG_FONT_FAMILY }}>
      {size === "medium" ? (
        <OgPlayerCardMedium player={player} avatar={avatar} flag={flag} />
      ) : (
        <OgPlayerCard player={player} avatar={avatar} signature={BADGE_SIGNATURE} flag={flag} />
      )}
    </div>
  )
}

/**
 * The README's medium and full-size card badge (PNG). Like the mini badge, an unknown or invalid name also returns
 * 200 and a gray card; the TTL is short because GitHub caches the image in its own proxy.
 */
export async function playerBadgeCardResponse(
  username: string,
  url: URL,
  query: { size: BadgeCardSize | undefined; locale: BadgeLocale | undefined }
): Promise<Response> {
  const parsed = usernameSchema.safeParse(username)
  const entry = parsed.success ? await getBadgePlayer(parsed.data) : null
  // Same shape the README snippet writes: the stored login's casing, `size` if given, `lang` unless English.
  // Anything else (extra params, re-cased names) is redirected so it can't bypass the CDN cache.
  // An invalid name keeps its path; only valid logins are rewritten, so nothing odd lands in Location.
  const login = entry?.player.login ?? (parsed.success ? parsed.data.toLowerCase() : null)
  const canonical = canonicalUrl(
    url,
    { size: query.size, lang: query.locale === "en" ? undefined : query.locale },
    login ? `/badge/${login}.png` : url.pathname
  )
  if (canonical) return redirectTo(canonical)

  const size = query.size ?? "medium"
  const locale = query.locale ?? "en"
  const dimensions = BADGE_CARD_SIZES[size]

  const { png, hit, complete } = await cachedImage(
    { name: `badge-${size}`, locale, data: entry ? drawnCard(entry.player) : null },
    async () => {
      const avatar = entry ? await loadAvatar(entry.player.avatarUrl) : null
      // Satori calls the components while drawing, so the whole drawing runs in the chosen language.
      const drawn = await runWithLocale(locale, () =>
        renderOgPng(
          entry ? (
            <CardFor size={size} player={entry.player} avatar={avatar} />
          ) : (
            <OgBadgeUnranked {...dimensions} />
          ),
          { ...dimensions, scale: SCALE }
        )
      )
      return { png: drawn, complete: !entry || avatar !== null }
    }
  )

  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Content-Length": String(png.byteLength),
      ...(complete
        ? badgeCacheHeaders(login, entry?.player ?? null)
        : { "Cache-Control": INCOMPLETE_IMAGE_CACHE_CONTROL }),
      ...imageCacheHeader(hit)
    }
  })
}

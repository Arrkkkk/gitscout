import { createHash } from "node:crypto"

import type { ListPlayer } from "@/types/player.types"

import { OG_DESIGN_VERSION } from "@/helpers/card/og-version"
import { playerCountry } from "@/helpers/player-country"

import type { Locale } from "@/paraglide/runtime.js"
import { readSharedBytes, writeSharedBytes } from "@/server/shared-cache.server"

const WEEK_SECONDS = 7 * 24 * 60 * 60

type DrawnImage = {
  png: Uint8Array
  /** False when an avatar could not be loaded: the picture is served but not kept. */
  complete: boolean
}

type CachedImage = {
  png: Uint8Array
  hit: boolean
  /** Like `DrawnImage.complete`, and always true for a stored picture; the CDN keeps incomplete ones briefly. */
  complete: boolean
}

/**
 * For pictures drawn without an avatar: kept briefly so a GitHub hiccup doesn't stick for days. No
 * stale-while-revalidate on purpose, so the CDN does not keep serving the broken picture while it redraws.
 */
export const INCOMPLETE_IMAGE_CACHE_CONTROL = "public, max-age=60, s-maxage=300"

type ImageSource = {
  /** Which picture this is: the same data drawn differently needs a different name. */
  name: string
  locale: Locale
  /** Everything the picture shows; when it changes, the picture is drawn again. */
  data: unknown
}

/**
 * Only what the cards show, plus the refresh time so a new avatar is picked up each week. Profile reads add
 * fields that change by the day (a birthday, for example) and must not cause a redraw.
 */
export function drawnCard(player: ListPlayer) {
  const { login, name, avatarUrl, position, ovr, ovrExact, rarity, title, fetchedAt } = player
  const stats = Object.entries(player.stats)
    .map(([key, stat]) => [key, stat.value] as const)
    .sort(([a], [b]) => a.localeCompare(b))
  return {
    login,
    name,
    avatarUrl,
    position,
    ovr,
    ovrExact,
    rarity,
    title: [title.stat, title.rarity, title.variant],
    stats,
    verified: player.verified === true,
    country: playerCountry(player) ?? null,
    fetchedAt
  }
}

/**
 * Drawn images are kept for a week in the shared cache. The CDN in front starts empty in every region and after
 * every deployment; this copy survives both. In development images are always drawn, so card edits show at once.
 */
export async function cachedImage(
  { name, locale, data }: ImageSource,
  draw: () => Promise<DrawnImage>
): Promise<CachedImage> {
  if (import.meta.env.DEV) {
    const drawn = await draw()
    return { png: drawn.png, hit: false, complete: drawn.complete }
  }

  const hash = createHash("sha256").update(JSON.stringify(data)).digest("hex").slice(0, 32)
  const key = `image:${OG_DESIGN_VERSION}:${name}:${locale}:${hash}`
  const stored = await readSharedBytes(key)
  if (stored) return { png: stored, hit: true, complete: true }

  const { png, complete } = await draw()
  if (complete) await writeSharedBytes(key, png, WEEK_SECONDS)
  return { png, hit: false, complete }
}

/** Tells a stored picture from a fresh one when the CDN itself missed. */
export function imageCacheHeader(hit: boolean): Record<string, string> {
  return { "X-Image-Cache": hit ? "HIT" : "MISS" }
}

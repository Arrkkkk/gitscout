import { createServerFn } from "@tanstack/react-start"

import type { ListPlayer } from "@/types/player.types"
import type { CountryCode } from "@/constants/player-country.constants"

import { featuredOrder } from "@/helpers/featured-players"
import { countPlayerCountries } from "@/helpers/player-country"
import { verifiedExamples } from "@/helpers/verified-examples"

import { cachedList } from "@/server/list-cache.server"

/** Cards sent with the page; "Another card" cycles through them, as on the home page. */
const FEATURED_LIMIT = 12
/** Flags in the proof line, as on the home page. */
const PROOF_FLAGS = 5
/** Names in the "Try:" row, as many as on the home page. */
const EXAMPLE_COUNT = 5

const HOUR_MS = 60 * 60_000

export type RecapLandingData = {
  /** The home page's card of the hour first, then the rest of its featured order; per page language. */
  featured: { world: ListPlayer[]; tr: ListPlayer[] }
  /** The "Try:" row: verified accounts taking turns each hour, never the card of the hour beside it. */
  examples: ListPlayer[]
  /** Everyone with a card; each of them has a recap. */
  total: number
  countries: { top: CountryCode[]; total: number }
}

/**
 * What the recap link's landing page shows, all from the cached player list: the same featured cards as the
 * home page (same seed, so the same card of the hour), a few verified accounts to try and the counts. No season
 * is read here.
 */
export const getRecapLanding = createServerFn({ method: "GET" }).handler(
  async (): Promise<RecapLandingData> => {
    const { players, recentLogins } = await cachedList()
    const seed = Math.floor(Date.now() / HOUR_MS)
    const recent = new Set(recentLogins)
    const { countries } = countPlayerCountries(players)
    const featured = {
      world: featuredOrder(players, recent, seed).slice(0, FEATURED_LIMIT),
      tr: featuredOrder(players, recent, seed, "TR").slice(0, FEATURED_LIMIT)
    }
    const shown = new Set(
      [featured.world[0], featured.tr[0]].flatMap((player) =>
        player ? [player.login.toLowerCase()] : []
      )
    )
    return {
      featured,
      examples: verifiedExamples(players, seed, EXAMPLE_COUNT, shown),
      total: players.length,
      countries: {
        top: countries.slice(0, PROOF_FLAGS).map((entry) => entry.country),
        total: countries.length
      }
    }
  }
)

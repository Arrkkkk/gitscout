import type { FrozenSeason } from "@/types/season.types"

import { createKeyedCache } from "@/helpers/keyed-cache"

import { usesSampleData } from "@/env.server"
import { getFrozenSeason, getSeasonFacts } from "@/server/season-store.server"

const HOUR_MS = 60 * 60_000
/** A calendar is ~14 KB of JSON, several times that in memory. */
const FACTS_MAX = 150
const FROZEN_MAX = 300

type SeasonFacts = Awaited<ReturnType<typeof getSeasonFacts>>

const facts = createKeyedCache<SeasonFacts>({ max: FACTS_MAX, ttlMs: 24 * HOUR_MS })
const frozen = createKeyedCache<FrozenSeason | null>({ max: FROZEN_MAX, ttlMs: HOUR_MS })

/** The calendar changes only when the card is refreshed, so the list's `fetchedAt` names the copy. */
export const cachedSeasonFacts = (login: string, fetchedAt: string): Promise<SeasonFacts> =>
  usesSampleData
    ? getSeasonFacts(login)
    : facts.get(
        login.toLowerCase(),
        fetchedAt,
        () => getSeasonFacts(login),
        (value) => value !== null
      )

/** A missing row is asked about again: it appears when the season is frozen. */
export const cachedFrozenSeason = (login: string, year: number): Promise<FrozenSeason | null> =>
  usesSampleData
    ? getFrozenSeason(login, year)
    : frozen.get(
        `${login.toLowerCase()}:${year}`,
        "",
        () => getFrozenSeason(login, year),
        (value) => value !== null
      )

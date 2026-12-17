import { queryOptions } from "@tanstack/react-query"

import type { LeaderboardSearch } from "@/schemas/leaderboard-search.schema"

import { getHome, getRecentAdditions, getRisers, getTop, getTopHub } from "@/api/home-top.functions"
import {
  getDuelPresets,
  getLeaderboardSlice,
  getPlayersByLogin,
  getSpecialCardsSample,
  searchPlayers
} from "@/api/player-list.functions"
import { getPlayer, getSeason, getThanksVerified, getVerifiedProof } from "@/api/players.functions"
import { playerKeys } from "@/api/query-keys"
import { getRecapLanding } from "@/api/recap-landing.functions"
import type { Locale } from "@/paraglide/runtime.js"

/** Player data is fetched once and doesn't change, so the client cache treats it as fresh for a day. */
const DAY_MS = 24 * 60 * 60 * 1000

export const playerQueryOptions = (username: string) =>
  queryOptions({
    queryKey: playerKeys.detail(username),
    queryFn: ({ signal }) => getPlayer({ data: { username }, signal }),
    staleTime: DAY_MS
  })

export const homeQueryOptions = () =>
  queryOptions({
    queryKey: playerKeys.home(),
    queryFn: ({ signal }) => getHome({ signal }),
    // The featured card turns over every hour; shorter than the list's day so it isn't stuck.
    staleTime: 5 * 60 * 1000
  })

/** A new card should show within minutes, so the strip goes stale as soon as its CDN answer does. */
export const recentAdditionsQueryOptions = () =>
  queryOptions({
    queryKey: playerKeys.recentAdditions(),
    queryFn: ({ signal }) => getRecentAdditions({ signal }),
    staleTime: 60 * 1000
  })

/** The risers change once a week; an hour keeps an open tab from missing a new snapshot for long. */
export const risersQueryOptions = (week?: string) =>
  queryOptions({
    queryKey: playerKeys.risers(week),
    queryFn: ({ signal }) => getRisers({ data: { week }, signal }),
    staleTime: 60 * 60 * 1000
  })

// As long as the server keeps its list, so profile views on an open tab don't stay a day old.
const BOARD_STALE_MS = 5 * 60 * 1000

// Short like the home page: a country page opens as soon as its 25th developer arrives.
const TOP_STALE_MS = 5 * 60 * 1000

export const topHubQueryOptions = () =>
  queryOptions({
    queryKey: playerKeys.topHub(),
    queryFn: ({ signal }) => getTopHub({ signal }),
    staleTime: TOP_STALE_MS
  })

export const topQueryOptions = (slug: string) =>
  queryOptions({
    queryKey: playerKeys.top(slug),
    queryFn: ({ signal }) => getTop({ data: { slug }, signal }),
    staleTime: TOP_STALE_MS
  })

export type LeaderboardSliceParams = Pick<
  LeaderboardSearch,
  | "q"
  | "pos"
  | "rarity"
  | "country"
  | "language"
  | "program"
  | "verified"
  | "hof"
  | "team"
  | "sort"
  | "dir"
  | "limit"
> & { locale: Locale; trend: boolean; change: boolean }

export const leaderboardSliceQueryOptions = (params: LeaderboardSliceParams) =>
  queryOptions({
    queryKey: playerKeys.board(params),
    queryFn: ({ signal }) => getLeaderboardSlice({ data: params, signal }),
    staleTime: BOARD_STALE_MS
  })

export const playerSearchQueryOptions = (params: {
  q: string
  exclude: string[]
  locale: Locale
}) =>
  queryOptions({
    queryKey: playerKeys.search(params),
    queryFn: ({ signal }) => searchPlayers({ data: params, signal }),
    staleTime: DAY_MS
  })

export const playersByLoginQueryOptions = (logins: readonly string[]) =>
  queryOptions({
    queryKey: playerKeys.byLogin(logins),
    queryFn: ({ signal }) => getPlayersByLogin({ data: { logins: [...logins] }, signal }),
    staleTime: DAY_MS
  })

/** `seed` undefined means "this hour's pairs", which the server and the first render share. */
export const duelPresetsQueryOptions = (seed?: number) =>
  queryOptions({
    queryKey: playerKeys.presets(seed),
    queryFn: ({ signal }) => getDuelPresets({ data: { seed }, signal }),
    staleTime: DAY_MS
  })

export const specialCardsSampleQueryOptions = () =>
  queryOptions({
    queryKey: playerKeys.specialSample(),
    queryFn: ({ signal }) => getSpecialCardsSample({ signal }),
    staleTime: DAY_MS
  })

/** The recap link's landing page: the home page's featured cards and the counts, from the cached list. */
export const recapLandingQueryOptions = () =>
  queryOptions({
    queryKey: playerKeys.recapLanding(),
    queryFn: ({ signal }) => getRecapLanding({ signal }),
    // The featured card turns over every hour, as on the home page.
    staleTime: 5 * 60 * 1000
  })

/** The recap in a language: the language picks the rival's pool, so it is part of the key. */
export const seasonQueryOptions = (
  username: string,
  year: number | undefined,
  locale: "en" | "tr"
) =>
  queryOptions({
    queryKey: playerKeys.season(username, year, locale),
    queryFn: ({ signal }) => getSeason({ data: { username, year, locale }, signal }),
    staleTime: DAY_MS
  })

export const verifiedProofQueryOptions = () =>
  queryOptions({
    queryKey: playerKeys.verifiedProof(),
    queryFn: ({ signal }) => getVerifiedProof({ signal }),
    staleTime: BOARD_STALE_MS
  })

/** Verified checks on the thanks page; verification changes rarely, so a day is fresh enough. */
export const thanksVerifiedQueryOptions = () =>
  queryOptions({
    queryKey: playerKeys.thanksVerified(),
    queryFn: ({ signal }) => getThanksVerified({ signal }),
    staleTime: DAY_MS
  })

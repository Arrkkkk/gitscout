/**
 * How long Vercel's CDN keeps a page and which tags can take it out early. Only pages whose HTML is the same for
 * everyone are listed: the URL alone picks the language and the viewer is loaded in the browser. `/recap` (a
 * redirect to each person's own report), the season page, leagues of friends and settings stay out.
 */
export type PageCachePolicy = { maxAgeSeconds: number; tags: string[] }

const DAY_SECONDS = 24 * 60 * 60

/**
 * A profile and its recap show one card, so they stay until that card changes: a refresh or an owner's edit
 * takes them out by tag. The cap only matters if a purge is ever missed: one monthly cycle.
 */
const PLAYER_PAGE_SECONDS = 31 * DAY_SECONDS
/** Lists show many cards and are never purged one by one: a week behind at most. */
const LIST_PAGE_SECONDS = 7 * DAY_SECONDS
/** Text pages change only with a deploy, which starts the CDN afresh anyway. */
const TEXT_PAGE_SECONDS = 30 * DAY_SECONDS
/**
 * A profile or duel that doesn't exist yet. Kept briefly so a crawler walking made-up names doesn't reach the
 * server each time; adding the card takes it out by tag, so its owner never sees the old "not found".
 */
export const MISSING_PAGE_SECONDS = 60 * 60

const PLAYER_PAGE = /^(?:\/tr)?\/u\/([^/]+)(?:\/recap)?\/?$/
const DUEL_PAGE = /^(?:\/tr)?\/vs\/([^/]+)\/([^/]+)\/?$/
const LIST_PAGE =
  /^(?:\/tr)?(?:\/|\/leaderboard|\/top(?:\/[^/]+)?|\/vs|\/special-cards|\/hall-of-fame|\/github-stars|\/league\/c\/[^/]+)?\/?$/
const TEXT_PAGE = /^(?:\/tr)?\/(?:about|privacy|rating)\/?$/

/** Query keys the leaderboard reads (`leaderboardSearchSchema`), plus the home page's `top`. */
const LEADERBOARD_SEARCH_KEYS = [
  "q",
  "pos",
  "rarity",
  "country",
  "language",
  "program",
  "verified",
  "hof",
  "team",
  "cols",
  "hide",
  "sort",
  "dir",
  "limit",
  "top"
] as const

/**
 * The query keys each kept page reads, from its route's `validateSearch`; every other key only splits the CDN
 * cache. Pages missing here read none. A test checks these lists against the schemas.
 */
const SEARCH_KEYS: ReadonlyArray<{ path: RegExp; keys: readonly string[] }> = [
  { path: /^(?:\/tr)?(?:\/|\/leaderboard)?\/?$/, keys: LEADERBOARD_SEARCH_KEYS },
  { path: /^(?:\/tr)?\/vs\/?$/, keys: ["left", "challenge"] },
  { path: /^(?:\/tr)?\/special-cards\/?$/, keys: ["team"] },
  { path: /^(?:\/tr)?\/u\/[^/]+\/recap\/?$/, keys: ["year", "s"] }
]

/** Must match `LEADERBOARD_PAGE_SIZE` and `LEADERBOARD_MAX_LIMIT`; a schema test checks both. */
export const LIMIT_STEP = 100
export const LIMIT_MAX = 5000

/**
 * The `limit` the leaderboard would read from `raw`, written the way the site writes it, or `null` when the page
 * would fall back to its default. Mirrors `leaderboardSearchSchema` so a hand-edited value can't open a CDN entry.
 */
function canonicalLimit(raw: string): string | null {
  const value = Number(raw)
  if (!Number.isInteger(value) || value < LIMIT_STEP) return null
  return String(Math.min(Math.ceil(value / LIMIT_STEP) * LIMIT_STEP, LIMIT_MAX))
}

/** Must match `playerCacheTag` in `@/server/cdn-cache.server`: helpers don't import from `lib`. */
const playerTag = (login: string) => `player-${login.toLowerCase()}`

/** The policy for `pathname`, or `null` for a page that is never kept. */
export function pageCachePolicy(pathname: string): PageCachePolicy | null {
  const player = PLAYER_PAGE.exec(pathname)
  if (player?.[1]) return { maxAgeSeconds: PLAYER_PAGE_SECONDS, tags: [playerTag(player[1])] }
  const duel = DUEL_PAGE.exec(pathname)
  if (duel?.[1] && duel[2]) {
    return { maxAgeSeconds: LIST_PAGE_SECONDS, tags: [playerTag(duel[1]), playerTag(duel[2])] }
  }
  if (LIST_PAGE.test(pathname)) return { maxAgeSeconds: LIST_PAGE_SECONDS, tags: [] }
  if (TEXT_PAGE.test(pathname)) return { maxAgeSeconds: TEXT_PAGE_SECONDS, tags: [] }
  return null
}

/** The query keys the kept page at `pathname` reads, or `null` for a page that is never kept. */
export function pageSearchKeys(pathname: string): readonly string[] | null {
  if (!pageCachePolicy(pathname)) return null
  return SEARCH_KEYS.find((entry) => entry.path.test(pathname))?.keys ?? []
}

const searchKey = (part: string) => {
  const raw = part.split("=", 1)[0] ?? ""
  try {
    return decodeURIComponent(raw.replace(/\+/g, " "))
  } catch {
    // A broken escape can't be one of the page's keys.
    return null
  }
}

/**
 * The same address without the query keys its page doesn't read (`?utm_source=`, `?fbclid=`, `?x=1`), with a
 * leaderboard `limit` moved to the value the page reads, or `null` when nothing changes. Each distinct query is
 * its own CDN entry, so a random one would otherwise reach the server every time. The other kept parts are
 * copied as written, so they match the links the site makes itself.
 */
export function withoutUnknownSearch(url: URL): URL | null {
  if (!url.search) return null
  const keys = pageSearchKeys(url.pathname)
  if (!keys) return null
  const parts = url.search.slice(1).split("&")
  const kept = parts.flatMap((part) => {
    const key = searchKey(part)
    if (key === null || !keys.includes(key)) return []
    if (key !== "limit") return [part]
    const limit = canonicalLimit(part.slice(part.indexOf("=") + 1))
    return limit ? [`limit=${limit}`] : []
  })
  if (kept.length === parts.length && kept.every((part, index) => part === parts[index]))
    return null
  const clean = new URL(url)
  clean.search = kept.length > 0 ? `?${kept.join("&")}` : ""
  return clean
}

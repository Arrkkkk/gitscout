import { z } from "zod"

/** Columns the reader can add to the leaderboard. `views` comes from the site's counters, the rest from the list summary. */
export const SORTABLE_EXTRA_COLUMNS = [
  "prs",
  "reviews",
  "issues",
  "activeDays",
  "stars",
  "followers",
  "views"
] as const

export type SortableExtraColumn = (typeof SORTABLE_EXTRA_COLUMNS)[number]

/** Every column the menu can add; the trend is a drawing, so it doesn't sort. */
export const EXTRA_COLUMNS = [...SORTABLE_EXTRA_COLUMNS, "trend"] as const

export type ExtraColumn = (typeof EXTRA_COLUMNS)[number]

export const MAX_EXTRA_COLUMNS = 3

/**
 * Columns that are on unless the reader hides them; the six stats go together. The name and score always stay.
 * The rank change belongs to the rank beside it, so it is one of these and not an added column.
 */
export const HIDEABLE_COLUMNS = ["change", "role", "language", "stats"] as const

export type HideableColumn = (typeof HIDEABLE_COLUMNS)[number]

export const LEADERBOARD_SORT_KEYS = [
  "ovr",
  "name",
  "position",
  "act",
  "imp",
  "com",
  "rep",
  "con",
  "exp",
  ...SORTABLE_EXTRA_COLUMNS
] as const

export const POSITIONS = [
  "Frontend",
  "Backend",
  "Full Stack",
  "DevOps",
  "Mobile",
  "Data",
  "Systems",
  "Game Dev"
] as const

export const RARITIES = ["icon", "gold", "silver", "bronze"] as const

/** Short names shown in the URL: `?pos=frontend,fullstack`. */
export const POSITION_SLUGS = {
  Frontend: "frontend",
  Backend: "backend",
  "Full Stack": "fullstack",
  DevOps: "devops",
  Mobile: "mobile",
  Data: "data",
  Systems: "systems",
  "Game Dev": "gamedev"
} as const satisfies Record<(typeof POSITIONS)[number], string>

/** The leaderboard draws this many rows at a time; "Show more" adds that many again. */
export const LEADERBOARD_PAGE_SIZE = 100

/** Most rows a link can ask for. Every distinct `limit` is its own CDN entry, so the values stay few. */
export const LEADERBOARD_MAX_LIMIT = 5000

export const leaderboardSearchDefaults = {
  sort: "ovr",
  dir: "desc",
  limit: LEADERBOARD_PAGE_SIZE
} as const

/**
 * The leaderboard's sort and filters are kept in the URL so a shared link shows the same view.
 * Filters are comma-separated plain text; invalid parts are skipped when read.
 */
export const leaderboardSearchSchema = z.object({
  // The router reads values like `?q=123` as numbers; converted to text.
  q: z.coerce.string().optional().catch(undefined),
  pos: z.string().optional().catch(undefined),
  rarity: z.string().optional().catch(undefined),
  /** A single country: `?country=tr`; those with unknown country: `?country=unknown`. */
  country: z.string().optional().catch(undefined),
  /** One programming language: `?language=typescript`. */
  language: z.string().optional().catch(undefined),
  /** Only those in the GitHub Stars program: `?program=star`. */
  program: z.string().optional().catch(undefined),
  /** Only verified accounts: `?verified=1`. A number is kept so the router doesn't quote the value. */
  verified: z.literal(1).optional().catch(undefined),
  /** Only Hall of Fame creators: `?hof=1`. */
  hof: z.literal(1).optional().catch(undefined),
  /** Only verified owners who show their team on their card: `?team=1`. */
  team: z.literal(1).optional().catch(undefined),
  /** Extra columns, comma separated: `?cols=prs,stars`; `none` hides them all, missing means the default. */
  cols: z.string().optional().catch(undefined),
  /** Hidden columns, comma separated: `?hide=change,role,language,stats`. */
  hide: z.string().optional().catch(undefined),
  sort: z
    .enum(LEADERBOARD_SORT_KEYS)
    .default(leaderboardSearchDefaults.sort)
    .catch(leaderboardSearchDefaults.sort),
  dir: z
    .enum(["asc", "desc"])
    .default(leaderboardSearchDefaults.dir)
    .catch(leaderboardSearchDefaults.dir),
  /** Number of rows shown; kept in the URL so going back opens the same place. */
  limit: z.coerce
    .number()
    .int()
    .min(LEADERBOARD_PAGE_SIZE)
    // Rounded up to a whole page and capped, so odd values in a hand-edited URL land on a few shared entries.
    .transform(
      (limit) =>
        Math.min(
          Math.ceil(limit / LEADERBOARD_PAGE_SIZE),
          LEADERBOARD_MAX_LIMIT / LEADERBOARD_PAGE_SIZE
        ) * LEADERBOARD_PAGE_SIZE
    )
    .default(leaderboardSearchDefaults.limit)
    .catch(leaderboardSearchDefaults.limit)
})

export type LeaderboardSearch = z.infer<typeof leaderboardSearchSchema>

/** `?top=tr` or `?top=world`: which pool a "World · Türkiye" switch shows. Only the Turkish page reads it. */
const topViewSchema = z.enum(["tr", "world"]).optional().catch(undefined)

/**
 * The home page uses the same table; additionally on the Turkish page it selects which list the top 10 is from.
 * In Turkish the default is Türkiye (same as `?top=tr`), `?top=world` shows the general list. In English this parameter is ignored.
 */
export const homeSearchSchema = leaderboardSearchSchema.extend({ top: topViewSchema })

/** The leaderboard page also picks the pool of its "today's best" strip the same way. */
export const leaderboardPageSearchSchema = leaderboardSearchSchema.extend({ top: topViewSchema })

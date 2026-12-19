import type { Position, Rarity, StatKey } from "@/types/player.types"

/** All thresholds and weights live here; revisions are made in this file. */

/**
 * Version of the score summaries in the database. Bump it when a formula or threshold in this file changes;
 * older summaries are rescored from raw data by the refresh job, and a profile's own when it is opened.
 */
export const SCORE_VERSION = 8

/**
 * At most this many new players are added per hour: protects the GitHub token limit and the database.
 * About 9 GraphQL points per card; the hourly quota of 5000 points fits ~550 cards, the rest is headroom for
 * invalid searches, big profiles and the refresh job.
 */
export const NEW_PLAYERS_PER_HOUR = 300

/**
 * New-card lookups a single IP (a /64 block on IPv6) can send to GitHub. Opening a registered card doesn't count.
 * A real person adds a few cards at most; 10 new lookups a day covers that and stops bulk fake cards.
 * Vercel Firewall additionally allows 8 add-card requests per IP per 10 minutes.
 */
export const NEW_LOOKUPS_PER_IP = { hour: 10, day: 10 } as const

/**
 * A username that wasn't found isn't asked from GitHub again for this long. Kept short: an account that was just
 * created or renamed can be added after this time at the latest.
 */
export const NOT_FOUND_TTL_MS = 10 * 60_000

/**
 * Automatic refresh: cards whose data is older than `maxAgeDays` days are refreshed oldest first. Each run
 * lasts until `timeBudgetMs` runs out or `maxPerRun` cards are reached; so the cards refreshed per run grow
 * with the card count, and no work is done when nothing is stale. The job runs only in two windows
 * (`CRON_SCHEDULES`): every two minutes on the 1st, when every card is refreshed, and a short window each
 * morning for verified owners' cards and any card the 1st missed.
 * The time limit is checked before starting a new card; the last card may run slightly over it.
 */
export const REFRESH = {
  /**
   * Every card is refreshed before the monthly snapshot (`SNAPSHOT_CATCH_UP`); this only catches a card that
   * missed it, so it is a little longer than the longest month.
   */
  maxAgeDays: 32,
  /**
   * Verified owners' cards refresh daily: a perk of verifying, and cheap at ~9 quota points a card. Counted in
   * UTC days, so a card fetched any time yesterday is due in this morning's window.
   */
  verifiedMaxAgeDays: 1,
  maxPerRun: 30,
  timeBudgetMs: 50_000,
  /** Cards refreshed at once in a run; big profiles take 15-25 s each, so one at a time fits only ~3 a run. */
  concurrency: 4,
  /**
   * GitHub requests per hour kept free for visitors creating cards: the refresh stops while either limit has
   * fewer left, so it uses up to ~3,500 of the 5,000 an hour and never what a new card needs.
   */
  reserve: { core: 1_500, graphql: 1_500 }
}

/**
 * After a formula change the same job rescores the older summaries, `batchSize` at a time so a batch
 * stays far from the role's statement timeout. Every run checks; with nothing outdated it costs one read.
 */
export const RESCORE = { batchSize: 25, timeBudgetMs: 20_000 }

/**
 * Freezing closed seasons runs in the same job, before the refresh: one GitHub request (one quota point) per
 * `batchSize` players. On 1 January, once the refresh is done, every two-minute run freezes (`rush`),
 * taking more of the run so ~4,000 players are frozen within about an hour; for the rest of January the
 * morning runs pick up the stragglers, capped so the refresh keeps most of the run.
 */
export const SEASON_FREEZE = {
  batchSize: 10,
  maxPerRun: 40,
  timeBudgetMs: 15_000,
  rush: { maxPerRun: 120, timeBudgetMs: 30_000 }
}

/**
 * Score and rank history: the job records every player's score and rank once a month, on `dayOfMonth`
 * from `hourUtc` on (the 1st, 00:00 UTC), as soon as that day's refresh is done, so the risers and the cards
 * change on a day people can remember. A slot closer than `minGapDays` to the previous snapshot is skipped,
 * so a snapshot taken off schedule is not followed by a near-empty month. A `SCORE_VERSION` change still takes one at once.
 */
export const SNAPSHOT_SCHEDULE = { dayOfMonth: 1, hourUtc: 0, minGapDays: 3 }

/**
 * Before each monthly snapshot every card is refreshed, so the snapshot holds this month's ratings rather than
 * ones up to `REFRESH.maxAgeDays` old. From the slot on (the 1st, 00:00 UTC), cards not refreshed since then
 * are due; the snapshot, the year-end cards and the season freeze wait for them, at most `maxWaitHours` past
 * the slot, so a card that keeps failing can't hold them back. 18 hours keeps the snapshot ahead of the
 * monthly report reminder (the 1st, 19:00 UTC). The refresh manages ~350 cards an hour, so ~6,000 cards fit
 * in the wait; cards past that are left stale in the snapshot and refresh in the following mornings.
 */
export const SNAPSHOT_CATCH_UP = { hoursBefore: 0, maxWaitHours: 18 }

/**
 * The leaderboard's change column compares with the snapshot before the newest: comparing with the newest one
 * would empty the column on the day it is taken. The maximum age only keeps a stopped job from passing an old
 * ranking off as last month's.
 */
export const RANK_CHANGE_MAX_DAYS = 70

export const STAT_WEIGHTS: Record<StatKey, number> = {
  act: 0.2,
  imp: 0.2,
  com: 0.15,
  rep: 0.2,
  con: 0.1,
  exp: 0.15
}

/** Order of the stats on the card: the first three in the left column, the last three in the right. */
export const STAT_ORDER: StatKey[] = ["act", "imp", "com", "rep", "con", "exp"]

/**
 * Radar layout (clockwise): Consistency on top, then Community, Seniority, Reputation (bottom), Activity, Impact.
 * The longest label (Consistency / İstikrar) sits in the top corner, which has the most horizontal room.
 */
export const RADAR_ORDER: StatKey[] = ["con", "com", "exp", "rep", "act", "imp"]

/**
 * Each stat caps out at `fullAt` on a logarithmic scale.
 * Caps were chosen from the world's most extreme profiles (e.g. 300k followers, 500k stars):
 * 99 only appears for truly unique values, and strong profiles spread across the 85-95 band.
 */

/**
 * `soft`: the first step of the logarithm. At 1, even a few contributions earn a high score;
 * diminishing returns are kept as values grow, but small values don't get more points than they deserve.
 */

/**
 * Last 1 year, from the contribution calendar. A day's contribution is limited by `dailyCap`:
 * a burst of automated commits (hundreds a day) doesn't inflate activity.
 * Commits above `repoYearCap` a year in a single repo (~14 every day) count as bot work; that share of the calendar is subtracted.
 */
export const ACT = {
  contributions: { max: 100, fullAt: 10_000, soft: 25 },
  dailyCap: 40,
  repoYearCap: 5_000
}

/**
 * Own repos count in full, organization repos by commit share. The share is the larger of the last year's
 * and the all-time share: both the founder of a project and today's maintainer get their share. AI agent and bot
 * commits are subtracted from the denominator.
 */
export const IMP = {
  stars: { max: 75, fullAt: 500_000 },
  forks: { max: 25, fullAt: 100_000 },
  /** The commit-share denominator counts as at least this much. */
  minShareBase: 20,
  /** An organization where this commit share is reached counts as one the player maintains, for Reputation. */
  maintainerShare: 0.25
}

export const COM = {
  followers: { max: 100, fullAt: 300_000, soft: 10 }
}

/**
 * Having others' code accepted: the strongest trust signal obtainable without reading the code.
 * PRs and reviews are both lifetime. PRs in an organization the player maintains count with `ownOrgPrWeight`:
 * those repos' stars already go into Impact, and the merger is often the person themselves.
 */
/** A README at least this long counts as documentation, for the documenter badge and the repo checklist. */
export const DOCUMENTED_README_BYTES = 1000

export const REP = {
  externalPrs: { max: 60, fullAt: 2_000 },
  reviews: { max: 40, fullAt: 10_000 },
  ownOrgPrWeight: 0.5
}

/** For the current year, `minContributions` is required in proportion to the elapsed part of the year. */
export const CON = {
  activeDays: { max: 50, fullAt: 365 },
  streak: { max: 25, fullAt: 365 },
  years: { max: 25, span: 5, minContributions: 50 }
}

/**
 * Seniority comes not from account age but from years actually spent producing: an old idle account isn't senior.
 * In total contributions each year is limited by `yearCap`.
 */
export const EXP = {
  lifetime: { max: 60, fullAt: 100_000, soft: 10, yearCap: 10_000 },
  activeYears: { max: 40, fullAt: 15, minContributions: 50 }
}

/** Commit sample for badges. */
export const COMMIT_SAMPLE_SIZE = 300

export const ACTIVE_REPOS = {
  /** Other owners' repos with at least this many commits in the last year count as active. */
  contributedMinCommits: 10,
  max: 30
}

export const LANGUAGE_MIN_SHARE = 0.05

/**
 * Curve that spreads the raw score (0-100) onto the FIFA scale: linear between [raw, displayed] points.
 * As in FIFA, active players cluster in the 70-85 band and 90+ is left to the best.
 * The raw ranking doesn't change; only the displayed number does.
 */
export const DISPLAY_CURVE: [number, number][] = [
  [0, 30],
  [20, 55],
  [38, 70],
  [57, 81],
  [70, 86],
  [82, 90],
  [100, 99]
]

export const RARITY_THRESHOLDS: { rarity: Rarity; min: number }[] = [
  { rarity: "icon", min: 90 },
  { rarity: "gold", min: 75 },
  { rarity: "silver", min: 65 },
  { rarity: "bronze", min: 0 }
]

/**
 * Where a rarity's three title variants start: the higher the overall score inside the tier, the stronger the
 * title, so a lower card never wears a louder title than a higher one. Icon titles are equal in weight and
 * stay picked by username.
 */
export const TITLE_BANDS: Record<Exclude<Rarity, "icon">, readonly [number, number]> = {
  bronze: [55, 60],
  silver: [69, 72],
  gold: [80, 85]
}

/** A Seniority title needs this many years on GitHub; younger accounts get their next strongest stat's title. */
export const TITLE_MIN_SENIORITY_YEARS = 5

/** Language → position group. Languages not in the list don't count toward the position. */
export const LANGUAGE_GROUPS: Record<string, Exclude<Position, "Full Stack">> = {
  TypeScript: "Frontend",
  JavaScript: "Frontend",
  CSS: "Frontend",
  SCSS: "Frontend",
  Sass: "Frontend",
  Less: "Frontend",
  HTML: "Frontend",
  Vue: "Frontend",
  Svelte: "Frontend",
  Astro: "Frontend",
  MDX: "Frontend",
  Go: "Backend",
  Java: "Backend",
  Python: "Backend",
  PHP: "Backend",
  Ruby: "Backend",
  Elixir: "Backend",
  Scala: "Backend",
  Clojure: "Backend",
  Shell: "DevOps",
  HCL: "DevOps",
  Dockerfile: "DevOps",
  Nix: "DevOps",
  PowerShell: "DevOps",
  Makefile: "DevOps",
  Swift: "Mobile",
  Kotlin: "Mobile",
  Dart: "Mobile",
  "Objective-C": "Mobile",
  "Jupyter Notebook": "Data",
  R: "Data",
  Cuda: "Data",
  MATLAB: "Data",
  Julia: "Data",
  C: "Systems",
  "C++": "Systems",
  Rust: "Systems",
  Zig: "Systems",
  Assembly: "Systems",
  "C#": "Backend",
  GDScript: "Game Dev",
  ShaderLab: "Game Dev",
  HLSL: "Game Dev"
}

/** Full Stack when the Frontend and Backend shares both exceed this ratio. */
export const FULL_STACK_MIN_SHARE = 0.3

/** Football Manager-style color tiers: a value equal to or above the threshold gets that tier. */
export const STAT_TIERS = [
  { tier: "elite", min: 90 },
  { tier: "great", min: 80 },
  { tier: "good", min: 70 },
  { tier: "fair", min: 60 },
  { tier: "poor", min: 0 }
] as const

export type StatTier = (typeof STAT_TIERS)[number]["tier"]

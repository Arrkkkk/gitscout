import type { AiTool } from "@/constants/ai-tools.constants"
import type { Language } from "@/constants/language.constants"
import type { CountryCode } from "@/constants/player-country.constants"
import type { Team } from "@/constants/team.constants"

import type { TierPeers } from "@/helpers/scoring/tier-peers"
import type { SeasonMentors } from "@/helpers/season/season-mentors"
import type { SimilarMatch } from "@/helpers/similar-matches"

/** Facts extracted from raw GitHub data that go into scoring. When formulas change, they are recomputed from these. */

export type CheckState = "SUCCESS" | "FAILURE" | "ERROR" | "PENDING" | "EXPECTED"

type LanguageSize = {
  name: string
  size: number
}

/** A non-fork repo the user owns. DOC, POP and the language distribution are computed from it. */
export type OwnedRepo = {
  name: string
  isArchived: boolean
  pushedAt: string
  stars: number
  forks: number
  hasDescription: boolean
  hasHomepage: boolean
  topicCount: number
  license: string | null
  readmeBytes: number
  languages: LanguageSize[]
}

/** A repo worked on in the last 12 months (including organization repos). */
export type ActiveRepo = {
  nameWithOwner: string
  isOrg: boolean
  stars: number
  forks: number
  languages: LanguageSize[]
  /** Total commits on the default branch in the last year and those belonging to the user. */
  yearCommits: number
  userYearCommits: number
  /** Total commits in the whole history of the default branch and the user's own. Missing in old records. */
  allCommits?: number
  userAllCommits?: number
  /** Commits of AI agent and bot accounts; subtracted from the denominator. Missing in old records. */
  agentYearCommits?: number
  agentAllCommits?: number
  hasTests: boolean
  hasCi: boolean
  checkStates: CheckState[]
  userCommitsLastYear: number
}

export type CommitSample = {
  repo: string
  sha: string
  /** A commit with multiple parents; shows commits by others whose patch was merged. */
  isMerge: boolean
  message: string
  date: string
  changedFiles: number | null
}

/**
 * Counts from the recent commit sample, worked out when the card is fetched. Only these are stored: the commits'
 * times, messages and ids never leave the fetch.
 */
export type CommitSummary = {
  sampled: number
  /** Commits before 06:00 local time; 0 when the local offset wasn't known (`timed` false). */
  night: number
  /** Commits from 05:00 to 09:00 local time. */
  early: number
  /** Commits on Saturday or Sunday, local time. */
  weekend: number
  conventional: number
  /** Whether the three time counts used a known local offset. */
  timed: boolean
}

type ContributionDay = {
  date: string
  count: number
}

type YearlyContribution = {
  year: number
  total: number
  /** Number of PR reviews that year; missing in old records. */
  reviews?: number
}

/** One of the most-starred repos; a light record for stars and language only. */
export type StarredRepo = {
  name: string
  stars: number
  forks: number
  language: string | null
}

/** Number of commits to a public repo in the last year and the repo's stars. */
type RepoCommits = {
  repo: string
  commits: number
  stars: number
}

/** Number of PRs merged in an organization the user maintains. */
export type OrgPrCount = {
  org: string
  prs: number
}

/** Contribution totals of the last year; private contributions arrive only as a number. */
type LastYearTotals = {
  commits: number
  prs: number
  reviews: number
  issues: number
  restricted: number
}

/** Profile links read from GitHub; a network the player doesn't list is missing. */
export type SocialLinks = {
  website?: string
  x?: string
  linkedin?: string
}

export type PlayerFacts = {
  login: string
  /** GitHub's numeric account id; missing on cards fetched before it was stored. */
  githubId?: number
  name: string | null
  avatarUrl: string
  bio: string | null
  company: string | null
  /** Free-text location from the GitHub profile; missing in records that haven't been refreshed. */
  location?: string | null
  followers: number
  createdAt: string
  topOrg: string | null
  mergedExternalPrs: number
  /** Local time offset (minutes) derived from recent commits; hour-based badges use it. */
  utcOffsetMinutes?: number | null
  lastYear: LastYearTotals
  ownedRepos: OwnedRepo[]
  activeRepos: ActiveRepo[]
  /** Only in records fetched before `commitSummary`; dropped on their next refresh. */
  commits?: CommitSample[]
  commitSummary?: CommitSummary
  calendar: ContributionDay[]
  yearly: YearlyContribution[]
  /** The three fields below were added later; the old calculation is used if they are missing in records that haven't been refreshed. */
  starredRepos?: StarredRepo[]
  repoCommits?: RepoCommits[]
  ownOrgPrs?: OrgPrCount[]
  /** Missing on cards fetched before it was stored. */
  socialLinks?: SocialLinks
  /** AI tools seen in the sampled commits' authors; missing on cards fetched before it was stored. */
  aiTools?: AiToolUsage
}

/** How many sampled commits had an AI tool as author or co-author, and which models, most used first. */
export type AiToolUsage = {
  commits: number
  assisted: number
  tools: { tool: AiTool; name: string; commits: number }[]
}

export type StoredPlayer = {
  login: string
  fetchedAt: string
  /** IANA time zone for hour-based badges; the default is used if empty. */
  timezone?: string
  facts: PlayerFacts
}

/* ---------- Scored output ---------- */

export type StatKey = "act" | "imp" | "com" | "rep" | "con" | "exp"

/** Parts of the score; their names are written in the UI by language. */
export type StatPartId =
  | "act_contributions"
  | "imp_stars"
  | "imp_forks"
  | "com_followers"
  | "rep_prs"
  | "rep_reviews"
  | "con_days"
  | "con_streak"
  | "con_years"
  | "exp_lifetime"
  | "exp_years"

export type StatPart = {
  id: StatPartId
  points: number
  max: number
}

/** Numbers of the one-sentence summary in the tooltip; the sentence is built in the UI by language. */
export type StatSummary =
  | { key: "act"; contributions: number }
  | { key: "imp"; stars: number; forks: number }
  | { key: "com"; followers: number }
  | { key: "rep"; prs: number; reviews: number }
  | { key: "con"; days: number; streak: number }
  | { key: "exp"; years: number; contributions: number }

export type Stat = {
  key: StatKey
  /** Score shown on the card (passed through the curve). */
  value: number
  /** Raw score from the formula; the overall score is computed from it. */
  raw: number
  summary: StatSummary
  parts: StatPart[]
}

export type Rarity = "bronze" | "silver" | "gold" | "icon"

export type Position =
  "Frontend" | "Backend" | "Full Stack" | "DevOps" | "Mobile" | "Data" | "Systems" | "Game Dev"

export type BadgeId =
  | "night-owl"
  | "early-bird"
  | "weekend-warrior"
  | "marathon"
  | "green-tick"
  | "polyglot"
  | "conventional-disciple"
  | "star-collector"
  | "oss-ambassador"
  | "test-obsessed"
  | "commit-machine"
  | "pr-machine"
  | "code-reviewer"
  | "community-leader"
  | "team-player"
  | "documenter"
  | "veteran"
  | "regular"
  | "first-verified"
  | "milestone-card"

/** Numbers in badge descriptions; percentages are integers from 0-100. */
type BadgeValues = {
  "night-owl": { pct: number }
  "early-bird": { pct: number }
  "weekend-warrior": { pct: number }
  marathon: { days: number }
  "green-tick": { total: number; pct: number }
  polyglot: { count: number; languages: string }
  "conventional-disciple": { pct: number }
  "star-collector": { stars: number }
  "oss-ambassador": { prs: number }
  "test-obsessed": { active: number; tested: number }
  "commit-machine": { commits: number }
  "pr-machine": { prs: number }
  "code-reviewer": { reviews: number }
  "community-leader": { followers: number }
  "team-player": { repos: number; min: number }
  documenter: { total: number; documented: number }
  veteran: { years: number }
  regular: { weeks: number }
  "first-verified": { order: number; total: number }
  "milestone-card": { order: number }
}

export type Badge = { [K in BadgeId]: { id: K; values: BadgeValues[K] } }[BadgeId]

/** Title: the strongest stat, the rarity, and the option's order within that combination. */
export type TitleRef = { stat: StatKey; rarity: Rarity; variant: number }

/** Parts of the scout note; sentences are built in the UI by language, with the stats' numbers. */
export type Archetype = {
  rarity: Rarity
  strengths: StatKey[]
  /** Stats to give advice on, starting from the weakest. Old summaries have `weakness` instead. */
  growth?: StatKey[]
  /** The single growth area of old summaries; new summaries write `growth`. */
  weakness?: StatKey | null
}

export type RoleGroup = Exclude<Position, "Full Stack">

/** To explain on the detail page how the position is computed. Shares are star-weighted. */
export type PositionBreakdown = {
  repoCount: number
  /** Whether Python counts as Data (because of repos containing notebooks/CUDA). */
  pythonAsData: boolean
  roles: { group: RoleGroup; share: number }[]
  languages: { name: string; group: RoleGroup | null; share: number; repos: number }[]
}

/** The "featured repos" list on the detail page; public repos only. */
export type TopRepo = {
  fullName: string
  stars: number
  forks: number
  language: string | null
  /** Organization repo: a repo the player doesn't own but contributed to in the last year. */
  isOrg: boolean
}

/** Raw numbers for the "Last 1 year" block on the detail page. */
/** Lifetime numbers; for the "Numbers" table in the duel. */
type CareerTotals = {
  followers: number
  stars: number
  contributions: number
}

type YearSummary = {
  commits: number
  prs: number
  reviews: number
  issues: number
  activeDays: number
  longestStreak: number
  /** Weekly contribution totals of the last 52 weeks, oldest to newest. Missing in old summaries. */
  weeklyTotals?: number[]
}

/** The player's place among registered players; computed only for the detail page. */
export type PlayerRanking = {
  overall: number
  total: number
  inPosition: number
  positionTotal: number
  /** Rank among the developers of the player's own country; null when the country is unknown. */
  inCountry: { country: CountryCode; rank: number; total: number } | null
}

export type ScoredPlayer = {
  login: string
  name: string
  avatarUrl: string
  /** Company or organization; null if neither exists (a free agent). */
  club: string | null
  /** Country derived from the GitHub location; missing if not found. A manually assigned country takes precedence. */
  country?: CountryCode
  position: Position
  positionBreakdown: PositionBreakdown
  topRepos: TopRepo[]
  ovr: number
  /** Unrounded overall score (two decimals); not shown in the UI, breaks ties in the ranking. */
  ovrExact: number
  rarity: Rarity
  title: TitleRef
  archetype: Archetype
  stats: Record<StatKey, Stat>
  year: YearSummary
  career: CareerTotals
  badges: Badge[]
  fetchedAt: string
  /** Claimed their account with GitHub and passed the verification conditions. Added from the accounts table at read time. */
  verified?: boolean
  /**
   * Country from the `players.country` column, set by hand or by the verified owner; it wins over the GitHub
   * location. Added at read time, never stored in the score summary.
   */
  claimedCountry?: CountryCode
  /** It's the verified owner's birthday today in their local time; added only when a profile is read. */
  birthdayToday?: true
  /** The verified owner chose female as their gender and today is 8 March; added only when a profile is read. */
  womensDayToday?: true
  /**
   * The permanent card face the verified owner chose as the default on their profile: a team card (with the team's identity) or
   * the GitHub Star card, or the pixel or LEGO card. Added only when a profile is read and only if the conditions still hold.
   */
  cardFace?: Team | "github-star" | "pixel" | "lego"
  /** The verified owner's team when they chose the team card; only on list reads, shown beside the avatar. */
  cardTeam?: Team
  /** The pixel or LEGO card when the verified owner chose it as their card; only on list reads, for the home page's card. */
  cardStyle?: "pixel" | "lego"
  /** Only on profile reads; never stored in the score summary. */
  socialLinks?: SocialLinks
  /** The GitHub profile's company field as written; only on profile reads, never stored in the score summary. */
  company?: string
  /** The last year's public commits per repo, boiled down; only on profile reads, never stored. */
  workStyle?: WorkStyle
  /** What reached the rating beyond public personal repos; only on profile reads, never stored. */
  scoreSources?: ScoreSources
  /** AI tools seen in the sampled commits; only on profile reads, never stored in the score summary. */
  aiTools?: AiToolUsage
}

/**
 * How the last year's public commits spread: in total, in the player's own repos, over how many repos, and
 * the busiest repo ("owner/name") with its commits; and the year's private contributions.
 */
export type WorkStyle = {
  commits: number
  own: number
  repos: number
  top: string | null
  topCommits: number
  /** Private contributions in the last year; GitHub reports them only when the player turns the setting on. */
  private: number
  /** GitHub listed as many repos as it ever does, so `repos` is a floor. */
  capped: boolean
}

/** Whether work outside public personal repos reached the rating; sent even without a year of public commits. */
export type ScoreSources = {
  /** GitHub reported private contributions, which it does only with the Private contributions setting on. */
  private: boolean
  /** Organization repos whose stars count toward the rating, by the player's share of commits. */
  orgRepos: number
}

/** In lists, only a stat's score as shown on the card; the raw score and parts are on the detail page. */
type ListStat = Pick<Stat, "key" | "value">

/**
 * Only as much player data as the list screens (home page, leaderboard, duel) need. The role distribution,
 * featured repos, archetype and stat parts are used only on the detail page; they aren't carried, to make the list
 * ~4 times lighter. The full `ScoredPlayer` fits this type everywhere.
 */
export type ListPlayer = Omit<
  ScoredPlayer,
  "positionBreakdown" | "topRepos" | "archetype" | "stats"
> & {
  stats: Record<StatKey, ListStat>
  /** GitHub names of the languages with a big enough share; worked out at read time, never stored. */
  languages?: string[]
  /** The biggest language when none has a big enough share; only for showing, filters and pages ignore it. */
  topLanguage?: string
}

/** Places moved in the overall ranking since last week, up is positive; "new" wasn't ranked then. */
export type RankChange = number | "new"

/**
 * A list player with what only the tables fill: profile views over the last 30 days on the leaderboard, and
 * the weekly contributions of the last six months, oldest first, and the rank change when their columns are on.
 */
export type LeaderboardPlayer = ListPlayer & {
  views?: number
  trend?: number[]
  change?: RankChange
}

/** A list player with their rank inside the filtered pool, in the current sort; the search doesn't change it. */
export type RankedPlayer = LeaderboardPlayer & { rank: number }

/** One page of the leaderboard, already filtered, searched, sorted and sliced on the server. */
export type LeaderboardSlice = {
  players: RankedPlayer[]
  /** Players matching the filters and the search, before slicing. */
  matched: number
  /** Everyone on the leaderboard, ignoring filters. */
  total: number
}

/** A card in the home page's "recently added" strip. */
export type RecentEntry = { player: ListPlayer; addedAt: string }

/** One card whose score rose between the last two monthly snapshots. */
export type RiserEntry = { player: ListPlayer; before: number; after: number }

/** A week the risers page can show, named by its newer snapshot's UTC date. */
export type RiserWeekOption = { id: string; takenAt: string; previousAt: string }

/** The risers page: one week's risers, every week there is, and which one is shown. */
export type RisersPageData = WeeklyRisers & {
  /** Newest first. */
  weeks: RiserWeekOption[]
  /** The shown week's id; null until there are two comparable snapshots. */
  week: string | null
  /** True when nobody rose in the newest week, so the newest week someone did is shown instead. */
  fallback: boolean
  /** Cards that rose since the newest snapshot, before the next one turns them into a week. */
  live: LiveRisers
}

/** This week's risers so far, measured against the newest snapshot. */
export type LiveRisers = {
  entries: RiserEntry[]
  /** The snapshot they are measured against; null before the first one. */
  since: string | null
}

/** The weekly risers: cards whose score rose between the last two snapshots, biggest gain first. */
export type WeeklyRisers = {
  entries: RiserEntry[]
  /** Every riser, including those a limit left out of `entries`. */
  total: number
  /** The newer snapshot compared; null until there are two comparable ones. */
  takenAt: string | null
  /** The older snapshot compared. */
  previousAt: string | null
  /** When the next snapshot is due, for the "updated on the 1st" note. */
  nextAt: string | null
}

/** Everything the home page renders, resolved on the server so the full list never reaches the page. */
export type HomeData = {
  /** Top players overall and in Türkiye, each ranked inside its own pool. */
  top: { world: RankedPlayer[]; tr: RankedPlayer[] }
  /** Pool sizes for the "full table (N)" link. */
  totals: { world: number; tr: number }
  examples: ListPlayer[]
  /**
   * The hour's featured card first, then the next ones "Another card" cycles through.
   * The Turkish page shows the `tr` pool, the English page the `world` pool.
   */
  featured: { world: ListPlayer[]; tr: ListPlayer[] }
  /**
   * Whose card models the special looks: a strong Turkish card on `tr`, a foreign one on `world`.
   * Optional because a response cached before this field existed can still reach a new page.
   */
  specialSample?: { world: ListPlayer | null; tr: ListPlayer | null }
  /**
   * The Turkish page's sample duel pair, when both are on the list; the English page picks one from
   * its top 10. Optional because a response cached before this field existed can still reach a new page.
   */
  duelSample?: { tr: ListPlayer[] }
  /**
   * Countries with their own top page, biggest first, each with its number one.
   * Optional because a response cached before this field existed can still reach a new page.
   */
  topCountries?: TopEntry[]
  /** Languages with their own top page, biggest first; optional for the same reason. */
  topLanguages?: TopEntry[]
  /** The week's biggest risers for the home strip; optional for the same reason as above. */
  risers?: WeeklyRisers
  /** The most common countries (most players first) and how many countries the leaderboard spans. */
  countries: { top: CountryCode[]; total: number }
  /** Cards whose owner signed in and verified; optional because a cached response can predate it. */
  verifiedTotal?: number
}

/** The home page's newest cards and the last week's count, kept apart from `HomeData` to stay fresh. */
export type RecentAdditions = {
  recent: RecentEntry[]
  lastWeekCount: number
  /** When the data was built; relative times are written against it so server and browser agree. */
  generatedAt: string
}

/** What a top page ranks: one country's developers or one language's. */
export type TopSubject =
  { kind: "country"; country: CountryCode } | { kind: "language"; language: Language }

/** A country or language with its own top page, on the "top developers" hub. */
export type TopEntry = TopSubject & {
  slug: string
  total: number
  leader: ListPlayer
  /** How its developers' cards split across the tiers. */
  rarityCounts: Record<Rarity, number>
}

/** A country or language still short of its own page, with how many developers it has so far. */
export type TopProgress = TopSubject & { slug: string; total: number; min: number }

/** The hub: countries and languages with a page, each with the ones closest to getting one. */
export type TopHub = {
  countries: TopEntry[]
  languages: TopEntry[]
  upcomingCountries: TopProgress[]
  upcomingLanguages: TopProgress[]
  countryMin: number
  languageMin: number
}

/**
 * One top page. Unlocked: its top 100 with counts for the intro. Locked: everyone so far and how far
 * it is from the threshold.
 */
export type Top = TopSubject & {
  slug: string
  unlocked: boolean
  min: number
  total: number
  rarityCounts: Record<Rarity, number>
  topPosition: Position | null
  players: RankedPlayer[]
}

/** Filter options and summary counts for the leaderboard, computed from the whole list. */
export type LeaderboardFacets = {
  total: number
  rarityCounts: Record<Rarity, number>
  positions: Position[]
  hasStars: boolean
  hasVerified: boolean
  hasHallOfFame: boolean
  hasTeam: boolean
  countries: { country: CountryCode; count: number }[]
  unknownCountry: number
  /** Players matching every filter but the country. */
  countryTotal: number
  languages: { language: Language; count: number }[]
  /** Players matching every filter but the language. */
  languageTotal: number
}

export type BenchmarkKey = "commits" | "activeDays" | "longestStreak" | "stars" | "followers"

/** A player's place relative to other developers on a measure. */
export type Benchmark = {
  key: BenchmarkKey
  value: number
  /** Share of other developers the player is ahead of (0-1); null if there is no one to compare with. */
  aheadShare: number | null
}

export type PlayerDetail = ScoredPlayer & {
  ranking: PlayerRanking
  benchmarks: Benchmark[]
  /** Who the benchmarks compare with: one position, or everyone (`null`) while it is small; the pool's size. */
  benchmarkPool: { position: Position | null; total: number }
  /** Last year beside the median card of the next tier in the same position; null when the pool is too small. */
  tierPeers: TierPeers | null
  /** The owner's dream team in pick order; empty unless a verified account picked one. */
  dreamTeam: ListPlayer[]
  /** A few developers in the same position near the overall score, the most alike first. */
  similar: SimilarMatch[]
  /** The same, players in Türkiye first; Turkish pages and their duel picker suggest these. */
  similarTr: SimilarMatch[]
  /** For a Hall of Fame creator, the creators closest in score; the duel picker suggests these. Else empty. */
  similarCreators: ListPlayer[]
  /**
   * The recap's people to learn from, the closest four, so the profile shows the same names; empty for cards
   * the recap gives none (gold from 85 up, elite) or without language data.
   */
  mentors: SeasonMentors
  /** Years with a frozen season report, newest first. */
  seasons: number[]
  /**
   * The rating before and after: since the newest snapshot for a verified owner, whose card refreshes daily;
   * between the last two snapshots for anyone else, as on the risers page. Null unless it rose.
   */
  weeklyRise: { before: number; after: number } | null
}

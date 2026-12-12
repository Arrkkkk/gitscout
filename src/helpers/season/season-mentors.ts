import type { ListPlayer, Position, Rarity, StatKey } from "@/types/player.types"

import { playerCountry } from "@/helpers/player-country"

/** A developer's biggest languages with their shares (0-1), biggest first, as stored. */
export type LanguageMix = readonly (readonly [name: string, share: number])[]

/** One suggested developer to follow, and why they were picked. */
export type SeasonMentor = {
  player: ListPlayer
  /** The languages that drove the match, the most shared first. */
  shared: string[]
  /** The stats both are strongest in, the player's order; for bronze and silver cards. */
  sharedStrengths: StatKey[]
  /** How well they match, 0 to 1: the score the list is ranked by, the local bonus included and capped. */
  match: number
}

/**
 * The screen's suggestions: who to follow, and for a gold card the stats they are picked for (the card's
 * gaps, weakest first; empty for bronze and silver, whose mentors are simply further along).
 */
export type SeasonMentors = { gaps: StatKey[]; list: SeasonMentor[] }

const NO_MENTORS: SeasonMentors = { gaps: [], list: [] }

/** The stats a developer can work on; seniority only measures time. */
const WORKABLE: readonly StatKey[] = ["act", "imp", "com", "rep", "con"]

const LOWER_TIERS: readonly Rarity[] = ["bronze", "silver"]
/** An elite gold card is on its way already and gets no suggestions. */
const GOLD_BELOW = 85
/**
 * A bronze or silver card on a 10-year-old account (the veteran badge) belongs to an experienced developer who
 * barely uses GitHub, not a beginner: people to learn from would read as condescending.
 */
const SKIP_LOWER_BADGE = "veteran"

/** How many people the screen suggests, and fewer than how many it leaves out. */
const MENTOR_COUNT = 5
const MIN_MENTORS = 2
/** Language chips per row. */
const MAX_CHIPS = 3

/* Language mix cleanup. */
const STYLE_LANGUAGES = new Set(["SCSS", "Sass", "Less", "Stylus"])
/** Markup and build files say little about how someone writes code. */
const NOISE = new Set(["HTML", "Makefile", "CMake", "Batchfile", "Dockerfile", "Shell", "HCL"])
/** Infrastructure files are the work itself for DevOps. */
const DEVOPS_KEEPS = new Set(["Shell", "Dockerfile", "HCL"])
/** Shares under this are crumbs; a cleaned mix keeps this many languages. */
const MIX_FLOOR = 0.03
const MIX_TOP = 5

/* Language match. */
/** The least overlap (Σ min of the two mixes' shares) that is a match; higher with one or two languages. */
const OVERLAP_FLOOR = 0.65
const OVERLAP_FLOOR_SPARSE = 0.75
/** The last step of the relaxation ladder when too few match. */
const OVERLAP_FLOOR_RELAXED = 0.55
/** A candidate's share on languages the player doesn't write stays under this. */
const FOREIGN_MAX = 0.2
/** A language counts as shared on the chips from this share on both sides. */
const CHIP_FLOOR = 0.03

/* Bronze and silver. */
const MIN_LEAD = 5
/** Reachability: full up to this lead, falling to REACH_MIN at REACH_FAR and beyond. */
const REACH_FULL = 15
const REACH_FAR = 30
const REACH_MIN = 0.4
const LOWER_WEIGHTS = { languages: 0.6, reach: 0.25, shape: 0.15 }
/** Stat shapes this far apart on average (centred points) count as nothing alike. */
const SHAPE_SPAN = 30

/* Gold gaps. */
/** A stat is a gap at or under GAP_ABSOLUTE, or at or under GAP_RELATIVE when well under the card's mean. */
const GAP_ABSOLUTE = 65
const GAP_RELATIVE = 70
const GAP_BELOW_MEAN = 8
const MAX_GAPS = 3
/** A mentor for a gap is at least this strong in it, and this far ahead of the player there. */
const GAP_STRONG_FROM = 75
const GAP_AHEAD_BY = 15
/** Gap strength reaches full this far above GAP_STRONG_FROM. */
const GAP_SPAN = 20
const GOLD_WEIGHTS = { languages: 0.5, gaps: 0.5 }

/** Someone from the player's own country gets this much more, never a filter. */
const LOCAL_BONUS = 0.05
/** Close matches share the rotation: within this of the 5th best score, at most ROTATION_POOL of them. */
const ROTATION_WINDOW = 0.08
const ROTATION_POOL = 15
/** A mentor still works: activity or consistency at least this. */
const ACTIVE_FROM = 40

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))

/**
 * A mix cleaned up for matching: styling languages merged into CSS and notebooks into Python, markup and
 * build files dropped (kept for DevOps), crumbs under 3% dropped, the top five renormalised to 1. A mix that
 * cleans down to nothing keeps its raw languages.
 */
export function cleanMix(mix: LanguageMix, position: Position): Map<string, number> {
  const merged = new Map<string, number>()
  for (const [raw, share] of mix) {
    const name = STYLE_LANGUAGES.has(raw) ? "CSS" : raw === "Jupyter Notebook" ? "Python" : raw
    if (NOISE.has(name) && !(position === "DevOps" && DEVOPS_KEEPS.has(name))) continue
    merged.set(name, (merged.get(name) ?? 0) + share)
  }
  const kept = [...merged].filter(([, share]) => share >= MIX_FLOOR)
  const top = (
    kept.length > 0 ? kept : mix.map(([name, share]) => [name, share] as [string, number])
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, MIX_TOP)
  const total = top.reduce((sum, [, share]) => sum + share, 0)
  return new Map(total > 0 ? top.map(([name, share]) => [name, share / total]) : [])
}

export type LanguageFit = {
  overlap: number
  /** Languages shared enough to show, the most shared first. */
  shared: string[]
  /** Languages both mixes have, and how many the candidate's has. */
  common: number
  size: number
  passes: boolean
}

/**
 * How well a candidate's languages fit the player's: the overlap of the two mixes (Σ min of the shares),
 * guarded by rank so a mostly-JavaScript developer never matches someone whose second language is Rust: the
 * player's main language is in the candidate's top two, the candidate's top two are both in the player's
 * mix, and the candidate writes little the player doesn't.
 */
export function languageFit(mine: Map<string, number>, theirs: Map<string, number>): LanguageFit {
  let overlap = 0
  let foreign = 0
  const common: [string, number][] = []
  for (const [name, share] of theirs) {
    const own = mine.get(name)
    if (own === undefined) {
      foreign += share
      continue
    }
    overlap += Math.min(own, share)
    common.push([name, Math.min(own, share)])
  }
  const myTop = [...mine.keys()][0]
  const theirTop = [...theirs.keys()].slice(0, 2)
  const passes =
    myTop !== undefined &&
    theirTop.includes(myTop) &&
    theirTop.every((name) => mine.has(name)) &&
    foreign <= FOREIGN_MAX
  const shared = common
    .filter(([, share]) => share >= CHIP_FLOOR)
    .sort((a, b) => b[1] - a[1])
    .map(([name]) => name)
  return { overlap, shared, common: common.length, size: theirs.size, passes }
}

/** A card's gaps: workable stats at 65 or under, or at 70 or under well below its own mean; three at most. */
export function cardGaps(player: ListPlayer): StatKey[] {
  const mean = WORKABLE.reduce((sum, key) => sum + player.stats[key].value, 0) / WORKABLE.length
  return WORKABLE.filter((key) => {
    const value = player.stats[key].value
    return value <= GAP_ABSOLUTE || (value <= GAP_RELATIVE && value <= mean - GAP_BELOW_MEAN)
  })
    .sort((a, b) => player.stats[a].value - player.stats[b].value)
    .slice(0, MAX_GAPS)
}

/** How alike two cards' workable stats are in shape, whatever their level: 0 to 1. */
export function shapeMatch(a: ListPlayer, b: ListPlayer): number {
  const centred = (player: ListPlayer) => {
    const values = WORKABLE.map((key) => player.stats[key].value)
    const mean = values.reduce((sum, value) => sum + value, 0) / values.length
    return values.map((value) => value - mean)
  }
  const x = centred(a)
  const y = centred(b)
  const apart =
    x.reduce((sum, value, index) => sum + Math.abs(value - (y[index] ?? 0)), 0) / x.length
  return 1 - clamp01(apart / SHAPE_SPAN)
}

/** Full credit a few points ahead, less for someone far out of reach. */
function reach(lead: number): number {
  if (lead <= REACH_FULL) return 1
  if (lead >= REACH_FAR) return REACH_MIN
  return 1 - ((lead - REACH_FULL) / (REACH_FAR - REACH_FULL)) * (1 - REACH_MIN)
}

/**
 * A small stable number from two names: the rotation is the same on every visit and differs per player. FNV-1a
 * with a final mix, so the player's name reorders the candidates rather than shifting them all alike.
 */
function pairHash(a: string, b: string): number {
  let hash = 0x811c9dc5
  for (const char of `${a.toLowerCase()}|${b.toLowerCase()}`) {
    hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193)
  }
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b)
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b)
  return (hash ^ (hash >>> 16)) >>> 0
}

const STRENGTH_STATS = 3
const topStats = (player: ListPlayer) =>
  [...WORKABLE]
    .sort((a, b) => player.stats[b].value - player.stats[a].value)
    .slice(0, STRENGTH_STATS)

type Candidate = { player: ListPlayer; score: number; fit: LanguageFit }

/**
 * Developers a card can follow and learn from, in the same field, matched on how much of their code is in
 * the same languages in the same proportions, with rank guards and at least three shared languages where both
 * have them. A bronze or silver card gets people further along, nearer ones first; a gold card under 85 with
 * gaps gets people strong in all of them, whatever their rating. A bronze or silver card on an account of ten
 * years or more gets none. Someone from the player's country gets a
 * small bonus, close matches rotate per player, and too strict a match loosens step by step (two shared
 * languages, then a lower overlap) before the screen is left out. Empty without language data.
 */
export function seasonMentors(
  player: ListPlayer,
  all: readonly ListPlayer[],
  mixes: Readonly<Record<string, LanguageMix>>
): SeasonMentors {
  const lower = LOWER_TIERS.includes(player.rarity)
  const gold = player.rarity === "gold" && player.ovr < GOLD_BELOW
  if (!lower && !gold) return NO_MENTORS
  if (lower && player.badges.some((badge) => badge.id === SKIP_LOWER_BADGE)) return NO_MENTORS
  const gaps = gold ? cardGaps(player) : []
  if (gold && gaps.length === 0) return NO_MENTORS

  const mine = cleanMix(mixes[player.login] ?? [], player.position)
  if (mine.size === 0) return NO_MENTORS
  const self = player.login.toLowerCase()
  const country = playerCountry(player)
  const mineTop = topStats(player)

  const pool = all.filter((other) => {
    if (other.login.toLowerCase() === self || other.position !== player.position) return false
    if (other.stats.act.value < ACTIVE_FROM && other.stats.con.value < ACTIVE_FROM) return false
    if (!gold) return other.ovrExact >= player.ovrExact + MIN_LEAD
    return (
      other.ovrExact >= player.ovrExact &&
      gaps.every(
        (gap) =>
          other.stats[gap].value >=
          Math.max(GAP_STRONG_FROM, player.stats[gap].value + GAP_AHEAD_BY)
      )
    )
  })

  const scored: Candidate[] = pool.flatMap((other) => {
    const theirs = cleanMix(mixes[other.login] ?? [], other.position)
    if (theirs.size === 0) return []
    const fit = languageFit(mine, theirs)
    if (!fit.passes) return []
    const local = country !== undefined && playerCountry(other) === country ? LOCAL_BONUS : 0
    const score = gold
      ? GOLD_WEIGHTS.languages * fit.overlap +
        GOLD_WEIGHTS.gaps *
          clamp01(
            (Math.min(...gaps.map((gap) => other.stats[gap].value)) - GAP_STRONG_FROM) / GAP_SPAN
          )
      : LOWER_WEIGHTS.languages * fit.overlap +
        LOWER_WEIGHTS.reach * reach(other.ovrExact - player.ovrExact) +
        LOWER_WEIGHTS.shape * shapeMatch(player, other)
    return [{ player: other, score: score + local, fit }]
  })

  // Strict first, then looser: three shared languages (or as many as the player writes), then two, then a lower
  // overlap. A candidate who writes only the main language never counts as sharing three.
  const floor = mine.size <= 2 ? OVERLAP_FLOOR_SPARSE : OVERLAP_FLOOR
  const steps = [
    { shared: 3, floor },
    { shared: 2, floor },
    { shared: 2, floor: OVERLAP_FLOOR_RELAXED }
  ]
  let matches: Candidate[] = []
  for (const step of steps) {
    matches = scored.filter(
      ({ fit }) => fit.overlap >= step.floor && fit.common >= Math.min(step.shared, mine.size)
    )
    if (matches.length >= MIN_MENTORS) break
  }
  if (matches.length < MIN_MENTORS) return NO_MENTORS

  // Everyone within reach of the fifth best shares the places, in an order of their own for each player.
  const ranked = [...matches].sort((a, b) => b.score - a.score)
  const cut = (ranked[MENTOR_COUNT - 1] ?? ranked.at(-1))?.score ?? 0
  const picks = ranked
    .filter((candidate) => candidate.score >= cut - ROTATION_WINDOW)
    .slice(0, ROTATION_POOL)
    .sort((a, b) => pairHash(player.login, a.player.login) - pairHash(player.login, b.player.login))
    .slice(0, MENTOR_COUNT)
    .sort((a, b) => b.score - a.score)

  return {
    gaps,
    list: picks.map(({ player: mentor, fit, score }) => ({
      player: mentor,
      shared: fit.shared.slice(0, MAX_CHIPS),
      sharedStrengths: mineTop.filter((key) => topStats(mentor).includes(key)).slice(0, 2),
      match: Math.round(clamp01(score) * 100) / 100
    }))
  }
}

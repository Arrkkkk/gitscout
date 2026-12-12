import type { StatKey, StatPartId } from "@/types/player.types"
import { ACT, COM, CON, EXP, IMP, REP } from "@/constants/scoring.constants"

/** What a part counts, so the page can write "706 stars" instead of a bare number. */
export type PartUnit =
  "contributions" | "stars" | "forks" | "followers" | "prs" | "reviews" | "days" | "years"

export type PartLimit = {
  id: StatPartId
  /** Points the part adds to its stat's raw score at most. */
  max: number
  /** The value that earns half of `max`. */
  half: number
  /** The value that earns all of `max`. */
  full: number
  unit: PartUnit
  /** Whether `half` is rounded from a logarithmic curve rather than exact. */
  approximate: boolean
}

/**
 * The value at which `logScale(value, fullAt, soft)` in `compute-stats.ts` reaches 0.5:
 * log(1 + v/s) = ½·log(1 + f/s), so v = s·(√(1 + f/s) − 1).
 */
const logHalf = (fullAt: number, soft = 1) => soft * (Math.sqrt(1 + fullAt / soft) - 1)

const log = (id: StatPartId, max: number, fullAt: number, unit: PartUnit, soft = 1) => ({
  id,
  max,
  half: logHalf(fullAt, soft),
  full: fullAt,
  unit,
  approximate: true
})

const linear = (id: StatPartId, max: number, full: number, unit: PartUnit) => ({
  id,
  max,
  half: full / 2,
  full,
  unit,
  approximate: false
})

/** Each stat's parts with their ceilings, read from the scoring constants in the order the stats add them. */
export const STAT_PARTS: Record<StatKey, PartLimit[]> = {
  act: [
    log(
      "act_contributions",
      ACT.contributions.max,
      ACT.contributions.fullAt,
      "contributions",
      ACT.contributions.soft
    )
  ],
  imp: [
    log("imp_stars", IMP.stars.max, IMP.stars.fullAt, "stars"),
    log("imp_forks", IMP.forks.max, IMP.forks.fullAt, "forks")
  ],
  com: [
    log("com_followers", COM.followers.max, COM.followers.fullAt, "followers", COM.followers.soft)
  ],
  rep: [
    log("rep_prs", REP.externalPrs.max, REP.externalPrs.fullAt, "prs"),
    log("rep_reviews", REP.reviews.max, REP.reviews.fullAt, "reviews")
  ],
  con: [
    linear("con_days", CON.activeDays.max, CON.activeDays.fullAt, "days"),
    log("con_streak", CON.streak.max, CON.streak.fullAt, "days"),
    linear("con_years", CON.years.max, CON.years.span, "years")
  ],
  exp: [
    log("exp_lifetime", EXP.lifetime.max, EXP.lifetime.fullAt, "contributions", EXP.lifetime.soft),
    linear("exp_years", EXP.activeYears.max, EXP.activeYears.fullAt, "years")
  ]
}

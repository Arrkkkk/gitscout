import type {
  Archetype,
  Badge,
  BadgeId,
  Rarity,
  Stat,
  StatKey,
  StatPartId,
  TitleRef
} from "@/types/player.types"

import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"
import type { Locale } from "@/paraglide/runtime.js"

/** A message whose language can be chosen separately; the share text is built independently of the page language. */
type LocalizedMessage = (inputs?: Record<string, never>, options?: { locale?: Locale }) => string

/**
 * The score output is language-independent (key + number); sentences are built here by language at read time.
 * Messages are called inside the function so each request uses its own language.
 */

export function number(value: number, locale: Locale = getLocale()): string {
  return new Intl.NumberFormat(locale).format(Math.round(value))
}

/** Integer from 0-100: "%45" in Turkish, "45%" in English. */
export function percent(value: number): string {
  return new Intl.NumberFormat(getLocale(), { style: "percent" }).format(value / 100)
}

/** From here on a change against last year is written in thousands, so it never runs past its cell. */
const LARGE_PERCENT = 10_000

/**
 * The figure of a change in percent, without the sign: "1.420", or to the nearest thousand once it is huge
 * ("50bin", "50K"), for a message that places the percent sign itself.
 */
export function percentFigure(value: number): string {
  return Math.abs(value) >= LARGE_PERCENT
    ? m.number_thousands({ n: number(Math.round(value / 1000)) })
    : number(value)
}

/** A change in percent: "%142", or to the nearest thousand once it is huge ("%50bin", "50K%"). */
export function growthPercent(value: number): string {
  return Math.abs(value) >= LARGE_PERCENT
    ? m.percent_thousands({ n: number(Math.round(value / 1000)) })
    : percent(value)
}

const STAT_LABELS = {
  act: m.stat_act,
  imp: m.stat_imp,
  com: m.stat_com,
  rep: m.stat_rep,
  con: m.stat_con,
  exp: m.stat_exp
} as const satisfies Record<StatKey, LocalizedMessage>

export function statLabel(key: StatKey, locale?: Locale): string {
  return STAT_LABELS[key]({}, { locale })
}

/** Three-letter abbreviation on the card and in the table: like ACT / AKT. */
const STAT_SHORT = {
  act: m.stat_short_act,
  imp: m.stat_short_imp,
  com: m.stat_short_com,
  rep: m.stat_short_rep,
  con: m.stat_short_con,
  exp: m.stat_short_exp
} as const satisfies Record<StatKey, LocalizedMessage>

export function statShort(key: StatKey, locale?: Locale): string {
  return STAT_SHORT[key]({}, { locale })
}

export function statSummary(summary: Stat["summary"]): string {
  switch (summary.key) {
    case "act":
      return m.summary_act({ contributions: number(summary.contributions) })
    case "imp":
      return m.summary_imp({ stars: number(summary.stars), forks: number(summary.forks) })
    case "com":
      return m.summary_com({ followers: number(summary.followers) })
    case "rep":
      return m.summary_rep({ prs: number(summary.prs), reviews: number(summary.reviews) })
    case "con":
      return m.summary_con({ days: number(summary.days), streak: number(summary.streak) })
    case "exp":
      return m.summary_exp({
        years: number(summary.years),
        contributions: number(summary.contributions)
      })
  }
}

const PART_LABELS = {
  act_contributions: m.part_act_contributions,
  imp_stars: m.part_imp_stars,
  imp_forks: m.part_imp_forks,
  com_followers: m.part_com_followers,
  rep_prs: m.part_rep_prs,
  rep_reviews: m.part_rep_reviews,
  con_days: m.part_con_days,
  con_streak: m.part_con_streak,
  con_years: m.part_con_years,
  exp_lifetime: m.part_exp_lifetime,
  exp_years: m.part_exp_years
} as const satisfies Record<StatPartId, () => string>

export function partLabel(id: StatPartId): string {
  return PART_LABELS[id]()
}

const RARITY_LABELS = {
  icon: m.rarity_icon,
  gold: m.rarity_gold,
  silver: m.rarity_silver,
  bronze: m.rarity_bronze
} as const satisfies Record<Rarity, LocalizedMessage>

export function rarityLabel(rarity: Rarity, locale?: Locale): string {
  return RARITY_LABELS[rarity]({}, { locale })
}

/** "Activity at Gold level": a stat that plays in a higher tier than its card. */
export function strongStatText(
  strong: { key: StatKey; rarity: Rarity },
  locale: Locale = getLocale()
): string {
  return m.strong_stat(
    { stat: statLabel(strong.key, locale), rarity: rarityLabel(strong.rarity, locale) },
    { locale }
  )
}

export function clubLabel(club: string | null, locale?: Locale): string {
  return club ?? m.club_free_agent({}, { locale })
}

const BADGE_NAMES = {
  "night-owl": m.badge_night_owl,
  "early-bird": m.badge_early_bird,
  "weekend-warrior": m.badge_weekend_warrior,
  marathon: m.badge_marathon,
  "green-tick": m.badge_green_tick,
  polyglot: m.badge_polyglot,
  "conventional-disciple": m.badge_conventional_disciple,
  "star-collector": m.badge_star_collector,
  "oss-ambassador": m.badge_oss_ambassador,
  "test-obsessed": m.badge_test_obsessed,
  "commit-machine": m.badge_commit_machine,
  "pr-machine": m.badge_pr_machine,
  "code-reviewer": m.badge_code_reviewer,
  "community-leader": m.badge_community_leader,
  "team-player": m.badge_team_player,
  documenter: m.badge_documenter,
  veteran: m.badge_veteran,
  regular: m.badge_regular,
  "first-verified": m.badge_first_verified,
  "milestone-card": m.badge_milestone_card
} as const satisfies Record<BadgeId, LocalizedMessage>

export function badgeName(id: BadgeId, locale?: Locale): string {
  return BADGE_NAMES[id]({}, { locale })
}

export function badgeDetail(badge: Badge): string {
  switch (badge.id) {
    case "night-owl": {
      const v = badge.values
      return m.badge_night_owl_detail({ pct: percent(v.pct) })
    }
    case "early-bird": {
      const v = badge.values
      return m.badge_early_bird_detail({ pct: percent(v.pct) })
    }
    case "weekend-warrior": {
      const v = badge.values
      return m.badge_weekend_warrior_detail({ pct: percent(v.pct) })
    }
    case "marathon": {
      const v = badge.values
      return m.badge_marathon_detail({ days: number(v.days) })
    }
    case "green-tick": {
      const v = badge.values
      return m.badge_green_tick_detail({ total: number(v.total), pct: percent(v.pct) })
    }
    case "polyglot": {
      const v = badge.values
      return m.badge_polyglot_detail({ count: number(v.count), languages: v.languages })
    }
    case "conventional-disciple": {
      const v = badge.values
      return m.badge_conventional_disciple_detail({ pct: percent(v.pct) })
    }
    case "star-collector": {
      const v = badge.values
      return m.badge_star_collector_detail({ stars: number(v.stars) })
    }
    case "oss-ambassador": {
      const v = badge.values
      return m.badge_oss_ambassador_detail({ prs: number(v.prs) })
    }
    case "test-obsessed": {
      const v = badge.values
      return m.badge_test_obsessed_detail({ active: number(v.active), tested: number(v.tested) })
    }
    case "commit-machine": {
      const v = badge.values
      return m.badge_commit_machine_detail({ commits: number(v.commits) })
    }
    case "pr-machine": {
      const v = badge.values
      return m.badge_pr_machine_detail({ prs: number(v.prs) })
    }
    case "code-reviewer": {
      const v = badge.values
      return m.badge_code_reviewer_detail({ reviews: number(v.reviews) })
    }
    case "community-leader": {
      const v = badge.values
      return m.badge_community_leader_detail({ followers: number(v.followers) })
    }
    case "team-player": {
      const v = badge.values
      return m.badge_team_player_detail({ repos: number(v.repos), min: number(v.min) })
    }
    case "documenter": {
      const v = badge.values
      return m.badge_documenter_detail({ total: number(v.total), documented: number(v.documented) })
    }
    case "veteran": {
      const v = badge.values
      return m.badge_veteran_detail({ years: number(v.years) })
    }
    case "regular": {
      const v = badge.values
      return m.badge_regular_detail({ weeks: number(v.weeks) })
    }
    case "first-verified": {
      const v = badge.values
      return m.badge_first_verified_detail({ order: number(v.order), total: number(v.total) })
    }
    case "milestone-card": {
      const v = badge.values
      return m.badge_milestone_card_detail({ order: number(v.order) })
    }
  }
}

const TITLES = {
  act: {
    icon: [m.title_act_icon_0, m.title_act_icon_1, m.title_act_icon_2],
    gold: [m.title_act_gold_0, m.title_act_gold_1, m.title_act_gold_2],
    silver: [m.title_act_silver_0, m.title_act_silver_1, m.title_act_silver_2],
    bronze: [m.title_act_bronze_0, m.title_act_bronze_1, m.title_act_bronze_2]
  },
  imp: {
    icon: [m.title_imp_icon_0, m.title_imp_icon_1, m.title_imp_icon_2],
    gold: [m.title_imp_gold_0, m.title_imp_gold_1, m.title_imp_gold_2],
    silver: [m.title_imp_silver_0, m.title_imp_silver_1, m.title_imp_silver_2],
    bronze: [m.title_imp_bronze_0, m.title_imp_bronze_1, m.title_imp_bronze_2]
  },
  com: {
    icon: [m.title_com_icon_0, m.title_com_icon_1, m.title_com_icon_2],
    gold: [m.title_com_gold_0, m.title_com_gold_1, m.title_com_gold_2],
    silver: [m.title_com_silver_0, m.title_com_silver_1, m.title_com_silver_2],
    bronze: [m.title_com_bronze_0, m.title_com_bronze_1, m.title_com_bronze_2]
  },
  rep: {
    icon: [m.title_rep_icon_0, m.title_rep_icon_1, m.title_rep_icon_2],
    gold: [m.title_rep_gold_0, m.title_rep_gold_1, m.title_rep_gold_2],
    silver: [m.title_rep_silver_0, m.title_rep_silver_1, m.title_rep_silver_2],
    bronze: [m.title_rep_bronze_0, m.title_rep_bronze_1, m.title_rep_bronze_2]
  },
  con: {
    icon: [m.title_con_icon_0, m.title_con_icon_1, m.title_con_icon_2],
    gold: [m.title_con_gold_0, m.title_con_gold_1, m.title_con_gold_2],
    silver: [m.title_con_silver_0, m.title_con_silver_1, m.title_con_silver_2],
    bronze: [m.title_con_bronze_0, m.title_con_bronze_1, m.title_con_bronze_2]
  },
  exp: {
    icon: [m.title_exp_icon_0, m.title_exp_icon_1, m.title_exp_icon_2],
    gold: [m.title_exp_gold_0, m.title_exp_gold_1, m.title_exp_gold_2],
    silver: [m.title_exp_silver_0, m.title_exp_silver_1, m.title_exp_silver_2],
    bronze: [m.title_exp_bronze_0, m.title_exp_bronze_1, m.title_exp_bronze_2]
  }
} as const satisfies Record<StatKey, Record<Rarity, readonly LocalizedMessage[]>>

export function titleText(title: TitleRef, locale?: Locale): string {
  const pool: readonly LocalizedMessage[] = TITLES[title.stat][title.rarity]
  return (pool[title.variant] ?? pool[0] ?? m.title_act_bronze_0)({}, { locale })
}

/** Large numbers are written short in the note: "269 B" instead of "269.131". */
function compact(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale, {
    notation: value >= 10_000 ? "compact" : "standard",
    maximumFractionDigits: 1
  }).format(Math.round(value))
}

/** The figures a scout note line quotes, formatted for the locale. */
function noteFigures(summary: Stat["summary"], locale: Locale) {
  switch (summary.key) {
    case "act":
      return { key: summary.key, contributions: compact(summary.contributions, locale) }
    case "imp":
      return { key: summary.key, stars: compact(summary.stars, locale) }
    case "com":
      return { key: summary.key, followers: compact(summary.followers, locale) }
    case "rep":
      return { key: summary.key, prs: compact(summary.prs, locale) }
    case "con":
      return {
        key: summary.key,
        days: number(summary.days, locale),
        streak: number(summary.streak, locale)
      }
    case "exp":
      return {
        key: summary.key,
        years: number(summary.years, locale),
        contributions: compact(summary.contributions, locale)
      }
  }
}

/** One strength of the scout note, with the figure behind it. */
export function strengthText(summary: Stat["summary"], locale: Locale = getLocale()): string {
  const options = { locale }
  const figures = noteFigures(summary, locale)
  switch (figures.key) {
    case "act":
      return m.archetype_strength_act(figures, options)
    case "imp":
      return m.archetype_strength_imp(figures, options)
    case "com":
      return m.archetype_strength_com(figures, options)
    case "rep":
      return m.archetype_strength_rep(figures, options)
    case "con":
      return m.archetype_strength_con(figures, options)
    case "exp":
      return m.archetype_strength_exp(figures, options)
  }
}

/** One piece of the scout note's advice for a weak stat, led by the player's own figure. */
export function growthText(summary: Stat["summary"], locale: Locale = getLocale()): string {
  const options = { locale }
  const figures = noteFigures(summary, locale)
  switch (figures.key) {
    case "act":
      return m.archetype_growth_act(figures, options)
    case "imp":
      return m.archetype_growth_imp(figures, options)
    case "com":
      return m.archetype_growth_com(figures, options)
    case "rep":
      return m.archetype_growth_rep(figures, options)
    case "con":
      return m.archetype_growth_con(figures, options)
    case "exp":
      return m.archetype_growth_exp(figures, options)
  }
}

/** Scout note: strengths with their numbers, then advice; three items in total. */
export function archetypeNote(
  archetype: Archetype,
  stats: Record<StatKey, Stat>,
  locale: Locale = getLocale()
): { strengths: string[]; growth: string[] } {
  // Old summaries that haven't been rescored hold a single `weakness` field.
  const growth = archetype.growth ?? (archetype.weakness ? [archetype.weakness] : [])
  return {
    strengths: archetype.strengths.map((key) => strengthText(stats[key].summary, locale)),
    growth: growth.map((key) => growthText(stats[key].summary, locale))
  }
}

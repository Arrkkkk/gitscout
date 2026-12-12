import type { ExtraColumn } from "@/schemas/leaderboard-search.schema"

import * as m from "@/paraglide/messages.js"

const SHORT = {
  prs: m.year_prs,
  reviews: m.year_reviews,
  issues: m.year_issues,
  activeDays: m.col_active_days,
  stars: m.duel_row_stars,
  followers: m.duel_row_followers,
  views: m.col_views,
  trend: m.col_trend
} satisfies Record<ExtraColumn, () => string>

/** The full names carry the period, since the header alone doesn't say the counts cover a fixed period. */
const LABEL = {
  prs: m.duel_row_prs,
  reviews: m.duel_row_reviews,
  issues: m.col_issues_label,
  activeDays: m.duel_row_active_days,
  stars: m.duel_row_stars,
  followers: m.duel_row_followers,
  views: m.col_views_label,
  trend: m.col_trend_label
} satisfies Record<ExtraColumn, () => string>

export function extraColumnShort(column: ExtraColumn): string {
  return SHORT[column]()
}

export function extraColumnLabel(column: ExtraColumn): string {
  return LABEL[column]()
}

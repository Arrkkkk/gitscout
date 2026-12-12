import { cn } from "cn"

import type { StatKey } from "@/types/player.types"
import { CON, IMP, STAT_ORDER, STAT_WEIGHTS } from "@/constants/scoring.constants"

import { number, partLabel, percent, statLabel } from "@/helpers/player-text"

import { AboutStatCode } from "@/features/players/components/AboutStatCode"
import { STAT_PARTS } from "@/features/players/helpers/stat-parts"
import type { PartLimit, PartUnit } from "@/features/players/helpers/stat-parts"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

const STAT_DESCRIPTIONS: Record<StatKey, () => string> = {
  act: m.about_stat_act,
  imp: m.about_stat_imp,
  com: m.about_stat_com,
  rep: m.about_stat_rep,
  con: () => m.about_stat_con({ years: CON.years.span }),
  exp: m.about_stat_exp
}

const UNITS: Record<PartUnit, (inputs: { n: string }) => string> = {
  contributions: m.about_unit_contributions,
  stars: m.about_unit_stars,
  forks: m.about_unit_forks,
  followers: m.about_unit_followers,
  prs: m.about_unit_prs,
  reviews: m.about_unit_reviews,
  days: m.about_unit_days,
  years: m.about_unit_years
}

/** A part's value with what it counts ("~706 stars"); only years keep a decimal (half of 5 years is 2.5). */
function partValue(value: number, part: PartLimit, approximate: boolean): string {
  const text =
    part.unit === "years" && !approximate
      ? new Intl.NumberFormat(getLocale(), { maximumFractionDigits: 1 }).format(value)
      : number(value)
  const withUnit = UNITS[part.unit]({ n: text })
  return approximate ? m.about_parts_approx({ value: withUnit }) : withUnit
}

const valueCell =
  "px-1.5 py-1.5 text-end font-mono text-xs text-pretty tabular-nums sm:px-2 sm:text-sm"

/**
 * The six stats with their weights and, under each, the parts that make up its raw score: the most points a
 * part can add, how much earns all of them and how much earns half.
 */
export function AboutStatsTable() {
  return (
    <div className="surface overflow-x-auto">
      <table className="w-full text-sm">
        <caption className="sr-only">{m.about_stats_title()}</caption>
        <thead>
          <tr className="text-xs text-muted-foreground">
            <th scope="col" className="py-2 ps-3 pe-1.5 text-start font-normal sm:px-4">
              {m.about_parts_col_part()}
            </th>
            <th scope="col" className="px-1.5 py-2 text-end font-normal sm:px-2">
              {m.about_parts_col_max()}
            </th>
            <th scope="col" className="px-1.5 py-2 text-end font-normal sm:px-2">
              {m.about_parts_col_full()}
            </th>
            <th scope="col" className="py-2 ps-1.5 pe-3 text-end font-normal sm:ps-2 sm:pe-4">
              {m.about_parts_col_half()}
            </th>
          </tr>
        </thead>
        {STAT_ORDER.map((key) => (
          <tbody key={key} className="border-t">
            <tr>
              <th
                scope="rowgroup"
                colSpan={4}
                className="px-3 pt-3 pb-1 text-start font-normal sm:px-4"
              >
                <span className="flex items-center gap-3">
                  <AboutStatCode statKey={key} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="font-medium">{statLabel(key)}</span>
                      <span className="text-xs text-muted-foreground">
                        {m.about_stat_weight({ weight: percent(STAT_WEIGHTS[key] * 100) })}
                      </span>
                    </span>
                    <span className="text-xs text-pretty text-muted-foreground">
                      {STAT_DESCRIPTIONS[key]()}
                    </span>
                  </span>
                </span>
              </th>
            </tr>
            {STAT_PARTS[key].map((part, index, parts) => (
              <tr
                key={part.id}
                className={
                  index === parts.length - 1
                    ? "text-foreground/80 [&>*]:pb-3"
                    : "text-foreground/80"
                }
              >
                <th
                  scope="row"
                  className="py-1.5 ps-3 pe-1.5 text-start font-normal text-balance sm:ps-16 sm:pe-2"
                >
                  {partLabel(part.id)}
                </th>
                {/* Only the points stand out: they show how the stat is split between its parts. The full
                    value is an extreme reference point and the halfway value a softer signpost after it. */}
                <td className={cn(valueCell, "font-semibold text-foreground")}>
                  {m.about_points({ n: number(part.max) })}
                </td>
                <td className={cn(valueCell, "text-foreground")}>
                  {partValue(part.full, part, false)}
                </td>
                <td className={cn(valueCell, "pe-3 text-muted-foreground sm:pe-4")}>
                  {partValue(part.half, part, part.approximate)}
                </td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  )
}

/** The worked example under the table, with Stars' real numbers. */
export function aboutPartsExample(): string {
  const stars = STAT_PARTS.imp.find((part) => part.id === "imp_stars")
  return m.about_parts_note({
    half: number(stars?.half ?? 0),
    full: number(stars?.full ?? IMP.stars.fullAt),
    max: number(stars?.max ?? IMP.stars.max),
    halfPoints: new Intl.NumberFormat(getLocale(), { maximumFractionDigits: 1 }).format(
      (stars?.max ?? IMP.stars.max) / 2
    )
  })
}

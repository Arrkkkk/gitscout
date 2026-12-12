import { ACT, COM, RARITY_THRESHOLDS } from "@/constants/scoring.constants"

import { number } from "@/helpers/player-text"
import { RATING_CEILING, RATING_FLOOR } from "@/helpers/scoring/shown-rarity-range"

import { PageHeader } from "@/components/shared/PageHeader"
import { RarityLegend } from "@/components/shared/player/RarityLegend"
import { RichInlineText, RichText } from "@/components/shared/RichText"
import { AboutFormulaSource } from "@/features/players/components/AboutFormulaSource"
import { aboutPartsExample, AboutStatsTable } from "@/features/players/components/AboutStatsTable"
import { AboutWorkedExample } from "@/features/players/components/AboutWorkedExample"
import { RatingCurveChart } from "@/features/players/components/RatingCurveChart"
import * as m from "@/paraglide/messages.js"

const bodyClass = "max-w-prose text-base/7 text-pretty text-foreground/80"

const iconMin = () => RARITY_THRESHOLDS.find((threshold) => threshold.rarity === "icon")?.min ?? 0

/**
 * How the rating is calculated, in full: the formula in words, every stat's parts and ceilings, and a worked
 * example anyone can switch to their own card. Moved out of About so that page stays short and readable.
 */
export function RatingPage() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 pt-6 pb-20 outline-none sm:px-6"
    >
      <PageHeader title={m.about_stats_title()} className="max-w-3xl">
        <p className="font-mono text-balance text-muted-foreground">{m.rating_lead()}</p>
      </PageHeader>

      <div className="flex max-w-3xl flex-col gap-3">
        <RichText
          className={bodyClass}
          text={m.about_score_intro({ floor: RATING_FLOOR, ceiling: RATING_CEILING })}
        />
        <AboutStatsTable />
        <RichText className={bodyClass} text={aboutPartsExample()} />
        <p className={bodyClass}>
          <RichInlineText
            text={m.about_score_note({
              followers: number(COM.followers.fullAt),
              icon: iconMin()
            })}
          />
        </p>
        <RarityLegend />
        <RatingCurveChart />
      </div>

      <section aria-labelledby="rating-example" className="flex max-w-3xl flex-col gap-3">
        <h2 id="rating-example" className="text-xl font-semibold text-balance">
          {m.rating_example_heading()}
        </h2>
        <AboutWorkedExample />
      </section>

      <section aria-labelledby="rating-excluded" className="flex max-w-3xl flex-col gap-3">
        <h2 id="rating-excluded" className="text-xl font-semibold text-balance">
          {m.about_excluded_title()}
        </h2>
        <RichText
          className={bodyClass}
          text={m.about_excluded_list({ daily: number(ACT.dailyCap) })}
        />
        <AboutFormulaSource />
      </section>
    </main>
  )
}

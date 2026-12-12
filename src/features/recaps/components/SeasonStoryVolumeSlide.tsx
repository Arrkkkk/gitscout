import { cn } from "cn"

import type { SeasonReport } from "@/types/season.types"

import { growthPercent, number } from "@/helpers/player-text"
import type { SeasonStorySlide as Slide } from "@/helpers/season/season-story"

import { SeasonStoryBigNumber as BigNumber } from "@/features/recaps/components/SeasonStoryBigNumber"
import { SeasonStoryCount as Count } from "@/features/recaps/components/SeasonStoryCount"
import { SeasonStoryEyebrow as Eyebrow } from "@/features/recaps/components/SeasonStoryEyebrow"
import { SeasonStoryFacts as Facts } from "@/features/recaps/components/SeasonStoryFacts"
import { SeasonStoryPart as Part } from "@/features/recaps/components/SeasonStoryPart"
import { SeasonStoryScreen as Screen } from "@/features/recaps/components/SeasonStoryScreen"
import { SeasonStoryUnit as Unit } from "@/features/recaps/components/SeasonStoryUnit"
import { step } from "@/features/recaps/helpers/season-story-step"
import { dayMonth } from "@/features/recaps/helpers/season-story-text"
import * as m from "@/paraglide/messages.js"

type SeasonStoryVolumeSlideProps = {
  slide: Extract<Slide, { kind: "volume" }>
  report: SeasonReport
  still: boolean
  wide: boolean
}

export function SeasonStoryVolumeSlide({
  slide,
  report,
  still,
  wide
}: SeasonStoryVolumeSlideProps) {
  const { season } = report
  const plain = (value: number) => number(value)
  const max = Math.max(1, ...slide.weeks.map((week) => week.count))
  return (
    <Screen wide={wide}>
      <Part kind="lead">
        <Eyebrow index={0}>{m.season_story_volume_eyebrow({ year: season.year })}</Eyebrow>
        <BigNumber index={1} text={plain(slide.contributions)} enter="flip">
          <Count still={still} value={slide.contributions} format={plain} />
        </BigNumber>
        <Unit index={2}>{m.season_story_volume_unit()}</Unit>
        {slide.growth === null || !season.previous ? null : (
          <Growth
            pct={slide.growth}
            year={season.year}
            current={slide.contributions}
            previous={season.previous}
          />
        )}
      </Part>
      <Part kind="visual">
        {/* The chart fills the visual band, so the tallest week reaches its top. */}
        <div aria-hidden className="flex min-h-0 flex-1 items-end gap-px">
          {slide.weeks.map((week, index) => (
            <span
              key={week.start}
              style={{ ...step(index), height: `${(week.count / max) * 100}%` }}
              className={cn(
                "season-story-bar min-h-0.5 flex-1 rounded-t-[2px]",
                week.start === slide.peak?.start ? "bg-(--mark)" : "bg-(--track)"
              )}
            />
          ))}
        </div>
      </Part>
      <Part kind="tail">
        <Facts index={3}>
          {slide.peak ? (
            <li>
              {m.season_story_volume_peak({
                date: dayMonth(slide.peak.start),
                count: number(slide.peak.count)
              })}
            </li>
          ) : null}
          <li>
            {m.season_story_volume_weeks({
              weeks: slide.activeWeeks,
              total: slide.weeks.length
            })}
          </li>
        </Facts>
      </Part>
    </Screen>
  )
}

/**
 * Last year's comparison as a small tilted card, shown once the weekly chart has finished growing: the change
 * in big type, and beside it the two years as bars, so the jump is seen as well as read.
 */
function Growth({
  pct,
  year,
  current,
  previous
}: {
  pct: number
  year: number
  current: number
  previous: number
}) {
  const max = Math.max(current, previous, 1)
  const years = [
    { year, value: current, now: true },
    { year: year - 1, value: previous, now: false }
  ]
  return (
    <div
      data-idle="sway"
      className="season-story-after-chart season-story-growth flex items-center gap-5 self-start rounded-2xl px-4 py-3"
    >
      <div className="flex flex-col gap-1">
        <span className="font-mono text-[11px] font-semibold tracking-widest text-white/60 uppercase">
          {m.season_story_volume_growth_label({ year: year - 1 })}
        </span>
        <span className="season-share-headline text-[clamp(1.75rem,9cqw,2.5rem)] text-(--screen,var(--tier))">
          {pct > 0 ? "+" : ""}
          {growthPercent(pct)}
        </span>
      </div>
      <ul className="flex w-[30cqw] max-w-36 flex-col gap-1.5 font-mono text-[11px] font-semibold">
        {years.map((entry, index) => (
          <li key={entry.year} className="flex items-center gap-2">
            <span className={entry.now ? "text-white" : "text-white/55"}>{entry.year}</span>
            <span className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
              <span
                style={{ ...step(index), width: `${(entry.value / max) * 100}%` }}
                className={cn(
                  "season-story-growth-bar block h-full rounded-full",
                  entry.now ? "bg-(--screen,var(--tier))" : "bg-white/40"
                )}
              />
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

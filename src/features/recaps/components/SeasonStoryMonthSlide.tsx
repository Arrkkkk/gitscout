import { cn } from "cn"

import type { SeasonReport } from "@/types/season.types"

import { number } from "@/helpers/player-text"
import type { SeasonStorySlide as Slide } from "@/helpers/season/season-story"
import { capitalize, monthName } from "@/helpers/season/season-summary-text"

import { SeasonStoryEyebrow as Eyebrow } from "@/features/recaps/components/SeasonStoryEyebrow"
import { SeasonStoryLetters as Letters } from "@/features/recaps/components/SeasonStoryLetters"
import { SeasonStoryMarquee as Marquee } from "@/features/recaps/components/SeasonStoryMarquee"
import { SeasonStoryPart as Part } from "@/features/recaps/components/SeasonStoryPart"
import { SeasonStoryScreen as Screen } from "@/features/recaps/components/SeasonStoryScreen"
import { step } from "@/features/recaps/helpers/season-story-step"
import { monthShort } from "@/features/recaps/helpers/season-story-text"
import * as m from "@/paraglide/messages.js"

/** When the last month's bar has grown: 300ms + 11 × 2 × 14ms + 700ms. */
const MONTH_LATE = "1300ms"

type SeasonStoryMonthSlideProps = {
  slide: Extract<Slide, { kind: "month" }>
  report: SeasonReport
  wide: boolean
}

export function SeasonStoryMonthSlide({ slide, report, wide }: SeasonStoryMonthSlideProps) {
  const { season } = report
  const max = Math.max(1, ...slide.monthly)
  return (
    <Screen wide={wide}>
      {/* The year in three rows of four months, so each row shows its own. */}
      <Marquee
        rows={[0, 4, 8].map((first) =>
          [0, 1, 2, 3].map((offset) => capitalize(monthShort(first + offset, season.year)))
        )}
      />
      <Part kind="lead">
        <Eyebrow index={0}>{m.season_story_month_eyebrow()}</Eyebrow>
        {/* The month and its count wait for the chart, so the screen asks before it answers. */}
        <p
          style={{ ...step(1), "--late": MONTH_LATE }}
          data-enter="none"
          className="season-share-headline text-[clamp(3rem,17cqw,7rem)]"
        >
          <Letters text={capitalize(monthName(slide.best, season.year))} />
        </p>
        <p
          style={{ ...step(2), "--late": MONTH_LATE }}
          className="text-xl font-semibold text-(--ink-soft)"
        >
          {m.season_story_month_count({
            count: number(slide.monthly[slide.best] ?? 0),
            month: capitalize(monthName(slide.best, season.year))
          })}
        </p>
      </Part>
      <Part kind="visual">
        <ol aria-hidden className="flex min-h-0 flex-1 items-end gap-1.5">
          {slide.monthly.map((count, month) => (
            <li key={month} className="flex h-full min-w-0 flex-1 flex-col gap-1.5">
              <span className="flex flex-1 flex-col justify-end">
                <span
                  style={{ ...step(month * 2), height: `${(count / max) * 100}%` }}
                  className={cn(
                    "season-story-bar block min-h-0.5 rounded-t-[4px]",
                    // Solid, so the drifting months behind never show through a bar.
                    month === slide.best ? "bg-(--mark)" : "bg-(--track-solid)"
                  )}
                />
              </span>
              <span
                className={cn(
                  "truncate text-center font-mono text-[10px]",
                  month === slide.best ? "font-bold" : "text-(--ink-soft)"
                )}
              >
                {monthShort(month, season.year)}
              </span>
            </li>
          ))}
        </ol>
      </Part>
    </Screen>
  )
}

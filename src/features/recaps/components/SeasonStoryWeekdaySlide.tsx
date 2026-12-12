import { cn } from "cn"

import { number } from "@/helpers/player-text"
import type { SeasonStorySlide as Slide } from "@/helpers/season/season-story"
import { capitalize, weekdayName } from "@/helpers/season/season-summary-text"

import { SeasonStoryEyebrow as Eyebrow } from "@/features/recaps/components/SeasonStoryEyebrow"
import { SeasonStoryPart as Part } from "@/features/recaps/components/SeasonStoryPart"
import { SeasonStoryScreen as Screen } from "@/features/recaps/components/SeasonStoryScreen"
import { SeasonStoryWeekSplit as WeekSplit } from "@/features/recaps/components/SeasonStoryWeekSplit"
import { step } from "@/features/recaps/helpers/season-story-step"
import * as m from "@/paraglide/messages.js"

/** Halfway through the bars filling (they end near 1500ms), so the answer follows them closely. */
const WEEKDAY_LATE = "750ms"

type SeasonStoryWeekdaySlideProps = {
  slide: Extract<Slide, { kind: "weekday" }>
  wide: boolean
}

export function SeasonStoryWeekdaySlide({ slide, wide }: SeasonStoryWeekdaySlideProps) {
  const max = Math.max(1, ...slide.weekdays)
  return (
    <Screen wide={wide}>
      <Part kind="lead">
        <Eyebrow index={0}>{m.season_story_weekday_eyebrow()}</Eyebrow>
        {/* The day and its count wait for the bars, so the screen asks before it answers. */}
        <p
          style={{ ...step(1), "--late": WEEKDAY_LATE }}
          data-enter="left"
          className="season-share-headline text-[clamp(3.5rem,19cqw,7rem)] break-words"
        >
          {capitalize(weekdayName(slide.best, "long"))}
        </p>
        <p
          style={{ ...step(2), "--late": WEEKDAY_LATE }}
          className="text-xl font-semibold text-(--ink-soft)"
        >
          {m.season_story_weekday_count({
            count: number(slide.weekdays[slide.best] ?? 0),
            day: capitalize(weekdayName(slide.best, "long"))
          })}
        </p>
        {/* Weekdays against the weekend, once the bars have shown the week day by day. */}
        <WeekSplit weekend={slide.weekend} />
      </Part>
      {/* Portrait: no tail, so the bars may use the foot band too and keep their gaps on a short phone. */}
      <Part kind="visual" deep={!wide}>
        {/* Bars lie down here, so the week reads apart from the month's columns; they fill the visual band. */}
        <ol
          aria-hidden
          data-enter="none"
          // Portrait: a little below the split card, so it has room without pushing the bars to the foot.
          className={cn(
            "flex flex-col",
            wide
              ? "gap-2.5"
              : "min-h-0 flex-1 gap-[clamp(0.25rem,1.2cqh,0.5rem)] pt-[clamp(0.75rem,4cqh,2rem)]"
          )}
        >
          {slide.weekdays.map((count, day) => (
            <li
              key={day}
              style={step(day + 1)}
              data-enter="right"
              className={cn(
                "grid grid-cols-[2.75rem_1fr] items-center gap-3",
                !wide && "max-h-7 min-h-3.5 flex-1"
              )}
            >
              <span
                className={cn(
                  "font-mono text-sm leading-none",
                  day === slide.best ? "font-bold" : "text-(--ink-soft)"
                )}
              >
                {weekdayName(day, "short")}
              </span>
              <span
                className={cn(
                  "overflow-hidden rounded-md bg-(--track)/40",
                  wide ? "h-[min(1.75rem,6cqh)]" : "self-stretch"
                )}
              >
                <span
                  style={{ ...step(day * 2), width: `${(count / max) * 100}%` }}
                  className={cn(
                    "season-story-fill-x block h-full rounded-md",
                    day === slide.best ? "bg-(--mark)" : "bg-(--track)"
                  )}
                />
              </span>
            </li>
          ))}
        </ol>
      </Part>
    </Screen>
  )
}

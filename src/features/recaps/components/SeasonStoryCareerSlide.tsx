import { cn } from "cn"

import type { SeasonReport } from "@/types/season.types"

import { number } from "@/helpers/player-text"
import { careerYearLabel } from "@/helpers/season/season"
import type { SeasonStorySlide as Slide } from "@/helpers/season/season-story"

import { SeasonHeadline } from "@/features/recaps/components/SeasonHeadline"
import { SeasonStoryEyebrow as Eyebrow } from "@/features/recaps/components/SeasonStoryEyebrow"
import { SeasonStoryFacts as Facts } from "@/features/recaps/components/SeasonStoryFacts"
import { SeasonStoryPart as Part } from "@/features/recaps/components/SeasonStoryPart"
import { SeasonStoryScreen as Screen } from "@/features/recaps/components/SeasonStoryScreen"
import { SeasonStoryTiltCard as TiltCard } from "@/features/recaps/components/SeasonStoryTiltCard"
import { step } from "@/features/recaps/helpers/season-story-step"
import { careerTitle } from "@/features/recaps/helpers/season-story-text"
import * as m from "@/paraglide/messages.js"

type SeasonStoryCareerSlideProps = {
  slide: Extract<Slide, { kind: "career" }>
  report: SeasonReport
  own: boolean
  wide: boolean
}

export function SeasonStoryCareerSlide({ slide, report, own, wide }: SeasonStoryCareerSlideProps) {
  const { season } = report
  const max = Math.max(1, ...slide.years.map((entry) => entry.total))
  const first = slide.years[0]
  const last = slide.years.at(-1)
  const title = careerTitle(slide, own)
  return (
    <Screen wide={wide}>
      <Part kind="lead">
        <Eyebrow index={0}>{m.season_story_career_eyebrow()}</Eyebrow>
        <div style={step(1)} data-enter="reveal">
          <SeasonHeadline as="p" text={title} className="text-[clamp(2.5rem,13cqw,4.5rem)]" />
        </div>
        {/* Every year added up, once the bars have grown: the size of the whole career beside this year. */}
        <TiltCard label={m.season_story_career_total_label()} tilt="right" idle="breathe">
          <span className="season-share-headline text-[clamp(1.75rem,9cqw,2.5rem)] text-(--screen,var(--tier))">
            {number(slide.total)}
          </span>
          <span className="font-mono text-[11px] font-semibold text-white/60">
            {m.season_story_career_total_unit({ nth: slide.nth })}
          </span>
        </TiltCard>
      </Part>
      <Part kind="visual">
        <ol
          aria-label={m.season_story_career_caption({
            from: first?.year ?? season.year,
            to: last?.year ?? season.year
          })}
          className={cn(
            "flex items-end gap-1.5",
            wide ? "mt-auto h-[42cqh] shrink-0" : "min-h-0 flex-1"
          )}
        >
          {slide.years.map((entry, index) => {
            const current = entry.year === season.year
            return (
              <li key={entry.year} className="flex h-full min-w-0 flex-1 flex-col gap-1.5">
                <span className="flex flex-1 flex-col justify-end">
                  <span
                    style={{ ...step(index * 3), height: `${(entry.total / max) * 100}%` }}
                    className={cn(
                      "season-story-bar block min-h-0.5 rounded-t-[4px]",
                      current ? "bg-(--mark)" : "bg-(--track)"
                    )}
                  />
                </span>
                <span
                  aria-hidden
                  className={cn(
                    "text-center font-mono text-xs tabular-nums",
                    current ? "font-bold" : "text-(--ink-soft)"
                  )}
                >
                  {careerYearLabel(entry.year, last?.year ?? season.year)}
                </span>
                <span className="sr-only">
                  {entry.year}: {number(entry.total)}
                </span>
              </li>
            )
          })}
        </ol>
      </Part>
      <Part kind="tail">
        <Facts index={3}>
          <li>
            {m.season_story_career_caption({
              from: first?.year ?? season.year,
              to: last?.year ?? season.year
            })}
          </li>
        </Facts>
      </Part>
    </Screen>
  )
}

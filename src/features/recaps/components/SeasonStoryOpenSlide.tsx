import { Play } from "lucide-react"

import type { SeasonReport } from "@/types/season.types"

import { avatarSrc } from "@/helpers/avatar-src"

import { SeasonHeadline } from "@/features/recaps/components/SeasonHeadline"
import { SeasonStoryEyebrow as Eyebrow } from "@/features/recaps/components/SeasonStoryEyebrow"
import { SeasonStoryPart as Part } from "@/features/recaps/components/SeasonStoryPart"
import { SeasonStoryScreen as Screen } from "@/features/recaps/components/SeasonStoryScreen"
import { step } from "@/features/recaps/helpers/season-story-step"
import * as m from "@/paraglide/messages.js"

type SeasonStoryOpenSlideProps = {
  report: SeasonReport
  own: boolean
  still: boolean
  wide: boolean
  /** Set while the story waits here: a button starts it in place of the tap hint. */
  onStart?: () => void
}

export function SeasonStoryOpenSlide({
  report,
  own,
  still,
  wide,
  onStart
}: SeasonStoryOpenSlideProps) {
  const { card, season } = report
  const words = (
    <Part kind="lead" alone>
      <Eyebrow index={0}>{m.season_story_open_eyebrow({ year: season.year })}</Eyebrow>
      <div style={step(1)}>
        <SeasonHeadline
          as="p"
          text={
            own
              ? m.season_story_open_title_own({ year: season.year })
              : m.season_story_open_title_other({ name: card.name, year: season.year })
          }
          className="text-[clamp(2.75rem,15cqw,5rem)]"
        />
      </div>
      <p style={step(2)} className="max-w-[28ch] text-lg text-pretty text-(--ink-soft)">
        {own ? m.season_story_open_text_own() : m.season_story_open_text_other()}
      </p>
      <div style={step(3)} data-enter="below" className="mt-auto flex items-center gap-3">
        {/* A border on a wrapper, not a ring: Safari's image export draws box-shadow rings shifted and clipped. */}
        <span className="-m-0.5 shrink-0 rounded-full border-2 border-(--tier)">
          <img
            src={avatarSrc(card.avatarUrl, 112)}
            alt=""
            width={56}
            height={56}
            className="block size-14 rounded-full bg-white/10"
          />
        </span>
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-lg font-bold">{card.name}</span>
          <span className="truncate font-mono text-sm text-(--ink-soft)">
            @{card.login} · {card.position}
          </span>
        </div>
      </div>
      {/* Phones only: a mouse has the arrows beside the frame. */}
      {still ? null : onStart ? (
        <button
          type="button"
          onClick={onStart}
          style={step(4)}
          data-enter="below"
          className="inline-flex items-center gap-2 self-start rounded-full bg-white px-6 py-3 text-base font-semibold text-black transition-transform outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black active:scale-[0.97]"
        >
          <Play aria-hidden className="size-4 fill-current" />
          {m.season_story_start_watching()}
        </button>
      ) : (
        <p style={step(4)} className="season-story-hint font-mono text-sm text-(--ink-soft)">
          {m.season_story_hint()}
        </p>
      )}
    </Part>
  )
  return (
    <Screen wide={wide}>
      <Outline year={season.year} />
      {wide ? (
        // The words in the same centred column as every other screen; the year stays across the whole screen.
        <div className="season-story-column absolute inset-x-0 top-0">
          <Screen wide={false}>{words}</Screen>
        </div>
      ) : (
        words
      )}
    </Screen>
  )
}

/** The season's year as a large outline behind the screen, as on the share images. */
function Outline({ year }: { year: number }) {
  return (
    // Its own clipped layer, so the turned year never makes the screen taller than the frame.
    <span
      aria-hidden
      className="season-story-outline-layer pointer-events-none absolute inset-0 overflow-hidden"
    >
      <span className="season-story-outline">{year}</span>
    </span>
  )
}

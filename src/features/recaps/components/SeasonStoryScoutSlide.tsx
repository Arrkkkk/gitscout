import { ArrowUpRight, Check } from "lucide-react"
import { cn } from "cn"

import type { Rarity, StatKey } from "@/types/player.types"
import type { SeasonReport } from "@/types/season.types"

import { growthText, statShort, strengthText } from "@/helpers/player-text"
import type { SeasonStorySlide as Slide } from "@/helpers/season/season-story"

import { SeasonHeadline } from "@/features/recaps/components/SeasonHeadline"
import { SeasonStoryEyebrow as Eyebrow } from "@/features/recaps/components/SeasonStoryEyebrow"
import { SeasonStoryPart as Part } from "@/features/recaps/components/SeasonStoryPart"
import { SeasonStoryScreen as Screen } from "@/features/recaps/components/SeasonStoryScreen"
import { step } from "@/features/recaps/helpers/season-story-step"
import * as m from "@/paraglide/messages.js"

type SeasonStoryScoutSlideProps = {
  slide: Extract<Slide, { kind: "scout" }>
  report: SeasonReport
  own: boolean
  wide: boolean
}

/** Each note comes in this many entrance steps after the one before it (100ms a step). */
const ITEM_STEPS = 2

/**
 * A note's sentence split at its first ":" or ";" (every scout note message has one): the lead in bold,
 * the rest as the line under it. A sentence without one stays whole.
 */
function splitNote(text: string): { lead: string; detail: string | null } {
  const at = text.search(/[:;]/)
  if (at < 0) return { lead: text, detail: null }
  return { lead: text.slice(0, at).trim(), detail: text.slice(at + 1).trim() }
}

/**
 * Gitscout's scout note on the year, longer than the profile's: all six of the card's stats, what went well
 * first, each with the figure behind it, then what to work on. The notes come in one by one.
 */
export function SeasonStoryScoutSlide({ slide, report, own, wide }: SeasonStoryScoutSlideProps) {
  const { stats } = report.player
  const { rarity } = report.card
  const firstGrowth = 2 + slide.strengths.length * ITEM_STEPS
  return (
    <Screen wide={false} free={wide} className={wide ? "mx-auto w-[min(100%,40rem)]" : undefined}>
      {/* One column, the notes right under the headline, so all six fit a phone's frame. */}
      <Part kind="lead" alone>
        <Eyebrow index={0}>{m.season_story_scout_eyebrow()}</Eyebrow>
        {slide.strengths.length > 0 ? (
          <div style={step(1)} data-enter="reveal">
            <SeasonHeadline
              as="p"
              text={
                own ? m.season_story_scout_strengths_own() : m.season_story_scout_strengths_other()
              }
              className="text-[clamp(2rem,10cqw,3.25rem)]"
            />
          </div>
        ) : null}
        <div data-enter="none" className={cn("flex flex-col gap-3.5", wide && "my-auto")}>
          {slide.strengths.length > 0 ? (
            <ul data-enter="none" className="flex flex-col gap-1.5">
              {slide.strengths.map((key, index) => (
                <Note
                  key={key}
                  stat={key}
                  value={stats[key].value}
                  rarity={rarity}
                  text={strengthText(stats[key].summary)}
                  order={2 + index * ITEM_STEPS}
                  good
                />
              ))}
            </ul>
          ) : null}
          {slide.growth.length > 0 ? (
            <div data-enter="none" className="mt-3 flex flex-col gap-1.5">
              <p
                style={step(firstGrowth)}
                data-enter="left"
                className="font-mono text-xs font-semibold tracking-widest text-(--ink-soft) uppercase"
              >
                {own ? m.season_story_scout_growth_own() : m.season_story_scout_growth_other()}
              </p>
              <ul data-enter="none" className="flex flex-col gap-1.5">
                {slide.growth.map((key, index) => (
                  <Note
                    key={key}
                    stat={key}
                    value={stats[key].value}
                    rarity={rarity}
                    text={growthText(stats[key].summary)}
                    order={firstGrowth + 1 + index * ITEM_STEPS}
                    good={false}
                  />
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </Part>
    </Screen>
  )
}

/**
 * One note on a solid panel, so the dots behind never show through the words: the stat as a mini player
 * card (the card's own metal for a strength, a plain dark one for advice), the lead in bold over its detail,
 * and the mark (done or to do).
 */
function Note({
  stat,
  value,
  rarity,
  text,
  order,
  good
}: {
  stat: StatKey
  value: number
  rarity: Rarity
  text: string
  order: number
  good: boolean
}) {
  const Icon = good ? Check : ArrowUpRight
  const { lead, detail } = splitNote(text)
  return (
    <li
      style={step(order)}
      data-enter="left"
      className="season-story-note flex items-center gap-3 rounded-2xl py-1.5 pr-3.5 pl-1.5"
    >
      <MiniCard stat={stat} value={value} rarity={good ? rarity : null} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 leading-snug">
        <span className={cn("text-sm font-bold text-pretty", !good && "text-(--ink-soft)")}>
          {lead}
        </span>
        {detail ? <span className="text-xs text-pretty text-white/60">{detail}</span> : null}
      </span>
      <Icon
        aria-hidden
        className={cn("size-5 shrink-0", good ? "text-(--accent)" : "text-white/45")}
      />
    </li>
  )
}

/** A stat as a tiny player card: the card's metal frame and face with the stat and its score, as on the card. */
function MiniCard({
  stat,
  value,
  rarity
}: {
  stat: StatKey
  value: number
  rarity: Rarity | null
}) {
  if (!rarity) {
    return (
      <span className="flex h-12 w-11 shrink-0 flex-col items-center justify-center gap-0.5 rounded-[10px] bg-white/[0.06] font-mono leading-none text-white/55 ring-1 ring-white/15">
        <span className="text-[9px] font-semibold tracking-widest">{statShort(stat)}</span>
        <span className="text-base font-bold tabular-nums">{value}</span>
      </span>
    )
  }
  return (
    <span
      data-rarity={rarity}
      className="scout-card relative flex h-12 w-11 shrink-0 overflow-hidden rounded-[10px] p-[3px]"
    >
      <span
        aria-hidden
        className="scout-card-foil pointer-events-none absolute inset-0 rounded-[10px]"
      />
      <span className="scout-card-inner relative flex flex-1 flex-col items-center justify-center gap-0.5 overflow-hidden rounded-[7px] font-mono leading-none">
        <span
          aria-hidden
          className="scout-card-texture pointer-events-none absolute inset-0 rounded-[7px]"
        />
        <span className="scout-card-muted relative text-[9px] font-semibold tracking-widest">
          {statShort(stat)}
        </span>
        <span className="scout-card-accent relative text-base font-bold tabular-nums">{value}</span>
      </span>
    </span>
  )
}

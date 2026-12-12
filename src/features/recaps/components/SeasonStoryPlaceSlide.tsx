import type { ReactNode } from "react"

import { cn } from "cn"

import type { SeasonReport } from "@/types/season.types"
import { COUNTRY_FLAG_URLS } from "@/constants/country-flag.constants"
import type { CountryCode } from "@/constants/player-country.constants"

import { countryName } from "@/helpers/player-country"
import { number, percent } from "@/helpers/player-text"
import { standingTop } from "@/helpers/season/season"
import type { SeasonStorySlide as Slide } from "@/helpers/season/season-story"

import { FlagImage } from "@/components/shared/FlagImage"
import { LanguageIcon } from "@/components/shared/icons/LanguageIcon"
import { SeasonStoryBigNumber as BigNumber } from "@/features/recaps/components/SeasonStoryBigNumber"
import { SeasonStoryCount as Count } from "@/features/recaps/components/SeasonStoryCount"
import { SeasonStoryEyebrow as Eyebrow } from "@/features/recaps/components/SeasonStoryEyebrow"
import { SeasonStoryPart as Part } from "@/features/recaps/components/SeasonStoryPart"
import { SeasonStoryScreen as Screen } from "@/features/recaps/components/SeasonStoryScreen"
import { SeasonStoryTiltCard as TiltCard } from "@/features/recaps/components/SeasonStoryTiltCard"
import type { SeasonStoryIdle } from "@/features/recaps/components/SeasonStoryTiltCard"
import { poolLabel } from "@/features/recaps/helpers/season-share-text"
import { step } from "@/features/recaps/helpers/season-story-step"
import { fieldPlaceText, languageLeadText } from "@/features/recaps/helpers/season-story-text"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

type SeasonStoryPlaceSlideProps = {
  slide: Extract<Slide, { kind: "place" }>
  report: SeasonReport
  still: boolean
  wide: boolean
}

export function SeasonStoryPlaceSlide({ slide, report, still, wide }: SeasonStoryPlaceSlideProps) {
  const plain = (value: number) => number(value)
  const { language } = slide
  // The better place leads in the big number: the main language's when it is higher than the field's
  // (#4 among JavaScript developers over #53 among Frontend ones), the field's otherwise.
  const languageLeads = language !== null && language.rank < slide.rank
  const rank = languageLeads ? language.rank : slide.rank
  const figure = (
    <BigNumber index={1} text={`#${plain(rank)}`} enter="slam">
      <Count still={still} value={rank} format={(value) => `#${plain(value)}`} />
    </BigNumber>
  )
  const field = (
    <p style={step(2)} className="max-w-[24ch] text-xl font-semibold text-balance">
      {languageLeads ? (
        <LanguageLead language={language} />
      ) : (
        <Marked
          text={fieldPlaceText({ ...slide, position: MARK })}
          mark={<RoleBadge position={slide.position} large />}
        />
      )}
    </p>
  )
  // The cards under the flag, one per row, alternating sides and arriving one after another. Each takes its
  // row's lean and timing, so a screen without one of them keeps the rhythm.
  type CardSlot = { tilt: "left" | "right"; delay: number; className: string }
  const slot = (index: number): CardSlot => ({
    tilt: index % 2 === 0 ? "right" : "left",
    delay: 1800 + index * 500,
    className: "w-full"
  })
  const pieces: ((at: CardSlot) => ReactNode)[] = []
  // The other place: the field's when the language leads, else the language's.
  if (languageLeads) {
    pieces.push((at) => (
      <OtherPlace
        {...at}
        rank={slide.rank}
        total={slide.total}
        country={slide.country}
        name={<RoleBadge position={slide.position} />}
        idle="wobble"
      />
    ))
  } else if (language) {
    pieces.push((at) => (
      <OtherPlace
        {...at}
        rank={language.rank}
        total={language.total}
        country={language.country}
        name={
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-white">
            <LanguageIcon name={language.name} className="size-4" />
            {language.name}
          </span>
        }
        idle="wobble"
      />
    ))
  }
  // The field place among everyone, only when it is worth showing: a card strong in its country that is
  // also near the top worldwide. Far down the world list, the country place tells the story better.
  const { world } = slide
  if (world && world.rank <= WORLD_PLACE_MAX) {
    pieces.push((at) => (
      <OtherPlace
        {...at}
        rank={world.rank}
        total={world.total}
        country={null}
        name={<RoleBadge position={slide.position} />}
        idle="drift"
      />
    ))
  }
  // Active days against comparable developers: a percentile that isn't about the rating.
  const top = standingTop(report.standing)
  if (top !== null) {
    pieces.push((at) => (
      <TiltCard
        label={m.season_story_place_activity_label()}
        tilt={at.tilt}
        align={at.tilt === "right" ? "end" : "start"}
        delay={at.delay}
        idle="pulse"
        className={at.className}
      >
        <span className="season-share-headline text-[clamp(1.75rem,9cqw,2.5rem)] text-(--screen,var(--tier))">
          {m.season_story_place_top({ pct: percent(top) })}
        </span>
        <span className="font-mono text-[11px] font-semibold text-white/60">
          {poolLabel(report.standing, getLocale())}
        </span>
        <TopBar top={top} />
      </TiltCard>
    ))
  }
  const cards = pieces.map((piece, index) => (
    <div
      key={index}
      data-enter="none"
      className={cn(
        "flex",
        index % 2 === 0 ? "self-end" : "self-start",
        // Beside the flag the first card shrinks to the room the flag leaves.
        "w-[min(100%,15.5rem)] min-w-0 shrink"
      )}
    >
      {piece(slot(index))}
    </div>
  ))
  // On a landscape screen the first card stands at the foot, under the sentence.
  const second =
    pieces[0]?.({ tilt: "right", delay: 1800, className: "w-[min(100%,15.5rem)]" }) ?? null
  // The flag fades in once the place has landed.
  const flag = slide.country ? (
    <span style={step(4)} data-enter="fade" className="self-start">
      {/* Eager: screens are captured while off screen, where a lazy flag may never load. */}
      <FlagImage
        src={COUNTRY_FLAG_URLS[slide.country]}
        loading="eager"
        className={cn(
          "inline-block size-auto max-w-none shrink-0 rounded-md shadow-[0_0_0_2px_rgb(255_255_255/0.85),0_10px_24px_rgb(0_0_0/0.3)]",
          wide ? "h-[min(4.5rem,18cqw)]" : "h-[min(5rem,22cqw)]"
        )}
      />
    </span>
  ) : null
  // Portrait: the place and its sentence in the words band like every screen's fact, the flag below.
  return (
    <Screen wide={wide}>
      <Part kind="lead">
        <Eyebrow index={0}>
          {report.final ? m.season_story_place_eyebrow_final() : m.season_story_place_eyebrow()}
        </Eyebrow>
        {wide ? null : figure}
        {wide ? null : field}
      </Part>
      {/* Portrait: the flag under the words, then the cards one under another, alternating sides, each in
          its own row with room around it so none covers the flag, the words or another card. */}
      <Part kind="visual" deep={!wide}>
        {wide ? (
          <div style={step(1)} data-enter="none" className="mt-auto flex flex-col gap-6">
            {flag}
            {figure}
          </div>
        ) : (
          <div data-enter="none" className="flex min-h-0 flex-1 flex-col gap-6 pb-6">
            {/* The first card stands beside the flag, a gap apart, when the cards wouldn't fit one per row:
                three of them, or two on a short screen. */}
            <div
              data-enter="none"
              data-row={cards.length >= 3 || undefined}
              className="season-story-place-row"
            >
              {flag}
              {cards[0]}
            </div>
            {cards.slice(1)}
          </div>
        )}
      </Part>
      {wide ? (
        <Part kind="tail">
          {field}
          {second}
        </Part>
      ) : null}
    </Screen>
  )
}

/** Stands in for a name in a sentence, to be swapped for a logo or a badge. */
const MARK = "\u0001"

/** The field as the site's role badge, in that role's own colour; a step larger in the leading sentence. */
function RoleBadge({ position, large }: { position: string; large?: boolean }) {
  return (
    <span
      lang="en"
      data-role={position}
      className={cn(
        "season-story-role inline-flex items-center rounded-full align-middle font-semibold whitespace-nowrap",
        large ? "h-8 px-3 text-lg" : "h-6 px-2.5 text-sm"
      )}
    >
      {position}
    </span>
  )
}

/** A sentence with its marked name swapped for `mark`. */
function Marked({ text, mark }: { text: string; mark: ReactNode }) {
  const [before = "", after = ""] = text.split(MARK)
  return (
    <>
      {before}
      {mark}
      {after}
    </>
  )
}

/** The leading language place's sentence, with the language's logo beside its name. */
function LanguageLead({
  language
}: {
  language: { name: string; total: number; country: CountryCode | null }
}) {
  return (
    <Marked
      text={languageLeadText({ ...language, name: MARK })}
      mark={
        <span className="whitespace-nowrap">
          {/* Set like an emoji: centred on the letters rather than sitting on the baseline. */}
          <LanguageIcon
            name={language.name}
            loading="eager"
            className="mr-1.5 inline-block size-[0.9em] align-[-0.1em]"
          />
          {language.name}
        </span>
      }
    />
  )
}

/** A worldwide place shows only this near the top; further down, the country place tells the story. */
const WORLD_PLACE_MAX = 150

/** A place as a share from the top, at least 1%, so "#3 of 480" reads as "Top 1%". */
const topShare = (rank: number, total: number) =>
  Math.max(1, Math.ceil((rank / Math.max(1, total)) * 100))

/**
 * The screen's second place as a tilted card: where it is counted, the place over the field's size, and a
 * bar for how near the top it is.
 */
function OtherPlace({
  rank,
  total,
  country,
  name,
  tilt = "right",
  delay,
  idle,
  className
}: {
  rank: number
  total: number
  country: CountryCode | null
  name: ReactNode
  tilt?: "left" | "right"
  delay?: number
  idle?: SeasonStoryIdle
  className?: string
}) {
  const top = topShare(rank, total)
  return (
    <TiltCard
      label={country ? countryName(country) : m.season_story_place_card_world()}
      tilt={tilt}
      align={tilt === "right" ? "end" : "start"}
      delay={delay}
      idle={idle}
      className={cn("min-w-0 flex-1", className)}
    >
      <span className="flex items-center justify-between gap-3">
        {name}
        <span className="font-mono text-[11px] font-semibold text-white/60">
          {m.season_story_place_top({ pct: percent(top) })}
        </span>
      </span>
      <span className="flex items-baseline gap-1.5">
        <span className="season-share-headline text-[clamp(1.75rem,9cqw,2.5rem)] text-(--screen,var(--tier))">
          #{number(rank)}
        </span>
        <span className="font-mono text-xs font-semibold text-white/60">/ {number(total)}</span>
      </span>
      <TopBar top={top} />
    </TiltCard>
  )
}

/** How near the top a place is, as a bar: full for the top 1%, empty for the last. */
function TopBar({ top }: { top: number }) {
  return (
    <span aria-hidden className="flex h-2 w-full overflow-hidden rounded-full bg-white/15">
      <span
        style={{ width: `${101 - top}%` }}
        className="season-story-split-bar block h-full rounded-full bg-(--screen,var(--tier))"
      />
    </span>
  )
}

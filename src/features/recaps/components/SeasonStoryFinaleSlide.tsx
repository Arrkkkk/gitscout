import { Fragment, useLayoutEffect, useRef, useState } from "react"
import type { ReactNode } from "react"

import type { CardOccasion } from "@/types/card-preview.types"
import type { SeasonReport } from "@/types/season.types"
import { PLAYER_CARD_SIZE } from "@/constants/card-size.constants"
import { COUNTRY_FLAG_URLS } from "@/constants/country-flag.constants"

import { rarityLabel } from "@/helpers/player-text"
import type { SeasonStorySlide as Slide, SummaryFact } from "@/helpers/season/season-story"
import { recapTitleLines, summaryLabel, summaryValue } from "@/helpers/season/season-summary-text"
import { sparklinePaths } from "@/helpers/sparkline"

import { FlagImage } from "@/components/shared/FlagImage"
import { LanguageIcon } from "@/components/shared/icons/LanguageIcon"
import { PlayerCard } from "@/components/shared/player/PlayerCard"
import { RecapBentoStill } from "@/features/recaps/components/RecapBentoStill"
import { SeasonStoryPart as Part } from "@/features/recaps/components/SeasonStoryPart"
import { SeasonStoryPicker } from "@/features/recaps/components/SeasonStoryPicker"
import { SeasonStoryScreen as Screen } from "@/features/recaps/components/SeasonStoryScreen"
import { step } from "@/features/recaps/helpers/season-story-step"
import type { SeasonStoryActions } from "@/features/recaps/types/season-story.types"
import * as m from "@/paraglide/messages.js"

type SeasonStoryFinaleSlideProps = {
  slide: Extract<Slide, { kind: "finale" }>
  report: SeasonReport
  own: boolean
  wide: boolean
  cardScale: number
  occasion: CardOccasion | null
  actions: SeasonStoryActions | undefined
}

export function SeasonStoryFinaleSlide({
  slide,
  report,
  own,
  wide,
  cardScale,
  occasion,
  actions
}: SeasonStoryFinaleSlideProps) {
  const { card, season } = report
  // Upright in the live story, the recap's four pictures to pick from and save, beside the share button.
  if (!wide && actions) return <SeasonStoryPicker report={report} share={actions.share} />
  // A saved upright summary is the recap's bento picture, scaled to the room it has.
  if (!wide) {
    return (
      <div className="flex h-full flex-col">
        <FittedBento report={report} slide={slide} />
        {/* The share button sits in the middle of the room under the bento, not on the frame's edge. */}
        {actions ? (
          <div className="flex shrink-0 basis-[18%] items-center justify-center">
            <div
              style={step(1)}
              className="season-story-action season-story-bento-share grid w-full max-w-56 gap-2"
            >
              {actions.share}
            </div>
          </div>
        ) : null}
      </div>
    )
  }
  // On a landscape frame the card sits on the left with the year's lines beside it, as in the recap's
  // link preview.
  return (
    <Screen wide flipped free>
      <Part kind="lead">
        <div style={step(0)} className="flex flex-col items-start gap-1">
          <p className="font-mono text-sm font-semibold text-(--mark)">
            {rarityLabel(card.rarity)} · {card.ovr}
          </p>
          {own ? (
            <p className="season-share-headline line-clamp-2 text-[clamp(1.75rem,9cqw,2.75rem)] text-balance">
              {m.season_heading_own({ year: season.year })}
            </p>
          ) : (
            // Beside the card the title follows the link preview: one line where it fits, the separator
            // never opening a line.
            <p className="season-share-headline flex max-w-full flex-col text-[clamp(1.75rem,9cqw,2.75rem)]">
              {recapTitleLines(card.name, season.year).map((line) => (
                <span key={line} className="truncate">
                  {line}
                </span>
              ))}
            </p>
          )}
        </div>
      </Part>
      <Part kind="visual" className="items-center">
        <ScaledCard
          index={1}
          scale={cardScale}
          // The year's summary shows the card by its rarity: a Hall of Fame face could stop being true later.
          card={<PlayerCard player={card} occasion={occasion ?? undefined} plain />}
        />
      </Part>
      <Part kind="tail">
        {slide.facts.length > 0 ? (
          <dl
            style={step(2)}
            // Aligned with the title, as in the link preview.
            className="grid w-full max-w-[34rem] grid-cols-2 gap-x-8 gap-y-5 text-start"
          >
            {slide.facts.map((fact) => (
              <Fragment key={fact.kind}>
                <div className="flex min-w-0 flex-col items-start gap-0.5">
                  <dt className="truncate font-mono text-xs text-(--ink-soft)">
                    {summaryLabel(fact)}
                  </dt>
                  <dd className="season-share-headline flex min-w-0 items-center gap-2 text-[clamp(1.125rem,5.5cqw,1.5rem)]">
                    {fact.kind === "repos" ? (
                      // Most worked on first; the order is the ranking, so no share is shown.
                      <ol className="flex min-w-0 flex-col font-mono text-[0.6em] leading-snug font-semibold">
                        {fact.names.map((name) => (
                          <li key={name} className="truncate">
                            {name}
                          </li>
                        ))}
                      </ol>
                    ) : fact.kind === "languages" ? (
                      // Logos only, the names would not fit; each says its name to screen readers and on hover.
                      // A language without a logo shows its initial.
                      <span className="flex items-center gap-2">
                        {fact.names.map((name) => (
                          <span key={name} role="img" aria-label={name} title={name}>
                            <LanguageIcon
                              name={name}
                              loading="eager"
                              className="size-[1.1em] text-[0.7em]"
                            />
                          </span>
                        ))}
                      </span>
                    ) : (
                      <span className="truncate">{summaryValue(fact, season.year)}</span>
                    )}
                    <SummaryFlag fact={fact} />
                  </dd>
                </div>
                {fact.kind === "contributions" ? (
                  // The year's shape beside its count, filling the second column. Exactly as tall as the
                  // count, so this row keeps the same gap as the others.
                  <div className="relative self-stretch">
                    <SummarySparkline weeks={fact.weeks} />
                  </div>
                ) : null}
              </Fragment>
            ))}
          </dl>
        ) : null}
        {actions ? (
          // Beside the card it keeps to its label, under the text.
          <div style={step(3)} className="season-story-action mt-auto grid w-56 gap-2">
            {actions.share}
          </div>
        ) : null}
      </Part>
    </Screen>
  )
}

const BENTO_FILL = 0.93

/** The bento's photo row and cells, scaled as a whole to fill the room the box gives it. */
function FittedBento({
  report,
  slide
}: {
  report: SeasonReport
  slide: Extract<Slide, { kind: "finale" }>
}) {
  const boxRef = useRef<HTMLDivElement>(null)
  const bentoRef = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState<{ scale: number; width: number; height: number } | null>(null)

  useLayoutEffect(() => {
    const box = boxRef.current
    const bento = bentoRef.current
    if (!box || !bento) return
    const measure = () => {
      // The bento's own size, before the scale; its height follows its languages and repos.
      const width = bento.offsetWidth
      const height = bento.offsetHeight
      if (!width || !height) return
      // A little short of the full room, so the bento keeps some air around it.
      const scale = BENTO_FILL * Math.min(box.clientWidth / width, box.clientHeight / height)
      setFit({ scale, width, height })
    }
    measure()
    const resize = new ResizeObserver(measure)
    resize.observe(box)
    resize.observe(bento)
    return () => resize.disconnect()
  }, [])

  return (
    <div
      ref={boxRef}
      style={step(0)}
      className="relative flex min-h-0 flex-1 items-center justify-center"
    >
      <div
        style={{
          width: fit ? fit.width * fit.scale : 0,
          height: fit ? fit.height * fit.scale : 0,
          opacity: fit ? 1 : 0
        }}
        className="relative"
      >
        <div
          ref={bentoRef}
          style={{ transform: `scale(${fit?.scale ?? 1})` }}
          className="season-story-bento-live absolute top-0 left-0 origin-top-left"
        >
          <RecapBentoStill report={report} slides={[slide]} bare />
        </div>
      </div>
    </div>
  )
}

const SPARK_WIDTH = 160
const SPARK_HEIGHT = 56

/** The year's weekly contributions as the leaderboard's trend line, as wide as a summary column. */
function SummarySparkline({ weeks }: { weeks: readonly number[] }) {
  const paths = sparklinePaths(weeks, { width: SPARK_WIDTH, height: SPARK_HEIGHT })
  if (!paths) return null
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${SPARK_WIDTH} ${SPARK_HEIGHT}`}
      preserveAspectRatio="none"
      className="absolute inset-0 size-full"
    >
      <path d={paths.area} className="fill-(--accent)/20" />
      <path
        d={paths.line}
        vectorEffect="non-scaling-stroke"
        className="fill-none stroke-(--accent)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** The country of a field place, as a small flag beside the number. */
function SummaryFlag({ fact }: { fact: SummaryFact }) {
  if (fact.kind !== "place" || !fact.country) return null
  return (
    <FlagImage
      src={COUNTRY_FLAG_URLS[fact.country]}
      loading="eager"
      className="inline-block size-auto h-[0.8em] max-w-none shrink-0 rounded-[3px]"
    />
  )
}

/** The real card, scaled as a whole so it stays exactly the card people download. */
function ScaledCard({ card, scale, index }: { card: ReactNode; scale: number; index: number }) {
  return (
    <div
      style={{
        ...step(index),
        width: PLAYER_CARD_SIZE.width * scale,
        height: PLAYER_CARD_SIZE.height * scale
      }}
      className="season-share-card relative my-auto shrink-0"
    >
      <div
        className="absolute top-0 left-0 origin-top-left"
        style={{ transform: `scale(${scale})` }}
      >
        {card}
      </div>
    </div>
  )
}

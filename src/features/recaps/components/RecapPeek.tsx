import type { CSSProperties, ReactNode } from "react"

import { Flame, TrendingUp, UserRound } from "lucide-react"

import { usePauseOffscreen } from "@/hooks/use-pause-offscreen"

import { LanguageIcon } from "@/components/shared/icons/LanguageIcon"
import { useSeenOnce } from "@/features/recaps/hooks/use-seen-once"
import * as m from "@/paraglide/messages.js"

/** How busy each day of the small contribution grid looks, 0 to 4; 14 weeks of 7 days, read column by column. */
const GRID_LEVELS = [
  0, 1, 0, 2, 1, 0, 0, 1, 2, 1, 3, 2, 1, 0, 2, 3, 2, 1, 0, 1, 0, 0, 1, 2, 3, 4, 2, 1, 1, 2, 3, 2, 1,
  0, 0, 2, 3, 4, 3, 2, 1, 1, 0, 1, 2, 1, 3, 2, 0, 1, 2, 3, 4, 3, 2, 1, 2, 3, 2, 4, 3, 1, 0, 1, 2, 3,
  2, 1, 0, 0, 2, 3, 4, 4, 3, 2, 1, 1, 2, 3, 4, 3, 2, 1, 2, 3, 4, 4, 4, 3, 2, 3, 4, 3, 4, 2, 3, 4
] as const

/** The mentors' faces, drawn in three colours; the middle one is a step ahead and sits a little higher. */
const MENTOR_TONES = [
  "from-sky-300 to-sky-500",
  "from-amber-200 to-amber-400",
  "from-violet-300 to-violet-500"
] as const

/** Days in the streak row; the run lights up from the left. */
const STREAK_DAYS = 10

/**
 * The language bar's three shares, largest first: blue, yellow and red, so no two look alike. Each share is wide
 * enough for its logo and name to sit under its own part of the bar. Ruby's colour is its logo's red, since
 * GitHub's darker one sinks into the dark card.
 */
const LANGUAGE_SHARES = [
  { name: "TypeScript", share: 46, color: "#3178c6" },
  { name: "JavaScript", share: 34, color: "#f1e05a" },
  { name: "Ruby", share: 20, color: "#cc342d" }
] as const

/**
 * What the recap holds, as six small animated cards under the recap page's hero: the contribution grid, the mentors
 * suggested to bronze and silver cards, the longest streak, the languages, the rank and the summary card. The pictures are drawings, not anyone's
 * numbers, so nothing is read from the database. Their animations wait until the row first comes on screen; then
 * one small detail on each card keeps moving, gently and without end, while the row is on screen.
 */
export function RecapPeek() {
  const ref = useSeenOnce<HTMLElement>()
  const listRef = usePauseOffscreen<HTMLUListElement>()
  return (
    <section
      ref={ref}
      aria-labelledby="recap-peek-title"
      className="recap-peek flex flex-col gap-4"
    >
      <h2 id="recap-peek-title" className="text-xl font-semibold text-balance">
        {m.recap_peek_title()}
      </h2>
      <ul ref={listRef} className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <PeekCard title={m.season_summary_contributions()} text={m.recap_peek_contributions()}>
          <ContributionGrid />
        </PeekCard>
        <PeekCard title={m.recap_peek_mentors_title()} text={m.recap_peek_mentors()}>
          <Mentors />
        </PeekCard>
        <PeekCard title={m.season_summary_streak()} text={m.recap_peek_streak()}>
          <StreakRow />
        </PeekCard>
        <PeekCard title={m.season_summary_languages()} text={m.recap_peek_languages()}>
          <LanguageBar />
        </PeekCard>
        <PeekCard title={m.recap_peek_rank_title()} text={m.recap_peek_rank()}>
          <RankLine />
        </PeekCard>
        <PeekCard title={m.recap_peek_card_title()} text={m.recap_peek_card()}>
          <MiniCard />
        </PeekCard>
      </ul>
    </section>
  )
}

function PeekCard({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <li className="flex flex-col gap-3 rounded-2xl bg-card p-4 ring-1 ring-border">
      {/* A drawing only; the title and line below say what it stands for. */}
      <div aria-hidden className="flex h-16 items-end">
        {children}
      </div>
      <div className="flex flex-col gap-1">
        <h3 className="text-sm font-medium">{title}</h3>
        <p className="text-xs text-pretty text-muted-foreground">{text}</p>
      </div>
    </li>
  )
}

/** A stagger index for the CSS animation delay. */
const step = (index: number) => ({ "--i": index }) as CSSProperties

const LEVEL_CLASS = [
  "bg-foreground/8",
  "bg-emerald-400/30",
  "bg-emerald-400/50",
  "bg-emerald-400/75",
  "bg-emerald-400"
] as const

function ContributionGrid() {
  return (
    <div className="relative grid h-full w-full grid-flow-col grid-rows-7 gap-0.5 overflow-hidden">
      {GRID_LEVELS.map((level, index) => (
        <span
          key={index}
          style={step(Math.floor(index / 7))}
          className={`recap-peek-pop rounded-[2px] ${LEVEL_CLASS[level]}`}
        >
          {/* Today, the newest day, keeps blinking softly. */}
          {index === GRID_LEVELS.length - 1 ? (
            <span className="recap-peek-blink block size-full rounded-[2px] bg-emerald-200" />
          ) : null}
        </span>
      ))}
      {/* A faint light drifts across the year now and then. */}
      <span className="recap-peek-sheen recap-peek-sheen-slow absolute inset-y-0 w-1/4 bg-linear-to-r from-transparent via-white/15 to-transparent" />
    </div>
  )
}

function Mentors() {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="flex -space-x-2.5">
        {MENTOR_TONES.map((tone, index) => (
          // The outer face sways in a slow wave, one after another; the inner one plays the entrance.
          <span
            key={tone}
            style={step(index)}
            className={`recap-peek-wave ${index === 1 ? "z-10" : ""}`}
          >
            <span
              style={step(index * 3)}
              className={`recap-peek-pop recap-peek-avatar grid size-11 place-items-center rounded-full bg-linear-to-b ring-3 ring-card ${tone} ${index === 1 ? "-translate-y-1" : ""}`}
            >
              <UserRound className="size-5 text-white/85" />
            </span>
          </span>
        ))}
      </div>
    </div>
  )
}

/** The streak warms from yellow through orange to red as it runs on, ending at the flame's red. */
const streakColor = (index: number) => {
  const t = index / (STREAK_DAYS - 1)
  // Darker and stronger towards red, so the last days read red rather than coral.
  return `oklch(${0.84 - t * 0.2} ${0.17 + t * 0.07} ${90 - t * 65})`
}

function StreakRow() {
  return (
    <div className="flex w-full items-center gap-1">
      {Array.from({ length: STREAK_DAYS }, (_, index) => (
        <span
          key={index}
          style={{ ...step(index), background: streakColor(index) }}
          className="recap-peek-light aspect-square flex-1 rounded-[3px]"
        />
      ))}
      <span style={step(STREAK_DAYS)} className="recap-peek-pop ms-1 shrink-0">
        <Flame className="recap-peek-flicker size-6 fill-red-500/30 text-red-500" />
      </span>
    </div>
  )
}

function LanguageBar() {
  return (
    <div className="relative flex w-full gap-0.5">
      {LANGUAGE_SHARES.map((part, index) => (
        // Each language is a column as wide as its share: its part of the bar, and its logo under where it starts.
        <div
          key={part.name}
          style={{ flexGrow: part.share, flexBasis: 0 }}
          className="flex min-w-0 flex-col gap-2.5"
        >
          <span
            style={{ ...step(index * 3), background: part.color }}
            className={`recap-peek-fill h-3 ${index === 0 ? "rounded-s-full" : ""} ${index === LANGUAGE_SHARES.length - 1 ? "rounded-e-full" : ""}`}
          />
          <span
            style={step(index * 3 + 4)}
            className="recap-peek-pop flex min-w-0 items-center gap-1 text-[11px] text-muted-foreground"
          >
            <LanguageIcon name={part.name} loading="eager" className="size-4" />
            {/* Logos alone on narrow cards, where the names don't fit. */}
            <span className="truncate max-sm:sr-only">{part.name}</span>
          </span>
        </div>
      ))}
      {/* A light that slides across the bar now and then. */}
      <span className="pointer-events-none absolute inset-x-0 top-0 h-3 overflow-hidden rounded-full">
        <span className="recap-peek-sheen absolute inset-y-0 w-1/4 bg-linear-to-r from-transparent via-white/45 to-transparent" />
      </span>
    </div>
  )
}

function RankLine() {
  return (
    <div className="relative h-full w-full">
      <svg
        viewBox="0 0 120 48"
        preserveAspectRatio="none"
        className="recap-peek-draw h-full w-full overflow-visible"
      >
        <polyline
          points="2,40 18,36 34,38 50,28 66,30 82,18 100,12"
          className="fill-none stroke-sky-400"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <span
        style={step(12)}
        className="recap-peek-pop absolute -top-1 right-0 grid size-6 place-items-center rounded-full bg-sky-400/15 text-sky-400"
      >
        <TrendingUp className="recap-peek-bob size-3.5" />
      </span>
    </div>
  )
}

function MiniCard() {
  return (
    <div className="flex h-full w-full items-end justify-center">
      <div className="recap-peek-tilt">
        <div className="recap-peek-float flex h-16 w-12 flex-col items-center gap-1 rounded-md bg-linear-to-b from-amber-200 to-amber-400 p-1.5 shadow-sm">
          <span className="size-4 rounded-full bg-amber-900/25" />
          <span className="h-1 w-7 rounded-full bg-amber-900/30" />
          <span className="mt-auto grid w-full grid-cols-3 gap-0.5">
            {Array.from({ length: 6 }, (_, index) => (
              <span key={index} className="h-1 rounded-full bg-amber-900/25" />
            ))}
          </span>
        </div>
      </div>
    </div>
  )
}

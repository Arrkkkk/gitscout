import { useLayoutEffect, useRef, useState } from "react"

import { cn } from "cn"

import type { SeasonReport } from "@/types/season.types"

import { number, percent } from "@/helpers/player-text"
import type { SeasonWeek } from "@/helpers/season/season"
import { calendarBands, dailyCell, dailyLevels } from "@/helpers/season/season-story"
import type { SeasonStorySlide as Slide } from "@/helpers/season/season-story"
import { capitalize } from "@/helpers/season/season-summary-text"

import { SeasonStoryBigNumber as BigNumber } from "@/features/recaps/components/SeasonStoryBigNumber"
import { SeasonStoryCount as Count } from "@/features/recaps/components/SeasonStoryCount"
import { SeasonStoryEyebrow as Eyebrow } from "@/features/recaps/components/SeasonStoryEyebrow"
import { SeasonStoryFacts as Facts } from "@/features/recaps/components/SeasonStoryFacts"
import { SeasonStoryPart as Part } from "@/features/recaps/components/SeasonStoryPart"
import { SeasonStoryScreen as Screen } from "@/features/recaps/components/SeasonStoryScreen"
import { SeasonStoryTiltCard as TiltCard } from "@/features/recaps/components/SeasonStoryTiltCard"
import { SeasonStoryUnit as Unit } from "@/features/recaps/components/SeasonStoryUnit"
import { step } from "@/features/recaps/helpers/season-story-step"
import { dayMonth, monthShort } from "@/features/recaps/helpers/season-story-text"
import * as m from "@/paraglide/messages.js"

type SeasonStoryRhythmSlideProps = {
  slide: Extract<Slide, { kind: "rhythm" }>
  report: SeasonReport
  still: boolean
  wide: boolean
}

export function SeasonStoryRhythmSlide({
  slide,
  report,
  still,
  wide
}: SeasonStoryRhythmSlideProps) {
  const { season } = report
  const plain = (value: number) => number(value)
  return (
    <Screen wide={wide}>
      <Part kind="lead">
        <Eyebrow index={0}>{m.season_story_rhythm_eyebrow()}</Eyebrow>
        <BigNumber index={1} text={plain(slide.streak)} enter="zoom">
          <Count still={still} value={slide.streak} format={plain} />
        </BigNumber>
        <Unit index={2}>{m.season_story_rhythm_unit()}</Unit>
        {slide.span ? (
          <p style={step(3)} className="font-mono text-base text-(--ink-soft)">
            {m.season_story_rhythm_span({
              start: dayMonth(slide.span.start),
              end: dayMonth(slide.span.end)
            })}
          </p>
        ) : null}
      </Part>
      <Part kind="visual">
        {wide ? (
          <DailyCalendar daily={slide.daily} year={slide.year} />
        ) : (
          // The squares leave room on the right: the active days and the longest break sit there.
          <div data-enter="none" className="flex min-h-0 flex-1 gap-4">
            <WeekSquares
              weeks={season.weeks}
              label={m.season_story_rhythm_label({
                active: season.activeWeeks,
                total: season.weeks.length
              })}
            />
            <ActiveDays
              days={slide.activeDays}
              total={slide.daysCounted}
              longestBreak={slide.longestBreak}
            />
          </div>
        )}
      </Part>
      <Part kind="tail">
        <Facts index={4}>
          {slide.peakDay ? (
            <li>
              {m.season_story_rhythm_peak_day({
                date: dayMonth(slide.peakDay.date),
                count: number(slide.peakDay.count)
              })}
            </li>
          ) : null}
          {wide ? (
            <li>
              {m.season_story_rhythm_days({
                days: number(slide.activeDays),
                total: number(slide.daysCounted)
              })}
            </li>
          ) : null}
        </Facts>
      </Part>
    </Screen>
  )
}

const WEEK_GAP = 6
const WEEK_COLUMNS = 7
/** Small squares, so the grid reads as a calendar rather than a wall of tiles. */
const WEEK_MAX = 30

/**
 * One square a week, seven to a row, from the same left edge as the words. The squares stay small, and
 * shrink further only when the rows would not fit the room left.
 */
function WeekSquares({ weeks, label }: { weeks: SeasonWeek[]; label: string }) {
  const boxRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState(0)

  // Measured before paint, so a saved screen is drawn with the fitted squares too.
  useLayoutEffect(() => {
    const box = boxRef.current
    if (!box) return
    const rows = Math.ceil(weeks.length / WEEK_COLUMNS)
    const fit = () =>
      setSize(
        Math.min(
          WEEK_MAX,
          (box.clientWidth - (WEEK_COLUMNS - 1) * WEEK_GAP) / WEEK_COLUMNS,
          (box.clientHeight - (rows - 1) * WEEK_GAP) / rows
        )
      )
    fit()
    const resize = new ResizeObserver(fit)
    resize.observe(box)
    return () => resize.disconnect()
  }, [weeks.length])

  return (
    <div ref={boxRef} className="min-h-0 flex-1">
      <ol
        aria-label={label}
        style={{
          gap: WEEK_GAP,
          gridTemplateColumns: `repeat(${WEEK_COLUMNS}, ${size > 0 ? `${size}px` : "minmax(0, 1fr)"})`
        }}
        className="grid content-start"
      >
        {weeks.map((week, index) => (
          <li
            key={week.start}
            style={step(index)}
            className={cn(
              "season-story-dot aspect-square rounded-[5px]",
              week.count > 0 ? "bg-(--mark)" : "bg-(--track)"
            )}
          />
        ))}
      </ol>
    </div>
  )
}

/**
 * Every day of the year as a square, shaded by how busy it was: three stacked bands of four months, weeks in
 * columns and Monday on top, so the squares stay large instead of running in one long strip.
 */
function DailyCalendar({ daily, year }: { daily: number[]; year: number }) {
  const levels = dailyLevels(daily)
  const bands = calendarBands(year)
  // Every band gets the widest band's columns, so a square is the same size in each.
  const columns = {
    gridTemplateColumns: `repeat(${Math.max(...bands.map((band) => band.columns))}, minmax(0, 1fr))`
  }
  return (
    <div
      role="img"
      aria-label={m.season_story_rhythm_calendar_label({ year })}
      // Never taller than the room left: three bands of seven rows, each under its month names.
      className="mx-auto my-auto flex w-[min(100%,62cqh)] flex-col gap-4"
    >
      {bands.map((band) => (
        <div key={band.firstDay} className="flex flex-col gap-1.5">
          <ol style={columns} className="grid gap-[3px] font-mono text-xs text-(--ink-soft)">
            {band.months.map(({ month, column }) => (
              <li key={month} style={{ gridColumn: `${column + 1} / span 4` }}>
                {capitalize(monthShort(month, year))}
              </li>
            ))}
          </ol>
          <ol style={columns} className="grid grid-rows-7 gap-[3px]">
            {/* Days still to come get a square too, drawn faint, so an unfinished year keeps its shape. */}
            {Array.from({ length: band.endDay - band.firstDay }, (_unused, index) => {
              const day = band.firstDay + index
              const { column, row } = dailyCell(day, year)
              return (
                <li
                  key={day}
                  data-level={day < levels.length ? levels[day] : "future"}
                  style={{
                    ...step(column),
                    gridColumn: column - band.firstColumn + 1,
                    gridRow: row + 1
                  }}
                  className="season-story-dot season-story-day aspect-square rounded-[3px]"
                />
              )
            })}
          </ol>
        </div>
      ))}
    </div>
  )
}

const RING_RADIUS = 26

/**
 * Beside the week squares on a portrait screen: the share of the year's days with a contribution as a ring,
 * and under it the longest run of days without one.
 */
function ActiveDays({
  days,
  total,
  longestBreak
}: {
  days: number
  total: number
  longestBreak: number
}) {
  const share = total > 0 ? days / total : 0
  return (
    <TiltCard
      label={m.season_story_rhythm_active_label()}
      tilt="right"
      idle="bob"
      className="w-[36cqw] shrink-0 gap-3 px-3"
    >
      <span className="relative block size-16 self-center">
        <svg aria-hidden viewBox="0 0 64 64" className="size-full -rotate-90">
          <circle
            cx="32"
            cy="32"
            r={RING_RADIUS}
            fill="none"
            strokeWidth="7"
            className="stroke-white/15"
          />
          <circle
            cx="32"
            cy="32"
            r={RING_RADIUS}
            fill="none"
            strokeWidth="7"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray={`${share * 100} 100`}
            className="season-story-ring stroke-(--screen,var(--tier))"
          />
        </svg>
        <span className="absolute inset-0 grid place-items-center font-mono text-sm font-bold">
          {percent(Math.round(share * 100))}
        </span>
      </span>
      <span className="text-center font-mono text-[11px] font-semibold text-white/60">
        {m.season_story_rhythm_active_days({ days: number(days), total: number(total) })}
      </span>
      {longestBreak > 0 ? (
        <span className="flex flex-col border-t border-white/10 pt-2">
          <span className="font-mono text-[10px] font-semibold tracking-widest text-white/60 uppercase">
            {m.season_story_rhythm_break_label()}
          </span>
          <span className="season-share-headline text-xl">
            {longestBreak === 1
              ? m.season_story_rhythm_break_one()
              : m.season_story_rhythm_break_days({ days: number(longestBreak) })}
          </span>
        </span>
      ) : null}
    </TiltCard>
  )
}

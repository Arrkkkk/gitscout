import { Crown, Link2 } from "lucide-react"
import { cn } from "cn"

import type { Rarity } from "@/types/player.types"

import { usePauseOffscreen } from "@/hooks/use-pause-offscreen"

import { RarityChip } from "@/components/shared/player/RarityChip"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"
import type { Locale } from "@/paraglide/runtime.js"

/** The owner first, then the three friends in the order they join; made-up names familiar in each language. */
const NAMES = {
  tr: ["Elif", "Can", "Naz", "Mert"],
  en: ["Mia", "Leo", "Emma", "Jack"]
} as const satisfies Record<Locale, readonly string[]>

/** Row height in rem; rows move by whole rows when the race reorders them. */
const ROW_REM = 3.25

/** The month's top score; bars are drawn as a share of it. */
const TOP_POINTS = 214

type Member = {
  ovr: number
  rarity: Rarity
  /** Class that brings the row in: the owner at the start, friends one by one from the invite. */
  enter: string
  /** Dashed "empty seat" the friend takes; the owner has none. */
  seat?: string
  /** Points mid-month and at the end; bars follow them. */
  midPoints: number
  endPoints: number
  /** Rows to move when the table reorders. */
  shift: number
  isChampion?: boolean
}

/**
 * A Bronze card wins the month: activity, not rating, decides a league. Mid-month the owner leads; the
 * bars cross at about 65% of the loop and the rows reorder right after (see `league-story-move`).
 */
const MEMBERS = [
  {
    ovr: 83,
    rarity: "gold",
    enter: "league-story-owner",
    midPoints: 118,
    endPoints: 187,
    shift: 1
  },
  {
    ovr: 91,
    rarity: "icon",
    enter: "league-story-join-1",
    seat: "league-story-seat-1",
    midPoints: 107,
    endPoints: 171,
    shift: 1
  },
  {
    ovr: 64,
    rarity: "bronze",
    enter: "league-story-join-2",
    seat: "league-story-seat-2",
    midPoints: 96,
    endPoints: TOP_POINTS,
    shift: -2,
    isChampion: true
  },
  {
    ovr: 72,
    rarity: "silver",
    enter: "league-story-join-3",
    seat: "league-story-seat-3",
    midPoints: 64,
    endPoints: 122,
    shift: 0
  }
] as const satisfies readonly Member[]

/** Splits "{day}. gün" / "Day {day}" around the number so CSS can count the days in between. */
function dayParts() {
  const marker = "\u0000"
  const [before = "", after = ""] = m.home_league_day({ day: marker }).split(marker)
  return { before, after }
}

/**
 * A made-up league told as a short loop, in CSS only (see `.league-story` in the stylesheet): it is set
 * up, friends join from the invite link, a month of points reorders the table and the leader is crowned.
 * Decorative; the heading and lead beside it say what a league is.
 */
type LeagueStoryProps = {
  className?: string
  /** Stretches the table to its container's height and leaves the closing line out, for side-by-side panels. */
  fill?: boolean
}

export function LeagueStory({ className, fill = false }: LeagueStoryProps) {
  const names = NAMES[getLocale()]
  const day = dayParts()
  const ref = usePauseOffscreen<HTMLDivElement>()
  return (
    <div
      ref={ref}
      // Paused from the server render on: the loop starts once it is seen, not while the page is still hydrating.
      data-paused=""
      aria-hidden
      className={cn("league-story flex w-full max-w-sm flex-col items-center gap-3", className)}
    >
      <div
        className={cn("surface relative w-full overflow-hidden", fill && "flex flex-1 flex-col")}
      >
        <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
          <span className="font-semibold">{m.league_preview_name()}</span>
          {/* One slot, four labels in turn: new league, invite sent, day of the month, month over. */}
          <span className="relative grid text-xs text-muted-foreground *:col-start-1 *:row-start-1 *:justify-self-end">
            <span className="league-story-new">{m.home_league_new()}</span>
            <span className="league-story-invite flex items-center gap-1.5 font-medium text-foreground">
              <Link2 className="size-3.5 text-muted-foreground" />
              {m.home_league_invite_sent()}
            </span>
            <span
              className="league-story-day font-mono tabular-nums"
              data-before={day.before}
              data-after={day.after}
            />
            <span className="league-story-done font-medium text-github-star">
              {m.home_league_month_over()}
            </span>
          </span>
        </div>

        <div
          className={cn("relative", fill && "my-auto w-full")}
          style={{ height: `${ROW_REM * MEMBERS.length}rem` }}
        >
          {/* Ranks stay in place while the people move. */}
          {MEMBERS.map((_member, index) => (
            <span
              key={index}
              className="absolute left-4 flex w-3 items-center font-mono text-sm text-muted-foreground tabular-nums"
              style={{ top: `${ROW_REM * index}rem`, height: `${ROW_REM}rem` }}
            >
              {index + 1}
            </span>
          ))}

          {MEMBERS.map((member, index) =>
            "seat" in member ? (
              <div
                key={`seat-${names[index]}`}
                className={cn("absolute inset-x-0 flex items-center ps-10 pe-4", member.seat)}
                style={{ top: `${ROW_REM * index}rem`, height: `${ROW_REM}rem` }}
              >
                <span className="flex h-9 w-full items-center rounded-md border border-dashed px-3 text-xs text-muted-foreground">
                  {m.league_empty_seat()}
                </span>
              </div>
            ) : null
          )}

          <div className="league-story-rows">
            {MEMBERS.map((member, index) => (
              <div
                key={names[index]}
                className={cn(
                  "league-story-move absolute inset-x-0 ps-8",
                  // The one overtaking slides over the others instead of through them.
                  "isChampion" in member && "z-10"
                )}
                style={{
                  top: `${ROW_REM * index}rem`,
                  height: `${ROW_REM}rem`,
                  "--move": `${ROW_REM * member.shift}rem`
                }}
              >
                <div
                  className={cn("flex h-full items-center gap-3 bg-card px-2 pe-4", member.enter)}
                >
                  <span className="relative flex size-8 shrink-0 items-center justify-center rounded-full bg-muted font-mono text-sm font-bold">
                    {names[index]?.charAt(0)}
                    {"isChampion" in member ? (
                      <Crown className="league-story-crown absolute -top-3 left-1/2 size-4 -translate-x-1/2 fill-github-star text-github-star" />
                    ) : null}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <span className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="font-medium">{names[index]}</span>
                      <span
                        className="league-story-points font-mono font-semibold tabular-nums"
                        style={{ "--pts-mid": member.midPoints, "--pts-end": member.endPoints }}
                      />
                    </span>
                    <span className="h-1 overflow-hidden rounded-full bg-muted">
                      <span
                        className="league-story-bar block h-full w-full rounded-full bg-chart-home"
                        style={{
                          "--mid": member.midPoints / TOP_POINTS,
                          "--end": member.endPoints / TOP_POINTS
                        }}
                      />
                    </span>
                  </span>
                  <RarityChip ovr={member.ovr} rarity={member.rarity} size="sm" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      {fill ? null : (
        <p className="league-story-moral text-sm text-muted-foreground">{m.home_league_moral()}</p>
      )}
    </div>
  )
}

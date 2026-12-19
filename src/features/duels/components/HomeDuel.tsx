import { Link } from "@tanstack/react-router"
import { ArrowRight } from "lucide-react"
import { cn } from "cn"

import type { ListPlayer } from "@/types/player.types"
import { STAT_TIER_TEXT } from "@/constants/stat-tier.constants"

import { trackEvent } from "@/lib/analytics"
import { avatarSrc } from "@/helpers/avatar-src"
import { computeDuel, pickShowcaseDuel } from "@/helpers/duel"
import type { Duel, DuelSide } from "@/helpers/duel"
import { getLangParam } from "@/helpers/localized-url"
import { statLabel, statShort } from "@/helpers/player-text"
import { statTier } from "@/helpers/scoring/stat-tier"

import { usePauseOffscreen } from "@/hooks/use-pause-offscreen"

import { RarityChip } from "@/components/shared/player/RarityChip"
import { buttonVariants } from "@/components/ui/button"
import * as m from "@/paraglide/messages.js"

type HomeDuelProps = {
  /** The top of the list; the sample duel is picked from it, so the section needs no request of its own. */
  players: ListPlayer[]
  /** A fixed pair to show instead, left then right; used only when it has both players. */
  pair?: ListPlayer[]
}

/**
 * The home page's invitation to a duel: a sample duel from the top of the list that plays its six
 * rounds out, and a link to the duel page. Hidden when the list has fewer than two players.
 */
export function HomeDuel({ players, pair }: HomeDuelProps) {
  const [left, right] = pair ?? []
  const showcase =
    left && right ? { left, right, duel: computeDuel(left, right) } : pickShowcaseDuel(players)
  if (!showcase) return null

  return (
    // A panel of the home "play" pair: the subgrid lines its header and demo up with the league's.
    <section
      className="row-span-2 grid grid-rows-subgrid gap-4"
      aria-labelledby="home-duel-heading"
    >
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 sm:flex-nowrap">
        <div className="flex max-w-md min-w-0 flex-col gap-1">
          <h2 id="home-duel-heading" className="text-xl font-semibold">
            {m.duel_title()}
          </h2>
          <p className="text-sm text-balance text-muted-foreground">{m.home_duel_lead()}</p>
        </div>
        <Link
          to="/{-$lang}/vs"
          params={{ lang: getLangParam() }}
          onClick={() => trackEvent({ name: "cta_clicked", placement: "home_duel" })}
          className={buttonVariants({ variant: "outline", size: "sm", className: "shrink-0" })}
        >
          {m.home_duel_find_rival()}
          <ArrowRight aria-hidden />
        </Link>
      </div>
      <SampleDuel {...showcase} />
    </section>
  )
}

type SampleDuelProps = { left: ListPlayer; right: ListPlayer; duel: Duel }

/**
 * Rounds come in one by one on a loop driven by one clock on the box (see `.home-duel-clock`), so
 * every part fades out together before the next loop. Reduced motion shows the result. The whole box
 * opens this duel.
 */
function SampleDuel({ left, right, duel }: SampleDuelProps) {
  const ref = usePauseOffscreen<HTMLAnchorElement>()
  return (
    <Link
      ref={ref}
      // Paused from the server render on: the clock starts once it is seen, not while the page is still hydrating.
      data-paused=""
      to="/{-$lang}/vs/$left/$right"
      params={{ lang: getLangParam(), left: left.login, right: right.login }}
      onClick={() => trackEvent({ name: "cta_clicked", placement: "home_duel_preset" })}
      aria-label={m.home_duel_sample_label({ left: left.name, right: right.name })}
      className="home-duel-clock surface flex h-full w-full flex-col justify-center gap-4 p-5 text-start transition-colors outline-none hover:border-foreground/20 focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <div
        aria-hidden
        className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3"
      >
        <Side player={left} side="left" wins={duel.winner === "left"} />
        <span className="home-duel-score font-mono text-lg font-bold tabular-nums">
          {duel.score.left}
          <span className="px-1 text-muted-foreground">–</span>
          {duel.score.right}
        </span>
        <Side player={right} side="right" wins={duel.winner === "right"} />
      </div>
      <ul aria-hidden className="flex flex-col gap-2">
        {duel.rounds.map((round, index) => (
          <li
            key={round.key}
            style={{ "--round": index }}
            title={statLabel(round.key)}
            className="home-duel-round grid grid-cols-[2rem_1fr_2.5rem_1fr_2rem] items-center gap-2 text-sm"
          >
            <Value value={round.left} wins={round.winner === "left"} side="left" />
            <Bar value={round.left} wins={round.winner === "left"} side="left" />
            <span className="text-center font-mono text-[11px] text-muted-foreground uppercase">
              {statShort(round.key)}
            </span>
            <Bar value={round.right} wins={round.winner === "right"} side="right" />
            <Value value={round.right} wins={round.winner === "right"} side="right" />
          </li>
        ))}
      </ul>
    </Link>
  )
}

function Side({ player, side, wins }: { player: ListPlayer; side: DuelSide; wins: boolean }) {
  return (
    <span
      className={cn(
        "flex min-w-0 items-center gap-2",
        side === "right" && "flex-row-reverse text-right"
      )}
    >
      <span className="relative shrink-0">
        <img
          src={avatarSrc(player.avatarUrl, 36)}
          alt=""
          width={36}
          height={36}
          loading="lazy"
          className="size-9 rounded-full bg-muted"
        />
        {/* Only the ring comes and goes; the avatar itself stays for the whole loop. */}
        {wins ? (
          <span className="home-duel-winner absolute inset-0 rounded-full ring-2 ring-foreground ring-offset-2 ring-offset-card" />
        ) : null}
      </span>
      <span className="flex min-w-0 flex-col gap-1">
        <span className="truncate text-sm font-medium">{player.name}</span>
        <span className={cn("flex", side === "right" && "justify-end")}>
          <RarityChip ovr={player.ovr} rarity={player.rarity} size="sm" />
        </span>
      </span>
    </span>
  )
}

function Value({ value, wins, side }: { value: number; wins: boolean; side: DuelSide }) {
  return (
    <span
      className={cn(
        "font-mono tabular-nums",
        side === "left" ? "text-left" : "text-right",
        wins ? "font-semibold" : "opacity-50",
        STAT_TIER_TEXT[statTier(value)]
      )}
    >
      {value}
    </span>
  )
}

function Bar({ value, wins, side }: { value: number; wins: boolean; side: DuelSide }) {
  return (
    <span
      className={cn(
        "flex h-1.5 overflow-hidden rounded-full bg-muted",
        side === "left" && "justify-end"
      )}
    >
      <span
        className={cn("h-full rounded-full", wins ? "bg-foreground" : "bg-muted-foreground/40")}
        style={{ width: `${barWidth(value)}%` }}
      />
    </span>
  )
}

/** Top-list stats sit in the 90s; the bar starts at 50 so the gaps between them are visible. */
function barWidth(value: number): number {
  return Math.min(100, Math.max(4, (value - 50) * 2))
}

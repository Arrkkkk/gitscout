import { Link } from "@tanstack/react-router"
import { BadgeCheck } from "lucide-react"
import { cn } from "cn"

import type { LeagueMember } from "@/types/league.types"

import { avatarSrc } from "@/helpers/avatar-src"
import { getLangParam } from "@/helpers/localized-url"

import { RarityChip } from "@/components/shared/player/RarityChip"
import * as m from "@/paraglide/messages.js"

type LeagueRowProps = {
  member: LeagueMember
  /** The leader's points; the bar is measured against it. */
  max: number
  isViewer: boolean
}

export function LeagueRow({ member, max, isViewer }: LeagueRowProps) {
  const { player, points, rank, login } = member
  const share = points && max > 0 ? (points / max) * 100 : 0
  return (
    <li>
      <Link
        to="/{-$lang}/u/$username"
        params={{ lang: getLangParam(), username: login }}
        className={cn(
          "flex items-center gap-3 px-3 py-2.5 transition-colors outline-none hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset sm:px-4",
          isViewer && "bg-muted/60"
        )}
      >
        <span className="w-5 shrink-0 text-center font-mono text-sm text-muted-foreground tabular-nums">
          {rank}
        </span>
        <img
          src={avatarSrc(player.avatarUrl, 36)}
          alt=""
          width={36}
          height={36}
          className="size-9 shrink-0 rounded-full bg-muted"
        />
        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="flex items-baseline gap-2">
            <span className="truncate text-sm font-medium">{player.name}</span>
            {/* A company league mixes people who joined with people only their GitHub profile put in. */}
            {player.verified ? (
              <BadgeCheck
                role="img"
                aria-label={m.league_verified_member()}
                className="size-3.5 shrink-0 self-center text-verified"
              />
            ) : null}
            {isViewer ? (
              <span className="shrink-0 text-xs text-muted-foreground">{m.league_you()}</span>
            ) : null}
            <span className="ms-auto shrink-0 font-mono text-sm font-semibold tabular-nums">
              {points === null ? (
                <>
                  <span aria-hidden>–</span>
                  <span className="sr-only">{m.league_points_pending()}</span>
                </>
              ) : (
                <>
                  {points}
                  <span className="sr-only"> {m.league_points_label()}</span>
                </>
              )}
            </span>
          </span>
          <span aria-hidden className="h-1 overflow-hidden rounded-full bg-muted">
            <span
              className="block h-full rounded-full bg-chart-home"
              style={{ width: `${share}%` }}
            />
          </span>
        </span>
        <RarityChip ovr={player.ovr} rarity={player.rarity} size="sm" />
      </Link>
    </li>
  )
}

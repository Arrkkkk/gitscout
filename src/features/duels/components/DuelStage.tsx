import type { ReactNode } from "react"

import { cn } from "cn"

import type { ListPlayer } from "@/types/player.types"
import { STAT_ORDER } from "@/constants/scoring.constants"

import type { DuelSide } from "@/helpers/duel"
import { statShort } from "@/helpers/player-text"

import { DuelCardFlip } from "@/features/duels/components/DuelCardFlip"
import { DuelRivals } from "@/features/duels/components/DuelRivals"

type DuelStageProps = {
  left: ListPlayer | null
  right: ListPlayer | null
  /** Login already picked when the page opened; that card does not flip. */
  preselectedLogin: string | undefined
  inputIds: Record<DuelSide, string>
  onPick: (side: DuelSide, player: ListPlayer) => void
  /** Sits under the stat ladder on wide screens. */
  action: ReactNode
}

/** Opens below the searches with the first pick: the cards on both sides, the six rounds between them. */
export function DuelStage({
  left,
  right,
  preselectedLogin,
  inputIds,
  onPick,
  action
}: DuelStageProps) {
  const renderSide = (side: DuelSide) => {
    const player = side === "left" ? left : right
    const other = side === "left" ? right : left
    if (player) {
      return (
        <DuelCardFlip
          key={player.login}
          side={side}
          player={player}
          animate={player.login !== preselectedLogin}
        />
      )
    }
    if (!other) return null
    return (
      <DuelRivals player={other} inputId={inputIds[side]} onPick={(rival) => onPick(side, rival)} />
    )
  }

  return (
    <div data-animate={preselectedLogin === undefined} className="duel-stage grid">
      <div className="min-h-0">
        <div className="grid grid-cols-2 items-start gap-3 lg:grid-cols-[20rem_8rem_20rem] lg:justify-center lg:gap-4">
          <div className="min-w-0">{renderSide("left")}</div>
          <div className="flex flex-col items-center gap-6 self-center max-lg:hidden">
            <StatLadder left={left} right={right} preselectedLogin={preselectedLogin} />
            {action}
          </div>
          <div className="min-w-0">{renderSide("right")}</div>
        </div>
      </div>
    </div>
  )
}

type StatLadderProps = Pick<DuelStageProps, "left" | "right" | "preselectedLogin">

/** The six rounds. A side's values appear once its card has turned; hidden from screen readers, which hear the cards. */
function StatLadder({ left, right, preselectedLogin }: StatLadderProps) {
  const renderValue = (
    player: ListPlayer | null,
    key: (typeof STAT_ORDER)[number],
    color: string
  ) =>
    player ? (
      <span
        key={player.login}
        className={cn(
          "font-bold tabular-nums",
          color,
          player.login !== preselectedLogin && "duel-ladder-value"
        )}
      >
        {player.stats[key].value}
      </span>
    ) : (
      <span className="font-bold text-muted-foreground">?</span>
    )

  return (
    <ol aria-hidden className="w-full">
      {STAT_ORDER.map((key) => (
        <li
          key={key}
          className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 border-b border-dashed border-border py-1.5 font-mono text-xs last:border-b-0"
        >
          <span className="text-end">{renderValue(left, key, "text-chart-home")}</span>
          <span className="text-[10px] font-semibold tracking-wider text-muted-foreground">
            {statShort(key)}
          </span>
          <span>{renderValue(right, key, "text-chart-away")}</span>
        </li>
      ))}
    </ol>
  )
}

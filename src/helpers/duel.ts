import type { ListPlayer, StatKey } from "@/types/player.types"
import { STAT_ORDER } from "@/constants/scoring.constants"

export type DuelSide = "left" | "right"

type DuelRound = {
  key: StatKey
  left: number
  right: number
  winner: DuelSide | null
}

export type Duel = {
  rounds: DuelRound[]
  score: { left: number; right: number }
  /** Share of the total of the six stats; the bar's shift from the center shows it. */
  winner: DuelSide | null
  /** How the winner was decided: stat count, with extra time by the decimal overall rating on a tie. */
  decidedBy: "rounds" | "ovr" | "draw"
}

/**
 * Compares two players stat by stat. The one who wins more stats takes it; a tie goes to extra time and
 * the decimal overall rating decides. The leaderboard also ranks by this score; whoever is higher in the table wins extra time.
 */
export function computeDuel(left: ListPlayer, right: ListPlayer): Duel {
  const rounds = STAT_ORDER.map((key): DuelRound => {
    const a = left.stats[key].value
    const b = right.stats[key].value
    return { key, left: a, right: b, winner: a === b ? null : a > b ? "left" : "right" }
  })
  const score = {
    left: rounds.filter((round) => round.winner === "left").length,
    right: rounds.filter((round) => round.winner === "right").length
  }

  if (score.left !== score.right) {
    return {
      rounds,
      score,
      winner: score.left > score.right ? "left" : "right",
      decidedBy: "rounds"
    }
  }
  if (left.ovrExact !== right.ovrExact) {
    return {
      rounds,
      score,
      winner: left.ovrExact > right.ovrExact ? "left" : "right",
      decidedBy: "ovr"
    }
  }
  return { rounds, score, winner: null, decidedBy: "draw" }
}

/**
 * The home page's sample duel: the neighbours on the list whose rounds split most evenly, so the rounds
 * swing both ways instead of one side taking all six. Ties go to the higher pair. Needs at least two players.
 */
export function pickShowcaseDuel(
  players: ListPlayer[]
): { left: ListPlayer; right: ListPlayer; duel: Duel } | null {
  let best: { left: ListPlayer; right: ListPlayer; duel: Duel } | null = null
  let bestBalance = -1
  for (const [index, right] of players.entries()) {
    const left = players[index - 1]
    if (!left) continue
    const duel = computeDuel(left, right)
    const balance = Math.min(duel.score.left, duel.score.right)
    if (balance > bestBalance) {
      best = { left, right, duel }
      bestBalance = balance
    }
  }
  return best
}

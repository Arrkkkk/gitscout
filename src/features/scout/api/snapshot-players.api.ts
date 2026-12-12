import {
  countStaleBefore,
  countUnsettledScores,
  getLatestSnapshot,
  insertSnapshot
} from "@/features/scout/api/player-write-store"
import {
  SCORE_VERSION,
  SNAPSHOT_CATCH_UP,
  SNAPSHOT_SCHEDULE
} from "@/features/scout/constants/scoring.constants"
import { catchUpStart, snapshotDecision } from "@/features/scout/helpers/snapshot-decision"
import type { SnapshotDecision } from "@/features/scout/helpers/snapshot-decision"

type SnapshotResult =
  | { status: Exclude<SnapshotDecision, "due"> }
  | { status: "taken"; players: number }
  /** The refresh before the snapshot still has cards to go. */
  | { status: "pending-refresh"; cards: number }
  | { status: "failed" }

/**
 * When due, writes all players' scores and ranks to history. Called from the refresh job;
 * no waiting when the table is empty (first deploy) and when the formula version changes. An error doesn't break the refresh: it's logged and
 * reported in the result, and retried on the next run.
 */
export async function snapshotPlayers(clock: () => number = Date.now): Promise<SnapshotResult> {
  try {
    const now = new Date(clock())
    const last = await getLatestSnapshot()
    const decision = snapshotDecision({
      last,
      unsettled: await countUnsettledScores(),
      now,
      scoreVersion: SCORE_VERSION,
      schedule: SNAPSHOT_SCHEDULE
    })
    if (decision !== "due") return { status: decision }
    // A formula change takes its snapshot at once; only the monthly one waits for the 1st's refresh.
    const start =
      last?.scoreVersion === SCORE_VERSION
        ? catchUpStart(now, last, SNAPSHOT_SCHEDULE, SNAPSHOT_CATCH_UP)
        : null
    const cards = start ? await countStaleBefore(start) : 0
    if (cards > 0) return { status: "pending-refresh", cards }
    const players = await insertSnapshot(new Date(clock()))
    return players > 0 ? { status: "taken", players } : { status: "pending-rescore" }
  } catch (error) {
    console.error("[snapshot] kaydedilemedi", error instanceof Error ? error.message : error)
    return { status: "failed" }
  }
}

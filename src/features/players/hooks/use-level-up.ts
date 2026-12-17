import { useEffect, useState } from "react"

import { useLocation } from "@tanstack/react-router"

import type { Rarity } from "@/types/player.types"
import { RARITY_THRESHOLDS } from "@/constants/scoring.constants"

import { computeRarity } from "@/helpers/scoring/score-player"

import { useSteppedCount } from "@/hooks/use-stepped-count"

import { higherTier, levelUpFor, parseTier } from "@/features/players/helpers/level-up"
import type { LevelUp } from "@/features/players/helpers/level-up"
import { useOwnerProgress } from "@/features/players/hooks/use-owner-progress"

/** Wait after the page settles before the card starts counting, so the eye is on it. */
const COUNT_DELAY_MS = 700

/**
 * Time before each step: a few points only, so each number is readable and the last ones linger where the tier
 * changes. Module-level, so the count's timer isn't restarted on every render.
 */
function levelUpStep(index: number, target: number): number {
  return target - index <= 2 ? 320 : 180
}

/** The development preview counts up from this far below the card's tier. */
const PREVIEW_POINTS = 4

const storageKey = (login: string) => `gitscout-level-up:${login.toLowerCase()}`

function readCelebrated(login: string): Rarity | null {
  try {
    return parseTier(window.localStorage.getItem(storageKey(login)))
  } catch {
    // Storage can be blocked (private mode, settings): then every visit compares with the snapshot alone.
    return null
  }
}

function writeCelebrated(login: string, rarity: Rarity) {
  try {
    window.localStorage.setItem(storageKey(login), higherTier(readCelebrated(login), rarity))
  } catch (error) {
    // Not saving only means the moment may play once more; nothing else depends on it.
    console.warn("Could not remember the celebrated tier", error)
  }
}

type LevelUpState = {
  /** The tier change being shown, or null. */
  levelUp: LevelUp | null
  /** The rating the card shows while it counts; the card's own rating once done. */
  ovr: number
  /** The count has landed on the card's rating. */
  done: boolean
  dismiss: () => void
}

/**
 * The owner's level-up moment: when their card reached a higher tier than the one last seen here (or than the last
 * monthly snapshot), the card counts up from the old rating once, then a dialog sets the old card beside the new one. Only for the
 * signed-in owner, since only then is it known who is looking. In development the replay button plays it on any card
 * from just under its tier, without remembering anything.
 */
export function useLevelUp(login: string, ovr: number, enabled: boolean): LevelUpState {
  const previewState = useLocation({ select: (location) => location.state.levelUpPreview === true })
  const preview = import.meta.env.DEV && previewState
  const { data: progress } = useOwnerProgress(enabled && !preview)
  // Decided once per visit: `undefined` until known, then the moment or null.
  const [levelUp, setLevelUp] = useState<LevelUp | null | undefined>(undefined)
  const [dismissed, setDismissed] = useState(false)

  if (levelUp === undefined) {
    if (preview) {
      // As if the last snapshot sat just under the card's tier; a bronze card has none below it.
      const tierMin = RARITY_THRESHOLDS.find((t) => t.rarity === computeRarity(ovr))?.min ?? 0
      const snapshotOvr = tierMin - PREVIEW_POINTS
      setLevelUp(
        snapshotOvr < 0
          ? null
          : levelUpFor({ ovr, celebrated: null, history: [{ ovr: snapshotOvr, stats: null }] })
      )
    } else if (enabled && progress) {
      const celebrated = readCelebrated(login)
      const found = levelUpFor({ ovr, celebrated, history: progress.history })
      // With nothing to celebrate, today's tier becomes the baseline for the next visit.
      if (!found) writeCelebrated(login, computeRarity(ovr))
      setLevelUp(found)
    }
  }

  const active = levelUp ?? null
  const counted = useSteppedCount(active ? ovr : 0, {
    delay: COUNT_DELAY_MS,
    step: levelUpStep,
    from: active?.start
  })
  // The count's state starts before the moment is known, so until its first step it is held at the start.
  const shown = active ? Math.max(counted, active.start) : ovr
  const done = active !== null && shown === ovr

  useEffect(() => {
    // Remembered once the card has landed on its new tier, so leaving mid-count plays it again next time.
    if (active && done && !preview) writeCelebrated(login, active.to)
  }, [done, active, preview, login])

  return {
    levelUp: dismissed ? null : active,
    ovr: shown,
    done,
    dismiss: () => setDismissed(true)
  }
}

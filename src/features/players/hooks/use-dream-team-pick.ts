import { useRef } from "react"

import { useQueryClient } from "@tanstack/react-query"
import { useHydrated } from "@tanstack/react-router"

import { DREAM_TEAM_SIZE } from "@/constants/profile.constants"

import { trackEvent } from "@/lib/analytics"
import { withRateLimitRetry } from "@/helpers/rate-limit-retry"
import { sameLogin } from "@/helpers/same-login"

import { useSerialQueue } from "@/hooks/use-serial-queue"
import { useViewer } from "@/hooks/use-viewer"

import { updateProfileDetails } from "@/api/account.functions"
import { viewerQueryOptions } from "@/api/auth.queries"
import { playerKeys } from "@/api/query-keys"

/** Who is looking: only a verified account can pick; the rest get the explanation instead. */
export type DreamTeamPickAccess = "pending" | "signed-out" | "not-eligible" | "verified"

/** A change: the squad before it, for undo, and the squad after it, in slot order. */
export type DreamTeamChange = {
  before: string[]
  after: string[]
  /** Settles once the server has the squad; the screen shows `after` from the start. */
  saved: Promise<void>
}

/**
 * The viewer's dream team and the one way to change it. The squad on screen changes at once, while the whole squad
 * is saved behind it, as in settings; the server checks it again. Saves leave in the order they were made, one at
 * a time, so a quick add and undo reach the server in that order and the server's three-second limit is waited
 * out unseen.
 */
export function useDreamTeam() {
  const viewerQuery = useViewer()
  // The server draws the page with the viewer unknown; the squad shows only after hydration so the markup matches.
  const hydrated = useHydrated()
  const viewer = hydrated ? viewerQuery.data : undefined
  const isPending = !hydrated || viewerQuery.isPending
  const queryClient = useQueryClient()
  const enqueue = useSerialQueue()
  const inFlight = useRef(0)

  const team = viewer?.dreamTeam ?? []
  const access: DreamTeamPickAccess = isPending
    ? "pending"
    : !viewer
      ? "signed-out"
      : viewer.eligible
        ? "verified"
        : "not-eligible"

  const showTeam = (next: string[]) =>
    queryClient.setQueryData(viewerQueryOptions().queryKey, (current) =>
      current ? { ...current, dreamTeam: next } : current
    )

  const commit = (after: string[]): DreamTeamChange => {
    const before = team
    // A session refetch already on its way would draw the old squad over the new one.
    void queryClient.cancelQueries({ queryKey: viewerQueryOptions().queryKey })
    showTeam(after)
    inFlight.current += 1
    const saved = enqueue(() =>
      withRateLimitRetry(() => updateProfileDetails({ data: { dreamTeam: after } }))
    )
      .then(() => trackEvent({ name: "profile_updated", field: "dream_team", from: "profile" }))
      .finally(() => {
        inFlight.current -= 1
        // Read the server's squad once the changes stop: earlier, a refetch would undo one still in the queue.
        // After a failure this is also what puts the old squad back.
        if (inFlight.current === 0) {
          void queryClient.invalidateQueries({ queryKey: viewerQueryOptions().queryKey })
          void queryClient.invalidateQueries({ queryKey: playerKeys.details() })
        }
      })
    return { before, after, saved }
  }

  return { viewerLogin: viewer?.login, access, team, full: team.length >= DREAM_TEAM_SIZE, commit }
}

/**
 * Adds the profile's player to the viewer's dream team, takes them out, or swaps them in for one pick when the
 * squad is full; see `useDreamTeam` for how the change is saved.
 */
export function useDreamTeamPick(login: string) {
  const { access, team, full, commit } = useDreamTeam()

  return {
    access,
    team,
    inTeam: team.some((pick) => sameLogin(pick, login)),
    full,
    add: () => commit([...team, login]),
    remove: () => commit(team.filter((pick) => !sameLogin(pick, login))),
    /** Puts the player in the slot of `out`, so the squad keeps its order. */
    swap: (out: string) => commit(team.map((pick) => (sameLogin(pick, out) ? login : pick))),
    /** Puts back the squad a change replaced. */
    restore: (before: string[]) => commit(before)
  }
}

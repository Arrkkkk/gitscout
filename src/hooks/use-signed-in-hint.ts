import { useEffect, useSyncExternalStore } from "react"

import { readSignedInHint, rememberHasSignedIn, rememberSignedIn } from "@/helpers/signed-in-hint"

import type { PublicViewer } from "@/api/auth.functions"

/** `undefined` means there is no answer yet or the request failed; the last known answer is kept then. */
export function useSignedInHint(viewer: PublicViewer | null | undefined): void {
  const signedIn = viewer === undefined ? undefined : viewer !== null

  useEffect(() => {
    if (signedIn === undefined) return
    rememberSignedIn(signedIn)
    // Only a session the server confirmed counts; a sign-in cancelled on GitHub never gets here.
    if (signedIn) rememberHasSignedIn()
  }, [signedIn])
}

const noSubscription = () => () => {}

/**
 * Whether the last visit ended signed in, known before the session request answers: `null` on the
 * server and while hydrating (so both render the same), then the hint. A guess, never proof.
 */
export function useHintedSignedIn(): boolean | null {
  return useSyncExternalStore(noSubscription, readSignedInHint, () => null)
}

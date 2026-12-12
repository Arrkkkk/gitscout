import { useSyncExternalStore } from "react"

import { canShareNatively } from "@/helpers/can-share-natively"

const noop = () => () => {}

/** Whether to offer the system share sheet (touch devices only); always false on the server so hydration matches. */
export function useCanShareNatively() {
  return useSyncExternalStore(noop, canShareNatively, () => false)
}

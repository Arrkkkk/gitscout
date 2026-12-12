import { useMutation } from "@tanstack/react-query"

import { getRandomPlayer } from "@/api/player-list.functions"

type RandomPlayerInput = {
  exclude: string[]
  /** Draws someone close to this overall score. */
  ovr?: number
}

/** Draws a random registered player on the server, never one of `exclude`. */
export function useRandomPlayer() {
  return useMutation({
    mutationFn: (input: RandomPlayerInput) => getRandomPlayer({ data: input })
  })
}

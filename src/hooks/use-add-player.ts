import { useMutation, useQueryClient } from "@tanstack/react-query"

import type { ScoutingStage } from "@/types/add-player.types"
import type { ScoredPlayer } from "@/types/player.types"
import type { CardRequestSource } from "@/schemas/analytics.schema"

import { trackEvent } from "@/lib/analytics"

import { useBotProtection } from "@/hooks/use-bot-protection"

import { addPlayerStream } from "@/api/add-player.functions"
import { playerKeys } from "@/api/query-keys"

/**
 * When the IP limit in Vercel Firewall is exceeded, the request never reaches the server function and returns 429.
 * This body isn't a response TanStack Start serialized, so the client can't turn it into a fixed error
 * code; the 429 is converted to a code here so the UI can show the right message.
 */
async function fetchWithRateLimit(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const response = await fetch(input, init)
  if (response.status === 429) throw new Error("limit:too-many-requests")
  return response
}

type UseAddPlayerOptions = {
  /** Where the card is asked for, sent with the request's analytics event. */
  source: CardRequestSource
  /** Called at each stage finished while collecting GitHub data; never called for a registered player. */
  onStage?: (stage: ScoutingStage) => void
}

/**
 * Adds the card; reads stages from the stream and forwards them to `onStage`, finally returns the saved card. A card that comes
 * back is counted as `card_requested` with where it was asked for and whether it was new.
 */
export function useAddPlayer({ source, onStage }: UseAddPlayerOptions) {
  const queryClient = useQueryClient()
  useBotProtection()
  return useMutation({
    mutationFn: async (username: string): Promise<ScoredPlayer> => {
      const events = await addPlayerStream({ data: { username }, fetch: fetchWithRateLimit })
      // Stages only arrive while a new card is being scouted; an existing card comes back without any.
      let isNew = false
      for await (const event of events) {
        if (event.type === "done") {
          trackEvent({
            name: "card_requested",
            login: event.player.login,
            from: source,
            new: isNew
          })
          return event.player
        }
        isNew = true
        onStage?.(event)
      }
      throw new Error("stream:incomplete")
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: playerKeys.all })
  })
}

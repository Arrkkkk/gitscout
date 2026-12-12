import { createServerFn } from "@tanstack/react-start"

import type { AddPlayerEvent } from "@/types/add-player.types"
import type { ScoredPlayer } from "@/types/player.types"
import { addPlayerSchema } from "@/schemas/player.schema"

import { addPlayerOnServer, createPlayer, requestIpBucket } from "@/server/add-player.server"
import { requestIsBot } from "@/server/bot-id.server"

export const addPlayer = createServerFn({ method: "POST" })
  .validator(addPlayerSchema)
  .handler(async ({ data }): Promise<ScoredPlayer> => await addPlayerOnServer(data.username))

/**
 * Does the same job as `addPlayer`; reports each stage finished while collecting GitHub data through the stream.
 * A registered player gets no stages, `done` returns directly. The error is thrown while the stream is read.
 */
export const addPlayerStream = createServerFn({ method: "POST" })
  .validator(addPlayerSchema)
  .handler(async function* ({ data }): AsyncGenerator<AddPlayerEvent> {
    // Stages arrive via callback; the queue passes them to the stream in order.
    const queue: AddPlayerEvent[] = []
    // Callbacks mutate this object; separate variables would always show their first value in the loop.
    const signal: { finished: boolean; wake?: () => void } = { finished: false }
    const push = (event: AddPlayerEvent) => {
      queue.push(event)
      signal.wake?.()
    }

    const task = createPlayer(data.username, requestIpBucket(), requestIsBot(), (stage) =>
      push({ type: "stage", ...stage })
    )
      .then((player) => push({ type: "done", player }))
      .finally(() => {
        signal.finished = true
        signal.wake?.()
      })

    for (;;) {
      const next = queue.shift()
      if (next) {
        yield next
        continue
      }
      if (signal.finished) break
      await new Promise<void>((resolve) => {
        signal.wake = resolve
      })
      signal.wake = undefined
    }
    // If there's an error it's rethrown here and reaches the loop reading the stream on the client.
    await task
  })

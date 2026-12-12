import { useEffect } from "react"

import { initBotId } from "botid/client/core"

import { addPlayer, addPlayerStream } from "@/api/add-player.functions"

let started = false

/**
 * Starts Vercel BotID's invisible browser check for the card requests. The server refuses a new GitHub lookup
 * without it, so a form that can ask for a card runs this when it mounts; the check is ready well before the
 * first click. Runs once per page load however many forms mount.
 */
export function useBotProtection() {
  useEffect(() => {
    if (started) return
    started = true
    initBotId({
      protect: [
        { path: addPlayerStream.url, method: "POST" },
        { path: addPlayer.url, method: "POST" }
      ]
    })
  }, [])
}

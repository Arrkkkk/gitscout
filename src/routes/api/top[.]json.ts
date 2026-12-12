import { createFileRoute } from "@tanstack/react-router"

import { toTopPlayer } from "@/features/leaderboard/helpers/top-player"
import { getTopPlayers } from "@/server/player-reads.server"

const TOP_LIMIT = 100

/** The top 100 of the ranking; the GitHub Action that updates the README daily reads from here. */
export const Route = createFileRoute("/api/top.json")({
  server: {
    handlers: {
      GET: async () => {
        const { generatedAt, players } = await getTopPlayers(TOP_LIMIT)
        return Response.json(
          { generatedAt, players: players.map(toTopPlayer) },
          { headers: { "Cache-Control": "public, max-age=300, s-maxage=3600" } }
        )
      }
    }
  }
})

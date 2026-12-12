import { z } from "zod"

import { usernameSchema } from "@/schemas/player.schema"

/** The "Duel" button on the player page sends the host preselected. */
export const duelSearchSchema = z.object({
  left: usernameSchema.optional().catch(undefined),
  /** `?challenge=1`: the link came from a "challenge a friend" share, so the page greets the visitor. */
  challenge: z.literal(1).optional().catch(undefined)
})

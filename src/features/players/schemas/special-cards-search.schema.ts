import { z } from "zod"

import { TEAMS } from "@/constants/team.constants"

/** The team selected on the special cards page; the link opens that team's card directly. Unrecognized values are ignored. */
export const specialCardsSearchSchema = z.object({
  team: z.enum(TEAMS).optional().catch(undefined)
})

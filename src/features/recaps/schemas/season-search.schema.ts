import { z } from "zod"

import { SEASON_STORY_SCREEN_ID_LIST } from "@/features/recaps/constants/season-story.constants"

/**
 * The season page's address: a past season (`?year=2026`) and the story screen (`?s=languages`). A missing
 * or odd value shows the current season from its first screen.
 */
export const seasonSearchSchema = z.object({
  year: z.coerce.number().int().min(2008).max(2100).optional().catch(undefined),
  s: z.enum(SEASON_STORY_SCREEN_ID_LIST).optional().catch(undefined)
})

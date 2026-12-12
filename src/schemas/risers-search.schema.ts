import { z } from "zod"

/**
 * The risers page's week, named by its newer snapshot's UTC date (`2026-12-14`). Missing or unknown, the page
 * shows the newest week anyone rose in.
 */
export const risersSearchSchema = z.object({
  week: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .catch(undefined)
})

export type RisersSearch = z.infer<typeof risersSearchSchema>

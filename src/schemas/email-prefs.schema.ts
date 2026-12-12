import { z } from "zod"

/** Which emails the owner agreed to receive. */
export const emailPrefsSchema = z.object({ weekly: z.boolean(), news: z.boolean() })

export type EmailPrefs = z.infer<typeof emailPrefsSchema>

/** A change to the owner's email choices; only the given ones are saved. */
export const emailPrefsInputSchema = z
  .object({ weekly: z.boolean().optional(), news: z.boolean().optional() })
  .refine((prefs) => prefs.weekly !== undefined || prefs.news !== undefined)

export type EmailPrefsInput = z.infer<typeof emailPrefsInputSchema>

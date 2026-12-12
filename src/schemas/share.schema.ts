import { z } from "zod"

import { locales } from "@/paraglide/runtime.js"

/** Where the ready-made share text will go. */
const sharePlatformSchema = z.enum(["linkedin", "x"])

export type SharePlatform = z.infer<typeof sharePlatformSchema>

/** Language of the share text; chosen independently of the page language. */
const shareLocaleSchema = z.enum(locales)

export type ShareLocale = z.infer<typeof shareLocaleSchema>

/**
 * Whose voice the ready-made text speaks in: "own" only when the person sharing is known to be the card's
 * owner; "neutral" reads right whoever shares it, the owner signed out included.
 */
export type ShareVoice = "own" | "neutral"

import { createServerFn } from "@tanstack/react-start"
import { z } from "zod"

import { analyticsEventSchema, pagePathSchema, REFERRER_CHANNELS } from "@/schemas/analytics.schema"

import { saveEvent, savePageView } from "@/server/site-analytics.server"

/** Counts a page view; see `savePageView`. */
export const recordPageView = createServerFn({ method: "POST" })
  .validator(z.object({ path: pagePathSchema, referrer: z.enum(REFERRER_CHANNELS).optional() }))
  .handler(async ({ data }) => await savePageView(data.path, data.referrer))

/** Counts a custom event from the browser; see `saveEvent`. */
export const recordEvent = createServerFn({ method: "POST" })
  .validator(analyticsEventSchema)
  .handler(async ({ data }) => await saveEvent(data))

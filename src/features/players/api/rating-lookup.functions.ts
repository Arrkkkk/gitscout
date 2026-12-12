import { createServerFn } from "@tanstack/react-start"
import { z } from "zod"

import { usernameSchema } from "@/schemas/player.schema"

import { saveRatingLookup } from "@/features/players/server/rating-lookup.server"

/** Counts one worked-out rating on the rating page; see `saveRatingLookup`. */
export const recordRatingLookup = createServerFn({ method: "POST" })
  .validator(z.object({ login: usernameSchema }))
  .handler(async ({ data }) => await saveRatingLookup(data.login))

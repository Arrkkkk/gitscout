import { createServerFn } from "@tanstack/react-start"
import { z } from "zod"

import { COUNTRIES } from "@/constants/player-country.constants"
import { profileDetailsSchema } from "@/schemas/profile.schema"

import { ageOn } from "@/helpers/birthday"
import { isGithubStar } from "@/helpers/github-star"

import {
  dismissAccountProfileSetup,
  updateAccountBirthDate,
  updateAccountCountry,
  updateAccountProfileDetails
} from "@/server/account-store.server"
import { purgePlayerPages } from "@/server/cdn-cache.server"
import { markListStale } from "@/server/list-cache.server"
import { requireEligibleViewer, requireViewer } from "@/server/viewer-guard.server"

/** Country changes by the same person are at least this many seconds apart. */
const COUNTRY_UPDATE_INTERVAL_SECONDS = 10

const updateCountrySchema = z.object({ country: z.enum(COUNTRIES).nullable() })

/**
 * Changes the country of the signed-in, verified person; selecting `null` clears it. Who they are is read only from the server's
 * session cookie: no username or id is taken from the request, so a person can only change their own record.
 */
export const updateProfileCountry = createServerFn({ method: "POST" })
  .validator(updateCountrySchema)
  .handler(async ({ data }): Promise<void> => {
    const viewer = await requireEligibleViewer()
    const updated = await updateAccountCountry(
      viewer.githubId,
      data.country,
      COUNTRY_UPDATE_INTERVAL_SECONDS
    )
    if (!updated) throw new Error("account:rate-limit")
    markListStale()
    // Everything saved here shows on the public profile: the owner sees it on the next load.
    await purgePlayerPages([viewer.login], "delete")
  })

/** GitHub doesn't allow accounts under 13; the upper bound catches typos. */
const BIRTH_AGE_RANGE = { min: 13, max: 100 } as const

const updateBirthDateSchema = z.object({
  birthDate: z.iso.date().refine((value) => {
    const age = ageOn(value, new Date())
    return age !== null && age >= BIRTH_AGE_RANGE.min && age <= BIRTH_AGE_RANGE.max
  })
})

/**
 * Saves the signed-in, verified person's birth date. The person is read only from the session cookie, so nobody
 * can write to another account.
 */
export const updateBirthDate = createServerFn({ method: "POST" })
  .validator(updateBirthDateSchema)
  .handler(async ({ data }): Promise<void> => {
    const viewer = await requireEligibleViewer()
    const updated = await updateAccountBirthDate(viewer.githubId, data.birthDate)
    if (!updated) throw new Error("account:not-eligible")
    markListStale()
    // Everything saved here shows on the public profile: the owner sees it on the next load.
    await purgePlayerPages([viewer.login], "delete")
  })

/**
 * Saves the signed-in, verified person's city, gender, dream team and favorite team; only the fields sent change.
 * The person is read from the session cookie. They can't add themselves to their squad; a player not in the list can't be picked.
 */
export const updateProfileDetails = createServerFn({ method: "POST" })
  .validator(profileDetailsSchema)
  .handler(async ({ data }): Promise<void> => {
    const viewer = await requireEligibleViewer()
    if (data.dreamTeam?.includes(viewer.login.toLowerCase()))
      throw new Error("account:dream-team-self")
    // Persistent card face: the GitHub Star card only for those in the program, the team card while a favorite team is selected.
    if (data.cardFace === "github-star" && !isGithubStar(viewer.login))
      throw new Error("account:card-face-not-allowed")
    const team = data.favoriteTeam !== undefined ? data.favoriteTeam : viewer.favoriteTeam
    if (data.cardFace === "team" && !team) throw new Error("account:card-face-not-allowed")
    const result = await updateAccountProfileDetails(viewer.githubId, data)
    if (result === "not-eligible") throw new Error("account:not-eligible")
    if (result === "unknown-player") throw new Error("account:dream-team-unknown-player")
    if (result === "rate-limit") throw new Error("account:rate-limit")
    markListStale()
    // Everything saved here shows on the public profile: the owner sees it on the next load.
    await purgePlayerPages([viewer.login], "delete")
  })

/** Closes the profile setup box for the signed-in owner on every device. */
export const dismissProfileSetup = createServerFn({ method: "POST" }).handler(
  async (): Promise<void> => {
    const viewer = await requireViewer()
    await dismissAccountProfileSetup(viewer.githubId)
  }
)

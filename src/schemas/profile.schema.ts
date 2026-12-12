import { z } from "zod"

import { CARD_FACES, GENDERS } from "@/constants/account.constants"
import { COUNTRIES } from "@/constants/player-country.constants"
import { CITY_LENGTH, DREAM_TEAM_SIZE } from "@/constants/profile.constants"
import { TEAMS } from "@/constants/team.constants"
import { usernameSchema } from "@/schemas/player.schema"

import * as m from "@/paraglide/messages.js"

const CITY_PATTERN = /^\p{L}[\p{L}\p{M} '’-]*$/u

/** Brings the typed city name to the stored form: Unicode NFC, single spaces, no leading or trailing spaces. */
const normalizeCity = (value: string) => value.normalize("NFC").replace(/\s+/g, " ").trim()

/** Empty text means "no city"; non-empty text must meet the letter rule and length limit. */
const citySchema = z
  .string()
  .transform(normalizeCity)
  .refine(
    (value) =>
      value === "" ||
      (value.length >= CITY_LENGTH.min &&
        value.length <= CITY_LENGTH.max &&
        CITY_PATTERN.test(value)),
    { error: () => m.city_invalid() }
  )

const dreamTeamSchema = z
  .array(usernameSchema.transform((login) => login.toLowerCase()))
  .max(DREAM_TEAM_SIZE)
  .refine((logins) => new Set(logins).size === logins.length)

/** The profile form on the settings page. An empty birth date counts as "unchanged". */
export const profileFormSchema = z.object({
  country: z.enum(COUNTRIES).nullable(),
  birthDate: z.union([z.literal(""), z.iso.date()]),
  city: citySchema,
  gender: z.enum(GENDERS).nullable(),
  dreamTeam: dreamTeamSchema,
  favoriteTeam: z.enum(TEAMS).nullable(),
  cardFace: z.enum(CARD_FACES).nullable()
})

export type ProfileFormInput = z.input<typeof profileFormSchema>
export type ProfileFormValues = z.output<typeof profileFormSchema>

/**
 * Optional profile details sent to the server; only changed fields are sent.
 * An empty city is stored as `null`.
 */
export const profileDetailsSchema = z
  .object({
    city: citySchema.transform((value) => (value === "" ? null : value)),
    gender: z.enum(GENDERS).nullable(),
    dreamTeam: dreamTeamSchema,
    favoriteTeam: z.enum(TEAMS).nullable(),
    cardFace: z.enum(CARD_FACES).nullable()
  })
  .partial()

export type ProfileDetailsInput = z.input<typeof profileDetailsSchema>

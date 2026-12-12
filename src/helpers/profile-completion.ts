/** The profile details the completion meter counts, in the order the settings steps ask for them. */
export const PROFILE_COMPLETION_FIELDS = [
  "favoriteTeam",
  "country",
  "city",
  "birthDate",
  "dreamTeam"
] as const

export type ProfileCompletionField = (typeof PROFILE_COMPLETION_FIELDS)[number]

type ProfileCompletionInput = {
  favoriteTeam: string | null
  /** The country the card shows: the chosen one, or the one read from the GitHub location. */
  country: string | null | undefined
  city: string
  birthDate: string
  dreamTeam: readonly string[]
}

export type ProfileCompletion = {
  done: number
  total: number
  /** Rounded down, so 100 means every field is really filled. */
  percent: number
  missing: ProfileCompletionField[]
}

/**
 * How much of the profile is filled. Gender is left out on purpose: "rather not say" is a full answer, so it
 * must never hold the meter below 100. A country read from GitHub counts, as the card already shows it.
 */
export function profileCompletion(input: ProfileCompletionInput): ProfileCompletion {
  const filled: Record<ProfileCompletionField, boolean> = {
    favoriteTeam: input.favoriteTeam !== null,
    country: Boolean(input.country),
    city: input.city.trim() !== "",
    birthDate: input.birthDate !== "",
    dreamTeam: input.dreamTeam.length > 0
  }
  const missing = PROFILE_COMPLETION_FIELDS.filter((field) => !filled[field])
  const total = PROFILE_COMPLETION_FIELDS.length
  const done = total - missing.length
  return { done, total, percent: Math.floor((done / total) * 100), missing }
}

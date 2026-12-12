import { zodResolver } from "@hookform/resolvers/zod"
import { maskResolver } from "@virastack/mask"
import { useForm } from "react-hook-form"

import type { CardFace, Gender } from "@/constants/account.constants"
import type { CountryCode } from "@/constants/player-country.constants"
import { CITY_MASK } from "@/constants/profile.constants"
import type { Team } from "@/constants/team.constants"
import { profileFormSchema } from "@/schemas/profile.schema"
import type { ProfileFormInput, ProfileFormValues } from "@/schemas/profile.schema"

/** Masked fields in the form; both `useViraMask` and the parser read the same definition. */
export const PROFILE_MASKS = { city: CITY_MASK } as const

type SavedProfile = {
  country?: CountryCode
  birthDate: string | null
  city: string | null
  gender: Gender | null
  dreamTeam: string[]
  favoriteTeam?: Team | null
  cardFace?: CardFace | null
}

/** Profile form opened with saved details. An empty birth date and an empty city mean "not entered". */
export function useProfileForm(saved: SavedProfile) {
  return useForm<ProfileFormInput, unknown, ProfileFormValues>({
    resolver: maskResolver(PROFILE_MASKS, zodResolver(profileFormSchema)),
    defaultValues: {
      country: saved.country ?? null,
      birthDate: saved.birthDate ?? "",
      city: saved.city ?? "",
      gender: saved.gender,
      dreamTeam: saved.dreamTeam,
      favoriteTeam: saved.favoriteTeam ?? null,
      cardFace: saved.cardFace ?? null
    }
  })
}

import type { CardOccasion } from "@/types/card-preview.types"
import type { ListPlayer } from "@/types/player.types"
import type { CountryCode } from "@/constants/player-country.constants"

import type { PublicViewer } from "@/api/auth.functions"

/** The owner's first-visit setup on their profile: the account feature draws it, the profile places it. */
export type ProfileSetupProps = {
  player: ListPlayer
  viewer: PublicViewer | null
  /** Development preview: every step works, nothing is saved. */
  preview: boolean
  /** Shows the picked team's card on the profile before and after it's saved. */
  onPreviewFace: (face: CardOccasion | null) => void
  /** Shows the picked country's flag on the card; `null` is "from GitHub", `undefined` drops the preview. */
  onPreviewCountry: (country: CountryCode | null | undefined) => void
  onClose: () => void
}

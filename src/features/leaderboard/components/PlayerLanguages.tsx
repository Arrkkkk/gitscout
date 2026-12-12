import type { ListPlayer } from "@/types/player.types"
import type { Language } from "@/constants/language.constants"

import { shownLanguages } from "@/helpers/player-language"

import { LanguageIcon } from "@/components/shared/icons/LanguageIcon"

type PlayerLanguagesProps = {
  player: Pick<ListPlayer, "languages" | "topLanguage">
  /** The language the list is filtered by; shown instead of the biggest one, so every row shows why it matched. */
  filtered?: Language
}

/**
 * The icon of the player's biggest language, labelled with that language only. One icon per row, since rows
 * with one and two side by side never line up.
 */
export function PlayerLanguages({ player, filtered }: PlayerLanguagesProps) {
  const languages = shownLanguages(player)
  const main = languages.find((language) => language === filtered) ?? languages[0]
  if (!main) return <span className="text-muted-foreground">–</span>
  return (
    <span role="img" aria-label={main} title={main} className="inline-flex align-middle">
      <LanguageIcon name={main} className="size-5" />
    </span>
  )
}

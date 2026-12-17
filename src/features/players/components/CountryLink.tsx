import { Link } from "@tanstack/react-router"

import type { ListPlayer } from "@/types/player.types"
import { COUNTRY_FLAG_URLS, FLAG_CLASS } from "@/constants/country-flag.constants"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"
import { countryName, playerCountry } from "@/helpers/player-country"

import { FlagImage } from "@/components/shared/FlagImage"
import * as m from "@/paraglide/messages.js"

/** The player's country as a small link to the leaderboard filtered to it; nothing when it's unknown. */
export function CountryLink({
  player
}: {
  player: Pick<ListPlayer, "login" | "country" | "claimedCountry">
}) {
  const country = playerCountry(player)
  if (!country) return null
  const name = countryName(country)

  return (
    <Link
      to="/{-$lang}/leaderboard"
      params={{ lang: getLangParam() }}
      search={{ country: country.toLowerCase() }}
      onClick={() => trackEvent({ name: "cta_clicked", placement: "profile_country" })}
      aria-label={m.country_leaderboard({ country: name })}
      className="inline-flex min-h-6 items-center gap-1.5 rounded-sm text-xs text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <FlagImage src={COUNTRY_FLAG_URLS[country]} className={FLAG_CLASS} />
      {name}
    </Link>
  )
}

import { Link } from "@tanstack/react-router"
import { BadgeCheck, Star } from "lucide-react"
import { cn } from "cn"

import type { ListPlayer } from "@/types/player.types"
import { COUNTRY_FLAG_URLS, FLAG_CLASS } from "@/constants/country-flag.constants"

import { avatarSrc } from "@/helpers/avatar-src"
import { fitCardName } from "@/helpers/card/card-name"
import { creatorCardFor, creatorCardVars, creatorHonorWish } from "@/helpers/card/creator-card"
import { isGithubStar } from "@/helpers/github-star"
import { getLangParam } from "@/helpers/localized-url"
import { countryName, playerCountry } from "@/helpers/player-country"

import { FlagImage } from "@/components/shared/FlagImage"
import { CreatorIcon } from "@/components/shared/icons/CreatorIcon"
import * as m from "@/paraglide/messages.js"

const CORNER_BADGE_CLASS =
  "flex size-4 items-center justify-center rounded-full bg-black/75 ring-1 ring-white/30"

type MiniPlayerCardProps = {
  player: ListPlayer
  /** Off where every card shares a country, such as a country page: the same flag on each adds nothing. */
  showFlag?: boolean
}

/** A small card linking to a profile, used by the card strips. */
export function MiniPlayerCard({ player, showFlag = true }: MiniPlayerCardProps) {
  const country = showFlag ? playerCountry(player) : undefined
  const creator = creatorCardFor(player.login)
  return (
    <Link
      to="/{-$lang}/u/$username"
      params={{ lang: getLangParam(), username: player.login }}
      aria-label={m.duel_open_card({ name: player.name })}
      data-rarity={player.rarity}
      data-creator={creator}
      style={creator ? creatorCardVars(creator) : undefined}
      className="scout-card card-lift flex rounded-xl p-1 outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <span className="scout-card-inner relative flex w-full flex-col items-center gap-1.5 rounded-lg px-2 py-3">
        {/* Avatar stays centered; the flag sits top left, the verified mark and GitHub Star badge top right, in the corner gaps so they do not push the flow. */}
        {country ? (
          <FlagImage
            src={COUNTRY_FLAG_URLS[country]}
            label={countryName(country)}
            title={countryName(country)}
            className={cn(FLAG_CLASS, "absolute top-2 left-2 h-3")}
          />
        ) : null}
        {/* Verified sits left of the creator or GitHub Star badge, so neither hides the other. */}
        {player.verified || creator || isGithubStar(player.login) ? (
          <span className="absolute top-1.5 right-1.5 flex gap-0.5">
            {player.verified ? (
              <span
                role="img"
                aria-label={m.verified_label()}
                title={m.verified_label()}
                className="flex size-4 items-center justify-center"
              >
                <BadgeCheck aria-hidden className="size-4 text-verified" />
              </span>
            ) : null}
            {creator ? (
              <span
                role="img"
                aria-label={creatorHonorWish(creator)}
                title={creatorHonorWish(creator)}
                className={CORNER_BADGE_CLASS}
              >
                <CreatorIcon creator={creator} size={10} />
              </span>
            ) : isGithubStar(player.login) ? (
              <span
                role="img"
                aria-label={m.github_star()}
                title={m.github_star()}
                className={CORNER_BADGE_CLASS}
              >
                <Star aria-hidden className="size-2.5 fill-github-star text-github-star" />
              </span>
            ) : null}
          </span>
        ) : null}
        <img
          src={avatarSrc(player.avatarUrl, 48)}
          alt=""
          width={48}
          height={48}
          loading="lazy"
          className="size-12 rounded-full bg-muted"
        />
        <span className="w-full truncate text-center text-xs font-semibold">
          {fitCardName(player.name, "mini")}
        </span>
        <span className="font-mono text-lg leading-none font-bold tabular-nums">{player.ovr}</span>
      </span>
    </Link>
  )
}

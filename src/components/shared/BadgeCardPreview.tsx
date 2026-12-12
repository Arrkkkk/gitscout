import type { ListPlayer } from "@/types/player.types"
import { BADGE_CARD_SIZES, BADGE_SIGNATURE } from "@/constants/badge.constants"
import { COUNTRY_FLAG_URLS } from "@/constants/country-flag.constants"
import type { BadgeCardSize, BadgeLocale } from "@/schemas/badge.schema"

import { playerCountry } from "@/helpers/player-country"

import { OgPlayerCard } from "@/components/shared/player/OgPlayerCard"
import { OgPlayerCardMedium } from "@/components/shared/player/OgPlayerCardMedium"
import * as m from "@/paraglide/messages.js"

type BadgeCardPreviewProps = {
  player: ListPlayer
  size: BadgeCardSize
  locale: BadgeLocale
  /** On-screen width of the preview; the card scales to it. */
  width: number
}

/**
 * Instant preview of the README card badge. Instead of waiting for the server's PNG, the same Satori
 * components are drawn in the browser with the data we already have. To match the PNG exactly, Satori's
 * (Yoga) defaults are mimicked: padding is added to the size (content-box), items don't shrink
 * (flex-shrink 0) and line height is normal.
 */
export function BadgeCardPreview({ player, size, locale, width }: BadgeCardPreviewProps) {
  const natural = BADGE_CARD_SIZES[size]
  const scale = width / natural.width
  // The site's hashed flag files: the embedded SVGs the PNG uses would bundle every flag in the browser.
  const country = playerCountry(player)
  const flag = country ? COUNTRY_FLAG_URLS[country] : undefined

  return (
    <div
      role="img"
      aria-label={m.readme_badge_preview({ username: player.login })}
      style={{ width, height: Math.round(natural.height * scale) }}
      className="shrink-0"
    >
      <div
        aria-hidden
        lang={locale}
        style={{ width: natural.width, transform: `scale(${scale})`, transformOrigin: "top left" }}
        className="flex font-mono leading-[normal] [&_*]:box-content [&_*]:shrink-0"
      >
        {size === "medium" ? (
          <OgPlayerCardMedium
            player={player}
            avatar={player.avatarUrl}
            locale={locale}
            flag={flag}
          />
        ) : (
          <OgPlayerCard
            player={player}
            avatar={player.avatarUrl}
            signature={BADGE_SIGNATURE}
            locale={locale}
            flag={flag}
          />
        )}
      </div>
    </div>
  )
}

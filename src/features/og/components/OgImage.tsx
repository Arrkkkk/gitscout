import type { ListPlayer } from "@/types/player.types"
import { RARITY_COLORS } from "@/constants/og-rarity.constants"

import { OG_FONT_FAMILY } from "@/lib/og-image"
import { drawableName, fitCardName } from "@/helpers/card/card-name"
import { rarityLabel } from "@/helpers/player-text"

import { OgPlayerCard } from "@/components/shared/player/OgPlayerCard"
import { OgLink } from "@/features/og/components/OgLink"
import * as m from "@/paraglide/messages.js"

/**
 * Link preview (1200×630). Rendered with Satori: only flex layout and inline styles are supported.
 * Frequently changing data such as rank is left out on purpose, so a stale image in a shared post is not wrong.
 */

type OgImageProps = { player: ListPlayer; avatar: string | null }

export function OgImage({ player, avatar }: OgImageProps) {
  const colors = RARITY_COLORS[player.rarity]
  const name = fitCardName(drawableName(player.name, player.login), "full")

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        gap: 64,
        padding: "0 72px",
        backgroundColor: "#0b0b0c",
        backgroundImage: `radial-gradient(circle at 300px 315px, ${colors.frame[1]}55, transparent 380px)`,
        color: "#fafafa",
        fontFamily: OG_FONT_FAMILY
      }}
    >
      <OgPlayerCard player={player} avatar={avatar} />

      <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 22 }}>
        <div
          style={{
            display: "flex",
            fontSize: 22,
            fontWeight: 800,
            letterSpacing: 4,
            color: "#d8d8d8"
          }}
        >
          GITSCOUT
        </div>
        {/* The name is the headline: in a small feed preview the card's own text is too small to read. */}
        <div
          style={{
            display: "flex",
            fontSize: nameSize(name),
            fontWeight: 800,
            lineHeight: 1.1,
            letterSpacing: -0.5,
            maxWidth: 620
          }}
        >
          {name}
        </div>
        <div style={{ display: "flex", fontSize: 24, color: "#a3a3a3" }}>
          {m.og_meta({ rarity: rarityLabel(player.rarity), position: player.position })}
        </div>
        <div style={{ display: "flex", marginTop: 18 }}>
          <OgLink />
        </div>
      </div>
    </div>
  )
}

/** Long names step down so they stay on one or two lines next to the card. */
function nameSize(name: string): number {
  if (name.length <= 14) return 64
  if (name.length <= 22) return 52
  return 42
}

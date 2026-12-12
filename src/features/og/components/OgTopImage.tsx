import type { ReactNode } from "react"

import type { RankedPlayer, Top } from "@/types/player.types"
import { RARITY_COLORS } from "@/constants/og-rarity.constants"

import { OG_FONT_FAMILY, OG_SIZE } from "@/lib/og-image"
import { drawableName } from "@/helpers/card/card-name"
import { topName } from "@/helpers/leaderboard/top-text"

import { OgBrand } from "@/features/og/components/OgBrand"
import { OgFace } from "@/features/og/components/OgFace"
import { OgFlag } from "@/features/og/components/OgFlag"
import { OgLink } from "@/features/og/components/OgLink"
import { OG_MUTED } from "@/features/og/constants/og.constants"
import * as m from "@/paraglide/messages.js"

/**
 * Link preview for a top page (1200×630), centered: the brand line, the country with its flag or the
 * language's name, then its developers as faces, biggest at the top of the ranking and smaller further down, so
 * "top 100" reads as a crowd. The same layout serves open and locked pages. Drawn with Satori:
 * flex layout and inline styles only.
 */

/**
 * Rows of faces from the top of the ranking down: how many fit in each row and how big they are.
 * The first row also shows ratings and names. Satori adds the ring to the size, so the counts are
 * worked out with it to keep every row within 1008px: a 96px margin on each side, since platforms crop
 * previews at the edges.
 */
const TIERS = [
  { count: 4, size: 104, gap: 12 },
  { count: 13, size: 60, gap: 10 },
  { count: 16, size: 48, gap: 10 },
  { count: 20, size: 38, gap: 8 }
] as const

/** Width of one of the top four: the face, its ring and room for a name next to it. */
const LEADER_WIDTH = 243

/** How many faces the preview draws. */
export const OG_TOP_FACES = TIERS.reduce((sum, tier) => sum + tier.count, 0)

/** Avatar size to fetch for the face at `index`: the top four are drawn big, the rest small. */
export const ogTopAvatarSize = (index: number) => (index < TIERS[0].count ? 224 : 120)

type OgTopImageProps = {
  top: Top
  /** Avatars of `top.players` in order, up to `OG_TOP_FACES`. */
  avatars: (string | null)[]
}

export function OgTopImage({ top, avatars }: OgTopImageProps) {
  const name = topName(top)
  const rows = splitIntoTiers(top.players)

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: 22,
        backgroundColor: "#0b0b0c",
        backgroundImage: "radial-gradient(circle at 600px 330px, #1c1c22, #0b0b0c 560px)",
        color: "#fafafa",
        fontFamily: OG_FONT_FAMILY
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Centered>
          <OgBrand label={m.footer_top()} />
        </Centered>
        <Centered>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            {top.kind === "country" ? <OgFlag country={top.country} /> : null}
            <div style={{ display: "flex", fontSize: titleSize(name), fontWeight: 800 }}>
              {name}
            </div>
          </div>
        </Centered>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {rows.map(({ players, size, gap, offset }, tier) => (
          <Centered key={offset}>
            <div style={{ display: "flex", gap, marginBottom: tier === 0 ? 8 : 0 }}>
              {players.map((player, index) =>
                tier === 0 ? (
                  <Leader key={player.login} player={player} avatar={avatars[index] ?? null} />
                ) : (
                  <OgFace
                    key={player.login}
                    rarity={player.rarity}
                    avatar={avatars[offset + index] ?? null}
                    size={size}
                  />
                )
              )}
            </div>
          </Centered>
        ))}
      </div>

      <Centered>
        <OgLink />
      </Centered>
    </div>
  )
}

/**
 * A full-width row that centers its content. Every row sets its own width: Satori otherwise sizes a
 * row from its widest sibling, and centered content drifts off the middle.
 */
function Centered({ children }: { children: ReactNode }) {
  return (
    <div style={{ display: "flex", justifyContent: "center", width: OG_SIZE.width }}>
      {children}
    </div>
  )
}

/** Long names step down so they stay on one line next to the flag. */
function titleSize(name: string): number {
  if (name.length <= 24) return 44
  if (name.length <= 34) return 36
  return 30
}

type TierRow = { players: RankedPlayer[]; size: number; gap: number; offset: number }

function splitIntoTiers(players: RankedPlayer[]): TierRow[] {
  const rows: TierRow[] = []
  let offset = 0
  for (const tier of TIERS) {
    const row = players.slice(offset, offset + tier.count)
    if (row.length === 0) break
    rows.push({ players: row, size: tier.size, gap: tier.gap, offset })
    offset += tier.count
  }
  return rows
}

/** One of the top four: a big face with its rating on a chip in the card's colors, the rank and name. */
function Leader({ player, avatar }: { player: RankedPlayer; avatar: string | null }) {
  const colors = RARITY_COLORS[player.rarity]
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, width: LEADER_WIDTH }}>
      <OgFace rarity={player.rarity} avatar={avatar} size={TIERS[0].size} />
      <div style={{ display: "flex", flexDirection: "column", gap: 8, width: 119 }}>
        {/* Built like the site's rating chip: the card's frame around its face, so the ink always contrasts. */}
        <div
          style={{
            display: "flex",
            alignSelf: "flex-start",
            padding: 2,
            borderRadius: 9,
            backgroundImage: `linear-gradient(145deg, ${colors.frame[0]}, ${colors.frame[1]})`
          }}
        >
          <div
            style={{
              display: "flex",
              padding: "2px 8px",
              borderRadius: 7,
              fontSize: 18,
              fontWeight: 800,
              color: colors.ink,
              backgroundImage: `linear-gradient(135deg, ${colors.face[0]}, ${colors.face[1]})`
            }}
          >
            {String(player.ovr)}
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 14, fontWeight: 800, color: OG_MUTED }}>
          #{player.rank}
        </div>
        <div
          style={{
            display: "block",
            fontSize: 13,
            fontWeight: 700,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis"
          }}
        >
          {drawableName(player.name, player.login)}
        </div>
      </div>
    </div>
  )
}

import type { League, LeagueMember } from "@/types/league.types"

import { OG_FONT_FAMILY } from "@/lib/og-image"
import { drawableName } from "@/helpers/card/card-name"

import { OgBrand } from "@/features/og/components/OgBrand"
import { OgFace } from "@/features/og/components/OgFace"
import { OgLink } from "@/features/og/components/OgLink"
import { OG_DIM, OG_GOLD, OG_MUTED } from "@/features/og/constants/og.constants"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

/**
 * Link preview for a friend league (1200×630): the league's name on the left with everyone below the
 * top five as a crowd of faces, and the top five as a table with points on the right. A seat that is
 * still free shows as a dashed "+": in the table while it has room, in the crowd after that.
 * Drawn with Satori: flex layout and inline styles only.
 */

const DASH = "#4a4a52"

/** Rows in the table; everyone after them joins the crowd. */
const OG_LEAGUE_ROWS = 5

/** The crowd is five faces wide. Satori adds the ring to the size: 52 + 2×3 = 58 per face. */
const CROWD_FACE = 52
const CROWD_GAP = 10
const CROWD_WIDTH = 5 * (CROWD_FACE + 6) + 4 * CROWD_GAP

/** Avatar size to fetch for the member at `index`: table faces are drawn bigger than the crowd's. */
export const ogLeagueAvatarSize = (index: number) => (index < OG_LEAGUE_ROWS ? 112 : 104)

type OgLeagueImageProps = {
  league: League
  /** Avatars of `league.members` in order. */
  avatars: (string | null)[]
}

export function OgLeagueImage({ league, avatars }: OgLeagueImageProps) {
  const locale = getLocale()
  const members = league.members.map((member, index) => ({
    member,
    avatar: avatars[index] ?? null
  }))
  const rows = members.slice(0, OG_LEAGUE_ROWS)
  const crowd = members.slice(OG_LEAGUE_ROWS)
  const max = Math.max(0, ...league.members.map((member) => member.points ?? 0))
  // Same rule as the page: nobody leads alone, or before anyone has scored.
  const hasLeader = league.members.length > 1 && max > 0
  const freeRow = !league.full && rows.length < OG_LEAGUE_ROWS
  const freeFace = !league.full && !freeRow
  const name = leagueName(league.name)
  const month = new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC"
  }).format(new Date(`${league.month}T00:00:00Z`))

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        backgroundColor: "#0b0b0c",
        backgroundImage: "radial-gradient(circle at 600px 330px, #1c1c22, #0b0b0c 560px)",
        color: "#fafafa",
        fontFamily: OG_FONT_FAMILY
      }}
    >
      {/* A fixed box instead of padding: Satori sizes a padded 100% box past the image's edge. */}
      <div style={{ display: "flex", width: 1040, height: 502, margin: "64px 80px", gap: 56 }}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: 420
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
            <OgBrand label={m.league_title()} fontSize={16} slashMargin={10} />
            <div
              style={{
                display: "flex",
                fontSize: titleSize(name),
                fontWeight: 800,
                lineHeight: 1.08
              }}
            >
              {name}
            </div>
            <div style={{ display: "flex", fontSize: 20, color: OG_MUTED }}>
              {`${month} · ${m.league_members({ count: league.members.length })}`}
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            {crowd.length > 0 || freeFace ? (
              <div
                style={{ display: "flex", flexWrap: "wrap", width: CROWD_WIDTH, gap: CROWD_GAP }}
              >
                {crowd.map(({ member, avatar }) => (
                  <OgFace
                    key={member.login}
                    rarity={member.player.rarity}
                    avatar={avatar}
                    size={CROWD_FACE}
                  />
                ))}
                {freeFace ? <FreeSeat size={CROWD_FACE + 6} /> : null}
              </div>
            ) : null}
            <OgLink />
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            width: 564,
            gap: 10
          }}
        >
          {rows.map(({ member, avatar }) => (
            <Row
              key={member.login}
              member={member}
              avatar={avatar}
              max={max}
              leads={hasLeader && member.rank === 1}
            />
          ))}
          {freeRow ? <FreeRow /> : null}
        </div>
      </div>
    </div>
  )
}

/** The name as the font can draw it; a name of only emoji falls back to "Friend league". */
function leagueName(name: string): string {
  const drawable = drawableName(name, "")
  return drawable === "@" ? m.league_title() : drawable
}

/** The left column is 420px wide; longer names step down and wrap onto a second line. */
function titleSize(name: string): number {
  if (name.length <= 11) return 64
  if (name.length <= 20) return 52
  return 40
}

type RowProps = { member: LeagueMember; avatar: string | null; max: number; leads: boolean }

/** One of the top five: rank (a crown for the leader), face, name with a points bar, and points. */
function Row({ member, avatar, max, leads }: RowProps) {
  const share = max > 0 ? ((member.points ?? 0) / max) * 100 : 0
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 16,
        padding: "12px 18px",
        borderRadius: 16,
        backgroundColor: leads ? "rgba(246,215,124,0.10)" : "rgba(255,255,255,0.04)",
        border: `1px solid ${leads ? "rgba(246,215,124,0.35)" : "rgba(255,255,255,0.07)"}`
      }}
    >
      <div
        style={{
          display: "flex",
          width: 28,
          justifyContent: "center",
          fontSize: 20,
          fontWeight: 800,
          color: OG_MUTED
        }}
      >
        {leads ? <Crown /> : String(member.rank)}
      </div>
      <OgFace rarity={member.player.rarity} avatar={avatar} size={leads ? 56 : 48} />
      <div style={{ display: "flex", flexDirection: "column", width: 290, gap: 8 }}>
        <div
          style={{
            display: "block",
            fontSize: 21,
            fontWeight: 700,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis"
          }}
        >
          {drawableName(member.player.name, member.login)}
        </div>
        <div
          style={{
            display: "flex",
            height: 6,
            borderRadius: 3,
            backgroundColor: "rgba(255,255,255,0.08)"
          }}
        >
          <div
            style={{
              display: "flex",
              width: `${share}%`,
              borderRadius: 3,
              backgroundColor: leads ? OG_GOLD : "#8b8b8b"
            }}
          />
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginLeft: "auto" }}>
        <div
          style={{
            display: "flex",
            fontSize: 26,
            fontWeight: 800,
            color: leads ? OG_GOLD : "#fafafa"
          }}
        >
          {member.points === null ? "—" : String(member.points)}
        </div>
        <div style={{ display: "flex", fontSize: 14, color: OG_MUTED }}>{m.league_points()}</div>
      </div>
    </div>
  )
}

/** The table's last row while the league has room for more than its members. */
function FreeRow() {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 16,
        padding: "12px 18px",
        borderRadius: 16,
        border: `2px dashed #3a3a42`
      }}
    >
      <div style={{ display: "flex", width: 28 }} />
      <FreeSeat size={50} />
      <div style={{ display: "flex", fontSize: 21, fontWeight: 700, color: OG_DIM }}>
        {m.league_empty_seat()}
      </div>
    </div>
  )
}

/** A dashed circle with a plus; `size` includes the border, unlike a face's. */
function FreeSeat({ size }: { size: number }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: size - 4,
        height: size - 4,
        borderRadius: 999,
        border: `2px dashed ${DASH}`
      }}
    >
      <svg
        width={22}
        height={22}
        viewBox="0 0 24 24"
        fill="none"
        stroke={OG_DIM}
        strokeWidth={2}
        strokeLinecap="round"
      >
        <path d="M12 5v14M5 12h14" />
      </svg>
    </div>
  )
}

function Crown() {
  return (
    <svg
      width={24}
      height={24}
      viewBox="0 0 24 24"
      fill={OG_GOLD}
      stroke={OG_GOLD}
      strokeWidth={1.5}
      strokeLinejoin="round"
    >
      <path d="M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z" />
      <path d="M5 21h14" fill="none" />
    </svg>
  )
}

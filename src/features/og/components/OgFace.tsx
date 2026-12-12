import type { Rarity } from "@/types/player.types"
import { RARITY_COLORS } from "@/constants/og-rarity.constants"

type OgFaceProps = { rarity: Rarity; avatar: string | null; size: number }

/**
 * A round face ringed in the card's color, so a crowd of faces still shows Icon, Gold, Silver and Bronze.
 * The 4px ring applies only to faces of 100px or more.
 */
export function OgFace({ rarity, avatar, size }: OgFaceProps) {
  const ring = RARITY_COLORS[rarity].frame[0]
  const border = size >= 100 ? 4 : size >= 50 ? 3 : 2
  return avatar ? (
    <img
      src={avatar}
      width={size}
      height={size}
      style={{ borderRadius: 999, border: `${border}px solid ${ring}` }}
    />
  ) : (
    <div
      style={{
        display: "flex",
        width: size,
        height: size,
        borderRadius: 999,
        border: `${border}px solid ${ring}`,
        backgroundColor: "#262626"
      }}
    />
  )
}

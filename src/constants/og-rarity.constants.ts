import type { Rarity } from "@/types/player.types"

export const RARITY_COLORS: Record<
  Rarity,
  {
    frame: [string, string]
    face: [string, string]
    ink: string
    muted: string
    /** Colour of the rating, as `--card-accent` on the site: gold on Icon, the ink elsewhere. */
    accent: string
  }
> = {
  icon: {
    frame: ["#f6dc8c", "#a8832a"],
    face: ["#26242b", "#060607"],
    ink: "#f7f1e1",
    muted: "rgba(247,241,225,0.7)",
    accent: "#f3d27a"
  },
  gold: {
    frame: ["#fff1b3", "#b0820f"],
    face: ["#fde68a", "#e6b843"],
    ink: "#2e2100",
    muted: "rgba(46,33,0,0.74)",
    accent: "#2e2100"
  },
  silver: {
    frame: ["#f4f6f9", "#7f8996"],
    face: ["#f1f4f7", "#c2c9d2"],
    ink: "#161b22",
    muted: "rgba(22,27,34,0.72)",
    accent: "#161b22"
  },
  bronze: {
    frame: ["#f7d6b5", "#8f5428"],
    face: ["#f6d5b3", "#e3b68c"],
    ink: "#2b1406",
    muted: "rgba(43,20,6,0.74)",
    accent: "#2b1406"
  }
}

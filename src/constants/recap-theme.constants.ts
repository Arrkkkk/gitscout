/** The colour GitHub draws a busy day in: the "code" choice beside the card's own colour. */
export const RECAP_GREEN = "#39d353"
/** Volt, the sporty yellow-green the wide picture and the volt choice share: apart from every metal, silver included. */
export const RECAP_VOLT = "#c8f26b"

export type RecapThemeId = "rarity" | "paper" | "black" | "green" | "volt" | "graphite"

/**
 * One colour choice for a recap picture. `accent` paints the numbers, bars and glow, the card's rarity colour
 * when null; `ground` is the backdrop: dark with the colour's glow or flat, light paper with dark ink, or
 * pure black without the dots; `tiles` turns the bento's metal cells into plain dark ones; `swatch` is the
 * colour its button shows, the card's rarity colour when null.
 */
export type RecapTheme = {
  id: RecapThemeId
  accent: string | null
  ground: "glow" | "flat" | "paper" | "black"
  tiles: "metal" | "flat"
  swatch: string | null
}

const THEMES: Record<RecapThemeId, RecapTheme> = {
  rarity: { id: "rarity", accent: null, ground: "glow", tiles: "metal", swatch: null },
  paper: { id: "paper", accent: null, ground: "paper", tiles: "metal", swatch: "#f3f1ea" },
  black: { id: "black", accent: null, ground: "black", tiles: "metal", swatch: "#000" },
  green: { id: "green", accent: RECAP_GREEN, ground: "glow", tiles: "metal", swatch: RECAP_GREEN },
  volt: { id: "volt", accent: RECAP_VOLT, ground: "glow", tiles: "metal", swatch: RECAP_VOLT },
  graphite: {
    id: "graphite",
    accent: RECAP_GREEN,
    ground: "flat",
    tiles: "flat",
    swatch: "#2a2a2a"
  }
}

/** Whether the picture's text goes dark, on the light paper backdrop. */
export function darkInk(theme: RecapTheme): boolean {
  return theme.ground === "paper"
}

/**
 * The choices each picture offers, the card's own colours first. The card keeps its rarity in every choice,
 * so its picture changes the whole backdrop instead; the bento can drop its metal for one plain look.
 */
export const RECAP_THEMES = {
  showcase: [THEMES.rarity, THEMES.paper, THEMES.black],
  poster: [THEMES.rarity, THEMES.green, THEMES.volt],
  terminal: [THEMES.rarity, THEMES.green, THEMES.volt],
  bento: [THEMES.rarity, THEMES.graphite]
} as const satisfies Record<string, readonly RecapTheme[]>

/** The choice each picture opens on: volt where it has it, so the pictures match the wide one, and the light
 * paper on the card picture. */
export const RECAP_DEFAULT_THEMES = {
  showcase: THEMES.paper,
  poster: THEMES.volt,
  terminal: THEMES.volt,
  bento: THEMES.rarity
} as const satisfies Record<keyof typeof RECAP_THEMES, RecapTheme>

/** The four recap pictures, each with its own colour choices. */
export type RecapStyle = keyof typeof RECAP_THEMES

/** The four pictures in the order they are shown: the bento first, as the one picked most, the card last. */
export const RECAP_STYLES = [
  "bento",
  "poster",
  "terminal",
  "showcase"
] as const satisfies readonly RecapStyle[]

export const DEFAULT_RECAP_THEME = THEMES.rarity

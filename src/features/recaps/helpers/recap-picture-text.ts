import type { RecapStyle, RecapTheme } from "@/constants/recap-theme.constants"

import * as m from "@/paraglide/messages.js"

const STYLE_LABELS: Record<RecapStyle, () => string> = {
  showcase: m.recap_style_showcase,
  poster: m.recap_style_poster,
  terminal: m.recap_style_terminal,
  bento: m.recap_style_bento
}

/** A recap picture's name: Card, Poster, Terminal or Bento. */
export function recapStyleLabel(variant: RecapStyle): string {
  return STYLE_LABELS[variant]()
}

/**
 * A colour choice's name, one short word where it can be: the card's own colours by the rarity's name, and
 * the same colour by the same name in every picture.
 */
export function recapThemeLabel(theme: RecapTheme, rarity: string): string {
  switch (theme.id) {
    case "rarity":
      return rarity
    case "paper":
      return m.recap_theme_paper()
    case "black":
      return m.recap_theme_black()
    case "green":
      return m.recap_theme_green()
    case "volt":
      return m.recap_theme_volt()
    case "graphite":
      return m.recap_theme_graphite()
  }
}

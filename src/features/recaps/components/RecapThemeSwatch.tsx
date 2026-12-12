import type { RecapTheme } from "@/constants/recap-theme.constants"

import { cn } from "@/lib/utils"

type RecapThemeSwatchProps = {
  theme: RecapTheme
  label: string
  /** The card's rarity colour, for the choice that wears it. */
  tier: string
  selected: boolean
  onSelect: () => void
  /**
   * Where it sits: on the page, small with a ring set apart by the page's colour; in the story, larger with
   * an outline in the screen's ink, since the screen's colour changes under it.
   */
  surface?: "page" | "story"
}

/** One colour choice as a round swatch filled with its colour, with a gap between it and its ring when chosen. */
export function RecapThemeSwatch({
  theme,
  label,
  tier,
  selected,
  onSelect,
  surface = "page"
}: RecapThemeSwatchProps) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={selected}
      title={label}
      onClick={onSelect}
      style={{ backgroundColor: theme.swatch ?? tier }}
      className={cn(
        // The faint edge keeps a black or white swatch visible on a ground of the same colour.
        "relative cursor-pointer rounded-full shadow-[inset_0_0_0_1px_rgb(128_128_128/0.45)] outline-none",
        surface === "page"
          ? // The hit area stays a comfortable 24px around the small dot.
            cn(
              "size-4 after:absolute after:-inset-1 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              selected && "ring-1 ring-foreground ring-offset-[3px] ring-offset-background"
            )
          : // Large enough for a thumb; the outline sits clear of the swatch so its gap shows the screen.
            cn(
              "size-7 outline-offset-[3px] after:absolute after:-inset-2 focus-visible:outline-2 focus-visible:outline-(--ink)/60",
              selected && "outline-2 outline-(--ink)"
            )
      )}
    />
  )
}

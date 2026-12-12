import { DISPLAY_CURVE } from "@/constants/scoring.constants"

/** The lowest rating a card can show: the display curve never goes below its first point. */
export const RATING_FLOOR = DISPLAY_CURVE[0]?.[1] ?? 0

/** The highest rating a card can show: the display curve's last point. */
export const RATING_CEILING = DISPLAY_CURVE[DISPLAY_CURVE.length - 1]?.[1] ?? 100

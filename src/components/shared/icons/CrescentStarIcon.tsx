import { useId } from "react"
import type { ComponentProps } from "react"

import { STAR_POINTS } from "@/constants/star-shape.constants"

/**
 * Crescent and star. The crescent is drawn by cutting a smaller, offset circle out of the large circle with a mask;
 * the color comes from `currentColor`, so it works both in the card label and in the decorations.
 */
export function CrescentStarIcon(props: ComponentProps<"svg">) {
  const maskId = useId()
  return (
    <svg viewBox="0 0 40 32" fill="currentColor" {...props}>
      <mask id={maskId}>
        <rect width="40" height="32" fill="white" />
        <circle cx="17" cy="16" r="10.5" fill="black" />
      </mask>
      <circle cx="14" cy="16" r="13" mask={`url(#${maskId})`} />
      <polygon points={STAR_POINTS} transform="translate(21 8) scale(0.7) rotate(-18 12 12)" />
    </svg>
  )
}

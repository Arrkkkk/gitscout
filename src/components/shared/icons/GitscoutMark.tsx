import type { SVGProps } from "react"

import { GITSCOUT_MARK_PATH, GITSCOUT_MARK_VIEW_BOX } from "@/constants/gitscout-mark.constants"

/**
 * The site mascot in the current text colour, for printed surfaces such as the card's signature. It stands without
 * the logo's cards, which are too small to read there. Decorative: the address beside it names the site.
 * Drawn as JSX so Satori can render it too.
 */
export function GitscoutMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox={GITSCOUT_MARK_VIEW_BOX} aria-hidden {...props}>
      <path fillRule="evenodd" d={GITSCOUT_MARK_PATH} fill="currentColor" />
    </svg>
  )
}

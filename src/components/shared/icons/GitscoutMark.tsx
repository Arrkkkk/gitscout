import type { SVGProps } from "react"

/**
 * The site logo as a one-colour line mark in the current text colour, for printed surfaces such as the card's
 * signature. Decorative: the address beside it names the site. Drawn as JSX so Satori can render it too;
 * keep it in step with `GITSCOUT_MARK_SVG`, which the SVG badges use.
 */
export function GitscoutMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden {...props}>
      <rect
        x="3"
        y="3"
        width="58"
        height="58"
        rx="13"
        fill="none"
        stroke="currentColor"
        strokeWidth="5"
      />
      <circle cx="32" cy="27" r="11" fill="none" stroke="currentColor" strokeWidth="5" />
      <circle cx="22" cy="47" r="3.6" fill="currentColor" />
      <circle cx="32" cy="47" r="3.6" fill="currentColor" />
      <circle cx="42" cy="47" r="3.6" fill="currentColor" />
    </svg>
  )
}

import type { SVGProps } from "react"

/**
 * The site logo as a one-colour mark in the current text colour, for printed surfaces such as the card's
 * signature. Decorative: the address beside it names the site. Drawn as JSX so Satori can render it too;
 * keep it in step with `GITSCOUT_MARK_SVG`, which the SVG badges use.
 */
export function GitscoutMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden {...props}>
      <path
        d="M3.5 19L9 17.5V41zM60.5 19L55 17.5V41z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        fillRule="evenodd"
        d="M21 5h22a7 7 0 0 1 7 7v40a7 7 0 0 1-7 7H21a7 7 0 0 1-7-7V12a7 7 0 0 1 7-7zM20 25a12 12 0 1 0 24 0a12 12 0 1 0-24 0zM19.7 48a3.3 3.3 0 1 0 6.6 0a3.3 3.3 0 1 0-6.6 0zM28.7 48a3.3 3.3 0 1 0 6.6 0a3.3 3.3 0 1 0-6.6 0zM37.7 48a3.3 3.3 0 1 0 6.6 0a3.3 3.3 0 1 0-6.6 0z"
        fill="currentColor"
      />
      <circle cx="32" cy="21.5" r="4.6" fill="currentColor" />
      <path
        d="M24.2 31c2-2.4 4.5-3.2 7.8-3.2s5.8.8 7.8 3.2a9.8 9.8 0 0 1-15.6 0z"
        fill="currentColor"
      />
    </svg>
  )
}

import type { SVGProps } from "react"
import { useId } from "react"

/**
 * The header and footer logo, drawn inline so its parts can move inside a `site-logo` link (see tailwind.css). At rest
 * it looks the same as `public/logo-flat.svg`; change both together. Decorative: the link names the site.
 */
export function GitscoutLogo(props: SVGProps<SVGSVGElement>) {
  // The page holds two of these, and gradient ids must be unique in it.
  const id = useId()

  return (
    <svg viewBox="0 0 64 64" overflow="visible" aria-hidden {...props}>
      <defs>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbe7a3" />
          <stop offset="1" stopColor="#e3b745" />
        </linearGradient>
        <linearGradient id={`${id}-silver`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#eef0f3" />
          <stop offset="1" stopColor="#9aa1ab" />
        </linearGradient>
        <linearGradient id={`${id}-bronze`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e0a578" />
          <stop offset="1" stopColor="#9a5a33" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="14" fill="#16151a" />
      <rect
        x=".75"
        y=".75"
        width="62.5"
        height="62.5"
        rx="13.25"
        fill="none"
        stroke="#e3b745"
        strokeOpacity=".4"
        strokeWidth="1.5"
      />
      <g transform="rotate(-15 32 70)">
        <g className="site-logo-card [--fan:-5deg]">
          <rect x="16.5" y="11.5" width="31" height="43" rx="6.5" fill="#0b0a0d" />
          <rect x="18" y="13" width="28" height="40" rx="5" fill={`url(#${id}-bronze)`} />
        </g>
      </g>
      <g transform="rotate(15 32 70)">
        <g className="site-logo-card [--fan:5deg]">
          <rect x="16.5" y="11.5" width="31" height="43" rx="6.5" fill="#0b0a0d" />
          <rect x="18" y="13" width="28" height="40" rx="5" fill={`url(#${id}-silver)`} />
        </g>
      </g>
      <rect x="14" y="6" width="36" height="52" rx="8" fill="#0b0a0d" />
      <rect x="16" y="8" width="32" height="48" rx="6" fill={`url(#${id}-gold)`} />
      <g className="site-logo-mascot">
        <path fill="#111014" d="M36 20h4v8h4v12h-4v4h-4v-4h-8v4h-4v-4h-4V28h4v-4h12z" />
        <path className="site-logo-eyes" fill="#f0d078" d="M24 32h4v4h-4zM36 32h4v4h-4z" />
      </g>
    </svg>
  )
}

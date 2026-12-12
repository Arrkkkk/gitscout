import type { CSSProperties } from "react"

/** Staggers a child's entrance; the slide's CSS reads `--i`. */
export const step = (index: number): CSSProperties => ({ "--i": index })

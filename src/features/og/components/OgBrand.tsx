import { OG_DIM, OG_GOLD } from "@/features/og/constants/og.constants"
import { getLocale } from "@/paraglide/runtime.js"

type OgBrandProps = {
  /** Shown after the slash, upper-cased for the current locale. */
  label: string
  fontSize?: number
  /** Space on each side of the slash. */
  slashMargin?: number
}

/** The brand line of a link preview: "GITSCOUT / LABEL". */
export function OgBrand({ label, fontSize = 18, slashMargin = 12 }: OgBrandProps) {
  return (
    <div style={{ display: "flex", fontSize, fontWeight: 800, letterSpacing: 4, color: "#d8d8d8" }}>
      GITSCOUT
      <span style={{ color: OG_DIM, margin: `0 ${slashMargin}px` }}>/</span>
      <span style={{ color: OG_GOLD }}>{label.toLocaleUpperCase(getLocale())}</span>
    </div>
  )
}

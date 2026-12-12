import * as FLAG_SVGS from "country-flag-icons/string/3x2"
import { describe, expect, it } from "vitest"

import { COUNTRY_FLAG_URLS, ENGLAND_FLAG_URL } from "@/constants/country-flag.constants"
import { COUNTRIES } from "@/constants/player-country.constants"

const FLAG_SOURCES = import.meta.glob<string>("/src/assets/flags/*.svg", {
  query: "?raw",
  import: "default",
  eager: true
})

/** The package names England `GB_ENG`; the file is `GB-ENG.svg`. */
const packageFlag = (code: string) =>
  (FLAG_SVGS as Record<string, string | undefined>)[code.replace("-", "_")]

/** A built address is `/assets/TR-<hash>.svg`; Vitest keeps the dev form `/src/assets/flags/TR.svg?no-inline`. */
const SVG_URL = /\.svg(\?no-inline)?$/

describe("COUNTRY_FLAG_URLS", () => {
  it("has an svg address for every country and for England", () => {
    for (const country of COUNTRIES) {
      expect(COUNTRY_FLAG_URLS[country], country).toMatch(SVG_URL)
    }
    expect(ENGLAND_FLAG_URL).toMatch(SVG_URL)
  })

  it("keeps exactly the listed flags in src/assets/flags", () => {
    expect(Object.keys(FLAG_SOURCES)).toHaveLength(COUNTRIES.length + 1)
  })

  it("matches the package's flags, so pnpm flags:sync is up to date", () => {
    for (const [path, svg] of Object.entries(FLAG_SOURCES)) {
      const code = path.replace("/src/assets/flags/", "").replace(".svg", "")
      expect(svg, code).toBe(packageFlag(code))
    }
  })
})

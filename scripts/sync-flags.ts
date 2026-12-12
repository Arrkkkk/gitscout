// Copies the 3:2 flag SVGs of every listed country from country-flag-icons into src/assets/flags.
// No dependencies; run with `pnpm flags:sync` (`node scripts/sync-flags.ts`, Node's type stripping).
// The app imports these files as hashed URLs, so the flag components never reach the client bundle.

import { copyFile, mkdir, readdir, unlink } from "node:fs/promises"

import { COUNTRIES } from "../src/constants/player-country.constants.ts"

const SOURCE = "node_modules/country-flag-icons"
const TARGET = "src/assets/flags"
/** Flags shown outside the country list: England for the favourite team. */
const EXTRA = ["GB-ENG"]

const files = [...COUNTRIES, ...EXTRA]

await mkdir(TARGET, { recursive: true })

for (const code of files) {
  const source = `${SOURCE}/3x2/${code}.svg`
  try {
    await copyFile(source, `${TARGET}/${code}.svg`)
  } catch (error) {
    throw new Error(`No flag for ${code} at ${source}`, { cause: error })
  }
}
// The flags are MIT licensed; the notice travels with the copies.
await copyFile(`${SOURCE}/LICENSE`, `${TARGET}/LICENSE`)

const wanted = new Set(files.map((code) => `${code}.svg`))
const stale = (await readdir(TARGET)).filter((name) => name.endsWith(".svg") && !wanted.has(name))
await Promise.all(stale.map((name) => unlink(`${TARGET}/${name}`)))

console.warn(`${files.length} flags copied to ${TARGET}, ${stale.length} removed.`)

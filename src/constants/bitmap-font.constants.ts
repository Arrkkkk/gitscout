/** Accent marks the 3×5 font draws above or below a base letter. */
export type Accent = "dot" | "diaeresis" | "breve" | "cedilla"

export type BitmapFont = {
  width: number
  glyphs: Record<string, string[]>
  top: Record<Exclude<Accent, "cedilla">, string[]>
  bottom: string[]
}

/** Turkish letters drawn as a base letter with an accent. */
export const DECOMPOSE: Record<string, [string, Accent?, Accent?]> = {
  Ç: ["C", undefined, "cedilla"],
  Ğ: ["G", "breve"],
  İ: ["I", "dot"],
  Ö: ["O", "diaeresis"],
  Ş: ["S", undefined, "cedilla"],
  Ü: ["U", "diaeresis"]
}

/** Rows of each 3×5 glyph, top to bottom, three bits a row. */
export const SMALL_ROWS: Record<string, string> = {
  "0": "111101101101111",
  "1": "010110010010111",
  "2": "111001111100111",
  "3": "111001111001111",
  "4": "101101111001001",
  "5": "111100111001111",
  "6": "111100111101111",
  "7": "111001001001001",
  "8": "111101111101111",
  "9": "111101111001111",
  A: "010101111101101",
  B: "110101110101110",
  C: "011100100100011",
  D: "110101101101110",
  E: "111100110100111",
  F: "111100110100100",
  G: "011100101101011",
  H: "101101111101101",
  I: "111010010010111",
  J: "001001001101010",
  K: "101101110101101",
  L: "100100100100111",
  M: "101111111101101",
  N: "110101101101101",
  O: "010101101101010",
  P: "110101110100100",
  Q: "010101101110011",
  R: "110101110101101",
  S: "011100010001110",
  T: "111010010010010",
  U: "101101101101111",
  V: "101101101101010",
  W: "101101111111101",
  X: "101101010101101",
  Y: "101101010010010",
  Z: "111001010100111",
  ".": "000000000000010",
  "-": "000000111000000",
  "@": "010101111100011",
  " ": "000000000000000"
}

export const FONT_3X5: BitmapFont = {
  width: 3,
  top: { dot: [".#.", "..."], diaeresis: ["#.#", "..."], breve: ["###", "..."] },
  bottom: [".#."],
  glyphs: Object.fromEntries(
    Object.entries(SMALL_ROWS).map(([char, bits]) => [
      char,
      (bits.match(/.{3}/g) ?? []).map((row) => row.replace(/1/g, "#").replace(/0/g, "."))
    ])
  )
}

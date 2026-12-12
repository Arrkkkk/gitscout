/** Dracula, the editor theme the code badge is drawn in. */
export const CODE_THEME = {
  bg: "#282a36",
  bar: "#21222c",
  line: "#44475a",
  comment: "#6272a4",
  fg: "#f8f8f2",
  cyan: "#8be9fd",
  green: "#50fa7b",
  pink: "#ff79c6",
  purple: "#bd93f9",
  yellow: "#f1fa8c",
  red: "#ff5555",
  orange: "#ffb86c"
} as const

export type CodeToken = readonly [text: string, color: string]

/**
 * How one language writes the player object. `field` and `stat` get the key already in the language's own case
 * and the value's tokens, and add the indent and punctuation around them.
 */
export type CodeDialect = {
  /** File extension in the tab. */
  ext: string
  /** Short tag before the file name, in the language's color. */
  tag: string
  tagColor: string
  /** Line comment marker. */
  comment: "//" | "#"
  quote: '"' | "'"
  open: CodeToken[]
  close: CodeToken[]
  field: (key: string, value: CodeToken[]) => CodeToken[]
  /** Opens and closes the nested stats object; `null` when the stats sit on the object itself. */
  statsOpen: CodeToken[] | null
  statsClose: CodeToken[] | null
  stat: (key: string, value: CodeToken[]) => CodeToken[]
  statIndent: string
  statSeparator: string
  /** How many stats fit on one line. */
  statsPerRow: number
  /** Field and stat keys as the language would name them: `name`, `Name`, `"name"`. */
  key: (name: string, locale: string) => string
}

const T = CODE_THEME
const kw = (text: string): CodeToken => [text, T.pink]
const fg = (text: string): CodeToken => [text, T.fg]
const typ = (text: string): CodeToken => [text, T.cyan]

const lower = (name: string) => name
const capital = (name: string, locale: string) =>
  `${name.charAt(0).toLocaleUpperCase(locale)}${name.slice(1)}`

/** `  key: value,` and its variants: the separator, the key's color and quoting, and the line end. */
function pair({
  sep,
  keyColor = T.green,
  wrap = (key: string) => key,
  end = ","
}: {
  sep: string
  keyColor?: string
  wrap?: (key: string) => string
  end?: string
}) {
  return {
    field: (key: string, value: CodeToken[]): CodeToken[] => [
      fg("  "),
      [wrap(key), keyColor],
      fg(sep),
      ...value,
      fg(end)
    ],
    stat: (key: string, value: CodeToken[]): CodeToken[] => [
      [wrap(key), keyColor],
      fg(sep),
      ...value
    ]
  }
}

const quoted = (mark: string) => (key: string) => `${mark}${key}${mark}`

const curly = { statsClose: [fg("  },")], statIndent: "    ", statSeparator: ", ", statsPerRow: 3 }

const typescript: CodeDialect = {
  ext: "ts",
  tag: "TS",
  tagColor: "#5aa7f0",
  comment: "//",
  quote: '"',
  open: [kw("const "), fg("dev = {")],
  close: [fg("}")],
  ...pair({ sep: ": " }),
  statsOpen: [fg("  "), ["stats", T.green], fg(": {")],
  ...curly,
  key: lower
}

const javascript: CodeDialect = {
  ...typescript,
  ext: "js",
  tag: "JS",
  tagColor: "#f1e05a",
  open: [kw("export default "), fg("{")]
}

const python: CodeDialect = {
  ext: "py",
  tag: "PY",
  tagColor: "#5a9fd4",
  comment: "#",
  quote: '"',
  open: [fg("dev = {")],
  close: [fg("}")],
  ...pair({ sep: ": ", keyColor: T.yellow, wrap: quoted('"') }),
  statsOpen: [fg("  "), ['"stats"', T.yellow], fg(": {")],
  ...curly,
  key: lower
}

const ruby: CodeDialect = {
  ext: "rb",
  tag: "RB",
  tagColor: T.red,
  comment: "#",
  quote: '"',
  open: [fg("dev = {")],
  close: [fg("}."), ["freeze", T.green]],
  ...pair({ sep: ": ", keyColor: T.purple }),
  statsOpen: [fg("  "), ["stats", T.purple], fg(": {")],
  ...curly,
  key: lower
}

const go: CodeDialect = {
  ext: "go",
  tag: "GO",
  tagColor: "#00add8",
  comment: "//",
  quote: '"',
  open: [fg("dev := "), typ("Dev"), fg("{")],
  close: [fg("}")],
  ...pair({ sep: ": " }),
  statsOpen: [fg("  "), ["Stats", T.green], fg(": "), typ("Stats"), fg("{")],
  ...curly,
  key: capital
}

const rust: CodeDialect = {
  ext: "rs",
  tag: "RS",
  tagColor: "#dea584",
  comment: "//",
  quote: '"',
  open: [kw("let "), fg("dev = "), typ("Dev"), fg(" {")],
  close: [fg("};")],
  ...pair({ sep: ": " }),
  statsOpen: [fg("  "), ["stats", T.green], fg(": "), typ("Stats"), fg(" {")],
  ...curly,
  key: lower
}

const java: CodeDialect = {
  ext: "java",
  tag: "JV",
  tagColor: "#e76f00",
  comment: "//",
  quote: '"',
  open: [kw("var "), fg("dev = "), typ("Dev"), fg("."), ["builder", T.green], fg("()")],
  close: [fg("  ."), ["build", T.green], fg("();")],
  field: (key, value) => [fg("  ."), [key, T.green], fg("("), ...value, fg(")")],
  statsOpen: null,
  statsClose: null,
  stat: (key, value) => [
    fg("."),
    ["stat", T.green],
    fg("("),
    [`"${key}"`, T.yellow],
    fg(", "),
    ...value,
    fg(")")
  ],
  statIndent: "  ",
  statSeparator: "",
  statsPerRow: 2,
  key: lower
}

const kotlin: CodeDialect = {
  ext: "kt",
  tag: "KT",
  tagColor: "#a97bff",
  comment: "//",
  quote: '"',
  open: [kw("val "), fg("dev = "), typ("Dev"), fg("(")],
  close: [fg(")")],
  ...pair({ sep: " = " }),
  statsOpen: [fg("  "), ["stats", T.green], fg(" = "), typ("Stats"), fg("(")],
  ...curly,
  statsClose: [fg("  ),")],
  key: lower
}

const swift: CodeDialect = {
  ext: "swift",
  tag: "SW",
  tagColor: "#f05138",
  comment: "//",
  quote: '"',
  open: [kw("let "), fg("dev = "), typ("Dev"), fg("(")],
  close: [fg(")")],
  ...pair({ sep: ": " }),
  statsOpen: [fg("  "), ["stats", T.green], fg(": ."), ["init", T.pink], fg("(")],
  ...curly,
  statsClose: [fg("  )")],
  key: lower
}

const dart: CodeDialect = {
  ext: "dart",
  tag: "DT",
  tagColor: "#00b4ab",
  comment: "//",
  quote: "'",
  open: [kw("final "), fg("dev = "), typ("Dev"), fg("(")],
  close: [fg(");")],
  ...pair({ sep: ": " }),
  statsOpen: [fg("  "), ["stats", T.green], fg(": "), typ("Stats"), fg("(")],
  ...curly,
  statsClose: [fg("  ),")],
  key: lower
}

const csharp: CodeDialect = {
  ext: "cs",
  tag: "C#",
  tagColor: "#68b723",
  comment: "//",
  quote: '"',
  open: [kw("var "), fg("dev = "), kw("new "), typ("Dev"), fg(" {")],
  close: [fg("};")],
  ...pair({ sep: " = " }),
  statsOpen: [fg("  "), ["Stats", T.green], fg(" = "), kw("new"), fg("() {")],
  ...curly,
  key: capital
}

const php: CodeDialect = {
  ext: "php",
  tag: "PHP",
  tagColor: "#8892bf",
  comment: "//",
  quote: "'",
  open: [["$dev", T.purple], fg(" = [")],
  close: [fg("];")],
  ...pair({ sep: " => ", keyColor: T.yellow, wrap: quoted("'") }),
  statsOpen: [fg("  "), ["'stats'", T.yellow], fg(" => [")],
  ...curly,
  statsClose: [fg("  ],")],
  statsPerRow: 2,
  key: lower
}

const c: CodeDialect = {
  ext: "c",
  tag: "C",
  tagColor: "#a8b9cc",
  comment: "//",
  quote: '"',
  open: [kw("struct "), typ("dev"), fg(" dev = {")],
  close: [fg("};")],
  ...pair({ sep: " = ", wrap: (key) => `.${key}` }),
  statsOpen: [fg("  "), [".stats", T.green], fg(" = {")],
  ...curly,
  key: lower
}

const cpp: CodeDialect = {
  ...c,
  ext: "cpp",
  tag: "C++",
  tagColor: "#f34b7d",
  open: [kw("auto "), fg("dev = "), typ("Dev"), fg("{")]
}

/**
 * Dialects by GitHub's language name. A language not listed falls back to TypeScript, as does a player whose
 * language isn't known.
 */
export const CODE_DIALECTS: Record<string, CodeDialect> = {
  TypeScript: typescript,
  JavaScript: javascript,
  Vue: javascript,
  Svelte: javascript,
  Python: python,
  "Jupyter Notebook": python,
  Ruby: ruby,
  Go: go,
  Rust: rust,
  Java: java,
  Kotlin: kotlin,
  Swift: swift,
  Dart: dart,
  "C#": csharp,
  PHP: php,
  C: c,
  "C++": cpp
}

export const DEFAULT_CODE_DIALECT = typescript

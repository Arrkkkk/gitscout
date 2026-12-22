import type { ListPlayer, ScoredPlayer } from "@/types/player.types"
import { BADGE_SIGNATURE, CODE_BADGE_WIDTHS } from "@/constants/badge.constants"
import { CODE_DIALECTS, CODE_THEME, DEFAULT_CODE_DIALECT } from "@/constants/code-badge.constants"
import type { CodeDialect, CodeToken } from "@/constants/code-badge.constants"
import { GITSCOUT_MARK_SVG, GITSCOUT_MARK_VIEW_BOX } from "@/constants/gitscout-mark.constants"
import { STAT_ORDER } from "@/constants/scoring.constants"
import type { BadgeLocale, CodeBadgeSize } from "@/schemas/badge.schema"

import { escapeXml } from "@/helpers/card/badge-svg"
import { statShort, titleText } from "@/helpers/player-text"

import * as m from "@/paraglide/messages.js"

const THEME = CODE_THEME

const TIER_NAMES = {
  icon: m.badge_tier_icon,
  gold: m.badge_tier_gold,
  silver: m.badge_tier_silver,
  bronze: m.badge_tier_bronze
} as const

/** Drawing size before scaling; `CODE_BADGE_WIDTHS` sets the on-screen width. */
const WIDTH = 360
const TAB_HEIGHT = 30
const STATUS_HEIGHT = 22
const PAD_TOP = 12
const PAD_BOTTOM = 10
const LINE_HEIGHT = 18
const FONT_SIZE = 12
const GUTTER_X = 28
const CODE_X = 40
/**
 * Characters that fit on a line. Web fonts can't load inside `<img>`, so the width is counted at about 0.6 em per
 * character, with a little room left for fallback fonts that run wider.
 */
const LINE_CHARS = Math.floor((WIDTH - CODE_X - 14) / (FONT_SIZE * 0.6))

/** The address and the logo before it (12px and a 4px gap), from the right edge's 12px margin. */
const SIGNATURE_WIDTH = 12 + BADGE_SIGNATURE.length * 11 * 0.6 + 4 + 12

/** Characters of the title that fit in the status bar beside the icon and the site's name. */
const BRANCH_CHARS = Math.floor((WIDTH - 26 - SIGNATURE_WIDTH - 16) / (11 * 0.6))

type Token = CodeToken
type Line = { tokens: Token[]; current?: boolean }

const plain = (text: string): Token => [text, THEME.fg]
const num = (value: number): Token => [String(value), THEME.purple]
const comment = (text: string): Token => [text, THEME.comment]

/** Shortens `text` to `max` characters with an ellipsis; SVG text can't clip itself. */
function fit(text: string, max: number): string {
  const chars = Array.from(text)
  return chars.length > max ? `${chars.slice(0, Math.max(0, max - 1)).join("")}…` : text
}

const textLength = (tokens: Token[]) =>
  tokens.reduce((sum, [text]) => sum + Array.from(text).length, 0)

/** The profile page's card has no list fields, only the breakdown they come from. */
type LanguageSource = Pick<ListPlayer, "languages" | "topLanguage"> &
  Partial<Pick<ScoredPlayer, "positionBreakdown">>

type CodeBadgePlayer = Pick<
  ListPlayer,
  "login" | "name" | "position" | "ovr" | "rarity" | "stats" | "title"
> &
  LanguageSource

/**
 * The player's main language decides how the snippet is written; TypeScript when it is unknown or not drawn.
 * A list card names it; the profile's card (the README preview) only has the breakdown, biggest share first.
 */
export function codeDialect(player: LanguageSource): CodeDialect {
  const language =
    player.languages?.[0] ?? player.topLanguage ?? player.positionBreakdown?.languages[0]?.name
  return (language ? CODE_DIALECTS[language] : undefined) ?? DEFAULT_CODE_DIALECT
}

function playerLines(player: CodeBadgePlayer, dialect: CodeDialect, locale: BadgeLocale): Line[] {
  const { quote } = dialect
  const key = (name: string) => dialect.key(name, locale)
  // A string field keeps the whole line inside `LINE_CHARS`; the empty value measures what surrounds it.
  const text = (name: string, value: string): Token[] => {
    const room = LINE_CHARS - textLength(dialect.field(key(name), [])) - 2
    return dialect.field(key(name), [[`${quote}${fit(value, room)}${quote}`, THEME.yellow]])
  }
  // Stat names become keys, and keys stay English like the rest of the code; only the comments follow the language.
  const stats = STAT_ORDER.map((statKey) =>
    dialect.stat(key(statShort(statKey, "en").toLocaleLowerCase("en")), [
      num(player.stats[statKey].value)
    ])
  )
  const rows: Line[] = []
  for (let index = 0; index < stats.length; index += dialect.statsPerRow) {
    const row = stats.slice(index, index + dialect.statsPerRow)
    const tokens: Token[] = [plain(dialect.statIndent)]
    row.forEach((stat, position) => {
      tokens.push(...stat)
      if (dialect.statSeparator) {
        tokens.push(plain(position === row.length - 1 ? "," : dialect.statSeparator))
      }
    })
    rows.push({ tokens })
  }
  return [
    { tokens: dialect.open },
    { tokens: text("name", player.name) },
    { tokens: text("login", player.login) },
    { tokens: text("role", player.position) },
    {
      // Highlighted as the current line; no rarity comment, which put people off sharing a low tier.
      tokens: dialect.field(key("rating"), [num(player.ovr)]),
      current: true
    },
    ...(dialect.statsOpen ? [{ tokens: dialect.statsOpen }] : []),
    ...rows,
    ...(dialect.statsClose ? [{ tokens: dialect.statsClose }] : []),
    { tokens: dialect.close }
  ]
}

function unrankedLines(locale: BadgeLocale): Line[] {
  return [
    { tokens: [["const ", THEME.pink], plain("dev = "), ["null", THEME.purple]] },
    { tokens: [comment(`// ${m.badge_not_ranked({}, { locale })}`)], current: true }
  ]
}

function renderCodeSvg({
  lines,
  file,
  dialect,
  title,
  branch,
  size
}: {
  lines: Line[]
  /** The status bar's left side, where an editor names the branch: the player's title. */
  branch: string
  file: string
  dialect: CodeDialect
  title: string
  size: CodeBadgeSize
}): string {
  const height = TAB_HEIGHT + PAD_TOP + lines.length * LINE_HEIGHT + PAD_BOTTOM + STATUS_HEIGHT
  const width = CODE_BADGE_WIDTHS[size]
  const shownHeight = Math.round((height * width) / WIDTH)
  const safeTitle = escapeXml(title)
  const statusY = height - STATUS_HEIGHT

  const body = lines
    .map((line, index) => {
      const top = TAB_HEIGHT + PAD_TOP + index * LINE_HEIGHT
      const baseline = top + LINE_HEIGHT / 2 + FONT_SIZE * 0.35
      const spans = line.tokens
        .map(([text, color]) => `<tspan fill="${color}">${escapeXml(text)}</tspan>`)
        .join("")
      const highlight = line.current
        ? `<rect y="${top}" width="${WIDTH}" height="${LINE_HEIGHT}" fill="${THEME.line}" fill-opacity="0.55"/>`
        : ""
      return `${highlight}<text x="${GUTTER_X}" y="${baseline}" text-anchor="end" fill="${line.current ? THEME.fg : THEME.comment}">${index + 1}</text><text x="${CODE_X}" y="${baseline}" xml:space="preserve" style="white-space:pre">${spans}</text>`
    })
    .join("")

  const dots = [THEME.red, THEME.yellow, THEME.green]
    .map(
      (color, index) =>
        `<circle cx="${14 + index * 14}" cy="${TAB_HEIGHT / 2}" r="4.5" fill="${color}"/>`
    )
    .join("")

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${shownHeight}" viewBox="0 0 ${WIDTH} ${height}" role="img" aria-label="${safeTitle}"><title>${safeTitle}</title><clipPath id="r"><rect width="${WIDTH}" height="${height}" rx="8"/></clipPath><g clip-path="url(#r)"><rect width="${WIDTH}" height="${height}" fill="${THEME.bg}"/><rect width="${WIDTH}" height="${TAB_HEIGHT}" fill="${THEME.bar}"/>${dots}<rect x="58" y="4" width="${WIDTH - 58}" height="${TAB_HEIGHT - 4}" fill="${THEME.bg}"/><rect x="58" y="4" width="${WIDTH - 58}" height="2" fill="${THEME.pink}"/><g font-family="'JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="${FONT_SIZE}"><text x="70" y="${TAB_HEIGHT / 2 + 6}" font-size="11"><tspan fill="${dialect.tagColor}" font-weight="700">${escapeXml(dialect.tag)}</tspan><tspan fill="${THEME.fg}" dx="7">${escapeXml(file)}</tspan></text>${body}<rect y="${statusY}" width="${WIDTH}" height="${STATUS_HEIGHT}" fill="${THEME.purple}"/><g transform="translate(10 ${statusY + 5}) scale(0.5)" fill="none" stroke="${THEME.bar}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3v12"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/></g><text x="26" y="${statusY + 15}" font-size="11" fill="${THEME.bar}">${escapeXml(branch)}</text><svg x="${WIDTH - SIGNATURE_WIDTH}" y="${statusY + (STATUS_HEIGHT - 12) / 2}" width="12" height="12" viewBox="${GITSCOUT_MARK_VIEW_BOX}" color="${THEME.bar}">${GITSCOUT_MARK_SVG}</svg><text x="${WIDTH - 12}" y="${statusY + 15}" font-size="11" text-anchor="end" fill="${THEME.bar}">${BADGE_SIGNATURE}</text></g></g><rect x="0.5" y="0.5" width="${WIDTH - 1}" height="${height - 1}" rx="7.5" fill="none" stroke="#ffffff" stroke-opacity="0.14"/></svg>`
}

type CodeBadgeOptions = { size?: CodeBadgeSize; locale?: BadgeLocale }

/**
 * The code README badge: the player as a snippet in a Dracula-themed editor. Text only, with no photo or web
 * font, so the server draws it without rendering an image and the profile page previews the same SVG.
 */
export function codeBadgeSvg(
  player: CodeBadgePlayer,
  { size = "medium", locale = "en" }: CodeBadgeOptions = {}
): string {
  const options = { locale }
  const dialect = codeDialect(player)
  return renderCodeSvg({
    lines: playerLines(player, dialect, locale),
    file: `${fit(player.login, 30)}.${dialect.ext}`,
    dialect,
    branch: fit(titleText(player.title, locale), BRANCH_CHARS),
    title: `${m.badge_label({}, options)}: ${m.badge_value({ ovr: player.ovr, tier: TIER_NAMES[player.rarity]({}, options) }, options)}`,
    size
  })
}

/** The code badge of a user with no card or an invalid username. */
export function unrankedCodeBadgeSvg({
  size = "medium",
  locale = "en"
}: CodeBadgeOptions = {}): string {
  const options = { locale }
  return renderCodeSvg({
    lines: unrankedLines(locale),
    file: "dev.ts",
    dialect: DEFAULT_CODE_DIALECT,
    branch: "main",
    title: `${m.badge_label({}, options)}: ${m.badge_not_ranked({}, options)}`,
    size
  })
}

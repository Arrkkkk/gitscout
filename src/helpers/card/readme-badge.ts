import { BADGE_CARD_SIZES } from "@/constants/badge.constants"
import type { BadgeLocale, BadgeStyle } from "@/schemas/badge.schema"

import * as m from "@/paraglide/messages.js"

/**
 * Parts of the badge code; the settings page row colors it with them. Since English is the default,
 * the language appears in the address only when another language is chosen; existing README addresses don't change.
 * The parameters keep the badge routes' canonical order (type, size, lang), so a pasted address is never redirected.
 * The mini strip, the code badge and the pixel art and LEGO cards are SVGs with their own size, so they need no
 * `width` and stay Markdown.
 */
export function readmeBadgeParts(
  siteUrl: string,
  login: string,
  style: BadgeStyle = "mini",
  locale: BadgeLocale = "en"
) {
  const params = new URLSearchParams()
  if (style === "code" || style === "pixel" || style === "lego") params.set("type", style)
  else if (style !== "mini") params.set("size", style)
  if (locale !== "en") params.set("lang", locale)
  const query = params.size > 0 ? `?${params.toString()}` : ""
  const isCard = style === "medium" || style === "full"
  return {
    alt: "Gitscout",
    image: `${siteUrl}/badge/${login}.${isCard ? "png" : "svg"}${query}`,
    link: `${siteUrl}/u/${login}`,
    width: isCard ? BADGE_CARD_SIZES[style].width : null
  }
}

/**
 * Badge to add to a profile README. The image and the link carry the same username; the link goes to the
 * player page. The mini badge is Markdown, the cards are HTML: the PNG is rendered at double resolution, so it
 * needs to be scaled down with `width`. The formats must stay the same as the examples in `public/llms.txt`.
 */
export function readmeBadgeSnippet(
  siteUrl: string,
  login: string,
  style: BadgeStyle = "mini",
  locale: BadgeLocale = "en"
): string {
  const { alt, image, link, width } = readmeBadgeParts(siteUrl, login, style, locale)
  return width === null
    ? `[![${alt}](${image})](${link})`
    : `<a href="${link}"><img src="${image}" alt="${alt}" width="${width}"></a>`
}

/**
 * The AI prompt that adds the badge to the README: the mini strip and the code badge have their own, the cards name their size. A
 * language other than English is appended, so the agent asks for the badge in that language.
 */
export function readmeBadgePrompt(
  siteUrl: string,
  login: string,
  style: BadgeStyle,
  locale: BadgeLocale = "en"
): string {
  const url = `${siteUrl}/llms.txt`
  const prompt =
    style === "mini"
      ? m.readme_prompt({ url, username: login })
      : style === "code"
        ? m.readme_prompt_code({ url, username: login })
        : style === "pixel" || style === "lego"
          ? m.readme_prompt_style({ url, username: login, type: style })
          : m.readme_prompt_card({ url, username: login, size: style })
  return locale === "en" ? prompt : `${prompt} ${m.readme_prompt_lang({ lang: locale })}`
}

/** The picked option as the analytics event records it: a card size, or the badge type. */
export function badgeEventStyle(style: BadgeStyle) {
  return style === "code" || style === "pixel" || style === "lego"
    ? { type: style }
    : { size: style }
}

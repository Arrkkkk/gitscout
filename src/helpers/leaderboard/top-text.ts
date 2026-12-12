import type { Top, TopSubject } from "@/types/player.types"
import { LANGUAGE_MIN_SHARE } from "@/constants/language.constants"

import { countryName } from "@/helpers/player-country"
import { number } from "@/helpers/player-text"

import * as m from "@/paraglide/messages.js"

const SHARE_PERCENT = LANGUAGE_MIN_SHARE * 100

/** The country's name in the page's language, or the programming language's. */
export function topName(subject: TopSubject): string {
  return subject.kind === "country" ? countryName(subject.country) : subject.language
}

/** The heading: "Top 100 …" once the page is open. */
export function topTitle(top: Top): string {
  const name = topName(top)
  if (top.kind === "country") {
    return top.unlocked
      ? m.top_country_title({ country: name, count: top.players.length })
      : m.top_locked_title({ country: name })
  }
  return top.unlocked
    ? m.top_language_title({ language: name, count: top.players.length })
    : m.top_language_locked_title({ language: name })
}

/** Who is ranked and how their cards split. */
export function topIntro(top: Top): string {
  const counts = {
    count: number(top.total),
    icon: number(top.rarityCounts.icon),
    gold: number(top.rarityCounts.gold),
    silver: number(top.rarityCounts.silver),
    bronze: number(top.rarityCounts.bronze)
  }
  return top.kind === "country"
    ? m.top_country_intro(counts)
    : m.top_language_intro({ ...counts, language: top.language, share: SHARE_PERCENT })
}

/** What it takes for a locked page to open. */
export function topLockedLead(top: Top): string {
  const progress = { min: number(top.min), count: number(top.total) }
  return top.kind === "country"
    ? m.top_locked_lead(progress)
    : m.top_language_locked_lead({ ...progress, language: top.language, share: SHARE_PERCENT })
}

export function topFullTable(top: Top): string {
  const count = number(top.total)
  return top.kind === "country"
    ? m.top_country_full_table({ country: topName(top), count })
    : m.top_language_full_table({ language: top.language, count })
}

export function topMeta(top: Top): { title: string; description: string } {
  const name = topName(top)
  const count = top.players.length
  if (!top.unlocked) {
    const title =
      top.kind === "country"
        ? m.meta_top_locked({ country: name })
        : m.meta_top_language_locked({ language: name })
    return { title, description: topLockedLead(top) }
  }
  return top.kind === "country"
    ? {
        title: m.meta_top_country({ country: name, count }),
        // When everyone fits on the page, "the 51 highest-rated of 51" reads oddly.
        description:
          count >= top.total
            ? m.meta_top_country_description_all({ country: name, total: top.total })
            : m.meta_top_country_description({ country: name, count, total: top.total })
      }
    : {
        title: m.meta_top_language({ language: name, count }),
        description: m.meta_top_language_description({
          language: name,
          share: SHARE_PERCENT,
          total: top.total
        })
      }
}

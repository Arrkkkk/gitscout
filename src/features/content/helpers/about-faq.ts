import { COMPANY_LEAGUE_MIN, LEAGUE_ACTIVE_MIN } from "@/constants/league.constants"
import {
  ACT,
  ACTIVE_REPOS,
  CON,
  FULL_STACK_MIN_SHARE,
  IMP,
  RARITY_THRESHOLDS,
  REP
} from "@/constants/scoring.constants"

import { number, percent } from "@/helpers/player-text"
import { verifiedBenefits } from "@/helpers/verified-benefits"

import * as m from "@/paraglide/messages.js"

const iconMin = () => RARITY_THRESHOLDS.find((threshold) => threshold.rarity === "icon")?.min ?? 0

export type AboutFaqItem = {
  /** Also the item's anchor: `/about#faq-<id>` opens it. */
  id: string
  question: string
  /** Written in the light markup `parseRichText` reads. */
  answer: string
  /** A second part shown after the item's extra content (the role tags), in the same markup. */
  after?: string
  /** Content the page draws as a component, given here as text for the structured data only. */
  listText?: string
}

/**
 * The About page's questions and answers. Numbers come from the constants, and messages are read at call
 * time so the language follows the request; the page and its FAQ structured data both read this list.
 */
export function aboutFaqItems(): AboutFaqItem[] {
  // Rating questions first (why it's low, how it adds up, how things count, when it changes), then the card.
  return [
    {
      id: "low",
      question: m.about_faq_low_q(),
      answer: m.about_faq_low_a({ years: CON.years.span })
    },
    { id: "average", question: m.about_faq_average_q(), answer: m.about_faq_average_a() },
    {
      id: "icon",
      question: m.about_faq_icon_q(),
      answer: m.about_faq_icon_a({ icon: iconMin() })
    },
    {
      id: "org",
      question: m.about_faq_org_q(),
      answer: m.about_faq_org_a({
        minCommits: number(ACTIVE_REPOS.contributedMinCommits),
        maxRepos: number(ACTIVE_REPOS.max),
        share: percent(IMP.maintainerShare * 100),
        weight: percent(REP.ownOrgPrWeight * 100)
      })
    },
    {
      id: "bots",
      question: m.about_faq_bots_q(),
      answer: m.about_faq_bots_a({
        daily: number(ACT.dailyCap),
        repo: number(ACT.repoYearCap)
      })
    },
    {
      id: "refresh",
      question: m.about_faq_refresh_q(),
      answer: m.about_faq_refresh_a()
    },
    {
      id: "verify",
      question: m.about_faq_verify_q(),
      answer: m.about_faq_verify_a(),
      // The page draws these as the sign-in panel's icon list; search engines get them as text.
      listText: verifiedBenefits()
        .map((benefit) => `- ${benefit.title}: ${benefit.text}`)
        .join("\n")
    },
    {
      id: "role",
      question: m.about_faq_role_q(),
      answer: m.about_faq_role_a({ share: percent(FULL_STACK_MIN_SHARE * 100) }),
      after: m.about_faq_role_badges_a()
    },
    { id: "ai", question: m.about_faq_ai_q(), answer: m.about_faq_ai_a() },
    {
      id: "company",
      question: m.about_faq_company_q(),
      answer: m.about_faq_company_a({
        min: number(COMPANY_LEAGUE_MIN),
        active: number(LEAGUE_ACTIVE_MIN)
      })
    },
    { id: "flag", question: m.about_faq_flag_q(), answer: m.about_faq_flag_a() },
    { id: "others", question: m.about_faq_others_q(), answer: m.about_faq_others_a() }
  ]
}

/** An answer as plain text for search engines: marks and list dashes dropped, links reduced to their label. */
export function plainFaqText(text: string): string {
  return text
    .split("\n")
    .map((line) =>
      line
        .trim()
        .replace(/^(?:- |> )/, "")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/\*\*|`|:verified:/g, "")
        .replace(/(^|\s)_([^_]+)_/g, "$1$2")
    )
    .filter(Boolean)
    .join(" ")
}

/**
 * The FAQ as schema.org `FAQPage` JSON for the page head, so search engines can show the answers. `<` is
 * escaped so no answer can close the script tag early.
 */
export function aboutFaqJsonLd(): string {
  const data = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: aboutFaqItems().map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: plainFaqText([item.answer, item.listText, item.after].filter(Boolean).join("\n"))
      }
    }))
  }
  return JSON.stringify(data).replace(/</g, "\\u003c")
}

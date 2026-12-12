import { useState } from "react"

import { toast } from "sonner"

import type { BadgeLocale, BadgeStyle } from "@/schemas/badge.schema"
import { siteConfig } from "@/config/site.config"

import { trackEvent } from "@/lib/analytics"
import { reportAndToast } from "@/lib/report-error"
import {
  badgeEventStyle,
  readmeBadgeParts,
  readmeBadgePrompt,
  readmeBadgeSnippet
} from "@/helpers/card/readme-badge"

import * as m from "@/paraglide/messages.js"

/** How long the copied tick stays on the copy button. */
const COPIED_MS = 2000

/**
 * Copying the README badge, shared by the profile's badge section and the settings page: the AI prompt or the
 * code itself (HTML for a card, Markdown for the rest), each tracked and confirmed with a toast.
 */
export function useReadmeBadgeCopy(login: string, style: BadgeStyle, locale: BadgeLocale) {
  const [copied, setCopied] = useState(false)
  const parts = readmeBadgeParts(siteConfig.url, login, style, locale)
  const isCard = parts.width !== null
  const copyLabel = isCard ? m.readme_copy_html() : m.readme_copy_markdown()

  const copy = (via: "prompt" | "markdown") => {
    trackEvent({ name: "readme_badge_copied", login, via, ...badgeEventStyle(style), locale })
    const text =
      via === "prompt"
        ? readmeBadgePrompt(siteConfig.url, login, style, locale)
        : readmeBadgeSnippet(siteConfig.url, login, style, locale)
    navigator.clipboard
      .writeText(text)
      .then(() => {
        if (via === "markdown") {
          setCopied(true)
          setTimeout(() => setCopied(false), COPIED_MS)
        }
        toast.success(
          via === "prompt"
            ? m.readme_prompt_copied()
            : isCard
              ? m.readme_html_copied()
              : m.readme_markdown_copied()
        )
      })
      .catch((error: unknown) =>
        reportAndToast(error, m.readme_copy_failed(), "Could not copy the README badge")
      )
  }

  return { parts, isCard, copyLabel, copied, copy }
}

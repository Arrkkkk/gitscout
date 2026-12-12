import { useState } from "react"

import { Bot, Code } from "lucide-react"

import type { ListPlayer } from "@/types/player.types"
import type { BadgeLocale, BadgeStyle } from "@/schemas/badge.schema"

import { useReadmeBadgeCopy } from "@/hooks/use-readme-badge-copy"

import { ReadmeBadgeLocaleTabs } from "@/components/shared/readme-badge/ReadmeBadgeLocaleTabs"
import { ReadmeBadgePreview } from "@/components/shared/readme-badge/ReadmeBadgePreview"
import { ReadmeBadgeStyleTabs } from "@/components/shared/readme-badge/ReadmeBadgeStyleTabs"
import { Button } from "@/components/ui/button"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

type ReadmeBadgeTeaserProps = {
  player: ListPlayer
}

/**
 * The settings page's short pitch for the README badge: the owner's own badge on a drawn GitHub profile, a size
 * and language picker that redraws it at once, and the profile's two copy buttons (the AI prompt and the code).
 */
export function ReadmeBadgeTeaser({ player }: ReadmeBadgeTeaserProps) {
  const { login } = player
  // Most READMEs use the medium card.
  const [style, setStyle] = useState<BadgeStyle>("medium")
  // Starts in the page's language, as the profile's badge section does; the tabs switch it.
  const [locale, setLocale] = useState<BadgeLocale>(getLocale())

  const { copyLabel, copy } = useReadmeBadgeCopy(login, style, locale)

  return (
    <section
      aria-labelledby="readme-teaser-heading"
      className="surface @container flex flex-col gap-4 p-4"
    >
      <div className="flex flex-col gap-1">
        <h2 id="readme-teaser-heading" className="text-base font-semibold text-balance">
          {m.readme_teaser_title()}
        </h2>
        <p className="text-sm text-balance text-muted-foreground">{m.readme_teaser_body()}</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <ReadmeBadgeStyleTabs value={style} onChange={setStyle} />
        <ReadmeBadgeLocaleTabs value={locale} onChange={setLocale} />
      </div>
      <ReadmeBadgePreview player={player} style={style} locale={locale} />

      <div className="grid gap-2 @sm:grid-cols-2">
        <Button onClick={() => copy("prompt")}>
          <Bot aria-hidden />
          {m.readme_copy_prompt()}
        </Button>
        <Button variant="secondary" onClick={() => copy("markdown")}>
          <Code aria-hidden />
          {copyLabel}
        </Button>
      </div>
      <p className="text-xs text-balance text-muted-foreground">{m.readme_how_prompt()}</p>
    </section>
  )
}

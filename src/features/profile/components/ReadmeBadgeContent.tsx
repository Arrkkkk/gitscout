import { useId, useState } from "react"

import { Bot, Code } from "lucide-react"

import type { ListPlayer } from "@/types/player.types"
import type { BadgeLocale, BadgeStyle } from "@/schemas/badge.schema"

import { useReadmeBadgeCopy } from "@/hooks/use-readme-badge-copy"

import { CopyStateIcon } from "@/components/shared/icons/CopyStateIcon"
import { ReadmeBadgeLocaleTabs } from "@/components/shared/readme-badge/ReadmeBadgeLocaleTabs"
import { ReadmeBadgePreview } from "@/components/shared/readme-badge/ReadmeBadgePreview"
import { ReadmeBadgeStyleTabs } from "@/components/shared/readme-badge/ReadmeBadgeStyleTabs"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

type ReadmeBadgeContentProps = { player: ListPlayer }

/**
 * Everything for adding the README badge, without a heading: the profile page's section and the owner nudge's
 * dialog give it their own. Size and language on top, the badge on a drawn GitHub profile, the two copy buttons,
 * and the code itself folded away for those who paste it by hand.
 */
export function ReadmeBadgeContent({ player }: ReadmeBadgeContentProps) {
  const { login } = player
  const [style, setStyle] = useState<BadgeStyle>("medium")
  // Starts in the page's language, so the title on the badge reads as the visitor's card does; the tabs switch it.
  const [locale, setLocale] = useState<BadgeLocale>(getLocale())
  // The body shows both on the page and in a dialog, so its label needs an id of its own.
  const codeLabelId = useId()
  const { parts, isCard, copyLabel, copied, copy } = useReadmeBadgeCopy(login, style, locale)

  return (
    <div className="@container flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ReadmeBadgeStyleTabs value={style} onChange={setStyle} />
        <ReadmeBadgeLocaleTabs value={locale} onChange={setLocale} />
      </div>

      <ReadmeBadgePreview player={player} style={style} locale={locale} />

      <div className="flex flex-col gap-2">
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
      </div>

      <Accordion>
        <AccordionItem value="code" className="border-t">
          <AccordionTrigger className="py-3 text-xs">{m.readme_show_code()}</AccordionTrigger>
          <AccordionContent className="flex flex-col gap-2 pb-1">
            <span id={codeLabelId} className="text-xs font-medium text-muted-foreground">
              {isCard ? m.readme_html_label() : m.readme_markdown_label()}
            </span>
            <div
              role="group"
              aria-labelledby={codeLabelId}
              className="flex items-start gap-2 rounded-md border bg-background py-1.5 ps-3 pe-1.5"
            >
              <code className="min-w-0 flex-1 py-1 font-mono text-xs leading-relaxed break-all text-muted-foreground">
                {isCard ? (
                  <>
                    {'<a href="'}
                    <span className="text-code-link">{parts.link}</span>
                    {'"><img src="'}
                    <span className="text-code-image">{parts.image}</span>
                    {'" alt="'}
                    <span className="text-code-alt">{parts.alt}</span>
                    {`" width="${parts.width}"></a>`}
                  </>
                ) : (
                  <>
                    [![<span className="text-code-alt">{parts.alt}</span>](
                    <span className="text-code-image">{parts.image}</span>)](
                    <span className="text-code-link">{parts.link}</span>)
                  </>
                )}
              </code>
              <Button
                size="icon"
                variant="ghost"
                aria-label={copyLabel}
                onClick={() => copy("markdown")}
                className="size-8 shrink-0"
              >
                <CopyStateIcon copied={copied} checkClassName="text-success" />
              </Button>
            </div>
            <p className="text-xs text-balance text-muted-foreground">
              {isCard ? m.readme_how_html() : m.readme_how_markdown()}
            </p>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  )
}

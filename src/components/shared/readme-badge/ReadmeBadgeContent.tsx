import { useId, useState } from "react"

import { Bot, Code } from "lucide-react"
import { cn } from "cn"

import type { ListPlayer } from "@/types/player.types"
import type { BadgeLocale, BadgeStyle } from "@/schemas/badge.schema"

import { trackFeatureOnce } from "@/lib/analytics"

import { useReadmeBadgeCopy } from "@/hooks/use-readme-badge-copy"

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

type ReadmeBadgeContentProps = {
  player: ListPlayer
  /**
   * Keeps the copy buttons at the bottom of a scrolling dialog on narrow screens, so they show without
   * scrolling past the preview.
   */
  stickyActions?: boolean
}

type CodeParts = ReturnType<typeof useReadmeBadgeCopy>["parts"]

/** The badge's code, coloured by part: what the HTML or Markdown button copies. */
function CodeBlock({ parts, isCard }: { parts: CodeParts; isCard: boolean }) {
  const labelId = useId()
  return (
    <div className="flex flex-col gap-1.5">
      <span id={labelId} className="text-xs font-medium text-muted-foreground">
        {isCard ? m.readme_html_label() : m.readme_markdown_label()}
      </span>
      <div
        role="group"
        aria-labelledby={labelId}
        className="rounded-md border bg-background px-3 py-2"
      >
        <code className="block font-mono text-xs leading-relaxed break-all text-muted-foreground">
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
      </div>
    </div>
  )
}

/**
 * Everything for adding the README badge, without a heading: the profile page's section and the dialogs give it
 * their own. The look on top, then the badge in a GitHub README box beside the two copy buttons and the code.
 * Narrow (a phone, a dialog, the visitor's half-width section), it stacks and the code folds away.
 */
export function ReadmeBadgeContent({ player, stickyActions = false }: ReadmeBadgeContentProps) {
  const { login } = player
  const [style, setStyle] = useState<BadgeStyle>("medium")
  // Starts in the page's language, so the title on the badge reads as the visitor's card does; the tabs switch it.
  const [locale, setLocale] = useState<BadgeLocale>(getLocale())
  const { parts, isCard, copyLabel, copy } = useReadmeBadgeCopy(login, style, locale)

  return (
    <div className="@container flex flex-col gap-4">
      <ReadmeBadgeStyleTabs value={style} onChange={setStyle} />

      <div className="grid gap-4 @2xl:grid-cols-[minmax(0,1fr)_20rem] @2xl:items-start">
        <ReadmeBadgePreview
          player={player}
          style={style}
          locale={locale}
          frame="adaptive"
          headerAction={<ReadmeBadgeLocaleTabs value={locale} onChange={setLocale} />}
        />

        {/* Narrow, this wrapper steps aside so the sticky buttons can rise over the preview, not only within it. */}
        <div className="flex flex-col gap-4 @max-2xl:contents">
          <div
            className={cn(
              "grid gap-3 @sm:@max-2xl:grid-cols-2",
              stickyActions &&
                "sticky -bottom-6 z-10 -mx-6 -mb-6 border-t bg-background px-6 pt-3 pb-6 @2xl:static @2xl:m-0 @2xl:border-0 @2xl:p-0"
            )}
          >
            <div className="flex flex-col gap-1.5">
              <Button onClick={() => copy("prompt")}>
                <Bot aria-hidden />
                {m.readme_copy_prompt()}
              </Button>
              <p className="text-xs text-balance text-muted-foreground">
                {m.readme_action_prompt_note()}
              </p>
            </div>
            <div className="flex flex-col gap-1.5">
              <Button variant="secondary" onClick={() => copy("markdown")}>
                <Code aria-hidden />
                {copyLabel}
              </Button>
              <p className="text-xs text-balance text-muted-foreground">
                {m.readme_action_code_note()}
              </p>
            </div>
          </div>

          {/* Beside the preview there is room to show what the second button copies. */}
          <div className="hidden @2xl:block">
            <CodeBlock parts={parts} isCard={isCard} />
          </div>
        </div>
      </div>

      <Accordion
        className="@2xl:hidden"
        onValueChange={(value) => value.length > 0 && trackFeatureOnce("readme_code_open")}
      >
        <AccordionItem value="code" className="border-t">
          <AccordionTrigger className="py-3 text-xs">{m.readme_show_code()}</AccordionTrigger>
          <AccordionContent className="pb-1">
            <CodeBlock parts={parts} isCard={isCard} />
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  )
}

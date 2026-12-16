import type { ReactNode } from "react"

import { Bot, Code } from "lucide-react"
import { toast } from "sonner"

import type { ListPlayer } from "@/types/player.types"

import { trackRecapEventOnce } from "@/lib/analytics"
import { reportAndToast } from "@/lib/report-error"

import { GithubProfileMock } from "@/components/shared/readme-badge/GithubProfileMock"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import { RecapEmbed } from "@/features/recaps/components/RecapEmbed"
import { recapEmbedCode, recapEmbedParts } from "@/features/recaps/helpers/recap-embed"
import * as m from "@/paraglide/messages.js"

type RecapReadmeProps = {
  card: ListPlayer
  year: number
  /** The wide picture as drawn on the page, shown inside the profile's README. */
  preview: ReactNode
}

/**
 * The wide picture on a drawn GitHub profile, as the README badge dialog shows the card: the two copy buttons
 * under it, and the code in every format folded away for those who paste it by hand.
 */
export function RecapReadme({ card, year, preview }: RecapReadmeProps) {
  const { login } = card
  const markdown = recapEmbedCode("markdown", recapEmbedParts(login, card.name, year))

  const copy = (via: "prompt" | "markdown") => {
    const text =
      via === "prompt" ? m.recap_readme_prompt({ username: login, code: markdown }) : markdown
    navigator.clipboard
      .writeText(text)
      .then(() => {
        trackRecapEventOnce(year, { name: "recap_embed_copied", login, format: via }, via)
        toast.success(via === "prompt" ? m.readme_prompt_copied() : m.readme_markdown_copied())
      })
      .catch((error: unknown) =>
        reportAndToast(error, m.readme_copy_failed(), "Could not copy the recap README code")
      )
  }

  return (
    <section aria-labelledby="recap-readme" className="@container flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h3
          id="recap-readme"
          className="font-mono text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase"
        >
          {m.recap_readme_title()}
        </h3>
        <p className="text-sm text-balance text-muted-foreground">{m.recap_embed_hint()}</p>
      </div>

      <figure>
        <figcaption className="sr-only">{m.readme_teaser_mock()}</figcaption>
        <GithubProfileMock player={card}>
          {/* The same picture as beside it; the caption names this mock, so the copy is not read twice. */}
          <div aria-hidden>{preview}</div>
          <div aria-hidden className="flex flex-col gap-1.5">
            <span className="h-2 w-11/12 rounded-full bg-muted" />
            <span className="h-2 w-3/4 rounded-full bg-muted" />
          </div>
        </GithubProfileMock>
      </figure>

      <div className="flex flex-col gap-2">
        <div className="grid gap-2 @sm:grid-cols-2">
          <Button onClick={() => copy("prompt")}>
            <Bot aria-hidden />
            {m.readme_copy_prompt()}
          </Button>
          <Button variant="secondary" onClick={() => copy("markdown")}>
            <Code aria-hidden />
            {m.readme_copy_markdown()}
          </Button>
        </div>
        <p className="text-xs text-balance text-muted-foreground">{m.recap_readme_how_prompt()}</p>
      </div>

      <Accordion>
        <AccordionItem value="code" className="border-t">
          <AccordionTrigger className="py-3 text-xs">{m.readme_show_code()}</AccordionTrigger>
          <AccordionContent className="pb-1">
            <RecapEmbed login={login} name={card.name} year={year} />
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </section>
  )
}

import { useState } from "react"

import { toast } from "sonner"

import { trackRecapEventOnce } from "@/lib/analytics"
import { reportAndToast } from "@/lib/report-error"

import { CopyStateIcon } from "@/components/shared/icons/CopyStateIcon"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { EMBED_FORMATS, embedTokens, recapEmbedParts } from "@/features/recaps/helpers/recap-embed"
import type { EmbedFormat, Token } from "@/features/recaps/helpers/recap-embed"
import * as m from "@/paraglide/messages.js"

const FORMAT_LABELS: Record<EmbedFormat, string> = {
  markdown: "Markdown",
  html: "HTML",
  url: "URL"
}

/** One colour per kind, as an editor's dark theme would set them. */
const TOKEN_CLASSES: Record<Token["kind"], string> = {
  punct: "text-neutral-500",
  tag: "text-pink-400",
  attr: "text-sky-300",
  string: "text-amber-200",
  url: "text-lime-300",
  text: "text-neutral-200"
}

/** How long the copy button says "Copied". */
const COPIED_MS = 2000

type RecapEmbedProps = {
  login: string
  name: string
  year: number
}

/**
 * The wide picture as code to paste into a README, a blog or a portfolio: one terminal-style block, coloured
 * like an editor, with the format picked in its header and a copy button beside it. The address carries no
 * version, so the picture always shows the latest numbers. No heading: the README section around it has one.
 */
export function RecapEmbed({ login, name, year }: RecapEmbedProps) {
  const [format, setFormat] = useState<EmbedFormat>("markdown")
  const [copied, setCopied] = useState(false)
  const tokens = embedTokens(format, recapEmbedParts(login, name, year))
  const code = tokens.map((token) => token.text).join("")

  const copy = () => {
    navigator.clipboard
      .writeText(code)
      .then(() => {
        trackRecapEventOnce(year, { name: "recap_embed_copied", login, format }, format)
        setCopied(true)
        setTimeout(() => setCopied(false), COPIED_MS)
        toast.success(m.recap_embed_copied())
      })
      .catch((error: unknown) =>
        reportAndToast(error, m.recap_embed_failed(), "Could not copy the recap embed code")
      )
  }

  return (
    <div className="overflow-hidden rounded-xl bg-neutral-950 ring-1 ring-border">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-3 py-2">
        <Tabs
          value={format}
          onValueChange={(value) => {
            const next = EMBED_FORMATS.find((item) => item === value)
            if (next) setFormat(next)
          }}
        >
          <TabsList aria-label={m.recap_embed_label()} className="h-8">
            {EMBED_FORMATS.map((item) => (
              <TabsTrigger key={item} value={item} className="px-2.5 font-mono text-xs">
                {FORMAT_LABELS[item]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <Button size="sm" variant="ghost" onClick={copy}>
          <CopyStateIcon copied={copied} />
          {copied ? m.recap_embed_copied() : m.recap_embed_copy()}
        </Button>
      </div>
      {/*
          Long lines wrap where they must, also inside an address, so the page never scrolls sideways. The
          breaks are only drawn: the copy button copies the code as one line.
        */}
      <pre className="px-4 py-3.5 font-mono text-[13px] leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap text-neutral-200">
        <code>
          {tokens.map((token, index) => (
            <span key={index} className={TOKEN_CLASSES[token.kind]}>
              {token.text}
            </span>
          ))}
        </code>
      </pre>
    </div>
  )
}

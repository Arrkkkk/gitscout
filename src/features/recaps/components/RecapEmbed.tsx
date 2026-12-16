import { useState } from "react"

import { toast } from "sonner"

import { siteConfig } from "@/config/site.config"

import { trackRecapEventOnce } from "@/lib/analytics"
import { reportAndToast } from "@/lib/report-error"
import { recapOgPath } from "@/helpers/card/og-version"

import { CopyStateIcon } from "@/components/shared/icons/CopyStateIcon"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import * as m from "@/paraglide/messages.js"

const EMBED_FORMATS = ["markdown", "html", "url"] as const
type EmbedFormat = (typeof EMBED_FORMATS)[number]

const FORMAT_LABELS: Record<EmbedFormat, string> = {
  markdown: "Markdown",
  html: "HTML",
  url: "URL"
}

/** A piece of the code and what it is, for its colour. */
type Token = { text: string; kind: "punct" | "tag" | "attr" | "string" | "url" | "text" }

/** One colour per kind, as an editor's dark theme would set them. */
const TOKEN_CLASSES: Record<Token["kind"], string> = {
  punct: "text-neutral-500",
  tag: "text-pink-400",
  attr: "text-sky-300",
  string: "text-amber-200",
  url: "text-lime-300",
  text: "text-neutral-200"
}

type EmbedParts = { image: string; page: string; alt: string }

/** The code for a format, cut into coloured pieces; joined, they are exactly the code that is copied. */
function embedTokens(format: EmbedFormat, { image, page, alt }: EmbedParts): Token[] {
  if (format === "url") return [{ text: image, kind: "url" }]
  if (format === "markdown") {
    return [
      { text: "[![", kind: "punct" },
      { text: alt, kind: "string" },
      { text: "](", kind: "punct" },
      { text: image, kind: "url" },
      { text: ")](", kind: "punct" },
      { text: page, kind: "url" },
      { text: ")", kind: "punct" }
    ]
  }
  const attribute = (name: string, value: string, kind: Token["kind"] = "string"): Token[] => [
    { text: ` ${name}`, kind: "attr" },
    { text: '="', kind: "punct" },
    { text: value, kind },
    { text: '"', kind: "punct" }
  ]
  return [
    { text: "<", kind: "punct" },
    { text: "a", kind: "tag" },
    ...attribute("href", page, "url"),
    { text: ">", kind: "punct" },
    { text: "<", kind: "punct" },
    { text: "img", kind: "tag" },
    ...attribute("src", image, "url"),
    ...attribute("alt", alt),
    ...attribute("width", String(EMBED_WIDTH)),
    { text: " />", kind: "punct" },
    { text: "</", kind: "punct" },
    { text: "a", kind: "tag" },
    { text: ">", kind: "punct" }
  ]
}

/** How long the copy button says "Copied". */
const COPIED_MS = 2000

/** The wide picture's width in a README: half its 1200px, sharp on retina screens. */
const EMBED_WIDTH = 600

type RecapEmbedProps = {
  login: string
  name: string
  year: number
}

/**
 * The wide picture as code to paste into a README, a blog or a portfolio: one terminal-style block, coloured
 * like an editor, with the format picked in its header and a copy button beside it. The address carries no
 * version, so the picture always shows the latest numbers.
 */
export function RecapEmbed({ login, name, year }: RecapEmbedProps) {
  const [format, setFormat] = useState<EmbedFormat>("markdown")
  const [copied, setCopied] = useState(false)
  const image = `${siteConfig.url}${recapOgPath(login)}`
  const page = `${siteConfig.url}/u/${login}/recap`
  // Names the site and the year, as a README reader sees only this text when the picture fails to load.
  const alt = m.recap_embed_alt({ name, year })
  const tokens = embedTokens(format, { image, page, alt })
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
    <section aria-labelledby="recap-embed" className="flex w-full flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h3
          id="recap-embed"
          className="font-mono text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase"
        >
          {m.recap_embed_title()}
        </h3>
        <p className="text-sm text-balance text-muted-foreground">{m.recap_embed_hint()}</p>
      </div>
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
    </section>
  )
}

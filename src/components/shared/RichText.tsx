import { BadgeCheck, Info } from "lucide-react"
import { cn } from "cn"

import { parseInline, parseRichText } from "@/helpers/rich-text"
import type { RichInline } from "@/helpers/rich-text"

import { localizeHref } from "@/paraglide/runtime.js"

function Inline({ parts }: { parts: RichInline[] }) {
  return parts.map((part, index) => {
    switch (part.kind) {
      case "strong":
        return (
          <strong key={index} className="font-semibold text-foreground">
            {part.value}
          </strong>
        )
      case "em":
        return <em key={index}>{part.value}</em>
      case "code":
        return (
          <code
            key={index}
            className="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em] text-foreground"
          >
            {part.value}
          </code>
        )
      case "link":
        return (
          <a
            key={index}
            href={localizeHref(part.href)}
            className="font-medium text-foreground underline underline-offset-4 hover:no-underline"
          >
            {part.value}
          </a>
        )
      case "verified":
        return (
          <BadgeCheck
            key={index}
            aria-hidden
            className="inline size-3.5 -translate-y-px align-middle text-verified"
          />
        )
      default:
        return part.value
    }
  })
}

/** Renders one line's bold, italic and code marks without a wrapper, for text that sits next to other inline content. */
export function RichInlineText({ text }: { text: string }) {
  return <Inline parts={parseInline(text)} />
}

/** Renders a translated text written with the light markup described in `parseRichText`. */
export function RichText({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {parseRichText(text).map((block, index) => {
        if (block.kind === "list") {
          return (
            <ul key={index} className="flex list-disc flex-col gap-1.5 pl-5 marker:text-primary">
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>
                  <Inline parts={item} />
                </li>
              ))}
            </ul>
          )
        }
        if (block.kind === "note") {
          return (
            <p
              key={index}
              className="flex gap-2 rounded-md border bg-muted/50 px-3 py-2 text-foreground/80"
            >
              <Info aria-hidden className="mt-1 size-3.5 shrink-0 text-primary" />
              <span>
                <Inline parts={block.content} />
              </span>
            </p>
          )
        }
        return (
          <p key={index}>
            <Inline parts={block.content} />
          </p>
        )
      })}
    </div>
  )
}

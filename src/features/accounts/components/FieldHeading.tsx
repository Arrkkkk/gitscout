import type { ReactNode } from "react"

import { Lock } from "lucide-react"

import { FieldInfo } from "@/features/accounts/components/FieldInfo"
import * as m from "@/paraglide/messages.js"

type FieldHeadingProps = {
  /** The label's id; the control is linked to it with `aria-labelledby`. */
  id: string
  label: string
  /** If given, the label becomes a `<label>` bound to this control. */
  htmlFor?: string
  /** The explanation the info icon opens. */
  info?: ReactNode
  /** A field not shown on the profile; a locked "Private" text sits next to the label. */
  isPrivate?: boolean
  /** Extra info at the right end (e.g. the number of selected people). */
  aside?: ReactNode
}

/** Heading row of a form field: label, privacy marker, info icon and extra info on the right. */
export function FieldHeading({ id, label, htmlFor, info, isPrivate, aside }: FieldHeadingProps) {
  const Tag = htmlFor ? "label" : "span"
  return (
    <div className="flex min-h-6 items-center gap-1.5">
      <Tag id={id} htmlFor={htmlFor} className="text-sm font-medium">
        {label}
      </Tag>
      {isPrivate ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
          <Lock aria-hidden className="size-3" />
          {m.field_private()}
        </span>
      ) : null}
      {info ? <FieldInfo label={label}>{info}</FieldInfo> : null}
      {aside ? <span className="ms-auto">{aside}</span> : null}
    </div>
  )
}

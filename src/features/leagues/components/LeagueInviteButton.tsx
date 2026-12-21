import { useId, useState } from "react"

import { Link2, Share } from "lucide-react"
import { toast } from "sonner"

import { trackEvent } from "@/lib/analytics"
import { reportAndToast } from "@/lib/report-error"
import { localizedUrl } from "@/helpers/localized-url"

import { useCanShareNatively } from "@/hooks/use-can-share-natively"

import { CopyStateIcon } from "@/components/shared/icons/CopyStateIcon"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput
} from "@/components/ui/input-group"
import { Textarea } from "@/components/ui/textarea"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

const COPIED_MS = 2000

type LeagueInviteButtonProps = {
  code: string
  name: string
  className?: string
  /** "Invite" alone, for the narrow column beside the table. */
  short?: boolean
}

/** Opens a dialog with the league's invite link and a ready message to send with it. */
export function LeagueInviteButton({ code, name, className, short }: LeagueInviteButtonProps) {
  return (
    <Dialog>
      <DialogTrigger render={<Button size="sm" className={className} />}>
        <Link2 aria-hidden />
        {short ? m.league_invite_short() : m.league_invite()}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{m.league_invite()}</DialogTitle>
          <DialogDescription>{m.league_invite_hint({ name })}</DialogDescription>
        </DialogHeader>
        <InviteForm code={code} name={name} />
      </DialogContent>
    </Dialog>
  )
}

/** The dialog's body; mounted only while the dialog is open, so it can read browser APIs. */
function InviteForm({ code, name }: LeagueInviteButtonProps) {
  const url = localizedUrl(`/league/${code}`, getLocale())
  const [message, setMessage] = useState<string>(() => m.league_invite_message({ name, url }))
  const linkId = useId()
  const messageId = useId()
  const link = useCopy(m.league_invite_copied, () => trackInvite("copy_link"))
  const text = useCopy(m.league_invite_message_copied, () => trackInvite("copy_message"))
  const canShare = useCanShareNatively()

  const share = () => {
    navigator
      .share({ text: message })
      .then(() => trackInvite("native"))
      .catch((error: unknown) => {
        // Closing the share sheet rejects too; only a real failure is worth a message.
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          reportAndToast(error, m.league_invite_failed(), "Could not share the league invite")
        }
      })
  }

  return (
    <>
      <Field className="gap-1.5">
        <FieldLabel htmlFor={linkId}>{m.league_invite_link_label()}</FieldLabel>
        <InputGroup>
          <InputGroupInput
            id={linkId}
            readOnly
            value={url}
            className="font-mono text-xs"
            onFocus={(event) => event.currentTarget.select()}
          />
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              size="icon-xs"
              aria-label={m.league_invite_copy_link()}
              onClick={() => link.copy(url)}
            >
              <CopyStateIcon copied={link.copied} checkClassName="text-success" />
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </Field>

      <Field className="gap-1.5">
        <FieldLabel htmlFor={messageId}>{m.league_invite_message_label()}</FieldLabel>
        <Textarea
          id={messageId}
          rows={4}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          className="resize-none text-sm"
        />
      </Field>

      <DialogFooter>
        {canShare ? (
          <Button variant="outline" onClick={share}>
            <Share aria-hidden />
            {m.league_invite_share()}
          </Button>
        ) : null}
        <Button onClick={() => text.copy(message)}>
          <CopyStateIcon copied={text.copied} />
          {m.league_invite_copy_message()}
        </Button>
      </DialogFooter>
    </>
  )
}

function trackInvite(via: "native" | "copy_link" | "copy_message") {
  trackEvent({ name: "invite_shared", kind: "league", via })
}

/** Copies text, shows a toast and keeps a check mark on the button for a moment. */
function useCopy(copiedMessage: () => string, onCopied: () => void) {
  const [copied, setCopied] = useState(false)

  const copy = (value: string) => {
    navigator.clipboard
      .writeText(value)
      .then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), COPIED_MS)
        toast.success(copiedMessage())
        onCopied()
      })
      .catch((error: unknown) =>
        reportAndToast(error, m.league_invite_copy_failed(), "Could not copy the league invite")
      )
  }

  return { copied, copy }
}

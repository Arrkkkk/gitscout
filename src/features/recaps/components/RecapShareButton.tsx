import { useEffect, useId, useRef, useState } from "react"

import { Link2, Share2 } from "lucide-react"
import { cn } from "cn"
import { toast } from "sonner"

import { trackRecapEventOnce } from "@/lib/analytics"
import { reportAndToast } from "@/lib/report-error"
import { shareOnLinkedIn } from "@/helpers/linkedin-share-url"
import { whatsappShareUrl, xIntentUrl } from "@/helpers/share-urls"

import { Linkedin } from "@/components/ui/svgs/linkedin"
import { Whatsapp } from "@/components/ui/svgs/whatsapp"
import { XDark } from "@/components/ui/svgs/xDark"
import { seasonRecapUrl, seasonShareText } from "@/features/recaps/helpers/season-share-text"
import type { SeasonShareInput } from "@/features/recaps/helpers/season-share-text"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

type RecapShareButtonProps = {
  input: SeasonShareInput
  className?: string
  /** Restyles the button itself; the story's bright pill is the default. */
  buttonClassName?: string
  /** The button's text; "Share" by default. */
  label?: string
}

/**
 * One "Share" button for the recap, with the same choices as the profile card's: X, LinkedIn (with the
 * longer text), WhatsApp and copy link.
 */
export function RecapShareButton({
  input,
  className,
  buttonClassName,
  label
}: RecapShareButtonProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const listId = useId()
  const locale = getLocale()
  const login = input.card.login
  // Sharing again in the same session doesn't add a count; a past year's recap sends nothing.
  const track = (target: "x" | "linkedin" | "whatsapp" | "link") =>
    trackRecapEventOnce(input.season.year, { name: "recap_shared", login, target }, target)

  // The list closes on a click anywhere else.
  useEffect(() => {
    if (!open) return
    const close = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener("pointerdown", close)
    return () => document.removeEventListener("pointerdown", close)
  }, [open])

  // The list takes focus as it opens, so the keyboard lands on its first choice.
  useEffect(() => {
    if (open) listRef.current?.querySelector("button")?.focus()
  }, [open])

  const close = (returnFocus: boolean) => {
    setOpen(false)
    if (returnFocus) buttonRef.current?.focus()
  }

  const onX = () => {
    const text = seasonShareText(input, "x", locale)
    window.open(xIntentUrl({ text }), "_blank", "noopener,noreferrer")
    track("x")
    close(true)
  }

  const onLinkedIn = () => {
    close(true)
    void shareOnLinkedIn(seasonShareText(input, "linkedin", locale)).then((result) => {
      if (result === "opened") track("linkedin")
    })
  }

  const onWhatsapp = () => {
    close(true)
    const text = seasonShareText(input, "whatsapp", locale)
    window.open(whatsappShareUrl(text), "_blank", "noopener,noreferrer")
    track("whatsapp")
  }

  const onCopyLink = () => {
    close(true)
    track("link")
    navigator.clipboard
      .writeText(seasonRecapUrl(login, input.season.year, locale))
      .then(() => toast.success(m.duel_link_copied()))
      .catch((error: unknown) =>
        reportAndToast(error, m.duel_link_failed(), "Could not copy the recap link")
      )
  }

  const item =
    "flex min-h-11 w-full items-center gap-2 rounded-md px-3 text-start text-sm font-medium outline-none hover:bg-white/10 focus-visible:ring-[3px] focus-visible:ring-ring"

  return (
    <div
      ref={rootRef}
      className={cn("relative", className)}
      onKeyDown={(event) => {
        // Esc closes the list, not the story around it.
        if (event.key !== "Escape" || !open) return
        event.stopPropagation()
        event.preventDefault()
        close(true)
      }}
      onBlur={(event) => {
        // Only focus moving to another control (Tab) closes it. Safari doesn't focus a tapped button: focus
        // drops to nothing or to the nearest focusable ancestor (the page's main, the story), and closing
        // then would drop the tap. Taps outside close it above.
        const root = rootRef.current
        const next = event.relatedTarget
        if (open && root && next instanceof Node && !root.contains(next) && !next.contains(root)) {
          setOpen(false)
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={listId}
        className={
          buttonClassName ??
          "inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-(--accent) px-6 font-bold text-black outline-none focus-visible:ring-4 focus-visible:ring-white/60"
        }
      >
        <Share2 aria-hidden className="size-4" />
        {label ?? m.recap_share()}
      </button>
      {open ? (
        <div
          ref={listRef}
          id={listId}
          // The list opens upwards and may be wider than the button; it keeps its own width.
          className="absolute bottom-full left-0 z-20 mb-2 flex w-max min-w-full flex-col gap-0.5 rounded-xl bg-neutral-900 p-1.5 text-white shadow-xl ring-1 ring-white/10"
        >
          <button type="button" className={item} onClick={onX}>
            <XDark aria-hidden className="size-4" />
            {m.share_on_x()}
          </button>
          <button type="button" className={item} onClick={onLinkedIn}>
            <Linkedin aria-hidden className="size-4" />
            {m.share_on_linkedin()}
          </button>
          <button type="button" className={item} onClick={onWhatsapp}>
            <Whatsapp aria-hidden className="size-4" />
            {m.share_on_whatsapp()}
          </button>
          <div aria-hidden className="mx-1.5 my-1 h-px bg-white/10" />
          <button type="button" className={item} onClick={onCopyLink}>
            <Link2 aria-hidden className="size-4" />
            {m.duel_copy_link()}
          </button>
        </div>
      ) : null}
    </div>
  )
}

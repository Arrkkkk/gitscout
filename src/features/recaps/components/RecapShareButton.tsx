import { useEffect, useId, useRef, useState } from "react"

import { Link2, Share2 } from "lucide-react"
import { cn } from "cn"

import { Linkedin } from "@/components/ui/svgs/linkedin"
import { Whatsapp } from "@/components/ui/svgs/whatsapp"
import { XDark } from "@/components/ui/svgs/xDark"
import type { SeasonShareInput } from "@/features/recaps/helpers/season-share-text"
import { useRecapShare } from "@/features/recaps/hooks/use-recap-share"
import * as m from "@/paraglide/messages.js"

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
  const { shareX, shareLinkedIn, shareWhatsapp, copyLink } = useRecapShare(input)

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
    shareX()
    close(true)
  }

  const onLinkedIn = () => {
    close(true)
    shareLinkedIn()
  }

  const onWhatsapp = () => {
    close(true)
    shareWhatsapp()
  }

  const onCopyLink = () => {
    close(true)
    copyLink()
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

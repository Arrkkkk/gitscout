import { useEffect, useState } from "react"

import { Link } from "@tanstack/react-router"
import { Bell } from "lucide-react"
import { cn } from "cn"

import { ANNOUNCEMENTS } from "@/constants/announcements.constants"

import { trackEvent, trackFeatureOnce } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import { useAnnouncementsStore } from "@/stores/announcements.store"
import { useViewer } from "@/hooks/use-viewer"

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import * as m from "@/paraglide/messages.js"

/**
 * The bell in the header: a short list of things to try, picked for signed-in or signed-out people. Opening it
 * counts everything shown as read; that is kept only in this browser, so nothing reaches the database.
 */
export function AnnouncementsButton() {
  const lang = getLangParam()
  const { data: viewer, isPending } = useViewer()
  const readIds = useAnnouncementsStore((state) => state.readIds)
  const markRead = useAnnouncementsStore((state) => state.markRead)
  const [hydrated, setHydrated] = useState(false)
  const [open, setOpen] = useState(false)
  // Unread when this opening began: their dots stay while the panel is open, though the bell's dot clears at once.
  const [newIds, setNewIds] = useState<readonly string[]>([])

  useEffect(() => {
    void Promise.resolve(useAnnouncementsStore.persist.rehydrate()).then(() => setHydrated(true))
  }, [])

  // Until the viewer is known only the items for everyone are shown, so a signed-in person never sees "sign in".
  const audience = isPending ? null : viewer ? "member" : "guest"
  const today = new Date().toISOString().slice(0, 10)
  const items = ANNOUNCEMENTS.filter(
    (item) =>
      (item.audience === "all" || item.audience === audience) &&
      (item.until === undefined || today <= item.until)
  )
  // Read from storage only after mount: the server draws nothing as unread.
  const unreadIds = hydrated
    ? items.filter((item) => !readIds.includes(item.id)).map((item) => item.id)
    : []

  if (items.length === 0) return null

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) return
        setNewIds(unreadIds)
        markRead(items.map((item) => item.id))
        trackFeatureOnce("announcements_open")
      }}
    >
      <PopoverTrigger
        aria-label={
          unreadIds.length > 0
            ? m.announcements_button_unread({ count: unreadIds.length })
            : m.announcements_button()
        }
        className="relative inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none after:absolute after:-inset-x-1 after:-inset-y-2.5 hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring data-popup-open:bg-muted data-popup-open:text-foreground"
      >
        <Bell aria-hidden className="size-4" />
        {unreadIds.length > 0 ? (
          <span
            aria-hidden
            className="absolute top-1 right-1 size-2 rounded-full bg-verified ring-2 ring-background"
          />
        ) : null}
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-80 gap-0 p-0 max-sm:w-[calc(100vw-2rem)]"
      >
        <p className="border-b px-3.5 py-2.5 font-mono text-sm font-medium text-balance">
          {m.announcements_title()}
        </p>
        <ul className="divide-y">
          {items.map((item) => {
            const isNew = newIds.includes(item.id)
            const Icon = item.icon
            return (
              <li key={item.id}>
                <Link
                  to={item.to}
                  params={{ lang }}
                  onClick={() => {
                    trackEvent({ name: "cta_clicked", placement: item.placement })
                    setOpen(false)
                  }}
                  className="group grid grid-cols-[1rem_1fr_auto] items-center gap-x-3 gap-y-0.5 px-3.5 py-2.5 transition-colors outline-none hover:bg-muted focus-visible:bg-muted"
                >
                  <Icon
                    aria-hidden
                    className="size-4 text-muted-foreground transition-colors group-hover:text-foreground group-focus-visible:text-foreground"
                  />
                  <span className="font-medium text-balance">
                    {item.title()}
                    {isNew ? <span className="sr-only">, {m.announcement_unread()}</span> : null}
                  </span>
                  {/* The dot sits at the row's end, so a read row keeps its title in place. */}
                  <span
                    aria-hidden
                    className={cn("size-1.5 rounded-full bg-verified", !isNew && "invisible")}
                  />
                  <span className="col-start-2 col-end-4 text-[0.8125rem] text-balance text-muted-foreground">
                    {item.body()}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </PopoverContent>
    </Popover>
  )
}

import type { ReactNode } from "react"

import { Link2 } from "lucide-react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { Linkedin } from "@/components/ui/svgs/linkedin"
import { Whatsapp } from "@/components/ui/svgs/whatsapp"
import { X } from "@/components/ui/svgs/x"
import { XDark } from "@/components/ui/svgs/xDark"
import type { SeasonShareInput } from "@/features/recaps/helpers/season-share-text"
import { useRecapShare } from "@/features/recaps/hooks/use-recap-share"
import * as m from "@/paraglide/messages.js"

type RecapCoverShareProps = {
  input: SeasonShareInput
  /** The download button, which owns the picture's capture. */
  download: ReactNode
  /** The README code under the share buttons. */
  children: ReactNode
}

/**
 * Beside the wide picture: download, then every place to share it as its own button, then the README code.
 * Nothing sits behind a menu, so sharing is one click.
 */
export function RecapCoverShare({ input, download, children }: RecapCoverShareProps) {
  const { shareX, shareLinkedIn, shareWhatsapp, copyLink } = useRecapShare(input)
  const icon = "size-4 shrink-0"

  return (
    <div className="flex w-full flex-col justify-between gap-6 lg:col-start-2 lg:row-start-1 lg:self-stretch">
      <section aria-labelledby="recap-cover-share" className="flex flex-col gap-3">
        <h3
          id="recap-cover-share"
          className="font-mono text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase"
        >
          {m.recap_share()}
        </h3>
        {download}
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={shareX} aria-label={m.share_on_x()}>
            <X aria-hidden className={cn(icon, "dark:hidden")} />
            <XDark aria-hidden className={cn(icon, "hidden dark:block")} />X
          </Button>
          <Button variant="outline" onClick={shareLinkedIn} aria-label={m.share_on_linkedin()}>
            <Linkedin aria-hidden className={icon} />
            LinkedIn
          </Button>
          <Button variant="outline" onClick={shareWhatsapp} aria-label={m.share_on_whatsapp()}>
            <Whatsapp aria-hidden className={icon} />
            WhatsApp
          </Button>
          <Button variant="outline" onClick={copyLink}>
            <Link2 aria-hidden className={icon} />
            {m.duel_copy_link()}
          </Button>
        </div>
      </section>
      {children}
    </div>
  )
}

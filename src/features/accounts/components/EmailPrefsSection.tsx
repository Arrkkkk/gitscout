import { Mail } from "lucide-react"
import { toast } from "sonner"

import type { EmailPrefsInput } from "@/schemas/email-prefs.schema"

import { trackEvent } from "@/lib/analytics"

import { useEmailPrefs } from "@/hooks/use-email-prefs"
import { useUpdateEmailPrefs } from "@/hooks/use-update-email-prefs"

import { EmailPrefsFields } from "@/features/accounts/components/EmailPrefsFields"
import * as m from "@/paraglide/messages.js"

/** Settings section for the email choices; each tick saves at once. */
export function EmailPrefsSection() {
  const { prefs, loaded } = useEmailPrefs()
  const update = useUpdateEmailPrefs()
  // The ticks show the new choice at once while it saves, so the click never looks ignored.
  const shown = update.isPending ? { ...prefs, ...update.variables } : prefs

  return (
    <section
      id="email-prefs"
      aria-labelledby="email-prefs-heading"
      className="surface flex scroll-mt-6 flex-col gap-3 p-4"
    >
      <div className="flex flex-col gap-1">
        <h2 id="email-prefs-heading" className="flex items-center gap-2 text-base font-semibold">
          <Mail aria-hidden className="size-4" />
          {m.settings_email_title()}
        </h2>
        <p className="text-sm text-balance text-muted-foreground">{m.settings_email_body()}</p>
      </div>
      <EmailPrefsFields
        value={shown}
        disabled={!loaded || update.isPending}
        saving={
          update.isPending ? (update.variables.weekly !== undefined ? "weekly" : "news") : undefined
        }
        onChange={(change) =>
          update.mutate(change, {
            onSuccess: () => {
              trackEvent({
                name: "profile_updated",
                field: "email",
                from: "settings",
                change: emailChange(change)
              })
              toast.success(m.settings_email_saved())
            },
            onError: () => toast.error(m.profile_save_failed())
          })
        }
      />
    </section>
  )
}

/** The one choice a toggle changed, for the analytics event. */
function emailChange(change: EmailPrefsInput) {
  if (change.weekly !== undefined) return change.weekly ? "weekly_on" : "weekly_off"
  if (change.news !== undefined) return change.news ? "news_on" : "news_off"
  return undefined
}

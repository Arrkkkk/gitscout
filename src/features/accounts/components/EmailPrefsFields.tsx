import type { EmailPrefs } from "@/schemas/email-prefs.schema"

import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { SavingStatus } from "@/features/accounts/components/SavingStatus"
import * as m from "@/paraglide/messages.js"

type EmailPrefsFieldsProps = {
  value: EmailPrefs
  onChange: (change: Partial<EmailPrefs>) => void
  disabled?: boolean
  /** The choice being saved, which shows "Saving…" beside its label. */
  saving?: keyof EmailPrefs
}

const OPTIONS = [
  { key: "weekly", label: m.email_weekly_label, hint: m.email_weekly_hint },
  { key: "news", label: m.email_news_label, hint: m.email_news_hint }
] as const

/** The two opt-in email choices, each with what it sends and how often; used in setup and in settings. */
export function EmailPrefsFields({ value, onChange, disabled, saving }: EmailPrefsFieldsProps) {
  return (
    <div className="flex flex-col gap-3">
      {OPTIONS.map(({ key, label, hint }) => (
        <Label key={key} className="flex cursor-pointer items-start gap-2.5 font-normal">
          <Checkbox
            checked={value[key]}
            onCheckedChange={(checked) => onChange({ [key]: checked === true })}
            disabled={disabled}
            className="mt-0.5"
          />
          <span className="flex flex-col gap-0.5">
            <span className="flex items-center gap-2 text-sm font-medium">
              {label()}
              {saving === key ? <SavingStatus /> : null}
            </span>
            <span className="text-xs text-pretty text-muted-foreground">{hint()}</span>
          </span>
        </Label>
      ))}
    </div>
  )
}

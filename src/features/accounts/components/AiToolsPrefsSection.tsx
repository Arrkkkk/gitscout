import { Sparkles } from "lucide-react"
import { toast } from "sonner"

import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { SavingStatus } from "@/features/accounts/components/SavingStatus"
import { useAiToolsHidden } from "@/features/accounts/hooks/use-ai-tools-hidden"
import { useUpdateAiToolsHidden } from "@/features/accounts/hooks/use-update-ai-tools-hidden"
import * as m from "@/paraglide/messages.js"

/** Settings switch for the AI assist card on the verified owner's profile; on by default, saves at once. */
export function AiToolsPrefsSection() {
  const { hidden, loaded } = useAiToolsHidden()
  const update = useUpdateAiToolsHidden()
  // The switch shows the new choice at once while it saves, so the click never looks ignored.
  const visible = !(update.isPending ? update.variables : hidden)

  return (
    <section
      id="ai-tools-prefs"
      aria-labelledby="ai-tools-prefs-heading"
      className="surface flex scroll-mt-6 flex-col gap-3 p-4"
    >
      <h2 id="ai-tools-prefs-heading" className="flex items-center gap-2 text-base font-semibold">
        <Sparkles aria-hidden className="size-4" />
        {m.ai_tools_heading()}
      </h2>
      <Label className="flex cursor-pointer items-start justify-between gap-4 font-normal">
        <span className="flex flex-col gap-0.5">
          <span className="flex items-center gap-2 text-sm font-medium">
            {m.settings_ai_tools_show()}
            {update.isPending ? <SavingStatus /> : null}
          </span>
          <span className="text-xs text-pretty text-muted-foreground">
            {m.settings_ai_tools_hint()}
          </span>
        </span>
        <Switch
          checked={visible}
          disabled={!loaded || update.isPending}
          onCheckedChange={(show) =>
            update.mutate(!show, {
              onSuccess: () =>
                toast.success(show ? m.settings_ai_tools_shown() : m.settings_ai_tools_hidden(), {
                  description: m.settings_ai_tools_delay()
                }),
              onError: () => toast.error(m.profile_save_failed())
            })
          }
          className="mt-0.5"
        />
      </Label>
    </section>
  )
}

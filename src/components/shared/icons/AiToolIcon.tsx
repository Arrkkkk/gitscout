import { AI_TOOL_ICONS, AI_TOOL_NAMES } from "@/constants/ai-tools.constants"
import type { AiTool } from "@/constants/ai-tools.constants"

/** The tool's svgl.app icon, or its initial without one; decorative, since the name is written beside it. */
export function AiToolIcon({ tool }: { tool: AiTool }) {
  const icon = AI_TOOL_ICONS[tool]
  if (!icon) {
    return (
      <span
        aria-hidden
        className="grid size-4 shrink-0 place-items-center rounded-sm bg-muted text-[10px] font-semibold"
      >
        {AI_TOOL_NAMES[tool].charAt(0)}
      </span>
    )
  }
  return (
    <img
      src={`/icons/ai/${icon}.svg`}
      alt=""
      width={16}
      height={16}
      loading="lazy"
      className="size-4 shrink-0 object-contain"
    />
  )
}

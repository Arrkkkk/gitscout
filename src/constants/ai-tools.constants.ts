/** The AI coding tools we recognize from a commit's authors. */
export const AI_TOOLS = [
  "claude",
  "cursor",
  "copilot",
  "codex",
  "gemini",
  "grok",
  "aider",
  "qwen",
  "devin"
] as const

export type AiTool = (typeof AI_TOOLS)[number]

/**
 * How each tool signs a commit, as author or `Co-Authored-By` trailer, by email. Most add a trailer to the
 * developer's own commit; Copilot, Codex, Jules and Devin also push as their own app account.
 */
export const AI_TOOL_EMAILS: readonly { tool: AiTool; email: RegExp }[] = [
  { tool: "claude", email: /^noreply@anthropic\.com$/ },
  // Exact addresses, never a whole domain: the companies' own people commit from it too.
  { tool: "cursor", email: /^(cursoragent|noreply)@cursor\.com$/ },
  {
    tool: "copilot",
    email: /^\d+\+(copilot|copilot-swe-agent\[bot\])@users\.noreply\.github\.com$/
  },
  {
    tool: "codex",
    email:
      /^(codex|noreply)@openai\.com$|^\d+\+chatgpt-codex-connector\[bot\]@users\.noreply\.github\.com$/
  },
  {
    tool: "gemini",
    email:
      /^(noreply|gemini|antigravity)@google\.com$|^noreply@antigravity\.google\.com$|^\d+\+(google-antigravity|google-labs-jules\[bot\])@users\.noreply\.github\.com$/
  },
  { tool: "grok", email: /^noreply@x\.ai$/ },
  { tool: "aider", email: /^aider@aider\.chat$/ },
  { tool: "qwen", email: /^qwen-coder@alibabacloud\.com$/ },
  { tool: "devin", email: /^\d+\+devin-ai-integration\[bot\]@users\.noreply\.github\.com$/ }
]

/** The tool's name, kept when its trailer doesn't name a model. */
export const AI_TOOL_NAMES = {
  claude: "Claude",
  cursor: "Cursor",
  copilot: "GitHub Copilot",
  codex: "OpenAI Codex",
  gemini: "Google Gemini",
  grok: "Grok",
  aider: "Aider",
  qwen: "Qwen Code",
  devin: "Devin"
} as const satisfies Record<AiTool, string>

/** Model families we read a model name for, by their display name. */
export const AI_MODEL_FAMILIES = {
  claude: "Claude",
  gpt: "GPT",
  gemini: "Gemini",
  grok: "Grok",
  deepseek: "DeepSeek",
  qwen: "Qwen"
} as const

/** Icon per tool under `public/icons/ai/` (svgl.app, dark theme); Aider has none and shows its initial. */
export const AI_TOOL_ICONS = {
  claude: "claude",
  cursor: "cursor",
  copilot: "copilot",
  codex: "openai",
  gemini: "gemini",
  grok: "grok",
  aider: null,
  qwen: "qwen",
  devin: "devin"
} as const satisfies Record<AiTool, string | null>

export type AiModelFamily = keyof typeof AI_MODEL_FAMILIES

/** Below this many sampled commits a share says little, so the profile hides the block. */
export const AI_MIN_SAMPLE = 10

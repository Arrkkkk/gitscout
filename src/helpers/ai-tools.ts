import type { AiToolUsage } from "@/types/player.types"
import { AI_MODEL_FAMILIES, AI_TOOL_EMAILS, AI_TOOL_NAMES } from "@/constants/ai-tools.constants"
import type { AiModelFamily, AiTool } from "@/constants/ai-tools.constants"

type CommitAuthor = { name: string | null; email: string | null }

const CLAUDE_TIERS = ["opus", "sonnet", "haiku", "fable"]
const VERSION = /^\d+(\.\d+)?$/
const WORD = /^[a-z]+$/
/** Product names some tools put before the model ("Antigravity gemini-4-neon", "Codex gpt-6.2-sol"). */
const TOOL_PREFIX = /^(antigravity|google|openai|codex|cursor)\s+/i

const title = (word: string) => word.charAt(0).toUpperCase() + word.slice(1)

/** Up to three plain words after the version, title-cased ("flash lite" → "Flash Lite"). */
const suffix = (tokens: string[]) =>
  tokens
    .filter((token) => WORD.test(token))
    .slice(0, 3)
    .map(title)

/**
 * A model name as each tool writes it ("Claude Opus 5.5", "gemini-3.5-flash-lite", "gpt-6.2-sol",
 * "deepseek-v4-flash") in one display form, or null when it isn't a model we know. The trailer's name is free
 * text, so anything outside these shapes is dropped rather than shown.
 */
export function canonicalModel(raw: string): { family: AiModelFamily; name: string } | null {
  const tokens = raw
    .toLowerCase()
    .replaceAll("_", "-")
    .split(/[\s-]+/)
    .filter(Boolean)
  const [head = "", next = "", ...rest] = tokens
  const join = (...parts: string[]) => parts.filter(Boolean).join(" ")

  if (head === "claude") {
    const tier = tokens.find((token) => CLAUDE_TIERS.includes(token))
    if (!tier) return null
    // Older ids spell the version in pieces ("claude-sonnet-4-5") and may end in a date.
    const version = tokens
      .filter((token) => VERSION.test(token) && Number(token) < 100)
      .slice(0, 2)
      .join(".")
    return { family: "claude", name: join("Claude", title(tier), version) }
  }
  if (head === "gpt" && /^\d[\w.]*$/.test(next)) {
    return { family: "gpt", name: join(`GPT-${next}`, ...suffix(rest)) }
  }
  if ((head === "gemini" || head === "grok") && VERSION.test(next)) {
    return { family: head, name: join(AI_MODEL_FAMILIES[head], next, ...suffix(rest)) }
  }
  if (head === "deepseek" && /^[a-z]?\d+(\.\d+)?$/.test(next)) {
    return { family: "deepseek", name: join("DeepSeek", next.toUpperCase(), ...suffix(rest)) }
  }
  const qwen = /^qwen(\d+(\.\d+)?)?$/.exec(head)
  if (qwen) {
    const version = qwen[1] ?? (VERSION.test(next) ? next : "")
    if (!version) return null
    return {
      family: "qwen",
      name: join("Qwen", version, ...suffix(qwen[1] ? [next, ...rest] : rest))
    }
  }
  return null
}

/** The model part of a trailer's name: "aider (gemini/gemini-3.5-flash)", "Grok 4 via Cursor". */
function modelPart(tool: AiTool, name: string): string {
  if (tool === "aider") {
    const inner = /^aider \((.+)\)$/i.exec(name)?.[1] ?? ""
    return (inner.split("/").at(-1) ?? "").replace(/:.*$/, "")
  }
  let part = name.replace(/\s+via\s+.+$/i, "")
  while (TOOL_PREFIX.test(part)) part = part.replace(TOOL_PREFIX, "")
  return part
}

/** The AI tool behind an author's email, if any. Git keeps the email as typed, so the match ignores case. */
function toolOf(email: string | null): AiTool | undefined {
  const lower = email?.toLowerCase() ?? ""
  return AI_TOOL_EMAILS.find((item) => item.email.test(lower))?.tool
}

/** The AI tools among a commit's authors, as `tool` plus the model name, or the tool's name when none. */
export function aiToolsOf(authors: CommitAuthor[]): { tool: AiTool; name: string }[] {
  const found = new Map<string, { tool: AiTool; name: string }>()
  for (const author of authors) {
    const tool = toolOf(author.email)
    if (!tool) continue
    const raw = (author.name ?? "").trim().slice(0, 80)
    const name = canonicalModel(modelPart(tool, raw))?.name ?? AI_TOOL_NAMES[tool]
    found.set(name, { tool, name })
  }
  return [...found.values()]
}

/** Models shown under a tool; the rest, and commits that name no model, go into one "other" row. */
const TOP_MODELS = 3
/** Named models must cover this share of a tool's commits, or "other" would outweigh the breakdown. */
const MIN_NAMED_SHARE = 0.5

export type ToolShare = {
  tool: AiTool
  /** The tool's name, or its one model's name when every commit of the tool names that model. */
  label: string
  commits: number
  /** Share of the AI commits. */
  share: number
  /** The tool's most used models with their share of the tool's commits; empty when none is named. */
  models: { name: string; share: number }[]
  /** The tool's commits outside `models`, as a share of the tool's commits; 0 when there are none. */
  other: number
}

/**
 * Commits per tool, each with its share of the AI commits and its top models, most used first. Versions stay
 * under their tool, so Claude, Cursor or Copilot sit side by side rather than a row per version.
 */
export function toolShares(usage: AiToolUsage): ToolShare[] {
  const byTool = new Map<AiTool, AiToolUsage["tools"]>()
  for (const item of usage.tools) byTool.set(item.tool, [...(byTool.get(item.tool) ?? []), item])
  return [...byTool]
    .map(([tool, items]) => {
      const commits = items.reduce((sum, item) => sum + item.commits, 0)
      const named = items
        .filter((item) => item.name !== AI_TOOL_NAMES[tool] && canonicalModel(item.name))
        .sort((a, b) => b.commits - a.commits)
      const [only] = named
      const single = named.length === 1 && only?.commits === commits ? only.name : null
      const namedCommits = named.reduce((sum, item) => sum + item.commits, 0)
      const models =
        named.length >= 2 && namedCommits / commits >= MIN_NAMED_SHARE
          ? named.slice(0, TOP_MODELS)
          : []
      const shown = models.reduce((sum, item) => sum + item.commits, 0)
      return {
        tool,
        label: single ?? AI_TOOL_NAMES[tool],
        commits,
        share: commits / usage.assisted,
        models: models.map((item) => ({ name: item.name, share: item.commits / commits })),
        other: models.length > 0 ? (commits - shown) / commits : 0
      }
    })
    .sort((a, b) => b.commits - a.commits)
}

/**
 * Sums sampled commits into an AI usage summary: how many commits, how many had an AI tool as author or
 * co-author, and per model how many commits it appeared in, most used first.
 */
export function summarizeAiTools(commitTools: { tool: AiTool; name: string }[][]): AiToolUsage {
  const counts = new Map<string, { tool: AiTool; name: string; commits: number }>()
  let assisted = 0
  for (const tools of commitTools) {
    if (tools.length > 0) assisted += 1
    for (const { tool, name } of tools) {
      const current = counts.get(name)
      counts.set(name, { tool, name, commits: (current?.commits ?? 0) + 1 })
    }
  }
  return {
    commits: commitTools.length,
    assisted,
    tools: [...counts.values()].sort((a, b) => b.commits - a.commits)
  }
}

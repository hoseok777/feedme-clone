import type { ExtractedPage } from "./types";

export type LlmTarget = "chatgpt" | "claude";
export type LlmHandoff = { mode: "link" | "clipboard"; href: string };

/** Overridable assumption from the spec: total encoded link length. */
export const LINK_LENGTH_LIMIT = 8000;

const LLM_LINKS: Record<LlmTarget, { prefill: string; blank: string }> = {
  chatgpt: { prefill: "https://chatgpt.com/?q=", blank: "https://chatgpt.com/" },
  claude: { prefill: "https://claude.ai/new?q=", blank: "https://claude.ai/new" },
};

export function normalizeUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;
  const candidate = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(candidate);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!url.hostname.includes(".")) return null;
    return url.href;
  } catch {
    return null;
  }
}

export function buildExportMarkdown(page: ExtractedPage): string {
  const meta = [page.author, page.url].filter(Boolean).join(" · ");
  return `# ${page.title}\n\n${meta}\n\n${page.markdown}`;
}

export function buildFileName(page: ExtractedPage): string {
  const title = page.title.replace(/[\\/:*?"<>|]/g, "").trim();
  return `${title || new URL(page.url).hostname}.md`;
}

export function buildLlmPayload(prompt: string, markdown: string): string {
  const trimmed = prompt.trim();
  return trimmed ? `${trimmed}\n\n${markdown}` : markdown;
}

export function planLlmHandoff(target: LlmTarget, payload: string): LlmHandoff {
  const links = LLM_LINKS[target];
  const href = links.prefill + encodeURIComponent(payload);
  return href.length <= LINK_LENGTH_LIMIT
    ? { mode: "link", href }
    : { mode: "clipboard", href: links.blank };
}

import { Defuddle } from "defuddle/node";
import { parseHTML } from "linkedom";

import type { ConvertResult } from "./types";

const BROWSER_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36";

export async function extractPage(
  url: string,
  fetchImpl: typeof fetch = fetch,
): Promise<ConvertResult> {
  let html: string;
  try {
    const res = await fetchImpl(url, {
      headers: { "user-agent": BROWSER_USER_AGENT, accept: "text/html,application/xhtml+xml" },
      redirect: "follow",
    });
    // Filter HTTP errors before parsing: defuddle throws on some error bodies.
    if (!res.ok) return { ok: false, error: "fetch", status: res.status };
    html = await res.text();
  } catch {
    return { ok: false, error: "fetch" };
  }

  const { document } = parseHTML(html);
  const result = await Defuddle(document, url, { markdown: true });
  const markdown = result.content.trim();
  if (!markdown) return { ok: false, error: "empty" };

  return {
    ok: true,
    page: { url, title: result.title.trim(), author: result.author.trim(), markdown },
  };
}

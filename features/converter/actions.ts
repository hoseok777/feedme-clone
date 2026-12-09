"use server";

import { extractPage } from "./extract-page";
import { normalizeUrl } from "./markdown-export";
import type { ConvertResult } from "./types";

export async function convertUrl(raw: string): Promise<ConvertResult> {
  const url = normalizeUrl(raw);
  if (!url) return { ok: false, error: "invalid" };
  return extractPage(url);
}

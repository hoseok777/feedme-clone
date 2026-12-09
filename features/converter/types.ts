export type ExtractedPage = {
  url: string;
  title: string;
  author: string;
  markdown: string;
};

export type ConvertError = "invalid" | "fetch" | "empty";

export type ConvertResult =
  | { ok: true; page: ExtractedPage }
  | { ok: false; error: ConvertError; status?: number };

export type SaveResult = { ok: true } | { ok: false; error: "auth" | "failed" };

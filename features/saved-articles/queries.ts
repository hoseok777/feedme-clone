import { createClient } from "@/lib/supabase/server";

import type { SavedArticle, SavedArticleSummary } from "./types";

/** Newest first. Row-level security limits the rows to the signed-in user. */
export async function listSavedArticles(): Promise<SavedArticleSummary[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("saved_articles")
    .select("id, url, title, saved_at")
    .order("saved_at", { ascending: false });
  return (data ?? []).map((row) => ({ id: row.id, url: row.url, title: row.title, savedAt: row.saved_at }));
}

/** Returns null when the article is missing or belongs to someone else. */
export async function getSavedArticle(id: string): Promise<SavedArticle | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("saved_articles")
    .select("id, url, title, author, markdown, saved_at")
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  return {
    id: data.id,
    url: data.url,
    title: data.title,
    author: data.author,
    markdown: data.markdown,
    savedAt: data.saved_at,
  };
}

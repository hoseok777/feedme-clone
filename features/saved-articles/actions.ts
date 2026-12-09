"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";

export type SaveArticleInput = { url: string; title: string; author: string; markdown: string };
export type SaveArticleResult = { ok: true } | { ok: false; error: "auth" | "failed" };

/** Saves the converted article for the signed-in user; saving the same URL again overwrites it. */
export async function saveArticle(page: SaveArticleInput): Promise<SaveArticleResult> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return { ok: false, error: "auth" };

  const { error } = await supabase.from("saved_articles").upsert(
    {
      user_id: userId,
      url: page.url,
      title: page.title,
      author: page.author,
      markdown: page.markdown,
      saved_at: new Date().toISOString(),
    },
    { onConflict: "user_id,url" },
  );
  if (error) return { ok: false, error: "failed" };

  revalidatePath("/saved");
  return { ok: true };
}

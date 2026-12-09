"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";

export type UpdateProfileState = { status: "idle" | "saved" | "error"; message?: string };

export async function updateDisplayName(
  _prev: UpdateProfileState,
  formData: FormData,
): Promise<UpdateProfileState> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return { status: "error", message: "로그인이 필요합니다." };

  const displayName = String(formData.get("displayName") ?? "").trim();
  const { error } = await supabase
    .from("profiles")
    .update({ display_name: displayName || null })
    .eq("id", userId);
  if (error) return { status: "error", message: error.message };

  revalidatePath("/settings");
  return { status: "saved", message: "저장했습니다." };
}

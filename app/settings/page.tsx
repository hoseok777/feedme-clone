import { redirect } from "next/navigation";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ProfileForm } from "@/features/profile";
import { createClient } from "@/lib/supabase/server";

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) redirect("/auth/login?next=/settings");

  const { data: profile } = await supabase
    .from("profiles")
    .select("email, display_name")
    .eq("id", userId)
    .single();

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
      <Card className="max-w-md">
        <CardHeader>
          <CardTitle className="text-lg font-medium">설정</CardTitle>
          <CardDescription>프로필 정보를 확인하고 표시 이름을 바꿉니다.</CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm email={profile?.email ?? ""} displayName={profile?.display_name ?? ""} />
        </CardContent>
      </Card>
    </main>
  );
}

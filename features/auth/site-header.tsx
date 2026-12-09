import Link from "next/link";

import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/features/theme";
import { createClient } from "@/lib/supabase/server";

import { SignOutButton } from "./sign-out-button";

export async function SiteHeader() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);

  return (
    <header className="mx-auto flex w-full max-w-3xl items-center justify-between px-4 pt-6 sm:px-6 sm:pt-10">
      <Link href="/" className="flex items-center gap-2 text-[15px] font-semibold">
        <span className="grid size-6 place-items-center rounded-md bg-primary font-mono text-[11px] text-primary-foreground">
          md
        </span>
        feedme
      </Link>
      <nav className="flex items-center gap-1">
        {signedIn ? (
          <>
            <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/saved" />}>
              저장한 글
            </Button>
            <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/settings" />}>
              설정
            </Button>
            <SignOutButton />
          </>
        ) : (
          <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/auth/login" />}>
            로그인
          </Button>
        )}
        <ThemeToggle />
      </nav>
    </header>
  );
}

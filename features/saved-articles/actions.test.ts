import { beforeEach, expect, test, vi } from "vitest";

const upsert = vi.hoisted(() => vi.fn());
const getClaims = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getClaims }, from: () => ({ upsert }) }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { saveArticle } from "./actions";

const page = { url: "https://minji.blog/a", title: "제목", author: "김", markdown: "본문" };

beforeEach(() => {
  upsert.mockReset();
  getClaims.mockReset();
});

test("로그인하지 않았으면 저장하지 않고 auth 오류를 돌려준다", async () => {
  getClaims.mockResolvedValue({ data: null });
  expect(await saveArticle(page)).toEqual({ ok: false, error: "auth" });
  expect(upsert).not.toHaveBeenCalled();
});

test("본인 id로 (user_id, url) 기준 upsert해서 같은 URL은 덮어쓴다", async () => {
  getClaims.mockResolvedValue({ data: { claims: { sub: "user-1" } } });
  upsert.mockResolvedValue({ error: null });
  expect(await saveArticle(page)).toEqual({ ok: true });
  const [row, options] = upsert.mock.calls[0];
  expect(row).toMatchObject({ user_id: "user-1", url: page.url, title: "제목", author: "김", markdown: "본문" });
  expect(options).toEqual({ onConflict: "user_id,url" });
});

test("DB 오류는 failed로 돌려준다", async () => {
  getClaims.mockResolvedValue({ data: { claims: { sub: "user-1" } } });
  upsert.mockResolvedValue({ error: { message: "boom" } });
  expect(await saveArticle(page)).toEqual({ ok: false, error: "failed" });
});

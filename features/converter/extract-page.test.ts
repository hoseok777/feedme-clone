// @vitest-environment node
import { describe, expect, test, vi } from "vitest";

import { extractPage } from "./extract-page";

const ARTICLE_HTML = `<!doctype html>
<html lang="ko"><head>
  <title>작은 도구를 오래 쓰는 법 | minji.blog</title>
  <meta name="author" content="김민지">
  <meta property="og:title" content="작은 도구를 오래 쓰는 법">
</head><body>
  <nav><a href="/">홈</a> <a href="/about">소개</a> <a href="/tags">태그</a></nav>
  <article>
    <h1>작은 도구를 오래 쓰는 법</h1>
    <p>새 앱이 나올 때마다 옮겨 다니던 시절이 있었다. 할 일 앱만 일곱 개를 거쳤고, 그때마다 설정을 다시 하느라 정작 할 일은 미뤄졌다. 지금은 바꾸지 않는 것을 먼저 정한다.</p>
    <h2>바꾸지 않는 것을 정한다</h2>
    <p>요즘은 도구를 고를 때 <strong>얼마나 오래 쓸 수 있는가</strong>부터 본다. 기준은 세 가지다. 데이터를 평범한 파일로 꺼낼 수 있는지, 회사가 사라져도 계속 열 수 있는지, 1년 뒤의 내가 사용법을 기억하는지.</p>
    <ul><li>평범한 파일로 꺼내기</li><li>회사가 사라져도 열기</li><li>사용법 기억하기</li></ul>
  </article>
  <footer>© 2026 minji.blog</footer>
</body></html>`;

function htmlResponse(body: string, status = 200) {
  return new Response(body, { status, headers: { "content-type": "text/html; charset=utf-8" } });
}

describe("페이지 본문 추출", () => {
  test("성공하면 제목, 저자, Markdown 본문을 돌려준다", async () => {
    const fetchImpl = vi.fn(async () => htmlResponse(ARTICLE_HTML));

    const result = await extractPage("https://minji.blog/notes/small-tools", fetchImpl);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.page.url).toBe("https://minji.blog/notes/small-tools");
    expect(result.page.title).toBe("작은 도구를 오래 쓰는 법");
    expect(result.page.author).toBe("김민지");
    expect(result.page.markdown).toContain("## 바꾸지 않는 것을 정한다");
    expect(result.page.markdown).toContain("**얼마나 오래 쓸 수 있는가**");
    expect(result.page.markdown).not.toContain("<p>");
  });

  test("서버는 일반 브라우저 User-Agent로 페이지를 요청한다", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => htmlResponse(ARTICLE_HTML));

    await extractPage("https://minji.blog/notes/small-tools", fetchImpl);

    const init = fetchImpl.mock.calls[0]?.[1];
    expect(new Headers(init?.headers).get("user-agent")).toMatch(/Mozilla\/5\.0/);
  });

  test.each([403, 404, 500])("HTTP %i 응답은 가져오기 실패로 돌려준다", async (status) => {
    const fetchImpl = vi.fn(async () => htmlResponse("<html><body>Forbidden</body></html>", status));

    const result = await extractPage("https://news.example.com/topic?id=1", fetchImpl);

    expect(result).toEqual({ ok: false, error: "fetch", status });
  });

  test("네트워크 오류는 가져오기 실패로 돌려준다", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });

    const result = await extractPage("https://unreachable.example.com/", fetchImpl);

    expect(result).toEqual({ ok: false, error: "fetch" });
  });

  test("가져왔지만 본문이 비어 있으면 본문 없음으로 돌려준다", async () => {
    const fetchImpl = vi.fn(async () =>
      htmlResponse('<!doctype html><html><head><title>앱</title></head><body><div id="root"></div></body></html>'),
    );

    const result = await extractPage("https://spa.example.com/", fetchImpl);

    expect(result).toEqual({ ok: false, error: "empty" });
  });
});

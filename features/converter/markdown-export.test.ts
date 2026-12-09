import { describe, expect, test } from "vitest";

import {
  buildExportMarkdown,
  buildFileName,
  buildLlmPayload,
  normalizeUrl,
  planLlmHandoff,
} from "./markdown-export";

const page = {
  url: "https://minji.blog/notes/small-tools",
  title: "작은 도구를 오래 쓰는 법",
  author: "김민지",
  markdown: "본문 첫 문단.\n\n## 소제목\n\n- 항목",
};

describe("URL 정규화", () => {
  test("http(s)가 없는 주소에는 https://를 붙인다", () => {
    expect(normalizeUrl("stephango.com/saw")).toBe("https://stephango.com/saw");
  });

  test("앞뒤 공백을 지우고 http 주소는 그대로 둔다", () => {
    expect(normalizeUrl("  http://example.com/a?b=1  ")).toBe("http://example.com/a?b=1");
  });

  test.each(["그냥 메모 텍스트", "localhost", "https://", "ftp://example.com/file"])(
    "URL로 해석할 수 없는 입력(%s)은 거부한다",
    (raw) => {
      expect(normalizeUrl(raw)).toBeNull();
    },
  );
});

describe("내보낼 Markdown", () => {
  test("# 제목, 저자·원본 URL 줄, 빈 줄, 본문 순서로 만든다", () => {
    expect(buildExportMarkdown(page)).toBe(
      "# 작은 도구를 오래 쓰는 법\n\n김민지 · https://minji.blog/notes/small-tools\n\n본문 첫 문단.\n\n## 소제목\n\n- 항목",
    );
  });

  test("저자가 없으면 원본 URL만 담는다", () => {
    expect(buildExportMarkdown({ ...page, author: "" })).toBe(
      "# 작은 도구를 오래 쓰는 법\n\nhttps://minji.blog/notes/small-tools\n\n본문 첫 문단.\n\n## 소제목\n\n- 항목",
    );
  });
});

describe(".md 파일명", () => {
  test("제목으로 만들고 파일명에 쓸 수 없는 문자는 지운다", () => {
    expect(buildFileName({ ...page, title: 'React: "Quick" Start / 빠른 시작?' })).toBe(
      "React Quick Start  빠른 시작.md",
    );
  });

  test("제목이 없으면 도메인을 쓴다", () => {
    expect(buildFileName({ ...page, title: "" })).toBe("minji.blog.md");
  });
});

describe("LLM 전달 텍스트", () => {
  test("프롬프트, 빈 줄, 문서 순서로 붙인다", () => {
    expect(buildLlmPayload("요약해줘", "# 제목\n\n본문")).toBe("요약해줘\n\n# 제목\n\n본문");
  });

  test("프롬프트가 비어 있거나 공백뿐이면 문서만 보낸다", () => {
    expect(buildLlmPayload("   ", "# 제목\n\n본문")).toBe("# 제목\n\n본문");
  });
});

describe("LLM으로 열기 경로", () => {
  test("짧은 글은 ChatGPT 새 채팅 링크에 내용을 미리 채운다", () => {
    expect(planLlmHandoff("chatgpt", "요약해줘\n\n# 제목")).toEqual({
      mode: "link",
      href: "https://chatgpt.com/?q=%EC%9A%94%EC%95%BD%ED%95%B4%EC%A4%98%0A%0A%23%20%EC%A0%9C%EB%AA%A9",
    });
  });

  test("짧은 글은 Claude 새 채팅 링크에 내용을 미리 채운다", () => {
    expect(planLlmHandoff("claude", "hi")).toEqual({
      mode: "link",
      href: "https://claude.ai/new?q=hi",
    });
  });

  test("인코딩된 전체 링크가 8,000자이면 링크로 연다", () => {
    const base = "https://chatgpt.com/?q=";
    const payload = "a".repeat(8000 - base.length);
    expect(planLlmHandoff("chatgpt", payload).mode).toBe("link");
  });

  test("인코딩된 전체 링크가 8,000자를 넘으면 클립보드 경로로 빈 새 채팅을 연다", () => {
    const base = "https://claude.ai/new?q=";
    const payload = "a".repeat(8001 - base.length);
    expect(planLlmHandoff("claude", payload)).toEqual({
      mode: "clipboard",
      href: "https://claude.ai/new",
    });
    expect(planLlmHandoff("chatgpt", "가".repeat(1000))).toEqual({
      mode: "clipboard",
      href: "https://chatgpt.com/",
    });
  });
});

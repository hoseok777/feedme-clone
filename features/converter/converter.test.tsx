import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Toaster } from "sonner";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

import { Converter } from "./converter";
import type { ConvertResult, ExtractedPage, SaveResult } from "./types";

const shortPage: ExtractedPage = {
  url: "https://minji.blog/notes/small-tools",
  title: "작은 도구를 오래 쓰는 법",
  author: "김민지",
  markdown: "새 앱이 나올 때마다 옮겨 다녔다.\n\n## 바꾸지 않는 것을 정한다\n\n- 평범한 파일로 꺼내기",
};
const longPage: ExtractedPage = {
  url: "https://docs.lumen.dev/guide/server-data-fetching",
  title: "서버에서 데이터 가져오기",
  author: "",
  markdown: "서버 컴포넌트에서 데이터를 가져옵니다. ".repeat(200),
};

let writeText: ReturnType<typeof vi.fn>;
let openSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  writeText = vi.fn(async () => {});
  openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
});
afterEach(() => vi.restoreAllMocks());

function setup(
  convert: (url: string) => Promise<ConvertResult>,
  extra: { save?: (page: ExtractedPage) => Promise<SaveResult>; initialUrl?: string } = {},
) {
  const user = userEvent.setup();
  // userEvent.setup() installs its own clipboard; replace it after setup.
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  render(
    <>
      <Converter convert={convert} {...extra} />
      <Toaster />
    </>,
  );
  return { user, input: screen.getByLabelText("페이지 URL") };
}

async function convertTo(page: ExtractedPage) {
  const convert = vi.fn(async () => ({ ok: true, page }) as ConvertResult);
  const ctx = setup(convert);
  await ctx.user.type(ctx.input, page.url);
  await ctx.user.click(screen.getByRole("button", { name: "변환하기" }));
  await screen.findByRole("heading", { name: page.title });
  return { ...ctx, convert };
}

describe("입력", () => {
  test("입력이 비어 있으면 변환할 수 없다", async () => {
    const { user, input } = setup(vi.fn());
    expect(screen.getByRole("button", { name: "변환하기" })).toBeDisabled();
    await user.type(input, "   ");
    expect(screen.getByRole("button", { name: "변환하기" })).toBeDisabled();
  });

  test("http(s)가 없는 주소는 https://를 붙여 변환하고 Enter로도 실행된다", async () => {
    const convert = vi.fn(async () => ({ ok: true, page: shortPage }) as ConvertResult);
    const { user, input } = setup(convert);
    await user.type(input, "minji.blog/notes/small-tools{Enter}");
    await screen.findByRole("heading", { name: shortPage.title });
    expect(convert).toHaveBeenCalledWith("https://minji.blog/notes/small-tools");
  });

  test("URL로 해석할 수 없는 입력은 변환 전에 오류를 보여 준다", async () => {
    const convert = vi.fn();
    const { user, input } = setup(convert);
    await user.type(input, "그냥 메모 텍스트");
    await user.click(screen.getByRole("button", { name: "변환하기" }));
    expect(screen.getByText(/URL 형식이 아니에요/)).toBeInTheDocument();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(convert).not.toHaveBeenCalled();
  });

  test("지우기를 누르면 입력, 결과, 프롬프트가 처음 상태로 돌아간다", async () => {
    const { user, input } = await convertTo(shortPage);
    await user.click(screen.getByRole("button", { name: /프롬프트 추가하기/ }));
    await user.type(screen.getByRole("textbox", { name: /프롬프트/ }), "요약");

    await user.click(screen.getByRole("button", { name: "지우기" }));

    expect(input).toHaveValue("");
    expect(screen.queryByRole("heading", { name: shortPage.title })).not.toBeInTheDocument();
    expect(screen.getByText("아직 변환한 페이지가 없어요")).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: /프롬프트/ })).not.toBeInTheDocument();
    await user.type(input, shortPage.url);
    await user.click(screen.getByRole("button", { name: "변환하기" }));
    await screen.findByRole("heading", { name: shortPage.title });
    await user.click(screen.getByRole("button", { name: /프롬프트 추가하기/ }));
    expect(screen.getByRole("textbox", { name: /프롬프트/ })).toHaveValue("");
  });
});

describe("변환", () => {
  test("변환하는 동안 진행 중으로 보이고 중복 실행되지 않는다", async () => {
    let resolve!: (r: ConvertResult) => void;
    const convert = vi.fn(() => new Promise<ConvertResult>((r) => (resolve = r)));
    const { user, input } = setup(convert);
    await user.type(input, shortPage.url);
    await user.click(screen.getByRole("button", { name: "변환하기" }));

    const busy = screen.getByRole("button", { name: /변환 중/ });
    expect(busy).toBeDisabled();
    await user.type(input, "{Enter}");
    expect(convert).toHaveBeenCalledTimes(1);

    await act(async () => resolve({ ok: true, page: shortPage }));
    expect(await screen.findByRole("heading", { name: shortPage.title })).toBeInTheDocument();
  });

  // Reproduced at runtime: clearing mid-conversion let the late result reappear.
  test("변환 중에 지우기를 누르면 늦게 도착한 결과를 보여 주지 않는다", async () => {
    let resolve!: (r: ConvertResult) => void;
    const convert = vi.fn(() => new Promise<ConvertResult>((r) => (resolve = r)));
    const { user, input } = setup(convert);
    await user.type(input, shortPage.url);
    await user.click(screen.getByRole("button", { name: "변환하기" }));

    await user.click(screen.getByRole("button", { name: "지우기" }));
    await act(async () => resolve({ ok: true, page: shortPage }));

    expect(screen.queryByRole("heading", { name: shortPage.title })).not.toBeInTheDocument();
    expect(screen.getByText("아직 변환한 페이지가 없어요")).toBeInTheDocument();
    expect(input).toHaveValue("");
  });

  test("가져오기에 실패하면 이유를 보여 주고 입력값을 남긴다", async () => {
    const convert = vi.fn(async () => ({ ok: false, error: "fetch", status: 403 }) as ConvertResult);
    const { user, input } = setup(convert);
    await user.type(input, "https://news.example.com/topic?id=1");
    await user.click(screen.getByRole("button", { name: "변환하기" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("페이지를 가져오지 못했어요");
    expect(alert).toHaveTextContent("403");
    expect(input).toHaveValue("https://news.example.com/topic?id=1");
    expect(screen.getByRole("button", { name: "변환하기" })).toBeEnabled();
  });

  // Review finding, reproduced: a rejected server action call left "변환 중…" forever.
  test("서버 호출 자체가 실패해도 가져오기 실패를 보여 주고 다시 시도할 수 있다", async () => {
    const convert = vi.fn(async (): Promise<ConvertResult> => {
      throw new TypeError("Failed to fetch");
    });
    const { user, input } = setup(convert);
    await user.type(input, shortPage.url);
    await user.click(screen.getByRole("button", { name: "변환하기" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("페이지를 가져오지 못했어요");
    expect(screen.getByRole("button", { name: "변환하기" })).toBeEnabled();
  });

  test("본문이 비어 있으면 본문 없음 안내를 보여 준다", async () => {
    const convert = vi.fn(async () => ({ ok: false, error: "empty" }) as ConvertResult);
    const { user, input } = setup(convert);
    await user.type(input, "https://spa.example.com/");
    await user.click(screen.getByRole("button", { name: "변환하기" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("본문을 찾지 못했어요");
  });

  test("다른 URL을 변환하면 이전 결과가 새 결과로 바뀐다", async () => {
    const convert = vi
      .fn<(url: string) => Promise<ConvertResult>>()
      .mockResolvedValueOnce({ ok: true, page: shortPage })
      .mockResolvedValueOnce({ ok: true, page: longPage });
    const { user, input } = setup(convert);
    await user.type(input, shortPage.url);
    await user.click(screen.getByRole("button", { name: "변환하기" }));
    await screen.findByRole("heading", { name: shortPage.title });

    await user.clear(input);
    await user.type(input, longPage.url);
    await user.click(screen.getByRole("button", { name: "변환하기" }));

    expect(await screen.findByRole("heading", { name: longPage.title })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: shortPage.title })).not.toBeInTheDocument();
  });
});

describe("결과 확인", () => {
  test("제목, 저자, 원본 링크와 렌더링된 Markdown을 보여 준다", async () => {
    await convertTo(shortPage);
    const result = screen.getByRole("article");
    expect(within(result).getByText("김민지")).toBeInTheDocument();
    expect(within(result).getByRole("link", { name: /minji\.blog\/notes\/small-tools/ })).toHaveAttribute(
      "href",
      shortPage.url,
    );
    expect(within(result).getByRole("heading", { level: 2, name: "바꾸지 않는 것을 정한다" })).toBeInTheDocument();
    expect(within(result).getByRole("listitem")).toHaveTextContent("평범한 파일로 꺼내기");
  });

  test("저자가 없으면 저자 영역을 표시하지 않는다", async () => {
    await convertTo(longPage);
    const result = screen.getByRole("article");
    expect(within(result).queryByText(/unknown/i)).not.toBeInTheDocument();
    expect(within(result).getByTestId("result-meta").textContent).toBe("docs.lumen.dev/guide/server-data-fetching");
  });
});

describe("내보내기", () => {
  test("결과가 없으면 내보내기 action이 보이지 않는다", () => {
    setup(vi.fn());
    expect(screen.queryByRole("button", { name: "복사하기" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /ChatGPT로 열기/ })).not.toBeInTheDocument();
  });

  test("복사하기는 프롬프트 없이 내보낼 Markdown을 복사하고 완료를 알린다", async () => {
    const { user } = await convertTo(shortPage);
    await user.click(screen.getByRole("button", { name: /프롬프트 추가하기/ }));
    await user.click(screen.getByRole("button", { name: "요약해줘" }));
    await user.click(screen.getByRole("button", { name: "복사하기" }));

    expect(writeText).toHaveBeenCalledWith(
      "# 작은 도구를 오래 쓰는 법\n\n김민지 · https://minji.blog/notes/small-tools\n\n" + shortPage.markdown,
    );
    expect(await screen.findByRole("button", { name: "복사했어요" })).toBeInTheDocument();
  });

  test(".md 다운로드는 제목으로 된 파일을 저장한다", async () => {
    const createObjectURL = vi.fn<(blob: Blob) => string>(() => "blob:md");
    Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() });
    const clicks: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      clicks.push(this.download);
    });
    const { user } = await convertTo(shortPage);

    await user.click(screen.getByRole("button", { name: ".md 다운로드" }));

    expect(clicks).toEqual(["작은 도구를 오래 쓰는 법.md"]);
    const blob = createObjectURL.mock.calls[0]![0];
    expect(await blob.text()).not.toContain("요약해줘");
    expect(await blob.text()).toMatch(/^# 작은 도구를 오래 쓰는 법\n/);
  });

  test("짧은 글은 프롬프트와 본문을 채운 ChatGPT 새 채팅을 새 탭에서 연다", async () => {
    const { user } = await convertTo(shortPage);
    await user.click(screen.getByRole("button", { name: /프롬프트 추가하기/ }));
    await user.click(screen.getByRole("button", { name: "한국어로 번역해줘" }));
    await user.click(screen.getByRole("button", { name: /ChatGPT로 열기/ }));

    const href = openSpy.mock.calls[0]?.[0] as string;
    expect(href.startsWith("https://chatgpt.com/?q=")).toBe(true);
    expect(decodeURIComponent(href.slice("https://chatgpt.com/?q=".length))).toBe(
      "한국어로 번역해줘\n\n# 작은 도구를 오래 쓰는 법\n\n김민지 · https://minji.blog/notes/small-tools\n\n" +
        shortPage.markdown,
    );
    expect(openSpy.mock.calls[0]?.[1]).toBe("_blank");
    expect(writeText).not.toHaveBeenCalled();
  });

  test("긴 글은 전체를 클립보드에 복사하고 빈 Claude 새 채팅을 연 뒤 붙여넣기를 안내한다", async () => {
    const { user } = await convertTo(longPage);
    expect(screen.getByText(/클립보드에 복사한 뒤 새 채팅을 열어요/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Claude로 열기/ }));

    expect(writeText).toHaveBeenCalledWith(
      "# 서버에서 데이터 가져오기\n\nhttps://docs.lumen.dev/guide/server-data-fetching\n\n" + longPage.markdown,
    );
    expect(openSpy).toHaveBeenCalledWith("https://claude.ai/new", "_blank");
    expect(await screen.findByText("복사했어요. 새 채팅에 붙여넣으세요")).toBeInTheDocument();
  });

  // Reproduced in the browser pane: a denied clipboard left the buttons silent
  // with an unhandled NotAllowedError.
  test("클립보드 쓰기가 거부되면 복사하지 못했다고 알린다", async () => {
    const { user } = await convertTo(longPage);
    writeText.mockRejectedValue(new DOMException("Write permission denied.", "NotAllowedError"));

    await user.click(screen.getByRole("button", { name: "복사하기" }));
    expect(await screen.findByText("클립보드에 복사하지 못했어요")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /ChatGPT로 열기/ }));
    expect(openSpy).not.toHaveBeenCalled();
    // Sonner keeps toasts in a module-level store, so count error toasts instead
    // of asserting a success toast is absent.
    await waitFor(() => expect(screen.getAllByText("클립보드에 복사하지 못했어요")).toHaveLength(2));
  });
});

describe("프롬프트", () => {
  test("처음에는 접혀 있고, 펼치면 입력란과 프리셋 3개가 보인다", async () => {
    const { user } = await convertTo(shortPage);
    expect(screen.queryByRole("textbox", { name: /프롬프트/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /프롬프트 추가하기/ }));

    expect(screen.getByRole("textbox", { name: /프롬프트/ })).toHaveAttribute("placeholder", "ex) 이 글을 요약해줘");
    for (const name of ["요약해줘", "한국어로 번역해줘", "쉽게 설명해줘"]) {
      expect(screen.getByRole("button", { name })).toBeInTheDocument();
    }
  });

  test("프리셋을 누르면 입력란이 그 문구로 바뀌고 이어서 고칠 수 있다", async () => {
    const { user } = await convertTo(shortPage);
    await user.click(screen.getByRole("button", { name: /프롬프트 추가하기/ }));
    const box = screen.getByRole("textbox", { name: /프롬프트/ });
    await user.type(box, "직접 쓴 문장");
    await user.click(screen.getByRole("button", { name: "쉽게 설명해줘" }));
    expect(box).toHaveValue("쉽게 설명해줘");
    await user.type(box, ", 예시 포함");
    expect(box).toHaveValue("쉽게 설명해줘, 예시 포함");
  });

  test("접으면 입력한 내용은 남지만 LLM으로 열 때 붙이지 않는다", async () => {
    const { user } = await convertTo(shortPage);
    const trigger = screen.getByRole("button", { name: /프롬프트 추가하기/ });
    await user.click(trigger);
    await user.click(screen.getByRole("button", { name: "요약해줘" }));
    await user.click(trigger);
    await user.click(screen.getByRole("button", { name: /Claude로 열기/ }));

    const href = openSpy.mock.calls[0]?.[0] as string;
    expect(decodeURIComponent(href.slice("https://claude.ai/new?q=".length)).startsWith("# 작은 도구")).toBe(true);

    await user.click(trigger);
    await waitFor(() => expect(screen.getByRole("textbox", { name: /프롬프트/ })).toHaveValue("요약해줘"));
  });
});

describe("저장", () => {
  async function convertAndGetSave(save: (page: ExtractedPage) => Promise<SaveResult>) {
    const convert = vi.fn(async () => ({ ok: true, page: shortPage }) as ConvertResult);
    const ctx = setup(convert, { save });
    await ctx.user.type(ctx.input, shortPage.url);
    await ctx.user.click(screen.getByRole("button", { name: "변환하기" }));
    await screen.findByRole("heading", { name: shortPage.title });
    return ctx;
  }

  beforeEach(() => push.mockClear());

  test("변환만 해서는 저장하지 않고, 저장을 누르면 저장되어 저장됨으로 바뀐다", async () => {
    const save = vi.fn(async () => ({ ok: true }) as SaveResult);
    const { user } = await convertAndGetSave(save);
    expect(save).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "저장" }));
    expect(save).toHaveBeenCalledWith(shortPage);
    expect(await screen.findByRole("button", { name: "저장됨" })).toBeInTheDocument();
  });

  test("저장하는 동안 버튼이 비활성화되어 중복 요청이 나가지 않는다", async () => {
    let finish!: (r: SaveResult) => void;
    const save = vi.fn(() => new Promise<SaveResult>((resolve) => (finish = resolve)));
    const { user } = await convertAndGetSave(save);
    await user.click(screen.getByRole("button", { name: "저장" }));
    const busy = screen.getByRole("button", { name: "저장 중…" });
    expect(busy).toBeDisabled();
    await user.click(busy);
    expect(save).toHaveBeenCalledTimes(1);
    await act(async () => finish({ ok: true }));
    expect(await screen.findByRole("button", { name: "저장됨" })).toBeInTheDocument();
  });

  test("로그아웃 상태면 같은 글로 돌아오는 로그인 주소로 보낸다", async () => {
    const save = vi.fn(async () => ({ ok: false, error: "auth" }) as SaveResult);
    const { user } = await convertAndGetSave(save);
    await user.click(screen.getByRole("button", { name: "저장" }));
    const next = `/?url=${encodeURIComponent(shortPage.url)}`;
    expect(push).toHaveBeenCalledWith(`/auth/login?next=${encodeURIComponent(next)}`);
    expect(screen.queryByRole("button", { name: "저장됨" })).not.toBeInTheDocument();
  });

  test("저장이 실패하면 실패를 알리고 다시 시도할 수 있다", async () => {
    const save = vi
      .fn<(page: ExtractedPage) => Promise<SaveResult>>()
      .mockResolvedValueOnce({ ok: false, error: "failed" })
      .mockResolvedValueOnce({ ok: true });
    const { user } = await convertAndGetSave(save);
    await user.click(screen.getByRole("button", { name: "저장" }));
    expect(await screen.findByText("저장하지 못했어요")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "저장" }));
    expect(await screen.findByRole("button", { name: "저장됨" })).toBeInTheDocument();
    expect(save).toHaveBeenCalledTimes(2);
  });

  test("initialUrl로 열리면 자동으로 변환한다", async () => {
    const convert = vi.fn(async () => ({ ok: true, page: shortPage }) as ConvertResult);
    setup(convert, { initialUrl: shortPage.url });
    await screen.findByRole("heading", { name: shortPage.title });
    expect(convert).toHaveBeenCalledTimes(1);
    expect(convert).toHaveBeenCalledWith(shortPage.url);
  });
});

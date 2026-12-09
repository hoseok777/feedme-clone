import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { SavedList } from "./saved-list";

test("저장한 글이 없으면 빈 상태와 변환 화면 링크를 보여 준다", () => {
  render(<SavedList articles={[]} />);
  expect(screen.getByText("아직 저장한 글이 없어요")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "변환하러 가기" })).toHaveAttribute("href", "/");
});

test("항목마다 제목, 사이트 주소, 저장한 날짜를 보여 주고 주어진 순서를 지킨다", () => {
  render(
    <SavedList
      articles={[
        { id: "b", url: "https://docs.lumen.dev/guide", title: "서버에서 데이터 가져오기", savedAt: "2026-12-09T03:00:00Z" },
        { id: "a", url: "https://minji.blog/notes/small-tools", title: "", savedAt: "2026-12-08T03:00:00Z" },
      ]}
    />,
  );
  const links = screen.getAllByRole("link");
  expect(links.map((l) => l.getAttribute("href"))).toEqual(["/saved/b", "/saved/a"]);
  expect(links[0]).toHaveTextContent("서버에서 데이터 가져오기");
  expect(links[0]).toHaveTextContent("docs.lumen.dev");
  expect(links[0]).toHaveTextContent("2026");
  // A missing title falls back to the host.
  expect(links[1]).toHaveTextContent("minji.blog");
});

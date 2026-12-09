import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import Home from "@/app/page";

test("홈 화면은 변환기를 보여준다", () => {
  render(<Home />);

  expect(screen.getByRole("heading", { level: 1, name: "웹 페이지를 Markdown으로" })).toBeInTheDocument();
  expect(screen.getByLabelText("페이지 URL")).toBeInTheDocument();
});

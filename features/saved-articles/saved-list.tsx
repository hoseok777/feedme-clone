import { BookmarkIcon } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

import type { SavedArticleSummary } from "./types";

const dateFormat = new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeZone: "Asia/Seoul" });

export function SavedList({ articles }: { articles: SavedArticleSummary[] }) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">저장한 글</h1>
      {articles.length === 0 ? (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <BookmarkIcon />
            </EmptyMedia>
            <EmptyTitle>아직 저장한 글이 없어요</EmptyTitle>
            <EmptyDescription>변환한 글 아래의 &quot;저장&quot; 버튼을 누르면 여기에 모여요.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Link href="/" className={buttonVariants()}>
              변환하러 가기
            </Link>
          </EmptyContent>
        </Empty>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {articles.map((article) => {
            const { host } = new URL(article.url);
            return (
              <li key={article.id}>
                <Link
                  href={`/saved/${article.id}`}
                  className="flex flex-col gap-1 rounded-xl border bg-card p-4 text-card-foreground transition-colors hover:bg-muted"
                >
                  <span className="leading-snug font-semibold break-words">{article.title || host}</span>
                  <span className="flex min-w-0 flex-wrap gap-x-3 gap-y-0.5 text-sm text-muted-foreground">
                    <span className="truncate">{host}</span>
                    <time dateTime={article.savedAt}>{dateFormat.format(new Date(article.savedAt))}</time>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

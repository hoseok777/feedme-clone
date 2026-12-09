"use client";

import {
  BookmarkCheckIcon,
  BookmarkIcon,
  CheckIcon,
  ChevronDownIcon,
  CircleAlertIcon,
  CopyIcon,
  DownloadIcon,
  ExternalLinkIcon,
  FileTextIcon,
  Loader2Icon,
  PlusIcon,
  XIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

import {
  buildExportMarkdown,
  buildFileName,
  buildLlmPayload,
  normalizeUrl,
  planLlmHandoff,
  type LlmTarget,
} from "./markdown-export";
import type { ConvertResult, ExtractedPage, SaveResult } from "./types";

const PRESETS = ["요약해줘", "한국어로 번역해줘", "쉽게 설명해줘"];
const EXAMPLES = ["https://stephango.com/saw", "https://react.dev/learn"];
const LLM_NAMES: Record<LlmTarget, string> = { chatgpt: "ChatGPT", claude: "Claude" };

type View =
  | { kind: "empty" }
  | { kind: "loading" }
  | { kind: "invalid" }
  | { kind: "error"; result: Extract<ConvertResult, { ok: false }> }
  | { kind: "result"; page: ExtractedPage };

export function Converter({
  convert,
  save,
  initialUrl,
}: {
  convert: (url: string) => Promise<ConvertResult>;
  /** Saves the converted page for the signed-in user; answers "auth" when nobody is signed in. */
  save?: (page: ExtractedPage) => Promise<SaveResult>;
  /** Converted once on mount, e.g. when returning from the login screen. */
  initialUrl?: string;
}) {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [view, setView] = useState<View>({ kind: "empty" });
  const [promptOpen, setPromptOpen] = useState(false);
  const [prompt, setPrompt] = useState("");
  // Bumped by every new request and by clear, so a late result is dropped.
  const requestId = useRef(0);
  const started = useRef(false);
  const pending = view.kind === "loading";
  const [saving, setSaving] = useState(false);
  const [savedUrl, setSavedUrl] = useState<string | null>(null);

  async function run(raw: string) {
    if (pending || !raw.trim()) return;
    const href = normalizeUrl(raw);
    if (!href) {
      setView({ kind: "invalid" });
      return;
    }
    const id = ++requestId.current;
    setUrl(href);
    setSavedUrl(null);
    setView({ kind: "loading" });
    const result: ConvertResult = await convert(href).catch(() => ({ ok: false, error: "fetch" }));
    if (id !== requestId.current) return;
    setView(result.ok ? { kind: "result", page: result.page } : { kind: "error", result });
  }

  useEffect(() => {
    if (started.current || !initialUrl) return;
    started.current = true;
    setUrl(initialUrl);
    run(initialUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once for the URL the page was opened with
  }, []);

  async function savePage(page: ExtractedPage) {
    if (!save || saving) return;
    setSaving(true);
    const result: SaveResult = await save(page).catch(() => ({ ok: false, error: "failed" }));
    setSaving(false);
    if (result.ok) {
      setSavedUrl(page.url);
    } else if (result.error === "auth") {
      const back = `/?url=${encodeURIComponent(page.url)}`;
      router.push(`/auth/login?next=${encodeURIComponent(back)}`);
    } else {
      toast.error("저장하지 못했어요", { description: "잠시 후 다시 시도해 주세요." });
    }
  }

  function clearAll() {
    requestId.current++;
    setSavedUrl(null);
    setUrl("");
    setView({ kind: "empty" });
    setPrompt("");
    setPromptOpen(false);
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">웹 페이지를 Markdown으로</h1>
        <p className="mt-1.5 text-muted-foreground">
          URL을 붙여넣으면 본문만 깔끔하게 뽑아 ChatGPT·Claude로 바로 넘겨요.
        </p>
      </div>

      <form
        className="flex flex-col gap-1.5"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          run(url);
        }}
      >
        <label htmlFor="url" className="text-sm font-medium">
          페이지 URL
        </label>
        <div className="flex flex-wrap gap-2 sm:flex-nowrap">
          <div className="relative min-w-0 flex-1">
            <Input
              id="url"
              type="text"
              inputMode="url"
              autoComplete="off"
              placeholder="https://example.com/article"
              value={url}
              readOnly={pending}
              aria-invalid={view.kind === "invalid" || undefined}
              aria-describedby={view.kind === "invalid" ? "url-error" : undefined}
              onChange={(e) => {
                setUrl(e.target.value);
                if (view.kind === "invalid") setView({ kind: "empty" });
              }}
              className="pr-9"
            />
            {url && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="지우기"
                title="지우기"
                className="absolute top-0.5 right-0.5"
                onClick={clearAll}
              >
                <XIcon />
              </Button>
            )}
          </div>
          <Button type="submit" className="w-full sm:w-auto" disabled={pending || !url.trim()}>
            {pending ? (
              <>
                <Loader2Icon className="animate-spin" />
                변환 중…
              </>
            ) : (
              "변환하기"
            )}
          </Button>
        </div>
        {view.kind === "invalid" && (
          <p id="url-error" className="text-sm text-destructive">
            URL 형식이 아니에요. 예: https://example.com/article
          </p>
        )}
      </form>

      {(view.kind === "empty" || view.kind === "invalid") && (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FileTextIcon />
            </EmptyMedia>
            <EmptyTitle>아직 변환한 페이지가 없어요</EmptyTitle>
            <EmptyDescription>
              블로그 글, 문서, 뉴스 기사 주소를 붙여넣어 보세요. 광고와 메뉴는 빼고 본문만 남겨요.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent className="flex-row flex-wrap justify-center gap-1.5">
            {EXAMPLES.map((example) => (
              <Button
                key={example}
                type="button"
                variant="secondary"
                size="xs"
                className="rounded-full font-mono"
                onClick={() => {
                  setUrl(example);
                  run(example);
                }}
              >
                {example.replace(/^https:\/\//, "")}
              </Button>
            ))}
          </EmptyContent>
        </Empty>
      )}

      {view.kind === "loading" && <ResultSkeleton />}

      {view.kind === "error" && <ConvertErrorAlert result={view.result} />}

      {view.kind === "result" && (
        <div className="flex flex-col gap-4">
          <ExportPanel
            page={view.page}
            prompt={prompt}
            promptOpen={promptOpen}
            onPromptChange={setPrompt}
            onPromptOpenChange={setPromptOpen}
            extraActions={
              save && (
                <Button
                  variant={savedUrl === view.page.url ? "secondary" : "default"}
                  className="flex-1 sm:flex-none"
                  disabled={saving}
                  onClick={() => savePage(view.page)}
                >
                  {saving ? (
                    <Loader2Icon className="animate-spin" />
                  ) : savedUrl === view.page.url ? (
                    <BookmarkCheckIcon />
                  ) : (
                    <BookmarkIcon />
                  )}
                  {saving ? "저장 중…" : savedUrl === view.page.url ? "저장됨" : "저장"}
                </Button>
              )
            }
          />
          <ResultView page={view.page} />
        </div>
      )}
    </div>
  );
}

/** A converted article with its export actions, for screens that already hold the article. */
export function ArticleView({ page }: { page: ExtractedPage }) {
  const [prompt, setPrompt] = useState("");
  const [promptOpen, setPromptOpen] = useState(false);
  return (
    <div className="flex flex-col gap-4">
      <ExportPanel
        page={page}
        prompt={prompt}
        promptOpen={promptOpen}
        onPromptChange={setPrompt}
        onPromptOpenChange={setPromptOpen}
      />
      <ResultView page={page} />
    </div>
  );
}

function ResultSkeleton() {
  return (
    <div className="flex flex-col gap-2.5 rounded-xl border p-5" aria-label="변환 중" role="status">
      <Skeleton className="h-6 w-3/5" />
      <Skeleton className="h-4 w-1/3" />
      <div className="my-1.5 h-px bg-border" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-11/12" />
      <Skeleton className="h-4 w-4/5" />
    </div>
  );
}

function ConvertErrorAlert({ result }: { result: Extract<ConvertResult, { ok: false }> }) {
  if (result.error === "empty") {
    return (
      <Alert>
        <CircleAlertIcon />
        <AlertTitle>본문을 찾지 못했어요</AlertTitle>
        <AlertDescription>
          페이지는 열렸지만 추출할 글이 없어요. 내용을 JavaScript로 그리는 페이지이거나 목록·홈 화면일 수 있어요.
          글 하나의 주소로 다시 시도해 주세요.
        </AlertDescription>
      </Alert>
    );
  }
  const reason = result.status
    ? `사이트가 요청을 거부했어요(HTTP ${result.status}). 로그인이 필요하거나 자동 접근을 막는 사이트일 수 있어요.`
    : "사이트에 연결하지 못했어요. 주소가 맞는지, 사이트가 열리는지 확인해 주세요.";
  return (
    <Alert variant="destructive">
      <CircleAlertIcon />
      <AlertTitle>페이지를 가져오지 못했어요</AlertTitle>
      <AlertDescription>{reason} 주소를 확인하고 다시 시도해 주세요.</AlertDescription>
    </Alert>
  );
}

function ExportPanel({
  page,
  prompt,
  promptOpen,
  onPromptChange,
  onPromptOpenChange,
  extraActions,
}: {
  page: ExtractedPage;
  prompt: string;
  promptOpen: boolean;
  onPromptChange: (value: string) => void;
  onPromptOpenChange: (open: boolean) => void;
  extraActions?: ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  const document = buildExportMarkdown(page);
  // A collapsed prompt is never sent, even if text remains in it.
  const payload = buildLlmPayload(promptOpen ? prompt : "", document);
  const fitsLink = planLlmHandoff("chatgpt", payload).mode === "link";

  async function writeClipboard(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      toast.error("클립보드에 복사하지 못했어요", {
        description: "브라우저가 클립보드 접근을 막았어요. 권한을 확인하고 다시 시도해 주세요.",
      });
      return false;
    }
  }

  async function copy() {
    if (!(await writeClipboard(document))) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  function download() {
    const href = URL.createObjectURL(new Blob([document], { type: "text/markdown;charset=utf-8" }));
    const a = Object.assign(window.document.createElement("a"), { href, download: buildFileName(page) });
    a.click();
    URL.revokeObjectURL(href);
  }

  async function openLlm(target: LlmTarget) {
    const plan = planLlmHandoff(target, payload);
    if (plan.mode === "clipboard") {
      if (!(await writeClipboard(payload))) return;
      window.open(plan.href, "_blank");
      toast("복사했어요. 새 채팅에 붙여넣으세요", {
        description: `글이 길어서 ${LLM_NAMES[target]} 링크에 담지 않았어요.`,
        duration: 6000,
      });
      return;
    }
    window.open(plan.href, "_blank");
  }

  return (
    <div className="flex flex-col gap-3.5 rounded-xl border bg-card p-4 text-card-foreground">
      <div className="flex flex-wrap gap-2">
        {extraActions}
        <Button variant="outline" className="flex-1 sm:flex-none" onClick={copy}>
          {copied ? <CheckIcon /> : <CopyIcon />}
          {copied ? "복사했어요" : "복사하기"}
        </Button>
        <Button variant="outline" className="flex-1 sm:flex-none" onClick={download}>
          <DownloadIcon />
          .md 다운로드
        </Button>
      </div>
      <div className="h-px bg-border" />
      <Collapsible open={promptOpen} onOpenChange={onPromptOpenChange} className="flex flex-col items-start gap-2.5">
        <CollapsibleTrigger
          className={cn(buttonVariants({ variant: "secondary", size: "sm" }), "group rounded-full")}
        >
          <PlusIcon />
          프롬프트 추가하기
          <ChevronDownIcon className="transition-transform group-data-[panel-open]:rotate-180" />
        </CollapsibleTrigger>
        <CollapsibleContent className="flex w-full flex-col gap-2.5">
          <Textarea
            aria-label="LLM으로 보낼 때 앞에 붙일 프롬프트"
            placeholder="ex) 이 글을 요약해줘"
            rows={3}
            value={prompt}
            onChange={(e) => onPromptChange(e.target.value)}
          />
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((preset) => (
              <Button
                key={preset}
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full font-normal"
                onClick={() => onPromptChange(preset)}
              >
                {preset}
              </Button>
            ))}
          </div>
        </CollapsibleContent>
      </Collapsible>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Button onClick={() => openLlm("chatgpt")}>
          <ExternalLinkIcon />
          ChatGPT로 열기
        </Button>
        <Button onClick={() => openLlm("claude")}>
          <ExternalLinkIcon />
          Claude로 열기
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        {fitsLink
          ? "새 탭에서 새 채팅을 열고 내용을 미리 채워 둬요."
          : "글이 길어서 내용을 클립보드에 복사한 뒤 새 채팅을 열어요. 열린 창에 붙여넣기만 하면 돼요."}
      </p>
    </div>
  );
}

function ResultView({ page }: { page: ExtractedPage }) {
  const { host, pathname } = new URL(page.url);
  return (
    <article className="overflow-hidden rounded-xl border bg-card text-card-foreground">
      <header className="flex flex-col gap-1.5 border-b px-4 pt-4 pb-3.5 sm:px-5">
        <h2 className="text-xl leading-snug font-semibold">{page.title || host}</h2>
        <div
          data-testid="result-meta"
          className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground"
        >
          {page.author && (
            <>
              <span>{page.author}</span>
              <span aria-hidden className="size-0.5 rounded-full bg-current" />
            </>
          )}
          <a
            href={page.url}
            target="_blank"
            rel="noreferrer"
            title={page.url}
            className="inline-flex max-w-full min-w-0 items-center gap-1 underline underline-offset-3 hover:text-foreground"
          >
            <ExternalLinkIcon aria-hidden className="size-3.5 shrink-0" />
            <span className="truncate">{host + pathname.replace(/\/$/, "")}</span>
          </a>
        </div>
      </header>
      <div className="prose prose-sm max-w-none px-4 pt-4 pb-6 break-words sm:px-5 dark:prose-invert prose-pre:bg-muted prose-pre:text-foreground prose-code:before:content-none prose-code:after:content-none">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            // eslint-disable-next-line @typescript-eslint/no-unused-vars -- drop the hast node prop
            a: ({ node, ...props }) => <a {...props} target="_blank" rel="noreferrer" />,
          }}
        >
          {page.markdown}
        </ReactMarkdown>
      </div>
    </article>
  );
}

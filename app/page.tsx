import { Converter, convertUrl } from "@/features/converter";
import { ThemeToggle } from "@/features/theme";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[15px] font-semibold">
          <span className="grid size-6 place-items-center rounded-md bg-primary font-mono text-[11px] text-primary-foreground">
            md
          </span>
          feedme
        </div>
        <ThemeToggle />
      </header>
      <Converter convert={convertUrl} />
    </main>
  );
}

import { Converter, convertUrl } from "@/features/converter";
import { saveArticle } from "@/features/saved-articles";

export default async function Home({ searchParams }: PageProps<"/">) {
  const { url } = await searchParams;
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <Converter convert={convertUrl} save={saveArticle} initialUrl={typeof url === "string" ? url : undefined} />
    </main>
  );
}

import { listSavedArticles, SavedList } from "@/features/saved-articles";

export default async function SavedPage() {
  const articles = await listSavedArticles();
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <SavedList articles={articles} />
    </main>
  );
}

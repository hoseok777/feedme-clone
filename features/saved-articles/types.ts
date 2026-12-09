export type SavedArticle = {
  id: string;
  url: string;
  title: string;
  author: string;
  markdown: string;
  savedAt: string;
};

export type SavedArticleSummary = Pick<SavedArticle, "id" | "url" | "title" | "savedAt">;

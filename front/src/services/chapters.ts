// src/services/chapters.ts
export type ChapterData = {
  id: number;          // 1-based
  title: string;
  paragraphs: string[];
};

export type ChapterMeta = {
  id: number
  title: string
}

const API = '/api'  // 交给 Vite 代理

export async function getChapterCount(bookId: string|number) {
  const r = await fetch(`${API}/books/${bookId}/chapters/count`)
  const { count } = await r.json()
  return count
}

export async function listChaptersMeta(bookId: string|number) {
  const r = await fetch(`${API}/books/${bookId}/chapters/meta`)
  return await r.json() as Promise<ChapterMeta[]>
}

export async function getChapter(bookId: string|number, chapterIndex: number) {
  const r = await fetch(`${API}/books/${bookId}/chapters/${chapterIndex}`)
  return await r.json()
}

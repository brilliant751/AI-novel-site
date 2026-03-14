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

async function parseJsonOrThrow<T>(response: Response): Promise<T> {
  const payload = await response.json().catch(() => null) as { error?: string } | null
  if (!response.ok) {
    throw new Error(payload?.error || `request failed: ${response.status}`)
  }
  return payload as T
}

export async function getChapterCount(bookId: string|number) {
  const r = await fetch(`${API}/books/${bookId}/chapters/count`)
  const { count } = await parseJsonOrThrow<{ count: number }>(r)
  return count
}

export async function listChaptersMeta(bookId: string|number) {
  const r = await fetch(`${API}/books/${bookId}/chapters/meta`)
  return await parseJsonOrThrow<ChapterMeta[]>(r)
}

export async function getChapter(bookId: string|number, chapterIndex: number) {
  const r = await fetch(`${API}/books/${bookId}/chapters/${chapterIndex}`)
  return await parseJsonOrThrow<ChapterData>(r)
}

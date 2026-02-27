const API = '/api'; // 由 Vite 代理到 http://localhost:8000

export type BookStatus = 'SERIALIZING' | 'FINISHED';
export type BookListItem = {
  id: number;
  title: string;
  author: string;
  coverUrl?: string | null;
  intro?: string | null;
  category?: string | null;
  status: BookStatus;
  wordCount: number;
  hotScore: number;
  updatedAt: string;
};

export async function listBooks(params: {
  keyword?: string;
  category?: string;
  status?: BookStatus;
  page?: number;
  pageSize?: number;
  sort?: 'new' | 'hot' | 'words';
}) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') q.set(k, String(v));
  });
  const r = await fetch(`${API}/books?${q.toString()}`);
  if (!r.ok) throw new Error('fetch books failed');
  return r.json() as Promise<{ total: number; page: number; pageSize: number; list: BookListItem[] }>;
}

export async function getBook(id: number) {
  const r = await fetch(`${API}/books/${id}`);
  if (!r.ok) throw new Error('fetch book failed');
  return r.json() as Promise<BookListItem>;
}

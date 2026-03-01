import { authHeaders } from './auth'

const API = '/api'

export type BookStatus = 'SERIALIZING' | 'FINISHED'
export type ReviewStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

export type BookListItem = {
  id: number
  title: string
  author: string
  coverUrl?: string | null
  intro?: string | null
  category?: string | null
  categoryId?: number | null
  status: BookStatus
  wordCount: number
  hotScore: number
  reviewStatus: ReviewStatus
  publishedAt?: string | null
  viewCount?: number
  favoriteCount?: number
  score?: number
  ownerId?: number | null
  updatedAt: string
}

type BookListResponse = {
  total: number
  page: number
  pageSize: number
  list: BookListItem[]
}

function createQuery(params: Record<string, string | number | undefined>) {
  const query = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') query.set(key, String(value))
  })
  return query.toString()
}

export async function listBooks(params: {
  keyword?: string
  author?: string
  categoryId?: number
  category?: string
  page?: number
  pageSize?: number
  sort?: 'new' | 'hot' | 'words'
}) {
  const q = createQuery({
    keyword: params.keyword,
    author: params.author,
    categoryId: params.categoryId,
    category: params.category,
    page: params.page,
    pageSize: params.pageSize,
    sort: params.sort
  })
  const r = await fetch(`${API}/books?${q}`)
  if (!r.ok) throw new Error('fetch books failed')
  return r.json() as Promise<BookListResponse>
}

export async function latestBooks(limit = 12) {
  const r = await fetch(`${API}/books/latest?limit=${limit}`)
  if (!r.ok) throw new Error('fetch latest failed')
  return r.json() as Promise<{ list: BookListItem[] }>
}

export async function searchBooks(params: {
  keyword?: string
  author?: string
  categoryId?: number
  page?: number
  pageSize?: number
}) {
  const q = createQuery({
    keyword: params.keyword,
    author: params.author,
    categoryId: params.categoryId,
    page: params.page,
    pageSize: params.pageSize
  })
  const r = await fetch(`${API}/books/search?${q}`)
  if (!r.ok) throw new Error('search books failed')
  return r.json() as Promise<BookListResponse>
}

export async function rankingBooks(params: {
  range?: 'week' | 'all'
  page?: number
  pageSize?: number
}) {
  const q = createQuery({
    range: params.range || 'week',
    page: params.page,
    pageSize: params.pageSize
  })
  const r = await fetch(`${API}/books/ranking?${q}`)
  if (!r.ok) throw new Error('fetch ranking failed')
  return r.json() as Promise<{ range: 'week' | 'all' } & BookListResponse>
}

export async function getBook(id: number, clientId?: string) {
  const q = clientId ? `?clientId=${encodeURIComponent(clientId)}` : ''
  const r = await fetch(`${API}/books/${id}${q}`, {
    headers: { ...authHeaders() }
  })
  if (!r.ok) throw new Error('fetch book failed')
  return r.json() as Promise<BookListItem>
}

export async function createBook(payload: {
  title: string
  author?: string
  coverUrl?: string
  intro?: string
  categoryId?: number
  category?: string
  status?: BookStatus
  wordCount?: number
}) {
  const r = await fetch(`${API}/books`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(payload)
  })
  if (!r.ok) throw new Error('create book failed')
  return r.json() as Promise<BookListItem>
}

export async function updateBook(id: number, payload: {
  title?: string
  author?: string
  coverUrl?: string
  intro?: string
  categoryId?: number
  category?: string
  status?: BookStatus
  wordCount?: number
}) {
  const r = await fetch(`${API}/books/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(payload)
  })
  if (!r.ok) throw new Error('update book failed')
  return r.json() as Promise<BookListItem>
}

export async function deleteBook(id: number) {
  const r = await fetch(`${API}/books/${id}`, {
    method: 'DELETE',
    headers: { ...authHeaders() }
  })
  if (!r.ok) throw new Error('delete book failed')
  return r.json() as Promise<{ ok: true }>
}

export async function uploadBookChapterTxt(
  id: number,
  file: File,
  options?: { chapterIndex?: number; chapterTitle?: string }
) {
  const txtContent = await file.text()
  const r = await fetch(`${API}/books/${id}/chapters/upload`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({
      txtContent,
      chapterIndex: options?.chapterIndex,
      chapterTitle: options?.chapterTitle
    })
  })
  if (!r.ok) {
    const data = (await r.json().catch(() => ({}))) as { error?: string }
    throw new Error(data.error || 'upload chapter txt failed')
  }
  return r.json() as Promise<{
    bookId: number
    chapterIndex: number
    title: string
    paragraphsCount: number
    wordCount: number
  }>
}

export async function uploadWholeBookTxt(
  id: number,
  file: File,
  options?: { replace?: boolean }
) {
  const txtContent = await file.text()
  const r = await fetch(`${API}/books/${id}/chapters/upload-full`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({
      txtContent,
      replace: options?.replace ?? true
    })
  })
  if (!r.ok) {
    const data = (await r.json().catch(() => ({}))) as { error?: string }
    throw new Error(data.error || 'upload whole book txt failed')
  }
  return r.json() as Promise<{
    bookId: number
    chaptersCount: number
    startIndex: number
    wordCount: number
  }>
}

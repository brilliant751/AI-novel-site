import { authHeaders } from './auth'

const API = '/api' // Vite 代理到后端

export type FavoriteBook = {
  id: number
  title: string
  author: string
  coverUrl?: string | null
  intro?: string | null
  category?: string | null
  categoryId?: number | null
  status?: string | null
  reviewStatus?: string | null
  updatedAt?: string
}

export async function listFavorites(_clientId?: string) {
  const r = await fetch(`${API}/me/favorites`, { headers: { ...authHeaders() } })
  if (!r.ok) throw new Error('get favorites failed')
  const data = await r.json() as { list: FavoriteBook[] }
  return data.list ?? []
}

export async function addFavorite(bookIdOrClientId: number | string, maybeBookId?: number) {
  const bookId = typeof bookIdOrClientId === 'number' ? bookIdOrClientId : Number(maybeBookId)
  const r = await fetch(`${API}/me/favorites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ bookId })
  })
  if (!r.ok) throw new Error('add favorite failed')
  return r.json()
}

export async function removeFavorite(bookIdOrClientId: number | string, maybeBookId?: number) {
  const finalBookId = typeof bookIdOrClientId === 'number' ? bookIdOrClientId : Number(maybeBookId)
  const r = await fetch(`${API}/me/favorites/${finalBookId}`, { method: 'DELETE', headers: { ...authHeaders() } })
  if (!r.ok) throw new Error('remove favorite failed')
  return r.json()
}

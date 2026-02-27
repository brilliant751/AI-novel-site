import { getToken } from './auth'

const API = '/api' // 走 Vite 代理到 8000

function authHeaders() {
  const t = getToken()
  return t ? { Authorization: `Bearer ${t}` } : {}
}

export async function getProgress(clientId: string, bookId: number) {
  const r = await fetch(`${API}/progress/${encodeURIComponent(clientId)}/books/${bookId}`, {
    headers: { ...authHeaders() }
  })
  if (!r.ok) throw new Error('get progress failed')
  return r.json() as Promise<{ chapterIndex:number; scrollRatio:number; exists?:boolean }>
}

export async function saveProgress(clientId: string, bookId: number, chapterIndex: number, scrollRatio: number) {
  const r = await fetch(`${API}/progress/${encodeURIComponent(clientId)}/books/${bookId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ chapterIndex, scrollRatio })
  })
  if (!r.ok) throw new Error('save progress failed')
  return r.json()
}

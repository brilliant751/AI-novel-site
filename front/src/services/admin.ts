import { authHeaders } from './auth'

const API = '/api'

export type AdminUser = {
  id: number
  email: string
  role: 'READER' | 'AUTHOR' | 'ADMIN'
  isActive: boolean
  createdAt: string
  profile: {
    nickname: string | null
  } | null
}

export type PendingBook = {
  id: number
  title: string
  author: string
  intro: string | null
  reviewStatus: 'PENDING' | 'APPROVED' | 'REJECTED'
  ownerId: number | null
  owner: { id: number; email: string } | null
  category: string | null
  createdAt: string
}

export async function listUsers() {
  const r = await fetch(`${API}/admin/users`, {
    headers: { ...authHeaders() }
  })
  if (!r.ok) throw new Error('list users failed')
  const data = await r.json() as { list: AdminUser[] }
  return data.list || []
}

export async function updateUserRole(id: number, role: 'READER' | 'AUTHOR' | 'ADMIN') {
  const r = await fetch(`${API}/admin/users/${id}/role`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ role })
  })
  if (!r.ok) throw new Error('update role failed')
  return r.json() as Promise<AdminUser>
}

export async function listPendingBooks() {
  const r = await fetch(`${API}/admin/books/pending`, {
    headers: { ...authHeaders() }
  })
  if (!r.ok) throw new Error('list pending books failed')
  const data = await r.json() as { list: PendingBook[] }
  return data.list || []
}

export async function reviewBook(id: number, action: 'approve' | 'reject', comment?: string) {
  const r = await fetch(`${API}/admin/books/${id}/review`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ action, comment })
  })
  if (!r.ok) throw new Error('review failed')
  return r.json()
}

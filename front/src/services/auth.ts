const TOKEN_KEY = 'auth_token'
const USER_KEY = 'auth_user'

export type UserRole = 'READER' | 'AUTHOR' | 'ADMIN'
export type AuthUser = { id: number; email: string; role: UserRole }

export function saveAuth(token: string, user: AuthUser) {
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || ''
}

export function authHeaders() {
  const token = getToken()
  const headers: Record<string, string> = {}
  if (token) headers.Authorization = `Bearer ${token}`
  return headers
}

export function getUser(): AuthUser | null {
  const raw = localStorage.getItem(USER_KEY)
  if (!raw) return null
  try { return JSON.parse(raw) as AuthUser }
  catch { return null }
}

export function isAuthor() {
  const role = getUser()?.role
  return role === 'AUTHOR' || role === 'ADMIN'
}

export function isAdmin() {
  return getUser()?.role === 'ADMIN'
}

const API = '/api'

export async function login(email: string, password: string) {
  const r = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  })
  if (!r.ok) throw new Error('login failed')
  return r.json() as Promise<{ token: string; user: AuthUser }>
}

export async function register(email: string, password: string, role: UserRole = 'READER') {
  const r = await fetch(`${API}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, role })
  })
  if (!r.ok) throw new Error('register failed')
  return r.json() as Promise<{ token: string; user: AuthUser }>
}

export async function getMe() {
  const r = await fetch(`${API}/users/me`, {
    headers: { ...authHeaders() }
  })
  if (!r.ok) throw new Error('get me failed')
  return r.json() as Promise<{
    id: number
    email: string
    role: UserRole
    isActive: boolean
    profile: {
      nickname: string | null
      avatarUrl: string | null
      bio: string | null
      preferredCategoryIds: number[] | null
    } | null
  }>
}

export async function updateMyProfile(payload: {
  nickname?: string
  avatarUrl?: string
  bio?: string
  preferredCategoryIds?: number[]
}) {
  const r = await fetch(`${API}/users/me/profile`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(payload)
  })
  if (!r.ok) throw new Error('update profile failed')
  return r.json()
}

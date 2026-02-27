import { verifyToken, TokenPayload } from '../utils/token'

function readBearerToken(header: string): string {
  return header.startsWith('Bearer ') ? header.slice(7) : ''
}

export function requireAuth(req: any, res: any, next: any) {
  const header = String(req.headers['authorization'] || '')
  const token = readBearerToken(header)
  if (!token) return res.status(401).json({ error: 'unauthorized' })

  const payload = verifyToken(token)
  if (!payload) return res.status(401).json({ error: 'invalid token' })

  req.auth = payload
  return next()
}

export function optionalAuth(req: any, _res: any, next: any) {
  const header = String(req.headers['authorization'] || '')
  const token = readBearerToken(header)
  if (!token) return next()

  const payload = verifyToken(token)
  if (payload) req.auth = payload
  return next()
}

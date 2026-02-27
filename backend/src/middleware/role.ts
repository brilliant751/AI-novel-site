import { UserRole } from '@prisma/client'

export function requireRole(...roles: UserRole[]) {
  return (req: any, res: any, next: any) => {
    const role = req.auth?.role
    if (!role) return res.status(401).json({ error: 'unauthorized' })
    if (!roles.includes(role)) return res.status(403).json({ error: 'forbidden' })
    return next()
  }
}

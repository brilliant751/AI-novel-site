import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { chaptersRouter } from './routes/chapters'
import { progressRouter } from './routes/progress'
import { booksRouter } from './routes/books'
import { favoritesRouter } from './routes/favorites'
import { authRouter } from './routes/auth'
import { adminRouter } from './routes/admin'

const app = express()
app.use(cors({ origin: "http://localhost:5173" }))
app.use(express.json({ limit: '10mb' }))
app.use((req, res, next) => {
  const start = Date.now()
  res.on('finish', () => {
    const ms = Date.now() - start
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${ms}ms`)
  })
  next()
})

app.get('/api/health', (_req, res) => res.json({ ok: true }))
app.use('/api', authRouter)
app.use('/api', chaptersRouter)
app.use('/api', progressRouter)
app.use('/api', booksRouter)
app.use('/api', favoritesRouter)
app.use('/api', adminRouter)

const port = process.env.PORT || 8000
app.listen(port, () => console.log(`API on http://localhost:${port}`))

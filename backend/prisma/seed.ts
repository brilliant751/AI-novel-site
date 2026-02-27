import crypto from 'crypto'
import { PrismaClient, BookStatus, ReviewStatus, UserRole } from '@prisma/client'

const prisma = new PrismaClient()

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.pbkdf2Sync(password, salt, 12000, 32, 'sha256').toString('hex')
  return `${salt}:${hash}`
}

function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9\u4e00-\u9fa5-]/g, '')
}

async function normalizeRoles() {
  await prisma.$executeRawUnsafe(`
    UPDATE User
    SET role = CASE
      WHEN LOWER(role) = 'admin' THEN 'ADMIN'
      WHEN LOWER(role) = 'author' THEN 'AUTHOR'
      ELSE 'READER'
    END
  `)
}

async function seedUsers() {
  await normalizeRoles()
  const users = [
    { email: 'admin@example.com', password: 'Admin@123', role: UserRole.ADMIN },
    { email: 'author@example.com', password: 'Author@123', role: UserRole.AUTHOR },
    { email: 'test@example.com', password: 'Test@123', role: UserRole.READER }
  ]

  for (const item of users) {
    const passwordHash = hashPassword(item.password)
    await prisma.user.upsert({
      where: { email: item.email },
      update: { passwordHash, role: item.role, isActive: true },
      create: { email: item.email, passwordHash, role: item.role, isActive: true }
    })
  }
}

async function syncCategoriesFromBooks() {
  const books = await prisma.book.findMany({
    where: { category: { not: null } },
    select: { id: true, category: true }
  })

  for (const book of books) {
    const categoryName = (book.category || '').trim()
    if (!categoryName) continue
    const slug = slugify(categoryName)
    const category = await prisma.category.upsert({
      where: { slug },
      update: { name: categoryName },
      create: { name: categoryName, slug }
    })
    await prisma.book.update({
      where: { id: book.id },
      data: { categoryId: category.id }
    })
  }
}

async function fillLegacyReviewFields() {
  await prisma.book.updateMany({
    where: {
      ownerId: null,
      reviewStatus: ReviewStatus.PENDING
    },
    data: { reviewStatus: ReviewStatus.APPROVED }
  })

  const noPublishedAt = await prisma.book.findMany({
    where: { publishedAt: null },
    select: { id: true, createdAt: true }
  })
  for (const book of noPublishedAt) {
    await prisma.book.update({
      where: { id: book.id },
      data: { publishedAt: book.createdAt }
    })
  }
}

function calculateScore(viewCount: number, favoriteCount: number, publishedAt: Date | null): number {
  const published = publishedAt ?? new Date(0)
  const within7Days = Date.now() - published.getTime() <= 7 * 24 * 60 * 60 * 1000
  const recentBoost = within7Days ? 20 : 0
  return viewCount * 1 + favoriteCount * 5 + recentBoost
}

async function syncFavoriteAndScore() {
  const books = await prisma.book.findMany({
    select: { id: true, viewCount: true, publishedAt: true }
  })

  for (const book of books) {
    const favoriteCount = await prisma.favorite.count({ where: { bookId: book.id } })
    const score = calculateScore(book.viewCount, favoriteCount, book.publishedAt)
    await prisma.book.update({
      where: { id: book.id },
      data: { favoriteCount, score }
    })
  }
}

async function createChapters(bookId: number, total = 40) {
  for (let index = 0; index < total; index++) {
    await prisma.chapter.upsert({
      where: { bookId_index: { bookId, index } },
      update: {},
      create: {
        bookId,
        index,
        title: `占位标题 ${index + 1}`,
        paragraphs: Array.from({ length: 22 }, (_, paragraphIndex) =>
          `【占位】第 ${index + 1} 章 · 段落 ${paragraphIndex + 1}。这里是来自数据库的文本。`
        )
      }
    })
  }
}

async function seedDemoBook() {
  const owner = await prisma.user.findUnique({ where: { email: 'author@example.com' } })
  if (!owner) return

  const category = await prisma.category.upsert({
    where: { slug: '玄幻' },
    update: { name: '玄幻' },
    create: { name: '玄幻', slug: '玄幻' }
  })

  const title = '示例书 1'
  const author = '示例作者'
  const data = {
    title,
    author,
    coverUrl: 'https://picsum.photos/seed/demo1/300/420',
    intro: '这是一本示例小说，用于演示列表与搜索。',
    category: category.name,
    categoryId: category.id,
    status: BookStatus.SERIALIZING,
    wordCount: 123456,
    hotScore: 987,
    ownerId: owner.id,
    reviewStatus: ReviewStatus.APPROVED,
    publishedAt: new Date(),
    viewCount: 128
  }

  const exist = await prisma.book.findFirst({ where: { title, author } })
  const saved = exist
    ? await prisma.book.update({ where: { id: exist.id }, data })
    : await prisma.book.create({ data })

  await createChapters(saved.id)
}

async function main() {
  await seedUsers()
  await syncCategoriesFromBooks()
  await fillLegacyReviewFields()
  await seedDemoBook()
  await syncFavoriteAndScore()
  console.log('Seed completed.')
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

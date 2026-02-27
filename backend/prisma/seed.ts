// prisma/seed.ts
import { PrismaClient, BookStatus } from '@prisma/client'
const prisma = new PrismaClient()

async function seedUsers() {
  // 简易密码哈希（与 auth 路由一致：salt:pbkdf2）
  function hashPassword(password: string) {
    const crypto = require('crypto')
    const salt = crypto.randomBytes(16).toString('hex')
    const hash = crypto.pbkdf2Sync(password, salt, 12000, 32, 'sha256').toString('hex')
    return `${salt}:${hash}`
  }

  const users = [
    { email: 'admin@example.com', passwordHash: hashPassword('Admin@123'), role: 'admin' },
    { email: 'test@example.com',  passwordHash: hashPassword('Test@123'),  role: 'reader' }
  ]

  for (const u of users) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: { passwordHash: u.passwordHash, role: u.role },
      create: { email: u.email, passwordHash: u.passwordHash, role: u.role }
    })
  }
  console.log('Seeded admin and test users.')
}

async function createChapters(bookId: number, total = 40) {
  for (let i = 0; i < total; i++) {
    await prisma.chapter.upsert({
      where: { bookId_index: { bookId, index: i } },
      update: {}, // 已存在就不动
      create: {
        bookId,
        index: i,
        title: `占位标题 ${i + 1}`,
        paragraphs: Array.from({ length: 22 }, (_, j) =>
          `【占位】第 ${i + 1} 章 · 段落 ${j + 1}。这里是来自数据库的文本。`
        ),
      },
    })
  }
}

async function main() {
  await seedUsers()
  // 用标题作为“示例书”的标识；存在则更新字段，不存在则创建
  const title = '示例书 1'
  const author = '示例作者'

  const exist = await prisma.book.findFirst({ where: { title, author } })
  if (exist) {
    await prisma.book.update({
      where: { id: exist.id },
      data: {
        coverUrl: 'https://picsum.photos/seed/demo1/300/420',
        intro: '这是一本示例小说，用于演示列表与搜索。',
        category: '玄幻',
        status: BookStatus.SERIALIZING,
        wordCount: 123456,
        hotScore: 987,
      },
    })
    await createChapters(exist.id) // 确保章节齐全（已存在的不重复创建）
    console.log('Updated demo book & ensured chapters.')
  } else {
    const book = await prisma.book.create({
      data: {
        title,
        author,
        coverUrl: 'https://picsum.photos/seed/demo1/300/420',
        intro: '这是一本示例小说，用于演示列表与搜索。',
        category: '玄幻',
        status: BookStatus.SERIALIZING,
        wordCount: 123456,
        hotScore: 987,
      },
    })
    await createChapters(book.id)
    console.log('Created demo book & chapters.')
  }
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(async () => { await prisma.$disconnect() })

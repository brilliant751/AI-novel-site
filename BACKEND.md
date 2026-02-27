# 后端进度说明

## 当前状态
- 技术栈：Express + TypeScript，Prisma 连接 MySQL。入口 `src/server.ts`，路由按资源拆分在 `src/routes/`。
- 数据模型：`User`（邮箱+密码哈希+role）、`Book`、`Chapter`、`ReadingProgress`、`Favorite`（与 User/Book 关联），枚举 `BookStatus`。迁移与种子位于 `prisma/`，`prisma/seed.ts` 会生成示例书及 40 章占位段落，并预置账号 admin@example.com/Admin@123（admin）、test@example.com/Test@123（reader）。
- 已实现接口：
  - 书目：`GET /api/books`（筛选/分页/排序），`GET /api/books/:id`
  - 章节：`GET /api/books/:id/chapters/count`、`GET /api/books/:id/chapters/meta`、`GET /api/books/:id/chapters/:index`
  - 阅读进度：`GET /api/progress/:clientId/books/:bookId`、`PUT /api/progress/:clientId/books/:bookId`、重置 `PUT /api/progress/:clientId/books/:bookId/reset`
  - 收藏（需登录）：`GET /api/me/favorites`，`POST /api/me/favorites`，`DELETE /api/me/favorites/:bookId`
  - 鉴权：`POST /api/auth/register`、`POST /api/auth/login`，返回签名 token（HMAC-SHA256，7 天有效）
- 运行与数据库：
  - 安装：`cd backend && npm install`
- 环境：`.env` 需提供 `DATABASE_URL`（MySQL）与 `AUTH_SECRET`（token 签名密钥）；首次运行执行 `npx prisma generate && npx prisma db push`（已将 Prisma 版本锁到 5.x 以兼容 schema 中的 url 配置）以及 `npx prisma db seed`。
  - 开发：`npm run dev`；构建：`npm run build`；产物启动：`npm start`（从 `dist/src/server.js`）
- 对前端的契约
  - 收藏接口需 Authorization Bearer token；书目/章节/进度接口暂不强制登录（progress 仍用 `clientId`）。
  - CORS 允许 `http://localhost:5173`，返回 JSON；无统一错误码约定，需前端稳健处理。
- 缺失/待办：速率限制与更严格参数校验尚未添加；缺少请求日志/监控；progress 仍基于 `clientId`（未与 User 绑定），如需与账号绑定需要新迁移与接口调整。

## 运行与数据库
- 安装：`cd backend && npm install`
- 环境：`.env` 需提供 `DATABASE_URL`（MySQL）；首次运行执行 `npx prisma generate && npx prisma db push && npx prisma db seed`。
- 开发：`npm run dev`；构建：`npm run build`；产物启动：`npm start`（从 `dist/src/server.js`）

## 对前端的契约
- CORS 允许 `http://localhost:5173`，返回 JSON。Reader/TOC 使用章节与进度接口，需保持 0-based 章节索引，与 schema 一致。
- 书目接口提供基本筛选/排序，但未暴露分页总页数（仅 total/page/pageSize）；无书评/标签等拓展字段。
- 目前缺少错误码约定与统一响应格式，建议补充以便前端稳健处理。

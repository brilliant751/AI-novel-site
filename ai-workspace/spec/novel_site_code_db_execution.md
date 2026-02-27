# 小说网站代码与数据库执行文档（基于现有仓库）

## 1. 文档目标
本文件用于把 `ai-workspace/novel_site_plan.md` 转成可直接执行的工程步骤，覆盖：
- 数据库结构演进（Prisma + MySQL）
- 后端 API 与权限代码改造（Express + TypeScript）
- 前端页面与接口接入（Vue 3 + Vite）
- 联调、验收与回滚

说明：当前仓库已存在 `Book/Chapter/Favorite/ReadingProgress/User` 基础模型与读者端页面，本执行文档采用“在现有结构上增量改造”的路线，避免推倒重来。

## 2. 现状基线（执行前确认）

### 2.1 后端现状
- 入口：`backend/src/server.ts`
- 现有路由：
  - `backend/src/routes/auth.ts`
  - `backend/src/routes/books.ts`
  - `backend/src/routes/chapters.ts`
  - `backend/src/routes/favorites.ts`
  - `backend/src/routes/progress.ts`
- 当前认证：自定义 HMAC Token（`Authorization: Bearer <token>`）
- 当前权限：只有 `requireAuth`，尚无基于角色的授权中间件

### 2.2 数据库现状
- Schema：`backend/prisma/schema.prisma`
- 当前核心模型：`User/Book/Chapter/Favorite/ReadingProgress`
- 历史迁移里 `Favorite` 出现过 `clientId` 版本，当前 schema 已为 `userId` 版本；后续迁移前需先在测试库校验实际结构一致性。

### 2.3 前端现状
- 路由：`front/src/router/index.ts`
- 现有页面：`Home/Login/Books/Reader/TOC/Personal`
- 服务层：`front/src/services/*`
- 代理：`/api -> http://localhost:8000`（`front/vite.config.ts`）

## 3. 执行总顺序（建议）
1. 数据库 Phase A：补齐角色、资料、分类、审核与统计字段。
2. 后端 Phase A：认证与授权中间件升级、用户资料 API、管理员 API。
3. 后端 Phase B：作品发布/编辑/删除/审核、首页/搜索/分类/排行榜 API。
4. 前端 Phase A：登录态与角色态、个人中心、作者创作页、管理员审核页。
5. 前端 Phase B：首页与搜索分类榜单联调，收藏与阅读进度联动。
6. E2E 验证与构建验收，输出发布说明。

## 4. 数据库执行文档

## 4.1 执行前准备
在 `backend/.env` 确认：
- `DATABASE_URL`
- `AUTH_SECRET`

执行：
```bash
cd backend
npx prisma generate
npx prisma migrate status
```

如 `migrate status` 与真实库不一致，先在测试库完成修复后再进主库。

## 4.2 目标结构（在当前模型上扩展）

### 4.2.1 新增枚举
- `UserRole`: `READER | AUTHOR | ADMIN`
- `ReviewStatus`: `PENDING | APPROVED | REJECTED`

### 4.2.2 User/Profile
- `User`
  - `role`：从字符串收敛为 `UserRole`
  - 新增 `isActive Boolean @default(true)`
  - 新增关联 `profile Profile?`
- 新表 `Profile`（1:1）
  - `id`、`userId(unique)`、`nickname`、`avatarUrl`、`bio`、`preferredCategoryIds(Json)`、`updatedAt`

### 4.2.3 分类与作品扩展
新增 `Category` 表：
- `id`、`name(unique)`、`slug(unique)`、`createdAt`

扩展 `Book`（映射计划中的“可发布作品”）：
- `ownerId Int?`（作者 userId）
- `reviewStatus ReviewStatus @default(PENDING)`
- `reviewComment String?`
- `reviewedBy Int?`
- `reviewedAt DateTime?`
- `publishedAt DateTime?`
- `viewCount Int @default(0)`
- `favoriteCount Int @default(0)`
- `score Int @default(0)`
- `categoryId Int?`（外键到 `Category`）

说明：保留原有 `category` 字符串字段一个迭代周期，用于兼容旧数据；确认稳定后再移除。

### 4.2.4 排行与行为日志
新增 `BookViewLog`：
- `id`、`bookId`、`userId?`、`clientId?`、`createdAt`
- 索引：`(bookId, createdAt)`、`(userId, createdAt)`

## 4.3 Prisma 迁移执行步骤

### Step 1：调整 schema
编辑 `backend/prisma/schema.prisma`，完成上述字段/表定义。

### Step 2：生成迁移
```bash
cd backend
npx prisma migrate dev --name add_role_profile_category_review_ranking
npx prisma generate
```

### Step 3：数据修复脚本（必须）
在 `backend/prisma/seed.ts` 增加修复逻辑：
- `User.role` 映射：
  - `reader -> READER`
  - `author -> AUTHOR`
  - `admin -> ADMIN`
- 将 `Book.category`（字符串）映射到 `Category`，并回填 `book.categoryId`
- 为历史数据回填：
  - `reviewStatus`（默认 `APPROVED` 给已上线书）
  - `publishedAt`（缺省用 `createdAt`）

执行：
```bash
cd backend
npx prisma db seed
```

### Step 4：索引补充
在 schema 中补充并迁移：
- `Book(reviewStatus, createdAt)`
- `Book(categoryId, reviewStatus, createdAt)`
- `Book(score, updatedAt)`
- `Book(title)` 与作者检索字段（若作者改成关联 user，可加 `ownerId` 索引）

## 4.4 迁移后的 SQL 验证清单
```sql
-- 1) 用户角色是否合法
SELECT role, COUNT(*) FROM User GROUP BY role;

-- 2) 作品审核状态分布
SELECT reviewStatus, COUNT(*) FROM Book GROUP BY reviewStatus;

-- 3) 分类映射是否生效
SELECT COUNT(*) AS no_category FROM Book WHERE categoryId IS NULL;

-- 4) 收藏冗余字段校验
SELECT b.id, b.favoriteCount, COUNT(f.id) AS realFav
FROM Book b
LEFT JOIN Favorite f ON f.bookId = b.id
GROUP BY b.id
LIMIT 20;
```

## 5. 后端代码执行文档

## 5.1 目录调整建议
新增目录：
- `backend/src/middleware/`：`auth.ts`、`role.ts`
- `backend/src/utils/`：`token.ts`、`ranking.ts`

## 5.2 认证与授权

### 改造点
- 保留现有 token 机制，但抽离到 `utils/token.ts`
- `requireAuth` 迁移到 `middleware/auth.ts`
- 新增 `requireRole(...roles)` 中间件

### 文件级任务
- 修改 `backend/src/routes/auth.ts`
  - 新增 `GET /api/users/me`
  - 新增 `PATCH /api/users/me/profile`
  - 登录返回 `role`
- 新增 `backend/src/middleware/role.ts`

## 5.3 作品发布与审核 API

### 作者端 API
- `POST /api/books`：创建作品（默认 `reviewStatus=PENDING`）
- `PATCH /api/books/:id`：作者本人或管理员可编辑
- `DELETE /api/books/:id`：作者本人或管理员可删除
- `GET /api/users/me/published`：我的发布

### 公共 API
- `GET /api/books/latest`：仅 `APPROVED`
- `GET /api/books/search?keyword=&author=&categoryId=`：仅 `APPROVED`
- `GET /api/books/ranking?range=week`：仅 `APPROVED`

### 管理端 API
- `GET /api/admin/users`
- `PATCH /api/admin/users/:id/role`
- `GET /api/admin/books/pending`
- `PATCH /api/admin/books/:id/review`（approve/reject）

### 文件级任务
- 改造 `backend/src/routes/books.ts`（拆分公共与管理逻辑）
- 新增 `backend/src/routes/admin.ts`
- 在 `backend/src/server.ts` 注册新路由

## 5.4 收藏与阅读进度一致性

### 收藏
- 保持 `Favorite(userId, bookId)`
- 每次收藏/取消收藏后更新 `Book.favoriteCount`

### 阅读进度
- 当前 `ReadingProgress` 使用 `clientId`，建议升级到“登录用户优先”：
  - 已登录：`userId + bookId`
  - 未登录：继续 `clientId + bookId`
- 可分两步做：先保持现状，后续迁移表结构。

## 5.5 排行分计算（先简版）
在 `backend/src/utils/ranking.ts`：
- `score = viewCount * 1 + favoriteCount * 5 + recentBoost`
- `recentBoost`（7 日内发布加权）
- 每次访问详情时写入 `BookViewLog` 并按阈值异步/定时更新 `score`

## 6. 前端代码执行文档

## 6.1 路由与页面新增
在 `front/src/router/index.ts` 增加：
- `/register`
- `/profile`
- `/author/new`
- `/author/edit/:id`
- `/admin`
- `/ranking`
- `/categories/:id`

## 6.2 服务层改造（统一放 `front/src/services`）
新增：
- `users.ts`：`getMe/updateProfile/getMyPublished/getMyFavorites`
- `admin.ts`：用户与审核管理接口
- `ranking.ts`：榜单接口

改造：
- `auth.ts`：保存 `role`，提供 `isAuthor/isAdmin`
- `books.ts`：新增 `latest/search/create/update/delete`
- `favorites.ts`：移除未使用参数 `clientId`（现在按 token 识别）

## 6.3 页面执行顺序
1. 先做登录/注册与鉴权守卫（无权限跳转登录或首页）。
2. 再做作者发布页与“我的发布”列表。
3. 然后做管理员审核页（待审列表 + 审核动作）。
4. 最后做首页最新、搜索、分类、排行榜并联调收藏状态。

## 7. 联调与验收执行文档

## 7.1 命令清单
```bash
# 终端1
cd backend
npm run dev

# 终端2
cd front
npm run dev

# 构建检查
cd backend && npm run build
cd front && npm run build
```

## 7.2 API 联调清单（按角色）
- 读者：注册/登录 -> 浏览首页 -> 搜索 -> 收藏 -> 查看个人中心收藏。
- 作者：登录 -> 新建作品 -> 编辑作品 -> 查看“我的发布”与审核状态。
- 管理员：登录 -> 查看待审 -> 审核通过/驳回 -> 前台可见性验证。

## 7.3 E2E 最低覆盖（Playwright MCP）
- 首页可访问并显示最新已审核作品。
- 搜索、分类过滤结果正确。
- 进入阅读页后阅读进度可保存并恢复。
- 收藏与取消收藏可生效，个人中心可见。
- 管理员审核后，前台列表实时反映审核状态。

## 8. 回滚与应急

## 8.1 数据库
- 每个迁移前执行数据库备份。
- 如果线上迁移失败：
  - 立即停止发布
  - 回滚应用版本
  - 用备份恢复数据

## 8.2 代码
- 按功能小步提交（建议 `feat(auth)`, `feat(admin-review)` 等）。
- 每个 Phase 合并前必须通过前后端 `npm run build`。

## 9. 任务完成定义（执行版 DoD）
- 角色边界生效：`reader/author/admin` 在后端强校验。
- 非 `APPROVED` 作品不会出现在首页、搜索、分类、排行榜。
- 作者仅可修改自己的作品，管理员可审核/下架。
- 用户中心可查看个人资料、发布记录、收藏记录。
- 排行榜规则可解释且可复现（同条件下排序稳定）。
- 构建通过，关键路径 E2E 通过。


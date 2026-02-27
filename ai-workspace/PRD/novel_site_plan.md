# 小说网站搭建计划（Novel Site Plan）

## 1. 项目目标
- 搭建一个包含读者、作者、管理员三种角色的小说网站。
- 支持用户注册登录、个人资料、章节发布管理、搜索、分类浏览、排行榜、用户中心。
- 基于当前仓库技术栈落地：`backend`（Express + TypeScript + Prisma）和 `front`（Vue 3 + Vite + TypeScript）。

## 2. 角色与权限设计

| 角色 | 核心能力 |
| --- | --- |
| 读者（Reader） | 浏览章节、按分类查看、搜索、收藏、查看排行榜、管理个人资料 |
| 作者（Author） | 读者全部能力 + 发布章节、编辑/删除自己的章节、查看自己的发布记录 |
| 管理员（Admin） | 用户管理、章节审核、违规内容处理、必要时下架章节 |

### 权限规则（关键）
- 章节的编辑/删除仅限章节作者本人或管理员。
- 未审核通过的章节默认不进入首页最新列表、搜索结果、分类页、排行榜。
- 收藏、发布、个人中心操作要求登录态。

## 3. 功能拆解（对应需求 1-8）

### 3.1 用户系统（需求 1 + 8）
- 注册：用户名/邮箱唯一、密码加密存储（bcrypt）。
- 登录：JWT（Access Token）+ 刷新机制（可后续迭代）。
- 个人资料：昵称、头像、简介、偏好分类。
- 角色字段：`reader` / `author` / `admin`，支持管理员后台调整。

### 3.2 章节发布管理（需求 2 + 8）
- 作者可创建章节（标题、正文、简介、分类、标签、封面可选）。
- 作者可编辑/删除自己的章节。
- 管理员审核字段：`pending` / `approved` / `rejected`。

### 3.3 首页最新章节（需求 3）
- 首页展示最近发布且已审核通过章节。
- 支持分页与基础排序（发布时间倒序）。

### 3.4 搜索系统（需求 4）
- 按章节标题模糊搜索。
- 按作者名搜索。
- 支持组合条件（标题 + 作者 + 分类）。

### 3.5 分类系统（需求 5）
- 分类管理（玄幻、都市、科幻等）。
- 分类页展示对应章节，支持分页与排序。

### 3.6 排行榜（需求 6）
- 默认按热度分：`浏览量 + 收藏量 + 最近活跃权重`。
- 支持时间维度：日榜/周榜/月榜（先实现周榜，后扩展）。

### 3.7 用户中心（需求 7）
- 我的发布：作者查看自己发布的章节列表与审核状态。
- 我的收藏：读者查看已收藏章节。
- 基础数据面板：发布数、收藏数、被阅读量（可选）。

## 4. 数据模型规划（Prisma）

### 4.1 核心表
- `User`：账号信息、角色、状态、创建时间。
- `Profile`：用户扩展资料（1:1）。
- `Category`：分类字典。
- `Chapter`：章节主体（作者、分类、正文、状态、统计字段）。
- `Favorite`：用户收藏章节（User 与 Chapter 的多对多关系）。
- `ChapterViewLog`（可选）：用于排行统计的浏览日志。

### 4.2 字段建议（关键）
- `User.role`: enum(`READER`, `AUTHOR`, `ADMIN`)
- `Chapter.status`: enum(`PENDING`, `APPROVED`, `REJECTED`)
- `Chapter`统计字段：`viewCount`, `favoriteCount`, `score`
- 索引建议：
  - `Chapter(createdAt desc)`：首页最新
  - `Chapter(status, categoryId, createdAt)`：分类页
  - `Chapter(title)` + `User(name)`：搜索
  - `Chapter(score desc)`：排行榜

## 5. 后端 API 规划（Express）

### 5.1 认证与用户
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/users/me`
- `PATCH /api/users/me/profile`

### 5.2 章节
- `POST /api/chapters`（作者）
- `PATCH /api/chapters/:id`（作者本人/管理员）
- `DELETE /api/chapters/:id`（作者本人/管理员）
- `GET /api/chapters/latest`（首页）
- `GET /api/chapters/search?q=&author=&category=`
- `GET /api/chapters/ranking?range=week`
- `GET /api/chapters/:id`

### 5.3 收藏与用户中心
- `POST /api/chapters/:id/favorite`
- `DELETE /api/chapters/:id/favorite`
- `GET /api/users/me/published`
- `GET /api/users/me/favorites`

### 5.4 管理端
- `GET /api/admin/users`
- `PATCH /api/admin/users/:id/role`
- `GET /api/admin/chapters/pending`
- `PATCH /api/admin/chapters/:id/review`（approve/reject）

## 6. 前端页面规划（Vue）

- `/`：首页最新章节 + 榜单入口 + 分类入口。
- `/login`、`/register`：认证页面。
- `/chapters/:id`：章节详情/阅读页。
- `/search`：搜索页（标题/作者/分类过滤）。
- `/categories`、`/categories/:id`：分类总览与分类详情。
- `/ranking`：排行榜。
- `/profile`：用户中心（资料、我的发布、我的收藏）。
- `/author/new`、`/author/edit/:id`：作者创作页。
- `/admin`：管理员面板（用户管理、章节审核）。

## 7. 开发阶段与里程碑

### Phase 0：基础准备（0.5 天）
- 梳理现有后端路由、前端路由、Prisma schema。
- 建立 `.env` 与数据库连接。

### Phase 1：认证与角色（1-1.5 天）
- 完成注册/登录/JWT 中间件。
- 完成角色权限中间件（reader/author/admin）。
- 完成个人资料 API 与页面。

### Phase 2：章节 CRUD + 审核流（1.5-2 天）
- 作者发布、编辑、删除章节。
- 管理员审核章节。
- 前端作者创作页 + 管理审核页。

### Phase 3：首页/搜索/分类（1-1.5 天）
- 首页最新章节接口与页面。
- 搜索（标题/作者）。
- 分类浏览与筛选。

### Phase 4：收藏 + 用户中心 + 排行榜（1-1.5 天）
- 收藏接口与页面交互。
- 用户中心（发布记录 + 收藏记录）。
- 排行榜计算与展示。

### Phase 5：联调与验收（1 天）
- 修复接口与前端状态一致性问题。
- 基础构建检查：`backend npm run build`、`front npm run build`。
- 关键路径手工与端到端验证。

## 8. 验收标准（DoD）
- 能完成注册、登录、编辑个人资料。
- 作者能发布、编辑、删除自己的章节，管理员可审核。
- 首页能展示最新已审核章节。
- 搜索可按标题/作者命中结果。
- 分类页可按类型浏览章节。
- 排行榜能稳定展示热门章节（可解释的排序规则）。
- 用户中心可查看发布记录与收藏列表。
- 角色权限生效：读者/作者/管理员行为边界明确。

## 9. 风险与应对
- 审核状态遗漏导致未审核章节泄露：
  - 统一在查询层封装 `status=APPROVED` 过滤。
- 排行榜性能问题：
  - 前期使用冗余统计字段，后续引入定时计算任务。
- 权限绕过风险：
  - 后端强校验资源归属，前端仅做展示层限制。
- 搜索性能不足：
  - 先用数据库 `contains`，后续按规模升级全文检索。

## 10. 推荐执行顺序（本周可落地）
1. 先完成 Phase 1（认证 + 角色）和 Phase 2（章节 + 审核），形成最小可用闭环。  
2. 再补 Phase 3（首页/搜索/分类），保障站点可浏览可发现。  
3. 最后完成 Phase 4（收藏/用户中心/排行榜）提升可用性与留存。  


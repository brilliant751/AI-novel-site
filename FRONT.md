# 前端进度说明

## 当前状态
- 技术栈：Vite + Vue 3 + Vue Router（TypeScript）。入口 `src/main.ts`，路由在 `src/router/index.ts`。
- 页面/组件：`Home` 容器+子模块；`Books.vue` 调用 `/api/books` 并支持收藏/取消；`Favorites.vue` 从后端获取并删除收藏；`Bookshelf.vue` 拉取收藏并展示，读取/保存阅读进度；`Rankings.vue` 使用 `/api/books?sort=hot` 并分页；`SearchPage.vue` 用 `/api/books` 按关键字查询并分页；`Login.vue` 提供注册/登录并保存 token；`Reader.vue`/`TOC.vue` 消费章节与进度接口；`Personal.vue` 仍为空。
- 数据与状态：未集成全局状态管理；登录信息存 `auth_token`/`auth_user`。收藏/书架/榜单/搜索需登录（调用带 Authorization 的收藏接口），阅读进度仍用本地 `novels_client_id` 作为访客标识。
- 样式：各组件内联样式为主；无统一设计系统与全局响应式规范，移动端仅部分适配。

## 运行命令
- 安装：`cd front && npm install`
- 开发：`npm run dev`（默认 Vite 5173，将 `/api` 代理到后端 8000）
- 构建：`npm run build`；本地预览：`npm run preview`

## 待办/风险
- 书架进度计算使用章节估算（默认 40 章）；需与后端章节总数对齐并在保存进度时使用真实章节索引。
- 收藏新增后仍需刷新列表才能在书架/收藏同步展示；建议收藏操作成功后调用刷新。
- 排行榜/搜索分页已加，但缺少分类/状态筛选；错误/空状态样式未统一。
- 阅读进度仍以 `novels_client_id` 匿名存储；如要与账号绑定需调整接口与数据模型。
- 缺少自动化测试与类型守卫（fetch 结果未做细粒度校验）；UI/UX 需统一主题、按钮/输入样式与移动端适配。

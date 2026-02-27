# 仓库协作指南

## 项目结构与模块组织
- `backend/`：Express + TypeScript API。Prisma schema/seed 位于 `prisma/`，路由位于 `src/routes/`，入口文件是 `src/server.ts`，构建产物输出到 `dist/`。
- `front/`：Vite + Vue 3 单页应用。应用壳在 `src/App.vue`，路由在 `src/router/`，API 助手在 `src/services/`，全局样式在 `src/style.css`，静态资源在 `public/`。
- 本地开发约定：Vite 会将 `/api` 代理到 `http://localhost:8000`（见 `front/src/services/books.ts`）；除非你同步修改代理目标，否则后端应固定使用 `8000` 端口。

## 构建、测试与开发命令
- 后端：首次执行 `cd backend && npm install`，开发使用 `npm run dev`，构建使用 `npm run build`（类型检查 + 编译），运行构建产物使用 `npm start`。
- Prisma：先在 `backend/.env` 配置 `DATABASE_URL`，再执行 `npx prisma generate`、`npx prisma db push`、`npx prisma db seed`（已配置为执行 `prisma/seed.ts`）。
- 前端：`cd front && npm install`，开发使用 `npm run dev`，生产构建使用 `npm run build`，本地预览使用 `npm run preview`。
- 当前仓库尚未配置完整自动化测试；提交 PR 前至少应分别执行前后端 `npm run build`，先发现类型/构建错误。

## 编码风格与命名规范
- 全仓 TypeScript；导出函数优先写显式返回类型。统一 2 空格缩进、单引号、行尾分号（与现有代码一致）。
- API 路由：保持 `/api/*` 下的 REST 风格，复用 `backend/src/routes/` 里的资源路由模式。
- Vue 组件：`src/components` 与 `src/views` 使用 PascalCase 文件名；组合式逻辑与服务层保持小而清晰并带类型。网络请求逻辑优先放在 `src/services`，避免在组件中内联 `fetch`。

## 测试规范（Agent 自动使用 Playwright MCP）
- 本仓库默认由 agent 使用 Playwright MCP 进行端到端验证；不要求用户手动执行 Playwright 命令。
- 触发条件：凡是影响前端交互、页面结构、路由、`src/services` 请求逻辑、后端接口返回结构、收藏/阅读进度等联调行为的改动，agent 必须在交付前执行 Playwright MCP 验证。
- 可跳过条件：纯文档修改、纯后端内部重构且不影响对外 API 行为、纯样式变量改名且无视觉/交互变化。
- 最低验证流程（每次相关开发都要覆盖）：
  - 打开关键页面并确认可访问（首页/书籍列表、详情页、章节阅读页）。
  - 覆盖关键路径：书籍列表或搜索、进入详情、进入章节阅读、收藏操作、阅读进度变化。
  - 对涉及本次改动的路径增加针对性检查，避免只跑固定“冒烟”步骤。
- Playwright 执行原则（按官方最佳实践）：
  - 优先基于可感知语义定位（角色、标签、文本）；避免脆弱选择器。
  - 使用可自动等待的断言来校验最终状态，不做“立即读取后断言”。
  - 禁止用固定时间等待作为业务同步手段；仅允许调试时临时使用。
  - 测试步骤应相互独立，不依赖前一步测试残留状态。
- 失败处理与回传要求：
  - 任一步骤失败时，agent 必须补充失败页面截图、控制台错误和关键网络请求信息（若可获取）。
  - 在最终回复中给出：验证范围、通过/失败步骤、失败原因、复现入口、建议修复点。
  - 若因环境限制无法完成 Playwright MCP 验证，必须明确说明阻塞原因和未验证风险。

## 提交与 PR 规范
- 提交信息建议使用 Conventional Commits（如 `feat:`、`fix:`、`chore:`），主题使用祈使句并包含清晰范围。
- PR 应包含：变更内容、变更原因、验证方式（命令 + 手工步骤）、涉及的 schema/配置更新（`DATABASE_URL`、Prisma 命令、seed 等）。
- 若有 UI 变更，需简述受影响路由并尽量附截图；若有数据模型变更，需明确迁移与 seed 步骤。

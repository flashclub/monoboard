# Unified API Platform — Design Spec

**Date:** 2026-07-20
**Status:** Draft (pending user review)
**Scope:** 首期静态页面（不含功能逻辑）

## 1. 目标与非目标

### 目标
- 新建一个面向外部用户的 SaaS 产品：**Unified API Platform**——通过一个统一 API 暴露 X（Twitter）和 Reddit 的公开数据访问能力。
- 首期交付 4 个**纯静态展示页面**：营销落地页、API 文档页、定价页、用户控制台。
- 复用仓库已有的 `pnpm new-saas` 工作流，落地为独立 Next.js SaaS 应用，保持与现有模板一致的技术栈（Next.js 15 App Router + Tailwind v4 + Auth.js + Stripe + Prisma/D1 + Workers）。

### 非目标（本期明确不做）
- 不实现任何后端调用：不连数据库、不调 Stripe、不请求 X/Reddit、不签发真实 API Key、不写用量统计逻辑。
- 不实现鉴权拦截：控制台页用静态占位内容渲染，不读取 session。
- 不实现 API 路由逻辑：模板自带的 `/api/*` 路由保留在文件树中但不被新页面调用；本期不新增 API 路由。
- 不做 i18n、不做深色模式切换按钮（沿用模板的 `prefers-color-scheme` 行为）。

后续接功能时，会在新 spec/plan 中处理这些项。

## 2. 产品定位

Unified API 是一个**对外订阅制 API 产品**（不是 MonoBoard 仪表盘的内部视图）。开发者订阅后在控制台拿到 API Key，通过统一域名调用 `/v1/x/*` 与 `/v1/reddit/*` 端点获取标准化 JSON。

首期覆盖两个数据源：
- **X（Twitter）**：公开推文搜索、用户基础信息、单条推文。
- **Reddit**：subreddit 搜索、帖子列表、评论。

产品与仓库内现有的「需求调研」视图（dashboard 中调用 `server/xResearch.ts`）**无依赖关系**——后者是本地开发工具，数据源实现可后续从那里抽取并复用，但本期不做。

## 3. 技术位置

```
apps/unified-api/        ← 新建，由 pnpm new-saas unified-api 生成
templates/nextjs/        ← 模板来源（不改）
```

`apps/unified-api/` 拥有独立 `package.json`、独立部署（Workers），与 `apps/dashboard`（本地工具）解耦。生成的 `package.json` `name` 为 `@unified-api`，`monoboard` 元数据为 `{ category: "saas", stage: "planning" }`。

模板自带的所有库（`auth.ts` / `stripe.ts` / `db.ts` / `plans.ts` / prisma / migrations / `api/*` 路由）**原样保留在生成产物中**，本期不修改也不删除——它们是后续功能期的接入点，提前删除会导致脚手架不完整。本期页面**不 import 这些模块**。

## 4. 页面范围与组织（方案 A：单文件每页）

| 路由 | 文件 | 说明 |
|---|---|---|
| `/` | `src/app/page.tsx` | 营销落地页（**覆盖**模板默认页） |
| `/pricing` | `src/app/pricing/page.tsx` | 定价页（**新增**） |
| `/docs` | `src/app/docs/page.tsx` | API 文档页（**新增**，单页 + 锚点导航） |
| `/dashboard` | `src/app/(dashboard)/dashboard/page.tsx` | 用户控制台（**覆盖**模板默认页，单页多区块） |

模板自带的 `/login`、`/billing`、`(dashboard)/layout.tsx`、`(auth)/*`、`api/*` **保留不动**。

不创建 `/docs/[provider]`、`/dashboard/keys` 等动态/子路由——首期"静态页面"目标下属于过度设计（YAGNI），后续接功能时再按需要拆分。

## 5. 各页面内容（静态）

所有数值、文案、JSON 样本均**硬编码在组件内**，不来自任何数据源。

### 5.1 营销落地页 `/`

- **Hero 区**（深色背景 `bg-neutral-950`，对齐 dashboard research-view 的 hero 风格）：
  - 上方小标签 chip：`统一 API · 首期集成 X + Reddit`
  - H1：「一个 API，统一访问 X 与 Reddit 公开数据」
  - 副标题：一句话价值主张（标准化 JSON、单一密钥、按量计费）
  - 双 CTA 按钮：`开始使用`（→ `/login`）、`查看文档`（→ `/docs`）
- **数据源卡片**（2 列）：
  - X 卡片：黑色品牌条 + 端点数（占位 3）+ 「推文搜索 / 用户信息 / 单条推文」
  - Reddit 卡片：橙红品牌条 `#FF4500` + 端点数（占位 3）+ 「subreddit 搜索 / 帖子 / 评论」
- **三个卖点**（3 列）：统一鉴权、标准化响应、按量计费（各一段简短说明）
- **底部 CTA 条**：再次引导到 `/login`

### 5.2 API 文档页 `/docs`

单页 + 顶部锚点导航（认证 / X / Reddit / 错误码）。内容区块：

- **认证**：说明使用 `Authorization: Bearer <API_KEY>` 头，展示一段静态 curl 示例（Key 用 `ua_live_••••••••` 脱敏占位）。
- **X 端点表**：表格列出 3 个端点（`POST /v1/x/search`、`GET /v1/x/users/:id`、`GET /v1/x/tweets/:id`），列：方法、路径、说明、必填参数。
- **X 请求/响应示例**：硬编码一段 JSON 响应样本（结构对齐 `server/xResearch.ts` 的 `XResearchTweet`：id/url/text/createdAt/author/metrics）。
- **Reddit 端点表**：3 个端点（`GET /v1/reddit/search`、`GET /v1/reddit/subreddits/:name/posts`、`GET /v1/reddit/posts/:id/comments`），同样四列。
- **Reddit 请求/响应示例**：硬编码 JSON 样本（字段对齐 `reddit.js` 的搜索/帖子结构）。
- **错误码**：小表列出 4 个常见错误（400 参数错误 / 401 未认证 / 404 不存在 / 429 限流），每项一句说明。

代码块使用 `<pre><code>` + Tailwind 等宽样式，不引入第三方高亮库。

### 5.3 定价页 `/pricing`

三档对比卡片（沿用模板 `plans.ts` 的数据形状但**重新定义** unified-api 专属套餐，写在新组件内，不改 `plans.ts`）：

| 档位 | 价格 | 月调用 | 并发 | SLA | 特性 |
|---|---|---|---|---|---|
| Free | $0 | 1,000 | 1 | 无 | 注册即用、社区支持 |
| Pro | $29 | 50,000 | 5 | 99% | 优先队列、邮件支持 |
| Scale | $99 | 500,000 | 25 | 99.9% | 专属额度、工单 SLA |

每张卡片一个 CTA 按钮（→ `/login`），Pro 档标记「推荐」。本期 CTA 只跳转，不触发 Stripe checkout。

### 5.4 用户控制台 `/dashboard`

单页多区块，全部静态占位：

- **欢迎条**：「欢迎回来，demo@unified.api」（硬编码邮箱，不读 session）
- **API Keys 区块**：表格 1 行，列：名称、Key（脱敏 `ua_live_••••••••••••wxyz`）、创建时间、操作（占位按钮，不绑定事件）
- **用量统计区块**：3 个 stat 卡片（本月调用 12,480 / 额度 50,000 / 剩余 37,520）+ 一条简单的静态进度条（纯 div + width 百分比）
- **最近调用日志**：表格 5 行样本，列：时间、端点、状态码、耗时 ms（数值硬编码，状态码混合 200/200/429/200/200）

按钮（"创建新 Key"、"查看所有日志" 等）**渲染但不绑定 onClick**——纯视觉占位，cursor 保持默认。后续功能期接入。

## 6. 视觉风格

- **基础**：Tailwind v4 + `neutral` 色系（对齐模板 globals.css）。
- **Hero / 强调**：深色 `bg-neutral-950` + 白字（对齐 dashboard 的 research-view / capabilities-view hero 风格）。
- **品牌点缀**：X → `bg-neutral-950` / `text-neutral-950`；Reddit → `#FF4500`（用任意值 `bg-[#FF4500]` / `text-[#FF4500]`）。
- **卡片**：`rounded-xl border border-neutral-200 bg-white p-5 shadow-sm`（对齐 dashboard card 样式）。
- **图标**：模板 `package.json` 未包含图标库。本期页面需要的少量图标（hero 装饰、卖点 icon、箭头等）一律使用**内联 SVG**，不新增任何依赖（保持脚手架依赖最小化，符合"先静态页面"目标）。

## 7. 文件改动清单

### 新增
- `apps/unified-api/`（由 `pnpm new-saas unified-api` 生成，含模板所有文件）
- `apps/unified-api/src/app/pricing/page.tsx`
- `apps/unified-api/src/app/docs/page.tsx`
- `apps/unified-api/src/lib/demo-data.ts`：集中存放控制台与文档页的硬编码样本（API Key 占位、用量数值、日志行、端点表、JSON 响应样本），让页面组件保持精简。一个文件，被 `docs/page.tsx` 和 `dashboard/page.tsx` 共同 import。

### 覆盖（替换模板默认占位内容）
- `apps/unified-api/src/app/page.tsx`（落地页）
- `apps/unified-api/src/app/(dashboard)/dashboard/page.tsx`（控制台）
- `apps/unified-api/src/app/layout.tsx`（更新 `metadata.title` 为 `Unified API`、`description` 为产品一句话定位；脚手架已把 `@@SAAS_TITLE@@` 替换为 `Unified api`，这里改为正确的大小写与更贴切的描述文案）

### 保留不动
- 模板自带的 `auth.ts`、`stripe.ts`、`db.ts`、`plans.ts`、`env.ts`、prisma schema、migrations、`api/*` 路由、`(auth)/*`、`(dashboard)/layout.tsx`、`(dashboard)/billing/page.tsx`、`checkout-button.tsx`、middleware。
- `apps/dashboard/`（MonoBoard 仪表盘，本产品不触碰）。
- `templates/nextjs/`（模板源，不改）。

## 8. 验收标准

1. `pnpm new-saas unified-api` 成功执行，`apps/unified-api/` 生成且依赖已安装。
2. `pnpm --filter @unified-api dev` 可启动，4 个路由 `/`、`/pricing`、`/docs`、`/dashboard` 均可访问，无运行时错误、无 404。
3. 4 个页面均渲染静态内容，**无任何 fetch / 数据库 / session / Stripe 调用**（通过页面源码检查确认）。
4. `pnpm --filter @unified-api lint` 与 `pnpm --filter @unified-api build` 通过（build 走 `opennextjs-cloudflare build`）。
5. 视觉对齐 spec 第 6 节：深色 hero、品牌点缀色、卡片样式一致。

## 9. 不在本期范围（后续 spec 处理）

- 真实 API Key 签发与校验（替换控制台静态 Key 表）。
- 用量统计与调用日志的真实记录（替换静态样本）。
- Stripe checkout 接入（替换定价页 CTA 的跳转）。
- 鉴权守卫（让 `/dashboard` 要求登录）。
- `/v1/x/*`、`/v1/reddit/*` 端点实现（从 `server/xResearch.ts` 与 `reddit.js` 抽取复用）。
- 限流、配额、错误处理的真实实现。

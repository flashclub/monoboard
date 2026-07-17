# SaaS 应用模板设计

**日期:** 2026-07-17
**状态:** 已确认,待实现
**作者:** brainstorming session

## 目标

在 MonoBoard monorepo 中提供一份**自包含的全栈 SaaS 应用模板**(`templates/nextjs/`),让用户能通过一条 CLI 命令快速创建一个新的 SaaS 产品骨架,内置认证和计费能力,复制后填入密钥即可上线收费。

MonoBoard 的定位是「管理多个 SaaS 工具的本地 dashboard」,本模板是「创建新 SaaS 工具」这一环节的落点。

## 非目标(YAGNI)

首期**不做**以下能力,后续按需再加:

- 数据库本地 SQLite 模式(统一走 D1)
- 邮件服务(注册确认、账单提醒等)
- PostgreSQL 支持
- 多租户 / Team / Organization 模型
- Stripe Customer Portal(退订走 Stripe Dashboard 手动处理)
- 计量计费(metered / usage-based billing)
- 第三档套餐(Enterprise)
- Magic Link / 邮箱密码登录(仅 OAuth)

## 技术栈

| 维度 | 选择 | 理由 |
|------|------|------|
| 框架 | Next.js(App Router) | 全栈一体,与 Cloudflare 部署兼容 |
| 认证 | Auth.js v5(NextAuth) | 免费自托管,无外部服务依赖 |
| 认证策略 | JWT(不落 session 表) | Edge 友好,减少 Prisma 在 middleware 的坑 |
| 登录方式 | GitHub + Google OAuth | 覆盖开发者 + 大众 |
| 计费 | Stripe,Free + Pro 双档订阅 | 行业标准,最小可用套餐模型 |
| 数据库 | Cloudflare D1 + Prisma(`@prisma/adapter-d1`) | 与现有 Workers 部署路线一致,生产可用 |
| 部署 | Cloudflare Workers(`@opennextjs/cloudflare`) | 与 MonoBoard 现有部署机制一致 |
| 消费方式 | CLI 脚本(`pnpm new-saas`) | 自动复制 + 占位符替换 |

## 整体架构

### 调用流程

```
用户: pnpm new-saas my-saas
  ↓
scripts/new-saas.ts
  ↓ 读取 templates/nextjs/
  ↓ 复制到 apps/my-saas/(过滤 node_modules、构建产物)
  ↓ 替换占位符 @@SAAS_NAME@@ / @@SAAS_SLUG@@ / @@SAAS_TITLE@@ / @@D1_DB_NAME@@
  ↓ (可选) pnpm install
  ↓
打印下一步指引(配置 OAuth secrets、建 D1 数据库、跑迁移)
```

### 脚手架脚本位置

脚手架逻辑放在 **`scripts/new-saas.ts`**(MonoBoard 根目录),与 `installer.ts`、`init.ts` 同构。理由:

- 现在只有 nextjs 一个模板,但未来可能加 `templates/remix/`、`templates/expo/` 等
- 脚手架遍历 `templates/<name>/`,按一份占位符清单替换,是可扩展到多模板的结构
- 复用 `initArgs.ts` 已有的参数解析模式

## 模板内部目录结构

```
templates/nextjs/
├── README.md                      # 模板使用说明(生成后变成该 SaaS 的 README)
├── .env.example                   # 环境变量模板(不含真实密钥)
├── .dev.vars.example              # Cloudflare 本地开发变量(Auth.js 需要)
├── .gitignore
├── package.json                   # 占位:name=@@SAAS_NAME@@, scripts 齐全
├── next.config.ts                 # 含 serverExternalPackages 配置
├── tsconfig.json
├── tailwind.config.ts
├── postcss.config.js
├── wrangler.jsonc                 # 占位:D1 binding + DB 名 = @@D1_DB_NAME@@
├── prisma/
│   └── schema.prisma              # User + Account + StripeCustomer 模型
├── migrations/                    # 初始迁移 SQL(由 prisma migrate diff 生成)
│   └── 0001_init.sql
├── public/
└── src/
    ├── app/
    │   ├── layout.tsx             # 根布局,包裹 SessionProvider
    │   ├── page.tsx               # 落地页(未登录可见)
    │   ├── (auth)/                # 路由组:认证相关页面
    │   │   ├── login/page.tsx     # GitHub/Google 登录按钮
    │   │   └── callback/route.ts  # Auth.js callback(注:由 [...nextauth] 覆盖)
    │   ├── (dashboard)/           # 路由组:需登录
    │   │   ├── dashboard/page.tsx # 受保护页面的示例
    │   │   └── billing/page.tsx   # 当前计划展示 + Upgrade 按钮
    │   └── api/
    │       ├── auth/[...nextauth]/route.ts  # Auth.js 路由
    │       └── stripe/
    │           ├── checkout/route.ts        # 创建 Checkout Session
    │           └── webhook/route.ts         # Stripe webhook 处理
    ├── lib/
    │   ├── auth.ts                # Auth.js 配置(JWT + GitHub/Google)
    │   ├── auth.config.ts         # edge-safe 配置(给 middleware 用)
    │   ├── db.ts                  # PrismaClient 工厂(cache + getCloudflareContext)
    │   ├── stripe.ts              # Stripe 客户端工厂
    │   ├── plans.ts              # 计划定义(FREE/PRO 的 price_id、特性)
    │   └── env.ts                 # 环境变量校验(Zod)
    └── middleware.ts              # 路由保护(只用 JWT,不用 Prisma)
```

### 关键目录设计决策

1. **`(auth)` / `(dashboard)` 路由组**:Next.js App Router 原生能力,不影响 URL 但方便共享布局和中间件匹配。
2. **`auth.ts` vs `auth.config.ts` 分离**:Auth.js 官方推荐做法——`auth.config.ts` 只含 edge-safe 配置(不依赖 Prisma/Node API),给 `middleware.ts` 用;`auth.ts` 引入完整逻辑,只给服务端用。避免把 Prisma 打进 edge bundle。
3. **`lib/db.ts` 用 React `cache()`**:每个请求内复用同一个 PrismaClient,跨请求新建,避开 Cloudflare 全局单例的坑。
4. **`lib/plans.ts` 集中定义计划**:Stripe price_id、计划特性都放一处,webhook 和前端展示都从这里读,避免散落。
5. **Stripe webhook 独立路由**:不走 Auth.js 中间件,用原始 body 验签(Stripe 要求 raw body)。
6. **预置 `migrations/0001_init.sql`**:因为 D1 不能用 `prisma migrate dev`,模板预置初始 SQL,生成后直接 `wrangler d1 migrations apply` 即可建表。

## 数据模型

采用 JWT 策略(会话不落库),Prisma schema 精简为三类表:Auth.js 需要的(User + Account)+ Stripe 集成需要的(StripeCustomer)。**无 Session 表、无 VerificationToken 表**。

```prisma
generator client {
  provider        = "prisma-client-js"
  previewFeatures = ["driverAdapters"]
  // 注意:不设 output —— OpenNext 会 patch 默认 client 位置
}

datasource db {
  provider = "sqlite"   // D1 是 SQLite 兼容的
  url      = env("DATABASE_URL")
}

// ===== Auth.js 相关表(JWT 策略下只需 User + Account) =====

model User {
  id            String   @id @default(cuid())
  name          String?
  email         String   @unique
  image         String?
  emailVerified DateTime?
  accounts      Account[]
  stripeCustomer StripeCustomer?
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
}

model Account {
  id                String  @id @default(cuid())
  userId            String
  type              String
  provider          String   // "github" | "google"
  providerAccountId String
  refresh_token     String?
  access_token      String?
  expires_at        Int?
  token_type        String?
  scope             String?
  id_token          String?
  user              User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([provider, providerAccountId])
}

// ===== Stripe 订阅相关 =====

model StripeCustomer {
  userId            String   @id          // 与 User 一对一
  user              User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  stripeCustomerId  String   @unique      // Stripe 侧的客户 ID
  subscriptionStatus String? // "active" | "trialing" | "canceled" ...
  subscriptionPlan  String?  // "free" | "pro"
  currentPeriodEnd  DateTime?
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt
}
```

### 数据模型要点

- **无 Session 表**:JWT 策略下,Auth.js 只签发加密 cookie,不持久化 session。
- **`StripeCustomer` 与 `User` 一对一**:用 `userId` 做主键,保证一个用户只能有一个 Stripe 客户记录。
- **订阅状态冗余存储**:`subscriptionStatus` / `subscriptionPlan` 由 Stripe webhook 同步更新,前端读 DB 即可知道用户是否 Pro,不用每次调 Stripe API。
- **D1 是 SQLite**:无原生 `enum`,`subscriptionPlan` 用 `String?`,TS 侧用常量做枚举约束。
- **`cuid()` 主键**:避免自增 ID 暴露用户量。

## 核心流程一:认证

```
用户点击 /login 的 "Sign in with GitHub"
  → 重定向到 GitHub OAuth 授权页
  → 用户授权后回调到 /api/auth/callback/[...nextauth]
  → Auth.js 拿到 access_token / refresh_token
      ├─→ 存 Account 表(provider, refresh_token),用 getDb()
      └─→ 按 email 找/建 User 表
  → 签发 JWT(payload: userId, email, plan, stripeCustomerId)
       └─ plan 登录时从 DB 读;若无 StripeCustomer 记录则默认 "free"
  → Set-Cookie: next-auth.session-token=<加密 JWT>; HttpOnly; SameSite=Lax
  → 重定向到 /dashboard
```

### 认证关键实现点

1. **`lib/auth.config.ts`(edge-safe)**:只含 `pages`、空 `providers`、`session.strategy = "jwt"`、`trustHost: true`、`authorized` 回调。`trustHost: true` 是 Cloudflare 反代后必须设置的。
2. **`lib/auth.ts`(完整版)**:引入 GitHub/Google provider + `linkAccount`/`createUser` 钩子。在 `callbacks.jwt` 和 `callbacks.session` 注入 `plan` 字段。
3. **`middleware.ts`**:只 import `auth.config.ts`,**绝不 import `lib/db.ts`**。这是避开 edge runtime Prisma 坑的关键纪律。matcher 要排除 `/api/stripe/webhook`。
4. **登录与 Stripe 完全解耦**:登录只建 User + Account,不碰 Stripe。StripeCustomer 记录在支付成功后由 webhook 创建(见下节)。

## 核心流程二:计费

采用「**Webhook 后创建 Customer**」模式:发起支付时不建 Stripe Customer,只在支付成功后由 webhook 创建并落库。

```
【阶段1:发起支付】
用户在 /billing 点 "Upgrade to Pro"
  → POST /api/stripe/checkout(受 Auth.js 保护)
      读取当前用户 email(从 JWT),不查 Stripe、不建 Customer
  → 创建 Stripe Checkout Session:
      mode = "subscription"
      line_items = [ Pro 计划的 price_id ]
      customer_email = <用户 email>     ← 关键:预填邮箱,但不建 Customer
      success_url = /billing?success=true
      cancel_url  = /billing?canceled=true
  → 返回 session.url,前端跳转到 Stripe 托管支付页

【阶段2:Stripe 回调】
Stripe 发 webhook 到 POST /api/stripe/webhook(公开路由,不走 Auth)
  → 用 Stripe SDK 验签(raw body + webhook secret)
  → 判断 event.type:
      ├─ checkout.session.completed
      │    从 event.data 读 customer(id)、customer_email、subscription
      │    upsert StripeCustomer:
      │      userId            = <按 email 匹配 User>
      │      stripeCustomerId  = customer
      │      subscriptionPlan  = "pro"
      │      subscriptionStatus= "active"
      │      currentPeriodEnd  = ...
      │    下次该用户请求时,JWT 重新签发带上 plan="pro"
      ├─ customer.subscription.updated / deleted
      │    同步更新 subscriptionStatus / subscriptionPlan
      └─ invoice.paid / payment_failed
           更新状态(首期可只处理上面几个)
```

### 计费关键实现点

1. **Checkout 用 `customer_email` 而非 `customer`**:Stripe 在 checkout 时不创建 Customer 实体,支付成功后 `checkout.session.completed` 的 `customer` 字段才有值。
2. **Webhook 路由独立于 Auth**:Stripe 请求无 session cookie,`/api/stripe/webhook` 不能被 middleware 保护。
3. **Webhook 验签要 raw body**:用 `await req.text()` 拿原始 body 交给 `stripe.webhooks.constructEvent`,不能用 `req.json()`。
4. **Webhook 幂等性**:`checkout.session.completed` 可能重发,DB 写入用 `upsert`,靠 `stripeCustomerId` 的 `@unique` 保证幂等。
5. **JWT 同步延迟(已知取舍)**:用户刚付款后旧 JWT 的 `plan` 仍是 `free`。下次请求时 `callbacks.jwt` 重新从 DB 读并写入新 JWT。有数分钟延迟,但零额外代码。不做主动 session 失效。
6. **无 Customer Portal**:首期不做。退订走 Stripe Dashboard 手动处理。`/billing` 页面只展示当前计划 + Upgrade 按钮,无 Manage subscription 入口。
7. **计划定义集中**:`lib/plans.ts` 导出 `FREE` 和 `PRO` 计划对象(price_id、特性),webhook 和前端都从这里读。

## 环境变量与部署

### `.env.example`(本地开发,提交到 git)

```bash
# Auth.js
AUTH_SECRET=                          # openssl rand -base64 32
AUTH_TRUST_HOST=true
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# Stripe
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
NEXT_PUBLIC_STRIPE_PRO_PRICE_ID=

# 数据库(仅 prisma CLI 用,D1 binding 不走这里)
DATABASE_URL="file:./prisma/dev.db"
```

### `.dev.vars.example`(wrangler 本地开发)

内容同 `.env.example`。Cloudflare Workers 运行时不读 `.env`,只读 binding 和 `.dev.vars`,运行时通过 `getCloudflareContext().env` 访问。

### 生产 secrets

用 `wrangler secret put` 注入,不放文件:`AUTH_SECRET`、`GITHUB_CLIENT_SECRET`、`GOOGLE_CLIENT_SECRET`、`STRIPE_SECRET_KEY`、`STRIPE_WEBHOOK_SECRET`。

### `wrangler.jsonc`(占位符版)

```jsonc
{
  "name": "@@SAAS_SLUG@@",
  "main": ".open-next/.worker-main/index.js",
  "compatibility_date": "2025-11-01",
  "compatibility_flags": ["nodejs_compat"],
  "assets": { "directory": "./public" },
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "@@D1_DB_NAME@@",
      "database_id": "<填入你的 D1 数据库 ID>"
    }
  ]
}
```

### `package.json` scripts

```jsonc
{
  "scripts": {
    "dev": "next dev",
    "dev:edge": "opennextjs-cloudflare preview",
    "build": "opennextjs-cloudflare build",
    "deploy": "opennextjs-cloudflare deploy",
    "db:migrate:local": "wrangler d1 migrations apply @@D1_DB_NAME@@ --local",
    "db:migrate:remote": "wrangler d1 migrations apply @@D1_DB_NAME@@ --remote",
    "db:generate": "prisma generate",
    "db:diff": "prisma migrate diff --from-empty --to-schema ./prisma/schema.prisma --script --output migrations/0001_init.sql"
  }
}
```

### dev 命令策略

- **`dev` = `next dev`**(Node 环境):启动快、HMR 顺,日常开发用。
- **`dev:edge` = `opennextjs-cloudflare preview`**(模拟 Workers):验证 edge 兼容性,上线前或遇到 cookie/session 诡异行为时手动跑。

理由:Auth.js + Cloudflare 的兼容性问题大部分是「dev 没问题、生产才崩」,默认用 `next dev` 保证开发体验,但提供 `dev:edge` 作为验证工具。

## CLI 脚手架脚本(`scripts/new-saas.ts`)

### 调用方式

```bash
pnpm new-saas <name>              # 在 apps/ 下创建
pnpm new-saas <name> --no-install # 跳过依赖安装
```

### 脚本职责(按顺序)

1. **解析参数** —— 复用 `scripts/initArgs.ts` 的模式。
2. **校验** —— `apps/<name>` 不能已存在;`name` 合法(小写、连字符)。
3. **复制 `templates/nextjs/` → `apps/<name>/`** —— `fs.cp(recursive)`,过滤 `node_modules/`、`.next/`、`.open-next/`、`dist/`。
4. **占位符替换** —— 遍历复制的文件,替换占位符。
5. **(可选)依赖安装** —— 在 `apps/<name>` 跑 `pnpm install`。
6. **打印下一步指引**。

### 占位符清单

| 占位符 | 替换为 | 用途 |
|--------|--------|------|
| `@@SAAS_NAME@@` | package.json 的 name(如 `my-saas`) | npm 包名 |
| `@@SAAS_SLUG@@` | URL/wrangler 用(如 `my-saas`) | wrangler name |
| `@@SAAS_TITLE@@` | 展示名(如 `My SaaS`) | 页面标题、README |
| `@@D1_DB_NAME@@` | D1 数据库名(默认同 slug) | wrangler + 迁移脚本 |

### 占位符替换策略

- 用 `@@...@@` 而非 `{{...}}`:避免与 Next.js/TS 模板字符串冲突,且 `@@` 在代码里几乎不自然出现,替换安全。
- **只替换文本文件**,跳过二进制(图片、字体),靠文件扩展名白名单判断。
- **排除生成产物**:`node_modules/`、`.next/`、`.open-next/`、`dist/`。

### MonoBoard 集成

- 新生成的 `apps/<name>/package.json` 自动带 `monoboard.category: "saas"` 元数据,MonoBoard dashboard 扫描时能识别。
- 不修改根 `package.json`,不修改 `pnpm-workspace.yaml`(`apps/*` 已在 workspace 内)。

### 下一步指引(脚本完成后打印)

```
✅ Created apps/my-saas

Next steps:
1. cd apps/my-saas
2. cp .env.example .env  &&  cp .dev.vars.example .dev.vars
3. 填写 .env 里的 OAuth secrets 和 Stripe keys
4. 创建 D1 数据库:
   wrangler d1 create my-saas-db
   把返回的 database_id 填进 wrangler.jsonc
5. 应用迁移:
   pnpm db:migrate:local
6. 启动开发:
   pnpm dev
```

## 测试策略

- **`scripts/new-saas.ts`** 配套 `scripts/new-saas.test.ts`,纳入现有 `pnpm test`(已覆盖 `server/*.test.ts` 和 `scripts/*.test.ts`)。
- 测试用例:
  - 复制成功,目录结构完整
  - 占位符全部替换,无残留 `@@`
  - 生成的 `package.json` 是合法 JSON
  - 生成产物被正确排除(node_modules 等)
- **根 package.json** 新增 `"new-saas": "tsx scripts/new-saas.ts"`。

## 已知风险与取舍

| 风险/取舍 | 说明 | 缓解 |
|-----------|------|------|
| JWT 同步延迟 | 付款后 `plan` 数分钟内才更新 | 可接受;未来可加主动 session 失效 |
| Prisma + D1 在 edge 的已知坑 | `memory access out of bounds` 偶发 | 用 `cache()` 按请求实例化,避免全局单例 |
| `dev`(Node)与生产(Workers)行为差异 | cookie/session 坑只在生产暴露 | 提供 `dev:edge` 验证工具 |
| 无 Customer Portal | 用户不能自助退订 | 首期走 Stripe Dashboard 手动处理 |
| Auth.js v5 在 Cloudflare 的已知 cookie 问题 | `Set-Cookie` 在 Workers 行为不同 | 显式 `sameSite: 'lax'` + `trustHost: true` |
| Stripe webhook 重发 | 可能重复处理 | `upsert` + `@unique` 幂等 |

## 实现顺序建议(供 writing-plans 参考)

1. 模板骨架:目录结构、配置文件(`package.json`、`wrangler.jsonc`、`next.config.ts`、`tsconfig.json`、tailwind/postcss)
2. 数据层:Prisma schema + 初始迁移 SQL + `lib/db.ts`
3. 认证:`lib/auth.config.ts`、`lib/auth.ts`、`middleware.ts`、login 页面、`[...nextauth]/route.ts`
4. 计费:`lib/stripe.ts`、`lib/plans.ts`、checkout route、webhook route、billing 页面
5. 示例页面:落地页、dashboard 示例页
6. 文档与环境:`.env.example`、`.dev.vars.example`、README
7. 脚手架脚本:`scripts/new-saas.ts` + 测试
8. 根 `package.json` 加 `new-saas` script

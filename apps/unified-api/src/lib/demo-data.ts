/**
 * Hardcoded demo data for the static-pages-first iteration.
 *
 * Everything in this file is fake sample content rendered to give the docs and
 * dashboard pages realistic structure. NONE of it comes from a database, the X
 * or Reddit APIs, Stripe, or a real session. When real functionality lands,
 * these constants are replaced with data fetched from the backend.
 *
 * Consumed by:
 *   - src/components/live-demo.tsx (try-it demo on the landing hero)
 *   - src/app/docs/page.tsx (endpoints, response samples, error codes)
 *   - src/app/(dashboard)/dashboard/page.tsx (api keys, usage, logs)
 *   - src/app/(marketing)/pricing/page.tsx (plans, rates, packs)
 */

export interface EndpointDoc {
  method: 'GET' | 'POST';
  path: string;
  description: string;
  params: string;
}

/** Sample results for the landing-page "try it" demo. The demo is fully
 * static — the "试一下" button does not hit the network; it picks one of
 * these canned result sets based on the selected source. Real acquisition
 * replaces this data in a later iteration. */
export interface DemoXResult {
  author: string;
  handle: string;
  avatarInitial: string;
  text: string;
  createdAt: string;
  views: string;
  replies: string;
  retweets: string;
  likes: string;
}

export interface DemoRedditResult {
  title: string;
  author: string;
  subreddit: string;
  score: string;
  comments: string;
  createdAt: string;
  excerpt: string;
}

export const DEMO_X_RESULTS: DemoXResult[] = [
  {
    author: 'Jane Doe',
    handle: 'janedoe',
    avatarInitial: 'J',
    text: 'I wish there was a single API for X and Reddit data. Stitching together 3 scrapers is eating my week.',
    createdAt: '2 小时前',
    views: '9.4K',
    replies: '7',
    retweets: '21',
    likes: '88',
  },
  {
    author: 'Marco S.',
    handle: 'marcobuilds',
    avatarInitial: 'M',
    text: 'paying $0.20 per 1K tweets adds up fast when you index a whole niche. Anyone found cheaper?',
    createdAt: '5 小时前',
    views: '3.1K',
    replies: '14',
    retweets: '6',
    likes: '42',
  },
  {
    author: 'Aisha K.',
    handle: 'aishaships',
    avatarInitial: 'A',
    text: 'unified JSON shapes across platforms would save me a weekend of glue code every month.',
    createdAt: '8 小时前',
    views: '1.8K',
    replies: '3',
    retweets: '9',
    likes: '27',
  },
];

export const DEMO_REDDIT_RESULTS: DemoRedditResult[] = [
  {
    title: 'What\'s the cheapest way to pull X + Reddit data for a sentiment dashboard?',
    author: 'u/startup_dreamer',
    subreddit: 'r/SaaS',
    score: '342',
    comments: '87',
    createdAt: '14 小时前',
    excerpt: 'I\'m burning $200/mo across two scraper APIs with totally different response shapes...',
  },
  {
    title: 'Show & tell: aggregator for X and Reddit in one query',
    author: 'u/indiehacker',
    subreddit: 'r/SideProject',
    score: '198',
    comments: '54',
    createdAt: '1 天前',
    excerpt: 'Finally got normalized JSON from both platforms. Writing this up if anyone\'s interested.',
  },
  {
    title: 'Anyone switched off the official X API to a third-party aggregator?',
    author: 'u/datagoblin',
    subreddit: 'r/dataengineering',
    score: '156',
    comments: '41',
    createdAt: '2 天前',
    excerpt: 'Cost dropped from $5/1K reads to ~$0.12/1K. Latency is comparable...',
  },
];

export interface ErrorDoc {
  status: number;
  code: string;
  description: string;
}

export interface PricingPlan {
  id: 'free' | 'pro' | 'scale';
  name: string;
  priceLabel: string;
  priceUnit: string;
  blurb: string;
  /** Credits included in the monthly subscription. */
  includedCredits: string;
  /** Per-credit overage rate once included credits are spent. */
  overagePerMillionCredits: string;
  concurrency: string;
  sla: string;
  /** Behaviour when included credits run out: hard-stop vs auto-metered. */
  overagePolicy: string;
  features: string[];
  highlighted: boolean;
  cta: string;
}

/** Per-endpoint credit cost. At the standard rate, $1 = 100,000 credits.
 * X results cost 12 credits each; Reddit results cost more because they are
 * scarcer and cost more to acquire at third-party aggregators. */
export interface CreditCost {
  source: 'X' | 'Reddit';
  endpoint: string;
  /** Credits consumed per returned item. */
  cost: string;
  /** Equivalent USD cost per 1,000 items at the Pro overage rate. Lets users
   * compare directly with competitors who price per-1K-results. */
  pricePerK: string;
  note: string;
}

/** Pay-as-you-go unit rates (apply once included credits run out, or for
 * top-up credit packs outside any subscription). Drives the standalone
 * "按量计费" card grid on /pricing. */
export interface PaygRate {
  source: 'X' | 'Reddit' | '通用';
  label: string;
  /** USD price per 1,000 returned items. */
  pricePerK: string;
  /** Same rate expressed in credits, for users who think in credits. */
  creditsPerItem: string;
  note: string;
}

/** Prepaid credit packs for users who want to top up outside a subscription.
 * Credits never expire. Drives the "充值 credits" cards on /pricing.
 *
 * Each card renders a fixed 4-row layout so the 5 packs line up row-by-row:
 *   1. price        — headline dollar amount ($10 … $200)
 *   2. baseCredits  — credits bought at the flat $10 / 1M rate
 *   3. bonusCredits — extra credits granted on top (— for the two smallest)
 *   4. totalCredits — baseCredits + bonusCredits, the actual delivered amount
 * `bonus` is the percentage ribbon (e.g. "+2% 赠送"). */
export interface CreditPack {
  price: string;
  baseCredits: string;
  bonusCredits: string;
  totalCredits: string;
  bonus?: string;
  highlighted?: boolean;
}

export interface ApiKeyRow {
  name: string;
  masked: string;
  createdAt: string;
}

export interface UsageStat {
  label: string;
  value: string;
}

export interface LogRow {
  time: string;
  endpoint: string;
  status: number;
  latencyMs: number;
}

/** Masked demo API key shown in the dashboard. No real secret. */
export const DEMO_USER_EMAIL = 'demo@unified.api';

export const DEMO_API_KEYS: ApiKeyRow[] = [
  {
    name: 'Production',
    masked: 'ua_live_••••••••••••••••wxyz',
    createdAt: '2026-07-12',
  },
];

export const DEMO_USAGE: UsageStat[] = [
  { label: '本月已用 credits', value: '1,500,000' },
  { label: '套餐包含 credits', value: '3,600,000' },
  { label: '剩余 credits', value: '2,100,000' },
];

/** Progress bar fill for the usage card: 1.5M / 3.6M ≈ 41.67%. */
export const DEMO_USAGE_PERCENT = 42;

export const DEMO_LOGS: LogRow[] = [
  { time: '2026-07-21 09:41:12', endpoint: 'POST /v1/x/search', status: 200, latencyMs: 412 },
  { time: '2026-07-21 09:38:55', endpoint: 'GET /v1/reddit/search', status: 200, latencyMs: 287 },
  { time: '2026-07-21 09:35:20', endpoint: 'POST /v1/x/search', status: 429, latencyMs: 18 },
  { time: '2026-07-21 09:30:07', endpoint: 'GET /v1/reddit/subreddits/startup/posts', status: 200, latencyMs: 344 },
  { time: '2026-07-21 09:22:49', endpoint: 'GET /v1/x/tweets/1840123456789', status: 200, latencyMs: 156 },
];

export const X_ENDPOINTS: EndpointDoc[] = [
  {
    method: 'POST',
    path: '/v1/x/search',
    description: '搜索 X 公开推文，支持高级搜索运算符与游标分页。',
    params: 'query (必填), searchType, cursor',
  },
  {
    method: 'GET',
    path: '/v1/x/users/:id',
    description: '按用户 ID 获取公开资料（昵称、关注者数、简介）。',
    params: 'id (路径必填)',
  },
  {
    method: 'GET',
    path: '/v1/x/tweets/:id',
    description: '按推文 ID 获取单条推文及互动指标。',
    params: 'id (路径必填)',
  },
];

export const REDDIT_ENDPOINTS: EndpointDoc[] = [
  {
    method: 'GET',
    path: '/v1/reddit/search',
    description: '在指定 subreddit 或全站搜索帖子。',
    params: 'q (必填), subreddit, sort, limit',
  },
  {
    method: 'GET',
    path: '/v1/reddit/subreddits/:name/posts',
    description: '列出某 subreddit 的帖子，支持排序与时间窗。',
    params: 'name (路径必填), sort, time, limit',
  },
  {
    method: 'GET',
    path: '/v1/reddit/posts/:id/comments',
    description: '获取某帖子的评论列表（树状展平）。',
    params: 'id (路径必填), limit',
  },
];

export const ERROR_CODES: ErrorDoc[] = [
  { status: 400, code: 'invalid_params', description: '请求参数缺失或格式错误。' },
  { status: 401, code: 'unauthorized', description: '未提供 API Key 或 Key 无效。' },
  { status: 404, code: 'not_found', description: '请求的资源（用户、推文、帖子）不存在。' },
  { status: 429, code: 'rate_limited', description: '超出套餐速率或额度，请稍后重试或升级。' },
];

/**
 * Sample JSON responses rendered verbatim in the docs page as code blocks.
 * Field shapes mirror server/xResearch.ts (XResearchTweet) and reddit.js so the
 * later backend can return this exact structure without breaking the docs.
 */
export const X_RESPONSE_SAMPLE = `{
  "query": "\\"I wish there was\\" app lang:en",
  "searchType": "Latest",
  "tweets": [
    {
      "id": "1840123456789",
      "url": "https://x.com/user/status/1840123456789",
      "text": "I wish there was an app that unified all these APIs...",
      "createdAt": "2026-07-20T08:11:00.000Z",
      "language": "en",
      "author": {
        "name": "Jane Doe",
        "screenName": "janedoe",
        "avatar": "https://cdn.example.com/avatar.jpg",
        "followers": 1240,
        "verified": false
      },
      "metrics": {
        "bookmarks": 12,
        "favorites": 88,
        "quotes": 3,
        "replies": 7,
        "retweets": 21,
        "views": 9420
      }
    }
  ],
  "nextCursor": "cursor_abc123"
}`;

export const REDDIT_RESPONSE_SAMPLE = `{
  "query": "side project ideas",
  "subreddit": "all",
  "posts": [
    {
      "id": "1abc23",
      "title": "What side project are you working on?",
      "author": "u/startup_dreamer",
      "subreddit": "startup",
      "url": "https://reddit.com/r/startup/comments/1abc23",
      "createdAt": "2026-07-19T14:32:00.000Z",
      "score": 342,
      "comments": 87,
      "text": "Curious what everyone is building this quarter..."
    }
  ]
}`;

export const PRICING_PLANS: PricingPlan[] = [
  {
    id: 'free',
    name: 'Free',
    priceLabel: '$0',
    priceUnit: '/月',
    blurb: '试用与小流量 demo，无需信用卡。',
    includedCredits: '60,000 credits',
    overagePerMillionCredits: '—',
    concurrency: '1 并发',
    sla: '无 SLA',
    overagePolicy: '额度用尽暂停',
    features: [
      '每月 60,000 credits（≈ 5K 条 X 或 1.6K 条 Reddit 帖）',
      '1 并发请求',
      '社区支持',
      '额度用尽即暂停，不产生费用',
    ],
    highlighted: false,
    cta: '免费开始',
  },
  {
    id: 'pro',
    name: 'Pro',
    priceLabel: '$29',
    priceUnit: '/月',
    blurb: '中小团队主力档位，超额自动按量计费。',
    includedCredits: '3,600,000 credits',
    overagePerMillionCredits: '$10',
    concurrency: '5 并发',
    sla: '99% SLA',
    overagePolicy: '超额自动按量计费',
    features: [
      '每月含 3.6M credits（≈ 30 万条 X）',
      '超额按量：X $0.12/千条 · Reddit $0.36/千条',
      '5 并发请求',
      '99% SLA · 优先队列',
      '邮件支持',
    ],
    highlighted: true,
    cta: '选择 Pro',
  },
  {
    id: 'scale',
    name: 'Scale',
    priceLabel: '$99',
    priceUnit: '/月',
    blurb: '大批量调用，更低超额单价。',
    includedCredits: '18,000,000 credits',
    overagePerMillionCredits: '$8',
    concurrency: '25 并发',
    sla: '99.9% SLA',
    overagePolicy: '超额自动按量计费',
    features: [
      '每月含 18M credits（≈ 150 万条 X）',
      '超额按量：X $0.096/千条 · Reddit $0.288/千条',
      '25 并发请求',
      '99.9% SLA · 专属额度',
      '工单 SLA 支持',
    ],
    highlighted: false,
    cta: '选择 Scale',
  },
];

/** Credit cost by endpoint. Drives the "how credits work" table on /pricing.
 *
 * Set to reflect real third-party acquisition costs (not intuition):
 *   - X / Twitter data is widely available from many aggregators and runs
 *     ~$0.05–0.20 / 1K items, so it is the cheapest — defined as 12 credits.
 *   - Reddit data is scarcer (fewer scrapers, heavier listing pages) and runs
 *     ~$0.70–3.40 / 1K items, roughly 5–10x X — so every Reddit result (post,
 *     search hit, comment) costs a flat 36 credits each.
 * Numbers are illustrative for the static iteration; exact multipliers get
 * tuned against real backend cost once acquisition is wired up. */
export const CREDIT_COSTS: CreditCost[] = [
  {
    source: 'X',
    endpoint: '/v1/x/search（每条返回）',
    cost: '12 credits',
    pricePerK: '$0.12 / 千条',
    note: '基准价：X 数据来源多、单价低',
  },
  {
    source: 'X',
    endpoint: '/v1/x/users/:id',
    cost: '12 credits',
    pricePerK: '$0.12 / 千次',
    note: '单次资料查询',
  },
  {
    source: 'X',
    endpoint: '/v1/x/tweets/:id',
    cost: '12 credits',
    pricePerK: '$0.12 / 千条',
    note: '单条推文查询',
  },
  {
    source: 'Reddit',
    endpoint: '/v1/reddit/search（每条返回）',
    cost: '36 credits',
    pricePerK: '$0.36 / 千条',
    note: 'Reddit 第三方采集单价约为 X 的 5–10 倍',
  },
  {
    source: 'Reddit',
    endpoint: '/v1/reddit/subreddits/:name/posts（每条）',
    cost: '36 credits',
    pricePerK: '$0.36 / 千条',
    note: '帖子列表按返回条数计',
  },
  {
    source: 'Reddit',
    endpoint: '/v1/reddit/posts/:id/comments（每条）',
    cost: '36 credits',
    pricePerK: '$0.36 / 千条',
    note: '评论与帖子同价，量大',
  },
];

/**
 * Pay-as-you-go unit rates — the headline per-1K prices shown on /pricing so
 * users can compare directly with competitors who all quote per-1K-results.
 * These rates apply both to subscription overage
 * (Pro/Scale) and to prepaid credit-pack usage. Rates are derived from the
 * credit model: $10 / 1M credits at the Pro tier, with the credit-per-item
 * weights in CREDIT_COSTS.
 */
export const PAYG_RATES: PaygRate[] = [
  {
    source: 'X',
    label: 'X 推文 / 用户',
    pricePerK: '$0.12 / 千条',
    creditsPerItem: '12 credits / 条',
    note: '搜索、资料、单条推文同价',
  },
  {
    source: 'Reddit',
    label: 'Reddit 帖子',
    pricePerK: '$0.36 / 千条',
    creditsPerItem: '36 credits / 条',
    note: 'subreddit 列表与搜索同价',
  },
  {
    source: 'Reddit',
    label: 'Reddit 评论',
    pricePerK: '$0.36 / 千条',
    creditsPerItem: '36 credits / 条',
    note: '评论与帖子同价',
  },
];

/**
 * Prepaid credit packs — buy once, use anytime, credits never expire. For
 * users who want to stay off a subscription or top up beyond their plan.
 * Base rate is flat at $10 / 1M credits; larger packs add bonus credits on
 * top ($50 +2%, $100 +3%). Drives the credit-pack card grid.
 *
 * Each pack renders four stacked rows (price / 数量 / 赠送 / 总计) so the packs
 * line up row-by-row for easy comparison.
 */
export const CREDIT_PACKS: CreditPack[] = [
  {
    price: '$10',
    baseCredits: '1,000,000 credits',
    bonusCredits: '—',
    totalCredits: '1,000,000 credits',
  },
  {
    price: '$20',
    baseCredits: '2,000,000 credits',
    bonusCredits: '—',
    totalCredits: '2,000,000 credits',
  },
  {
    price: '$50',
    baseCredits: '5,000,000 credits',
    bonusCredits: '+ 100,000 credits（$1）',
    totalCredits: '5,100,000 credits',
    bonus: '+2% 赠送',
  },
  {
    price: '$100',
    baseCredits: '10,000,000 credits',
    bonusCredits: '+ 300,000 credits（$3）',
    totalCredits: '10,300,000 credits',
    bonus: '+3% 赠送',
  },
];

/** A worked example showing how a mixed X+Reddit workload maps to credits,
 * rendered on /pricing so the model is concrete instead of abstract.
 * `cost` shows the dollar price IF this volume were billed at the Pro PAYG
 * rate (i.e. it's the overage cost, or the prepaid-pack cost — subscription
 * credits cover it without extra charge). */
export const CREDIT_EXAMPLE = {
  title: '一个真实工作量的费用示例',
  rows: [
    { item: 'X 搜索 5,000 条推文', credits: '60,000 credits', cost: '$0.60' },
    { item: 'Reddit 帖子 10,000 条', credits: '360,000 credits', cost: '$3.60' },
    { item: 'Reddit 评论 20,000 条', credits: '720,000 credits', cost: '$7.20' },
    { item: '合计', credits: '1,140,000 credits', cost: '$11.40' },
  ],
  conclusion: '这个工作量消耗 1,140,000 credits，按 Pro 标准价折合 $11.40。Pro 每月含 3,600,000 credits，可覆盖约 3 个这样的工作量。',
};

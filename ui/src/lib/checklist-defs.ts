/** Frontend mirror of the server-side fixed checklist definitions, used for the
 * read-only "检查项说明" tab in settings. Authoritative detection lives in the
 * backend (server/checklist.ts). */
export interface CheckItemInfo {
  key: string
  label: string
  description: string
  severity: 'high' | 'medium' | 'low'
}

export const CHECK_ITEMS: CheckItemInfo[] = [
  { key: 'readme', label: 'README', description: '存在 README.md 或 README 文档', severity: 'medium' },
  { key: 'nameVersion', label: '包名与版本', description: 'package.json 含 name 与 version 字段', severity: 'medium' },
  { key: 'devScript', label: 'dev 启动脚本', description: 'package.json 的 scripts 含 dev 或 start', severity: 'high' },
  { key: 'buildScript', label: 'build 构建脚本', description: 'package.json 的 scripts 含 build', severity: 'high' },
  { key: 'testScript', label: 'test 测试脚本', description: 'package.json 的 scripts 含 test', severity: 'medium' },
  { key: 'lintScript', label: 'lint 检查脚本', description: 'package.json 的 scripts 含 lint', severity: 'low' },
  { key: 'envExample', label: '.env.example', description: '存在 .env.example 或 .env.sample 环境变量样例', severity: 'medium' },
  { key: 'tsconfig', label: '类型定义', description: '存在 tsconfig.json', severity: 'medium' },
  { key: 'license', label: 'LICENSE', description: '存在 LICENSE 许可文件', severity: 'low' },
  { key: 'entryFile', label: '入口文件', description: '存在 src/index.ts、index.ts 或 lib/index.ts', severity: 'high' },
  { key: 'deploy', label: '部署配置', description: '已配置 Cloudflare Workers 部署', severity: 'medium' },
  { key: 'bin', label: 'bin 字段', description: 'package.json 含 bin 字段（可执行入口）', severity: 'high' },
  { key: 'pricing', label: '定价页', description: '存在定价相关文件（pricing）', severity: 'medium' },
  { key: 'auth', label: '认证模块', description: '存在认证相关文件（auth/login）', severity: 'medium' },
]

const ITEM_MAP: Record<string, CheckItemInfo> = Object.fromEntries(CHECK_ITEMS.map((i) => [i.key, i]))

export const ITEMS_BY_CATEGORY: Record<string, string[]> = {
  api: ['readme', 'nameVersion', 'devScript', 'buildScript', 'testScript', 'lintScript', 'envExample', 'tsconfig', 'deploy'],
  saas: ['readme', 'nameVersion', 'devScript', 'buildScript', 'testScript', 'envExample', 'tsconfig', 'deploy', 'pricing', 'auth'],
  library: ['readme', 'nameVersion', 'buildScript', 'testScript', 'lintScript', 'tsconfig', 'license', 'entryFile'],
  cli: ['readme', 'nameVersion', 'bin', 'buildScript', 'testScript', 'tsconfig'],
  app: ['readme', 'nameVersion', 'devScript', 'buildScript', 'testScript', 'lintScript', 'envExample', 'tsconfig', 'deploy'],
}

export const CATEGORY_LABELS: Record<string, string> = {
  api: 'API',
  saas: 'SaaS',
  library: 'Library',
  cli: 'CLI',
  app: 'App',
}

export function itemsForCategory(category: string): CheckItemInfo[] {
  return (ITEMS_BY_CATEGORY[category] || []).map((key) => ITEM_MAP[key]).filter(Boolean)
}

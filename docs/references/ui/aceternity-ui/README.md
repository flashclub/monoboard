# Aceternity UI 使用指南

- 官网：https://ui.aceternity.com/
- CLI 文档：https://ui.aceternity.com/docs/cli
- 公共工具配置：https://ui.aceternity.com/docs/add-utilities
- 价格与内容范围：https://ui.aceternity.com/pricing

## 它适合做什么

Aceternity UI 偏向完整的 React/Next.js 营销页面体验。除了单个组件，还提供可以组成页面的 Blocks 和 Templates。

适合参考：

- SaaS 或 API 产品官网的 Hero、功能介绍和 CTA
- Bento Grid、时间线、卡片、对比展示和定价区块
- 动态背景、文字效果、悬浮交互和滚动视差
- 开发者工具官网的代码块、终端、文件上传等展示

不建议直接用于：

- 需要高度统一、低装饰性的内部管理后台
- 没有确认购买权限的 Pro Block 或 Template
- 仅为了一个简单按钮而引入一组动画依赖

## 技术栈与内容类型

官方当前的主要技术栈是 React/Next.js、TypeScript、Tailwind CSS 和 Motion。内容分为：

- Components：单个功能或视觉组件，其中有免费内容
- Blocks：组合好的页面区块，很多属于付费内容
- Templates：较完整的网站模版，通常需要单独权限或订阅

选型前先确认页面标识，不要把“可以预览”理解成“可以免费复制”。

## 在 monorepo 中使用

下面用 `apps/example-saas` 代表具体 Next.js 项目。

### 1. 为目标项目初始化 shadcn

只有目标项目还没有 `components.json` 时才执行初始化：

```bash
pnpm dlx shadcn@latest init -c apps/example-saas
```

初始化会影响组件目录、CSS 变量、Tailwind 配置和 `cn` 工具。已有项目先查看现有配置，不要重复初始化或覆盖文件。

### 2. 注册 Aceternity 源

可以在目标项目的 `components.json` 中添加命名空间：

```json
{
  "registries": {
    "@aceternity": "https://ui.aceternity.com/registry/{name}.json"
  }
}
```

如果文件已有其他字段，只合并 `registries`，不要替换整个文件。

### 3. 搜索和预览

在安装前可以查看 registry：

```bash
pnpm dlx shadcn@latest search @aceternity -q "card" -c apps/example-saas
pnpm dlx shadcn@latest view @aceternity/bento-grid -c apps/example-saas
```

如果 CLI 版本不支持对应的搜索参数，直接使用官网组件目录，并以官网 CLI 文档的最新命令为准。

### 4. 安装到具体项目

例如安装 Bento Grid：

```bash
pnpm dlx shadcn@latest add @aceternity/bento-grid -c apps/example-saas
```

也可以使用组件页给出的完整 registry URL：

```bash
pnpm dlx shadcn@latest add https://ui.aceternity.com/registry/bento-grid.json -c apps/example-saas
```

每次只安装当前页面需要的组件，避免一次性引入大量未使用源码。

### 5. 检查依赖和生成文件

```bash
git diff -- apps/example-saas pnpm-lock.yaml
pnpm --filter ./apps/example-saas typecheck
```

重点检查：

- `motion`、图标库、粒子库等依赖是否真的需要
- 组件是否引用了示例图片、外部 URL 或占位文案
- 是否自动新增了 `lib/utils.ts`，并与已有 `cn` 函数重复
- 是否修改了 `globals.css` 或 Tailwind 配置
- 组件依赖的其他 Aceternity 组件是否一起安装

## 页面落地方法

建议按页面结构选组件，而不是先挑炫酷效果：

1. 先写清楚页面目标和主要 CTA。
2. 用普通布局完成信息层级。
3. Hero 最多选择一个主视觉效果。
4. 功能区块选择一种稳定的卡片或网格语言。
5. 最后再补充滚动、Hover 和文字动画。

引入后至少修改：

- 示例黑白配色和渐变色
- 字体、圆角、阴影、边框和间距
- 假文案、假数据和远程示例图片
- 固定高度以及只适配桌面的布局
- 与产品无关的装饰效果

## Next.js 注意事项

- 带 Motion、事件监听或状态的组件通常需要 `"use client"`
- 客户端边界保持在最小组件层，不要把整个页面改为客户端渲染
- 远程图片需要检查 `next.config` 的域名配置，最好替换成项目资产
- 浏览器 API 必须在客户端调用，避免服务端渲染时报错
- 重型背景和视差效果要在移动端进行降级

## 验收标准

- 360px 宽度下没有横向滚动
- Tab 键可以访问所有交互元素
- Hover 才能看到的信息，在触摸屏和键盘上也能访问
- `prefers-reduced-motion` 下没有强制视差和长动画
- Lighthouse 或浏览器 Performance 检查没有持续长任务
- 删除组件后，不再需要的依赖也一并删除

## 许可与付费内容

免费 Components、Pro Blocks 和 Templates 的使用范围不同。采用前要在对应页面和购买账户中确认权限，并保存来源链接。不要把付费源码提交到公开的参考资料目录；如果项目将开源，还要确认购买条款是否允许公开仓库包含源码。

## 采用记录模板

```md
### Bento Grid

- 来源：https://ui.aceternity.com/components/...
- 内容类型：Free Component / Pro Block / Template
- 采用日期：YYYY-MM-DD
- 使用位置：首页功能区
- 安装命令：pnpm dlx shadcn@latest add ...
- 本地文件：components/ui/bento-grid.tsx
- 新增依赖：motion
- 修改内容：设计 token、文案、响应式、reduced-motion
- 权限检查：免费 / 已购买 / 待确认
```


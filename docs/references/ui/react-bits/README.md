# React Bits 使用指南

- 官网：https://reactbits.dev/
- 组件索引：https://reactbits.dev/get-started/index
- 安装说明：https://reactbits.dev/get-started/installation
- 源码与许可：https://github.com/DavidHDev/react-bits

## 它适合做什么

React Bits 是 React 动效组件参考库，重点不是后台表单等基础控件，而是让产品页面更有表现力的视觉效果。

适合参考：

- 标题、数字、段落的进入和切换动画
- Aurora、粒子、光束、渐变等页面背景
- 卡片、菜单、光标和内容区的交互效果
- SaaS 官网首屏、产品功能展示、等待页和发布页

不建议用在：

- 高频操作的后台表格和复杂表单
- 一个页面同时叠加多种重型背景或 WebGL 效果
- 动画会妨碍阅读、点击或任务完成的核心流程

## 技术选择

React Bits 的组件通常提供四种组合：JavaScript 或 TypeScript，以及普通 CSS 或 Tailwind CSS。

本仓库后续的 Next.js 项目优先选择：

```text
TypeScript + Tailwind
```

这样更符合 Next.js 模版方向，也便于统一设计 token。不要直接执行 `pnpm add react-bits`：官网推荐的是把选中的组件源码安装或复制到项目中，而不是把整个站点当作单一 npm 依赖。

## 在 monorepo 中使用

下面用 `apps/example-saas` 代表具体 Next.js 项目。实际使用时替换为真实项目路径。

### 1. 选择组件

1. 在官网打开组件预览。
2. 检查组件属于文字动画、普通组件、动画还是背景。
3. 切换到 TypeScript 和 Tailwind 版本。
4. 先阅读依赖、Props 和示例，不要只看视觉预览。
5. 记录组件页面 URL，后面写入项目记录。

### 2. 安装组件

优先复制组件页面给出的最新命令。官网目前支持 shadcn CLI 和 jsrepo；使用 shadcn CLI 时可以把目标限制在具体 workspace：

```bash
pnpm dlx shadcn@latest add @react-bits/BlurText-TS-TW -c apps/example-saas
```

`BlurText-TS-TW` 只是格式示例，必须替换为组件页面显示的真实名称。

也可以从官网手动复制源码。手动复制时建议放在项目内部，例如：

```text
apps/example-saas/components/effects/blur-text.tsx
```

不要放进公共 `packages/`，除非至少两个真实项目已经采用并且 API 已经稳定。

### 3. 检查安装结果

安装后先检查变更，不要立即继续堆页面：

```bash
git diff -- apps/example-saas pnpm-lock.yaml
pnpm --filter ./apps/example-saas typecheck
```

重点确认：

- 新增了哪些运行时依赖
- 组件是否写入了预期目录
- CLI 是否改动了全局 CSS、Tailwind 配置或 `components.json`
- 是否覆盖了项目已有的工具函数

### 4. 在 Next.js 中接入

使用浏览器事件、动画、Canvas 或状态的组件通常需要客户端边界：

```tsx
"use client";

import BlurText from "@/components/effects/blur-text";

export function ProductHeadline() {
  return <BlurText text="Build one product at a time" />;
}
```

不要为了一个动画把整个页面都改成 Client Component。优先只在动画组件或一个很小的包装组件上使用 `"use client"`。

### 5. 改成项目自己的设计

至少完成这些修改：

- 把示例颜色替换为项目设计 token
- 把固定宽高改为适合当前区块的响应式尺寸
- 调整动画时长、延迟和触发条件
- 删除没有使用的 Props、依赖和演示内容
- 确保正文在动画失败时仍然可见
- 为低性能设备准备简单的静态效果

## 动效检查

上线前逐项验证：

- 开启 `prefers-reduced-motion: reduce` 后，内容仍可阅读和操作
- 页面切到后台后不会持续进行高消耗渲染
- 移动端没有明显掉帧、溢出或误触
- 动画不会造成布局跳动
- 装饰性 Canvas、SVG 或元素不被读屏器重复读取
- 首屏动画不会明显拖慢 LCP 或阻塞交互

## 许可注意

React Bits 当前使用 `MIT + Commons Clause`。可以用于个人和商业产品，但不能把这些组件本身单独销售、再授权、打包分发，或作为移植版本重新发布。复制实质性代码时保留版权和许可声明。

如果未来项目本身要开源，发布前必须再次核对当时的许可文本，避免把第三方组件整理成可再分发的独立组件库。

## 采用记录模板

在具体项目的设计记录中添加：

```md
### Blur Text

- 来源：https://reactbits.dev/...
- 采用日期：YYYY-MM-DD
- 使用位置：首页 Hero 标题
- 采用版本：TypeScript + Tailwind
- 本地文件：components/effects/blur-text.tsx
- 修改内容：颜色、速度、移动端降级、reduced-motion
- 许可检查：已检查 / 待检查
```


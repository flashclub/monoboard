# Uiverse 使用指南

- 官网：https://uiverse.io/
- 元素目录：https://uiverse.io/elements
- 开源集合：https://github.com/uiverse-io/galaxy

## 它适合做什么

Uiverse 是社区贡献的小型 UI 元素集合，适合快速寻找局部视觉和 CSS 交互灵感。

常见内容：

- Button 和 Hover 状态
- Card、产品卡片和个人资料卡片
- Input、Checkbox、Toggle 和表单片段
- Loader、Spinner 和进度状态
- Tooltip、背景 Pattern、玻璃和霓虹效果

它不适合直接决定整个产品的页面结构。一个页面从不同作者复制太多元素，通常会出现颜色、圆角、动画节奏和代码质量不一致。

## 可用格式

官网元素可以提供 HTML/CSS、Tailwind、React 或 Figma 形式。选择原则：

- Next.js 项目优先选择 React 或 Tailwind 版本
- 只有 HTML/CSS 时，把它改造成语义正确的 React 组件
- 只需要视觉稿时，可以复制到 Figma 做探索，不要因此假设代码已经落地
- 不要同时保留 CSS 和 Tailwind 两套重复实现

## 在项目中使用

下面用 `apps/example-saas` 代表具体 Next.js 项目。

### 1. 搜索元素

1. 按用途搜索，例如 `loading`、`toggle` 或 `card`。
2. 打开元素详情页，不要只从列表预览判断。
3. 测试默认、Hover、Focus、Active 和 Disabled 状态。
4. 检查作者代码是否包含 JavaScript、外部字体、图片或额外依赖。
5. 保存元素详情页 URL。

### 2. 选择代码格式

点击元素的 `Get code`，优先选择与目标项目一致的格式。

如果使用 React 版本，建议保存为项目内部组件：

```text
apps/example-saas/components/ui/animated-button.tsx
```

如果只有 HTML/CSS 版本，转换到 React 时至少检查：

- `class` 改为 `className`
- `for` 改为 `htmlFor`
- SVG 属性是否符合 JSX 命名
- Button 是否显式设置 `type="button"`
- Input 是否有可访问的 Label
- 不要使用没有实际作用的空链接

### 3. 隔离样式

社区元素经常使用 `.button`、`.card`、`.loader` 等通用类名。不要原样放进全局 CSS，否则容易污染其他页面。

优先选择其中一种方式：

```text
components/ui/animated-button.tsx
components/ui/animated-button.module.css
```

或者把样式转换成当前项目的 Tailwind 类。转换后删除原 CSS，不保留两份来源。

### 4. 接入设计系统

复制后必须统一：

- 用项目颜色 token 替换硬编码色值
- 使用项目字体，不加载作者示例字体
- 统一圆角、阴影、边框和间距
- 把固定像素尺寸改成适合真实内容的尺寸
- 补齐 Focus Visible、Disabled、Loading 和错误状态
- 将纯装饰元素设为不影响读屏

### 5. 验证

```bash
pnpm --filter ./apps/example-saas typecheck
pnpm --filter ./apps/example-saas lint
```

还要手动确认：

- 键盘可以完成同样的操作
- Focus 状态清晰可见
- 动画不会闪烁、眩晕或阻挡点击
- 真实长文案不会溢出
- 移动端没有依赖 Hover 的关键操作
- CSS 没有影响组件外部元素

## 代码审查重点

Uiverse 是社区内容，不应默认每个片段都达到生产质量。采用前检查：

- 是否使用无语义的 `div` 模拟 Button 或 Input
- 是否隐藏原生 Focus Outline 却没有替代样式
- 是否存在过大的 `box-shadow`、滤镜或无限动画
- 是否把尺寸、颜色和文本写死
- 是否包含不必要的绝对定位和过高 `z-index`
- 是否存在来源不明的外部资源

视觉效果合适但代码质量较差时，只参考效果并自行实现，不必强行保留原代码结构。

## Figma 用法

官网支持从元素页复制到 Figma。适合用于：

- 快速比较不同按钮或卡片方向
- 制作低成本的视觉探索稿
- 提取颜色、阴影和形状思路

进入正式设计稿后，要转换为项目自己的组件和变量，不能把互不一致的社区元素直接拼成设计系统。

## 许可注意

Uiverse 官网当前声明站内 UI 元素使用 MIT License，并标注可用于个人和商业用途。复用代码时仍应保留 MIT 要求的版权和许可声明，尤其是复制较完整或实质性代码时。图片、字体和外部资源需要分别确认来源，不能仅凭组件代码的许可推断这些资产也可复用。

## 采用记录模板

```md
### Animated Button

- 来源：https://uiverse.io/...
- 作者：...
- 采用日期：YYYY-MM-DD
- 原始格式：HTML/CSS / Tailwind / React / Figma
- 使用位置：注册页主要按钮
- 本地文件：components/ui/animated-button.tsx
- 修改内容：语义、Focus、颜色 token、移动端动画
- 外部资源：无 / 已替换 / 待检查
- 许可检查：已检查 / 待检查
```

# Octop Bots Theme

[English](#english) | [中文](#中文)

<a id="english"></a>

## English

A shadcn-crafted three-column Bots workspace theme for Octop, focused on
experts and 100% aligned with the Octop console UI.

- Three columns: expert sidebar, chat stage, inspector panel, plus a
  far-right feature rail for files / git / terminal / trajectory.
- Adaptive composer tags, compact-model toolbar, dock panels with plain
  inspector-style headers, settings console modal, and more.
- Built with React 19, Tailwind CSS v4, and the `@base-ui/react` component
  set; ships as a complete Octop frontend (not a CSS skin).

### Install

Requires Node.js >= 20 and a running Octop server (default port 8088).

```bash
cd themes/octop-bots
npm install
npm run build
```

Then copy the theme directory (with `theme.json`, `preview.svg`, and the
built `dist/`) into your Octop themes directory:

```bash
mkdir -p ~/.octop/themes
cp -R themes/octop-bots ~/.octop/themes/octop-bots
```

Open Octop → Settings → Themes, click **Use** on _Octop Bots_, and refresh.

### Develop

```bash
npm run dev        # Vite dev server; /api and /ws proxy to 127.0.0.1:8088
npm run typecheck  # tsc -b
npm run test       # vitest
```

The workspace has two packages: `packages/app` (the frontend) and
`packages/ui` (shared shadcn-style components, published as `@octop/ui`).

### Layout

```
packages/app/    React frontend (Vite + Tailwind v4)
packages/ui/     Shared UI kit (@octop/ui)
theme.json       Octop runtime manifest
preview.svg      Theme preview image
```

`npm run build` writes `index.html` and assets into `dist/`, which matches
the `entry` declared in `theme.json`. Build output is not committed.

<a id="中文"></a>

## 中文

基于 shadcn 打造的三栏式 Bots 工作台主题,把重点聚焦到专家,与 Octop 控制台界面 100% 对齐。

- 三栏布局:专家侧栏、会话主舞台、检查器面板,另有最右侧功能栏(文件 / Git / 终端 / 执行轨迹)。
- 自适应的输入区标签、窄屏模型选择、带纯标题风格头部的停靠面板、设置中心弹窗等。
- 基于 React 19、Tailwind CSS v4 与 `@base-ui/react` 组件库;是完整的 Octop 前端(非纯 CSS 皮肤)。

### 安装

需要 Node.js >= 20 与运行中的 Octop 服务(默认端口 8088)。

```bash
cd themes/octop-bots
npm install
npm run build
```

然后把主题目录(含 `theme.json`、`preview.svg` 与构建产物 `dist/`)复制到 Octop 主题目录:

```bash
mkdir -p ~/.octop/themes
cp -R themes/octop-bots ~/.octop/themes/octop-bots
```

打开 Octop → 设置 → 主题,点击 _Octop Bots_ 的「使用」,刷新页面即可。

### 开发

```bash
npm run dev        # Vite 开发服务器;/api 与 /ws 代理到 127.0.0.1:8088
npm run typecheck  # tsc -b
npm run test       # vitest
```

工作区包含两个包:`packages/app`(前端)与 `packages/ui`(共享 shadcn 风格组件,包名 `@octop/ui`)。

### 目录结构

```
packages/app/    React 前端(Vite + Tailwind v4)
packages/ui/     共享 UI 组件库(@octop/ui)
theme.json       Octop 运行时清单
preview.svg      主题预览图
```

`npm run build` 会把 `index.html` 与资源写入 `dist/`,与 `theme.json` 声明的
`entry` 一致。构建产物不提交到仓库。

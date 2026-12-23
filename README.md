# doc4nestjs

[![NPM version](https://img.shields.io/npm/v/doc4nestjs?style=for-the-badge)](https://www.npmjs.com/package/doc4nestjs) [![License: MIT](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](npm/LICENSE)

NestJS 的 Swagger UI 增强工具，支持 Express、Fastify 和 `@nestjs/platform-node` 适配器，提供功能强大的 API 文档界面。

本仓库是一个 pnpm workspace，包含两个包：

| 目录 | 包名 | 说明 |
| --- | --- | --- |
| [`web/`](web/) | `nextdoc4j-ui-react` | React 前端源码，构建后作为 npm 包的内置 UI |
| [`npm/`](npm/) | `doc4nestjs` | 发布到 npm 的 NestJS 插件 |

普通使用者的安装与接入说明见 [`npm/README.md`](npm/README.md)。

## 开发环境

- Node.js 20.10+
- pnpm 10.12.4（见根 [`package.json`](package.json) 的 `packageManager`）

在仓库根目录安装依赖：

```bash
pnpm install
```

## 目录结构

```text
doc4nestjs/
├── package.json              # workspace 根脚本
├── pnpm-workspace.yaml       # 声明 web、npm 两个 workspace 包
├── web/                      # React 前端源码与测试
│   ├── src/                  # 页面、功能、组件、样式与工具
│   ├── tests/                # Vitest 测试
│   └── dist/                 # 前端构建产物（不提交）
└── npm/                      # doc4nestjs npm 包
    ├── src/                  # 插件 TypeScript 源码
    ├── dist/                 # 编译产物
    ├── scripts/              # UI 复制与品牌替换脚本
    ├── images/               # README 示意图
    ├── ui/                   # 内置 UI 构建产物（从 web/dist 复制）
    └── README.md             # 使用者接入说明
```

## 常用命令

所有命令都在仓库根目录执行。

### 安装依赖

```bash
pnpm install
```

### 开发前端

```bash
pnpm dev
```

启动 Vite 开发服务器，默认地址 <http://localhost:5777>。开发服务器的 `/api` 请求会按 [`web/.env.development`](web/.env.development) 代理到后端；默认单体后端为 `https://single-demo.nextdoc4j.top/`，网关后端为 `http://localhost:9000`。

### 构建

```bash
# 构建前端 + npm 插件
pnpm build

# 只构建前端到 web/dist
pnpm build:web

# 只构建 npm 插件（会先复制 web/dist 到 npm/ui）
pnpm build:npm

# 只复制 UI 到 npm/ui
pnpm build:ui

# 单独执行品牌替换
pnpm patch:ui
```

`pnpm build:npm` 会依次执行：

1. `build:ui`：把 `web/dist` 复制到 `npm/ui`，若不存在则报错；
2. `patch:ui`：将构建产物中的 `Nextdoc4j v` 替换为 `doc4nestjs v`；
3. `build:server`：编译 `npm/src` 到 `npm/dist`，并生成 `.d.ts`。

> 发布包必须包含 `npm/ui`，否则运行时会报 `NextDoc4j UI build not found`。

### 检查与测试

```bash
# 前端 + 插件类型检查
pnpm typecheck

# 前端 ESLint
pnpm lint

# 前端 Vitest
pnpm test

# 前端完整检查：typecheck + lint + test + format:check，外加插件类型检查
pnpm check

# Prettier 格式化 / 检查
pnpm format
pnpm format:check
```

## npm 包开发与打包

插件源码位于 `npm/src`：

| 文件 | 职责 |
| --- | --- |
| `src/index.ts` | 公开导出 |
| `src/types.ts` | 公开类型 |
| `src/config.ts` | 前缀、配置与服务校验 |
| `src/document.ts` | 文档加载、`x-nextdoc4j` 注入与全局前缀处理 |
| `src/response.ts` | Express / Fastify / Node 响应处理 |
| `src/static.ts` | 静态资源挂载 |
| `src/setup.ts` | 路由注册与 UI 挂载 |

在根目录构建插件：

```bash
pnpm build:npm
```

在本机生成 tgz：

```bash
cd npm
npm pack --pack-destination <目标目录>
```

打包时会执行 `prepack`，确保 `npm/ui` 存在。发布文件由 [`npm/package.json`](npm/package.json) 的 `files` 字段控制：`ui`、`dist`、`images`。

本地联调时，如果目标项目使用 `file:./doc4nestjs-2.0.0-beta.1.tgz` 依赖，覆盖 tgz 后需要重新执行 `pnpm add ./doc4nestjs-2.0.0-beta.1.tgz` 才能刷新 integrity。

## 前端与插件的构建衔接

前端不直接发布，它的生产构建产物会被复制成 npm 包的内置 UI：

```text
web/dist  --copy-ui.mjs-->  npm/ui  --npm pack-->  doc4nestjs-2.0.0.tgz
```

因此修改前端源码后，需要重新执行：

```bash
pnpm build
```

再重新打包 npm 包，最终使用者才能拿到更新后的 UI。

`copy-ui.mjs` 支持通过 `NEXTDOC4J_UI_DIST` 指定其它前端构建目录：

```bash
NEXTDOC4J_UI_DIST=/path/to/dist pnpm build:ui
```

## 品牌替换

前端源码中的展示文案包含 `Nextdoc4j v`。复制到 `npm/ui` 时，`patch-ui-brand.mjs` 会递归处理文本资源，将其替换为 `doc4nestjs v`。

支持的文件扩展名：`.js`、`.mjs`、`.cjs`、`.html`、`.css`、`.json`、`.svg`、`.txt`。

## 全局前缀说明

插件直接向底层 HTTP 适配器注册路由，不会自动继承 NestJS 的 `app.setGlobalPrefix()`。应用设置全局前缀时，调用 `Doc4Nestjs` 时应把第三个参数设为相同值：

```ts
app.setGlobalPrefix('t')

await Doc4Nestjs(
  app,
  [{ name: '默认文档', url: '/api-json' }],
  '/t',
)
```

此时 UI 入口为 `/t/doc.html`。插件会在拉取文档时补上全局前缀，并在 UI 挂载路径与全局前缀一致时剥离文档 paths 中的前缀，避免在线调试请求重复拼接。

## 分支与提交

当前开发分支为 `2.x`，远端为：

```text
origin  https://github.com/jkhuangfu/doc4nestjs.git
```

推送：

```bash
git push origin 2.x
```

### 同步上游 NextDoc4j UI

`web/` 通过 `git subtree` 关联 [`NextDoc4j/nextdoc4j`](https://github.com/NextDoc4j/nextdoc4j) 仓库 `master` 分支的 `nextdoc4j-ui` 目录（split 分支 `ui-only`）。后续同步在仓库根目录执行（macOS / Linux / Windows Git Bash 均适用）：

```bash
./scripts/pull-upstream-ui.sh
```

脚本会自动更新上游缓存、split 出 `ui-only`、执行 `git subtree pull --prefix=web --squash`，并在合并期间备份/恢复本地 `web/.env.development`，最后运行 `pnpm install` 与 `pnpm check`。若只需同步不检查，加 `--skip-check`：

```bash
./scripts/pull-upstream-ui.sh --skip-check
```

Windows PowerShell 也可使用等价脚本 `scripts/pull-upstream-ui.ps1`（`pwsh ./scripts/pull-upstream-ui.ps1`）；环境变量 `UPSTREAM_URL`、`UPSTREAM_BRANCH`、`UPSTREAM_DIR` 可覆盖默认上游配置。

同步完成后检查变更并提交：

```bash
git status --short
git add -A
git commit -m "chore: 同步上游 NextDoc4j UI"
```

## 许可证

[MIT](npm/LICENSE)

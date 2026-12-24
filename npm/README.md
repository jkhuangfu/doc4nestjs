# doc4nestjs

[![NPM version](https://img.shields.io/npm/v/doc4nestjs?style=for-the-badge)](https://www.npmjs.com/package/doc4nestjs) [![License: MIT](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](https://github.com/jkhuangfu/doc4nestjs/blob/2.x/npm/LICENSE) [![GitHub issues](https://img.shields.io/github/issues/jkhuangfu/doc4nestjs?style=for-the-badge)](https://github.com/jkhuangfu/doc4nestjs/issues)

> [中文](#中文文档) | [English](#english)

## 中文文档

`doc4nestjs` 是 NestJS 的 Swagger UI 增强工具，兼容 Express、Fastify 与 `@nestjs/platform-node`（NodeAdapter）适配器。接入后访问 `/doc.html` 即可查看接口文档、浏览实体模型、在线调试接口、配置全局认证与参数，并导出离线文档。

Web UI 由 [@NextDoc4j](https://github.com/NextDoc4j) 开源提供，在此致谢。

### 📦 安装

```bash
# 安装核心依赖
npm install doc4nestjs @nestjs/swagger

# 使用 Fastify 适配器时额外安装
npm install @fastify/static

# 使用 @nestjs/platform-node 适配器时额外安装
npm install @nestjs/platform-node
```

### 🔄 兼容矩阵

按所选适配器安装对应的额外依赖：

| 适配器                                 | 额外依赖                |
| -------------------------------------- | ----------------------- |
| Express                                | `express`               |
| Fastify                                | `@fastify/static`       |
| `@nestjs/platform-node`（NodeAdapter） | `@nestjs/platform-node` |

使用 Fastify 时，请确保 `@fastify/static` 与 Fastify 版本匹配：

| @fastify/static | Fastify |
| --------------- | ------- |
| `^8.x`          | `^5.x`  |
| `^7.x`          | `^4.x`  |
| `^5.x`          | `^3.x`  |
| `^2.x`          | `^2.x`  |
| `^1.x`          | `^1.x`  |

### 🚀 使用

#### 参数说明

```ts
Doc4Nestjs(app, services, options?)
```

- **第 1 个参数 `app`**：`NestFactory.create()` 返回的应用实例，需使用 Express、Fastify 或 `@nestjs/platform-node` 适配器。
- **第 2 个参数 `services`**：文档服务列表（非空数组），每项包含：

| 字段       | 用途                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------ |
| `name`     | 分组显示名称                                                                               |
| `document` | OpenAPI 文档对象或返回该文档的函数，通常由 `SwaggerModule.createDocument()` 生成           |
| `url`      | 文档访问路径，建议使用以 `/` 开头的根相对路径（如 `/api-json`），并用作分组路由片段        |

首项为主文档，所有服务均显示在分组列表中。`document` 与 `url` 至少提供其一；需要分组切换时请提供 `url`。

- **第 3 个参数 `options`（可选）**：UI 与文档扩展配置，常用字段如下：

| 字段              | 用途                                                                                                                  |
| ----------------- | --------------------------------------------------------------------------------------------------------------------- |
| `title`           | 浏览器标签页标题                                                                                                      |
| `brand`           | 页面标题、Logo 与页脚文本，详见下方“品牌与页脚”                                                                       |
| `extensions`      | 写入 OpenAPI `x-nextdoc4j` 扩展的自定义配置，例如 `markdown` 补充说明文档                                             |
| `useGlobalPrefix` | 是否采用 `app.setGlobalPrefix()` 设置的全局前缀作为 UI 挂载与文档处理前缀，默认 `false`；**须与 `SwaggerModule.setup()` 的 `useGlobalPrefix` 保持一致** |
| `auth`            | 访问鉴权开关与密码配置，详见下方“访问鉴权”                                                                             |

传 `useGlobalPrefix: true` 时，插件会读取 `app.setGlobalPrefix()` 的值（如 `/prefix`），将 UI 挂载到 `/prefix/doc.html`，并在拉取文档时补齐前缀、剥离文档 `paths` 中的前缀，避免在线调试时重复拼接（如 `/prefix/prefix/xxx`）。保持默认 `false` 时，UI 挂载在 `/doc.html`，不做前缀拼接与剥离。

> ⚠️ `useGlobalPrefix` 必须与 `SwaggerModule.setup()` 中的取值一致，否则 UI 挂载路径与 Swagger 实际暴露的文档地址将不匹配。

#### 访问鉴权

启用后，访问 `/doc.html` 以及 UI 静态资源、API 文档接口都会重定向至 `auth/doclogin.html`，输入正确密码后方可进入：

```ts
await Doc4Nestjs(app, services, {
  auth: { password: 'your-password' },
})
```

也可以只传 `auth: true`，密码从环境变量 `NEXTDOC4J_AUTH_PASSWORD`（或 `DOC4NESTJS_AUTH_PASSWORD`）读取；省略 `auth` 或传 `false` 则不启用鉴权。`auth` 对象还支持 `enabled`、`cookieName`（默认 `doc4nestjs_auth`）与 `maxAge`（单位：秒，默认 `43200`）。

密码校验通过后，服务端签发 `HttpOnly; SameSite=Lax` 会话 Cookie，后续访问无需重复登录。会话令牌是保存在服务端内存（`auth.sessions`）中的随机值，服务重启或超过 `maxAge` 后自动失效。访问 `/doclogout.html`（或 `/doc.html?action=logout`）可退出登录：注销服务端会话、清除 Cookie，并跳转至带「已安全退出」提示的登录页。

#### 在应用中生成文档

```ts
import { NestFactory } from '@nestjs/core'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import { Doc4Nestjs } from 'doc4nestjs'
import { AppModule } from './app.module'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)

  const config = new DocumentBuilder()
    .setTitle('Cats example')
    .setDescription('The cats API description')
    .setVersion('1.0')
    .addTag('cats')
    .build()

  const document = SwaggerModule.createDocument(app, config)

  await Doc4Nestjs(app, [{ name: 'Cats API', document, url: '/cats' }])

  await app.listen(3000)
}

bootstrap()
```

启动后访问 [http://127.0.0.1:3000/doc.html](http://127.0.0.1:3000/doc.html)。

若应用设置了全局前缀，且 `SwaggerModule.setup()` 启用了 `useGlobalPrefix: true`，则需同步传入该选项：

```ts
app.setGlobalPrefix('t')
SwaggerModule.setup('api', app, document, { useGlobalPrefix: true })

await Doc4Nestjs(app, [{ name: 'Cats API', url: '/api-json' }], { useGlobalPrefix: true })
```

此时文档入口为 `/t/doc.html`，插件会自动处理文档拉取与调试地址的全局前缀。若 `SwaggerModule.setup()` 未启用 `useGlobalPrefix`（如 `SwaggerModule.setup('api', app, document, { useGlobalPrefix: false })`），则 `Doc4Nestjs` 也应省略该选项（默认 `false`），UI 仍挂载在 `/doc.html`，不做前缀拼接与剥离。

#### 复用已有的 Swagger JSON

项目若已通过 `SwaggerModule.setup()` 暴露 JSON 文档，可直接传 `url`：

```ts
SwaggerModule.setup('api', app, document, {
  jsonDocumentUrl: 'api-json',
})

await Doc4Nestjs(app, [{ name: '默认文档', url: '/api-json' }])
```

`url` 建议使用以 `/` 开头的根相对路径（如 `/api-json`）；它同时用作分组路由片段，请勿省略。

#### 多文档 / 多服务

首项作为主文档，所有服务均显示在分组列表中：

```ts
await Doc4Nestjs(app, [
  { name: '用户服务', url: '/api-json' },
  { name: '订单服务', url: '/api1-json' },
])
```

打开页面后，可在左侧“接口文档”中切换“全部接口”、标签分组以及各个服务。

### 🖼️ UI 预览图

首页展示文档概览、接口指标与快捷入口：

![首页与接口指标](https://raw.githubusercontent.com/jkhuangfu/doc4nestjs/2.x/npm/images/1.png)

接口详情页展示接口树、请求参数、响应结果与在线调试控制台：

![接口详情与在线调试](https://raw.githubusercontent.com/jkhuangfu/doc4nestjs/2.x/npm/images/2.png)

### 📖 页面功能

#### 首页

首页展示文档标题、版本、OpenAPI 版本与服务地址，以及 API 端点总数、实体模型数量、标签分组数量与 HTTP 请求方法分布，并提供以下快捷入口：

- 接口文档：浏览全部 API 接口与请求定义
- 实体模型：查看 Schema 数据结构与字段约束
- 全局认证：配置 Bearer Token 与 API Key
- 全局参数：统一注入公共 Header 与 Query 参数
- 文档导出：下载离线 HTML、Markdown 或 OpenAPI 规范
- 其它文档：查阅补充说明文档

#### 接口文档

左侧按服务、标签与接口组织导航，顶部支持 `Ctrl + K` 搜索。进入接口详情后可查看和测试：

- `Params` / `Body` / `Headers` / `Cookies`
- 前置处理、后置处理
- 实时响应、格式化、原始响应、图片响应
- 头信息、实际请求、控制台输出

#### 文档管理

- **全局认证**：依据 OpenAPI 的 `securitySchemes` 配置 Bearer Token、API Key 等凭据，并在调试请求时自动注入。
- **全局参数**：统一配置公共 Header 与 Query 参数；多服务模式下可选择“全部服务默认”或“当前服务”。

配置保存在浏览器中，刷新页面后依然生效。

#### 实体模型

展示 `components.schemas` 中的结构体、枚举及字段说明，可展开查看字段类型、约束与引用关系。

#### 文档导出

支持按范围选择接口，导出为 Word（`.docx`）、PDF（`.pdf`）、Markdown（`.md`）、HTML（`.html`）及 OpenAPI 规范（`.json`）。多服务模式下可选择全部服务、指定服务或跨服务精细筛选。

#### 其它文档与偏好设置

若文档包含 `x-nextdoc4j.markdown`，顶部会出现“其它文档”入口，用于查看补充说明文档：

```ts
await Doc4Nestjs(app, services, {
  extensions: {
    markdown: [
      {
        group: '接入指南',
        displayName: 'README.md',
        content: '# 接入说明\n请先申请令牌。',
      },
    ],
  },
})
```

右上角设置中可调整主题、标签页恢复、菜单展开方式、接口分组概览与调试草稿缓存，并可清理本地缓存。

### 🎨 品牌与页脚

通过 `brand` 配置页面标题、Logo 和页脚文本：

```ts
await Doc4Nestjs(app, [{ name: 'Cats API', document, url: '/cats' }], {
  title: 'API 文档',
  brand: {
    title: 'Cats API',
    logo: '/logo.png',
    footerText: 'Copyright © 2027 [版权所有](https://example.com)',
  },
})
```

- `title`：浏览器标签页标题。
- `brand.title`：页面显示标题；未设置时使用 OpenAPI 的 `info.title`。
- `brand.logo`：页面 Logo，可使用 URL 或 data URI。
- `brand.footerText`：页脚文本，支持 Markdown 风格的 HTTP 链接。

> [中文](#中文文档) | [English](#english)

---

## English

`doc4nestjs` is an enhanced Swagger UI for NestJS, supporting Express, Fastify and `@nestjs/platform-node` (NodeAdapter). Once integrated, visit `/doc.html` to browse API operations and entity models, debug requests online, configure global authentication and parameters, and export offline documentation.

The Web UI is open-sourced by [@NextDoc4j](https://github.com/NextDoc4j).

### 📦 Installation

```bash
# Install core dependencies
npm install doc4nestjs @nestjs/swagger

# Required for the Fastify adapter
npm install @fastify/static

# Required for the @nestjs/platform-node adapter
npm install @nestjs/platform-node
```

### 🔄 Compatibility Matrix

Install the additional dependency required by your adapter:

| Adapter                               | Additional dependency   |
| ------------------------------------- | ----------------------- |
| Express                               | `express`               |
| Fastify                               | `@fastify/static`       |
| `@nestjs/platform-node` (NodeAdapter) | `@nestjs/platform-node` |

When using Fastify, make sure `@fastify/static` matches the Fastify version:

| @fastify/static | Fastify |
| --------------- | ------- |
| `^8.x`          | `^5.x`  |
| `^7.x`          | `^4.x`  |
| `^5.x`          | `^3.x`  |
| `^2.x`          | `^2.x`  |
| `^1.x`          | `^1.x`  |

### 🚀 Usage

#### Parameters

```ts
Doc4Nestjs(app, services, options?)
```

- **1st parameter `app`**: the NestJS application instance returned by `NestFactory.create()`, using the Express, Fastify or `@nestjs/platform-node` adapter.
- **2nd parameter `services`**: a non-empty array of document services. Each item accepts:

| Field      | Purpose                                                                                            |
| ---------- | -------------------------------------------------------------------------------------------------- |
| `name`     | Group display name                                                                                 |
| `document` | OpenAPI document object or a factory returning one, typically from `SwaggerModule.createDocument()` |
| `url`      | Document access path, preferably root-relative (e.g. `/api-json`); also used as the group route segment |

The first item is the main document; all services appear in the group list. Provide at least one of `document` or `url`; specify `url` when group switching is needed.

- **3rd parameter `options` (optional)**: UI and document extension settings. Common fields:

| Field             | Purpose                                                                                                                  |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `title`           | Browser tab title                                                                                                        |
| `brand`           | Displayed title, logo and footer text; see "Branding and footer" below                                                   |
| `extensions`      | Custom values injected into the OpenAPI `x-nextdoc4j` extension, such as `markdown` documents                            |
| `useGlobalPrefix` | Whether to use the NestJS global prefix for UI mounting and document handling, default `false`; **must match `SwaggerModule.setup()`'s `useGlobalPrefix`** |
| `auth`            | Access authentication settings; see "Access authentication" below                                                       |

With `useGlobalPrefix: true`, the plugin reads the value set by `app.setGlobalPrefix()` (e.g. `/prefix`), mounts the UI at `/prefix/doc.html`, prepends the prefix when fetching documents and strips it from document `paths` to avoid duplicated debug paths such as `/prefix/prefix/xxx`. With the default (`false`), the UI mounts at `/doc.html` with no prefix rewriting.

> ⚠️ Keep `useGlobalPrefix` in sync with the value passed to `SwaggerModule.setup()`; otherwise the UI mount path will not match the URL where Swagger actually serves the document.

#### Access authentication

When enabled, visiting `/doc.html`, its static assets or the API document endpoints redirects to `auth/doclogin.html`, where a valid password is required:

```ts
await Doc4Nestjs(app, services, {
  auth: { password: 'your-password' },
})
```

Alternatively, pass `auth: true` to read the password from `NEXTDOC4J_AUTH_PASSWORD` (or `DOC4NESTJS_AUTH_PASSWORD`); omitting `auth` or passing `false` disables authentication. The `auth` object also supports `enabled`, `cookieName` (default `doc4nestjs_auth`) and `maxAge` (seconds, default `43200`).

After a successful password check, the server issues an `HttpOnly; SameSite=Lax` session cookie, so subsequent requests need no re-authentication. Session tokens are random values held in server memory (`auth.sessions`) and expire on restart or after `maxAge`. Visit `/doclogout.html` (or `/doc.html?action=logout`) to sign out: the server session is invalidated, the cookie is cleared, and the login page is displayed with a "signed out" notice.

#### Generate a document in the app

```ts
import { NestFactory } from '@nestjs/core'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import { Doc4Nestjs } from 'doc4nestjs'
import { AppModule } from './app.module'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)

  const config = new DocumentBuilder()
    .setTitle('Cats example')
    .setDescription('The cats API description')
    .setVersion('1.0')
    .addTag('cats')
    .build()

  const document = SwaggerModule.createDocument(app, config)

  await Doc4Nestjs(app, [{ name: 'Cats API', document, url: '/cats' }])

  await app.listen(3000)
}

bootstrap()
```

Open [http://127.0.0.1:3000/doc.html](http://127.0.0.1:3000/doc.html).

If the app uses a global prefix and `SwaggerModule.setup()` enables `useGlobalPrefix: true`, pass the same option to `Doc4Nestjs`:

```ts
app.setGlobalPrefix('t')
SwaggerModule.setup('api', app, document, { useGlobalPrefix: true })

await Doc4Nestjs(app, [{ name: 'Cats API', url: '/api-json' }], { useGlobalPrefix: true })
```

The UI entry is now `/t/doc.html`, and the plugin automatically handles the global prefix for both document fetching and debug URLs. If `SwaggerModule.setup()` does not enable `useGlobalPrefix` (e.g. `{ useGlobalPrefix: false }`), leave `useGlobalPrefix` unset (`false`) on `Doc4Nestjs`; the UI stays at `/doc.html` with no prefix rewriting.

#### Reuse an existing Swagger JSON

If the project already exposes a JSON document through `SwaggerModule.setup()`, pass its `url` directly:

```ts
SwaggerModule.setup('api', app, document, {
  jsonDocumentUrl: 'api-json',
})

await Doc4Nestjs(app, [{ name: 'Default', url: '/api-json' }])
```

Use a root-relative `url` such as `/api-json`; it is also used as the group route segment, so do not omit it.

#### Multiple documents

The first service is the main document; all services appear in the group list:

```ts
await Doc4Nestjs(app, [
  { name: 'User Service', url: '/api-json' },
  { name: 'Order Service', url: '/api1-json' },
])
```

Use the left sidebar ("API documentation") to switch between all operations, tag groups and individual services.

### 🖼️ UI Preview

The home page displays document metadata, API metrics and quick actions:

![Home page and API metrics](https://raw.githubusercontent.com/jkhuangfu/doc4nestjs/2.x/npm/images/1.png)

The operation page displays the navigation tree, request parameters, response results and the live debugging console:

![Operation details and live debugging](https://raw.githubusercontent.com/jkhuangfu/doc4nestjs/2.x/npm/images/2.png)

### 📖 UI Features

#### Home

The home page shows the document title, version, OpenAPI version and server URL, along with operation, model and tag counts plus the HTTP method distribution, with quick actions for:

- API documentation
- Entity models
- Global authentication
- Global parameters
- Document export
- Other documents

#### API documentation

The sidebar organizes services, tags and operations; press `Ctrl + K` to search. On the operation page you can inspect and test:

- `Params`, `Body`, `Headers`, `Cookies`
- pre/post processors
- live, formatted, raw and image responses
- headers, actual request and console output

#### Document management

- **Global auth**: configure Bearer Token, API Key and other credentials based on OpenAPI `securitySchemes`; automatically injected into debug requests.
- **Global parameters**: configure shared headers and query parameters; choose global defaults or the current service in multi-service mode.

Configuration is stored in the browser and persists across page reloads.

#### Entity models

Displays structures, enums and their field descriptions from `components.schemas`, including field types, constraints and references.

#### Export

Select operations by scope and export to Word (`.docx`), PDF (`.pdf`), Markdown (`.md`), HTML (`.html`) or OpenAPI JSON (`.json`). In multi-service mode, export all services, selected services or fine-grained cross-service selections.

#### Other documents and preferences

If the document contains `x-nextdoc4j.markdown`, an "Other documents" entry appears in the top bar:

```ts
await Doc4Nestjs(app, services, {
  extensions: {
    markdown: [
      {
        group: 'Guide',
        displayName: 'README.md',
        content: '# Getting started\nRequest a token first.',
      },
    ],
  },
})
```

The top-right settings panel controls the theme, tab restoration, menu expansion, group overview and debug draft cache, and lets you clear the local cache.

### 🎨 Branding and footer

Configure the displayed title, logo and footer text via `brand`:

```ts
await Doc4Nestjs(app, [{ name: 'Cats API', document, url: '/cats' }], {
  title: 'API Documentation',
  brand: {
    title: 'Cats API',
    logo: '/logo.png',
    footerText: 'Copyright © 2027 [All rights reserved](https://example.com)',
  },
})
```

- `title`: browser tab title.
- `brand.title`: displayed title; defaults to `info.title`.
- `brand.logo`: logo URL or data URI.
- `brand.footerText`: footer text with Markdown-style HTTP links.

> [中文](#中文文档) | [English](#english)

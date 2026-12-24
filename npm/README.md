# doc4nestjs

[![NPM version](https://img.shields.io/npm/v/doc4nestjs?style=for-the-badge)](https://www.npmjs.com/package/doc4nestjs) [![License: MIT](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](https://github.com/jkhuangfu/doc4nestjs/blob/2.x/npm/LICENSE) [![GitHub issues](https://img.shields.io/github/issues/jkhuangfu/doc4nestjs?style=for-the-badge)](https://github.com/jkhuangfu/doc4nestjs/issues)

> [中文](#中文文档) | [English](#english)

## 中文文档

NestJS 的 Swagger UI 增强工具，支持 Express、Fastify 和 @nestjs/platform-node（NodeAdapter）适配器，提供功能强大的 API 文档界面。接入后访问 `/doc.html` 即可查看接口文档、浏览实体模型、在线调试接口、配置全局认证与参数，并导出离线文档。感谢 [@NextDoc4j](https://github.com/NextDoc4j) 开源提供的 Web UI。


### 📦 安装

```bash
# 安装依赖
npm install doc4nestjs @nestjs/swagger

# 使用 Fastify 适配器时还需安装
npm install @fastify/static

# 使用 @nestjs/platform-node 适配器时还需安装
npm install @nestjs/platform-node
```

### 🔄 兼容矩阵

不同适配器需要的额外依赖如下：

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
Doc4Nestjs(app, services, prefix?, options?)
```

- **第 1 个参数 `app`**：NestJS 应用实例，即 `NestFactory.create()` 返回的 `app`，需支持 Express、Fastify 或 `@nestjs/platform-node` 适配器。
- **第 2 个参数 `services`**：文档服务列表（非空数组）。每项包含：

| 字段       | 用途                                                                         |
| ---------- | ---------------------------------------------------------------------------- |
| `name`     | 分组显示名称                                                                 |
| `document` | OpenAPI 文档对象或返回文档的函数，可由 `SwaggerModule.createDocument()` 生成 |
| `url`      | 文档访问路径，建议以 `/` 开头，例如 `/api-json`；同时作为分组路由片段        |

第一项为主文档，所有项都会出现在分组列表中。`document` 和 `url` 至少提供其一；若需分组切换，建议同时提供 `url`。

- **第 3 个参数 `prefix`（可选）**：UI 的挂载路径，默认 `/`。首尾的 `/` 会自动补齐。

  > 插件直接注册到底层 HTTP 适配器，不会自动继承 `app.setGlobalPrefix()` 的全局前缀。因此当应用设置了 `app.setGlobalPrefix("t")` 时，这里应传同一个值 `/t`，使 UI（`/t/doc.html`）与全局前缀保持一致。

- **第 4 个参数 `options`（可选）**：UI 与文档扩展配置，常用字段如下：

| 字段           | 用途                                                                                 |
| -------------- | ------------------------------------------------------------------------------------ |
| `title`        | 浏览器标签页标题                                                                     |
| `brand`        | 页面标题、Logo 与页脚文本，详见下方“品牌与页脚”                                      |
| `extensions`   | 写入 OpenAPI `x-nextdoc4j` 扩展的自定义配置，例如 `markdown` 补充说明文档            |
| `globalPrefix` | NestJS 全局前缀，默认自动读取 `app.setGlobalPrefix()` 的值；自动读取失败时可手动指定 |
| `auth`         | 访问鉴权开关与密码配置，详见下方“访问鉴权”                                           |

若第三个参数已设为全局前缀值（如 `/t`），插件会自动读取该前缀：拉取文档时补上前缀，并剥离文档 paths 中的前缀，避免在线调试请求重复拼接（如 `/t/t/xxx`）。只有自动读取失败时才需要显式传 `options.globalPrefix`。

#### 访问鉴权

开启后，访问 `/doc.html`（以及 UI 静态资源、API 文档接口）会重定向到 `auth/doclogin.html`，输入正确密码才可进入：

```ts
await Doc4Nestjs(app, services, '/', {
  auth: { password: 'your-password' },
})
```

也可以只传 `auth: true`，密码从环境变量 `NEXTDOC4J_AUTH_PASSWORD`（或 `DOC4NESTJS_AUTH_PASSWORD`）读取；不传 `auth` 或传 `false` 则不启用鉴权。`auth` 对象另支持 `enabled`、`cookieName`（默认 `doc4nestjs_auth`）、`maxAge`（秒，默认 `43200`）。密码校验通过后签发 HttpOnly 会话 Cookie，后续访问无需重复输入。

登录凭证是服务端内存中的随机会话令牌（保存在 `auth.sessions`），以 `HttpOnly; SameSite=Lax` Cookie 下发；服务重启或超过 `maxAge` 后自动失效。退出登录访问 `/doclogout.html`（或 `/doc.html?action=logout`），会注销服务端会话、清除 Cookie 并跳转到带「已安全退出」提示的登录页。

#### 直接生成文档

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

  await Doc4Nestjs(app, [{ name: 'Cats API', document, url: '/cats' }], '/')

  await app.listen(3000)
}

bootstrap()
```

启动后访问 [http://127.0.0.1:3000/doc.html](http://127.0.0.1:3000/doc.html)。

若应用设置了全局前缀，第三个参数传入相同的值即可：

```ts
app.setGlobalPrefix('t')
// Swagger 通过 useGlobalPrefix: true 暴露 JSON
SwaggerModule.setup('api', app, document, { useGlobalPrefix: true })

await Doc4Nestjs(app, [{ name: 'Cats API', url: '/api-json' }], '/t')
```

此时文档入口为 `/t/doc.html`，插件会自动处理文档拉取与调试地址的全局前缀。

#### 复用已有的 Swagger JSON

如果项目已通过 `SwaggerModule.setup()` 暴露 JSON 文档，可以直接传 `url`：

```ts
SwaggerModule.setup('api', app, document, {
  jsonDocumentUrl: 'api-json',
})

await Doc4Nestjs(app, [{ name: '默认文档', url: '/api-json' }], '/')
```

`url` 建议使用以 `/` 开头的根相对路径，例如 `/api-json`；它同时作为分组路由片段，不要省略。

#### 多文档 / 多服务

第一个服务作为主文档，所有服务都会出现在分组列表中：

```ts
await Doc4Nestjs(
  app,
  [
    { name: '用户服务', url: '/api-json' },
    { name: '订单服务', url: '/api1-json' },
  ],
  '/',
)
```

打开页面后，可在左侧“接口文档”中切换“全部接口”、标签分组以及各个服务。

### 🖼️ UI 预览图

首页展示文档概览、接口指标和快速入口：

![首页与接口指标](https://raw.githubusercontent.com/jkhuangfu/doc4nestjs/2.x/npm/images/1.png)

接口详情页展示接口树、请求参数、响应结果与在线调试控制台：

![接口详情与在线调试](https://raw.githubusercontent.com/jkhuangfu/doc4nestjs/2.x/npm/images/2.png)

### 📖 页面功能

#### 首页

首页可以查看文档标题、版本、OpenAPI 版本和服务地址，以及 API 端点总数、实体模型数量、标签分组数量和 HTTP 请求方法分布，并提供以下快速入口：

- 接口文档：浏览全部 API 接口与请求定义
- 实体模型：查看 Schema 数据结构与字段约束
- 全局认证：配置 Bearer Token 与 API Key
- 全局参数：统一注入公共 Header 与 Query 参数
- 文档导出：下载离线 HTML、Markdown 或规范
- 其它文档：查阅补充说明文档

#### 接口文档

左侧按服务、标签和接口组织导航，顶部支持 `Ctrl + K` 搜索。进入某个接口后可查看和测试：

- `Params` / `Body` / `Headers` / `Cookies`
- 前置处理、后置处理
- 实时响应、格式化、原始响应、图片响应
- 头信息、实际请求、控制台输出

#### 文档管理

- **全局认证**：根据 OpenAPI 中的 `securitySchemes` 配置 Bearer Token、API Key 等凭据，并在调试请求时自动注入。
- **全局参数**：统一配置公共 Header 与 Query 参数；多服务模式下可选择“全部服务默认”或“当前服务”。

配置保存在浏览器中，刷新页面后仍然有效。

#### 实体模型

展示 OpenAPI `components.schemas` 中的结构体、枚举及其字段说明，可展开查看字段类型、约束和引用关系。

#### 文档导出

支持按范围选择接口，并导出为 Word 文档（`.docx`）、PDF 文档（`.pdf`）、Markdown（`.md`）、HTML 网页（`.html`）和 OpenAPI 规范（`.json`）。多服务模式下可选择全部服务、按服务选择或跨服务细选。

#### 其它文档与偏好设置

如果文档包含 `x-nextdoc4j.markdown`，顶部会出现“其它文档”入口，用于查看补充说明文档：

```ts
await Doc4Nestjs(app, services, '/', {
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

右上角设置中可调整主题、标签页恢复、菜单展开方式、接口分组概览、调试草稿缓存，并可清理本地缓存。

### 🎨 品牌与页脚

通过 `brand` 配置页面标题、Logo 和页脚文本：

```ts
await Doc4Nestjs(app, [{ name: 'Cats API', document, url: '/cats' }], '/', {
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

Enhanced Swagger UI for NestJS, supporting Express, Fastify and @nestjs/platform-node (NodeAdapter) adapters. It provides a powerful API documentation UI. Thanks to [@NextDoc4j](https://github.com/NextDoc4j) for the open-source Web UI.


### 📦 Installation

```bash
# Install the package
npm install doc4nestjs @nestjs/swagger

# For Fastify adapter, also install:
npm install @fastify/static

# For @nestjs/platform-node adapter, also install:
npm install @nestjs/platform-node
```

### 🔄 Compatibility Matrix

Additional dependencies for each adapter:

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
Doc4Nestjs(app, services, prefix?, options?)
```

- **1st parameter `app`**: the NestJS application instance returned by `NestFactory.create()`, using the Express, Fastify or `@nestjs/platform-node` adapter.
- **2nd parameter `services`**: a non-empty list of document services. Each item contains:

| Field      | Purpose                                                                                                  |
| ---------- | -------------------------------------------------------------------------------------------------------- |
| `name`     | Group display name                                                                                       |
| `document` | OpenAPI document object or a factory returning one, typically from `SwaggerModule.createDocument()`      |
| `url`      | Document access path, preferably root-relative such as `/api-json`; also used as the group route segment |

The first item is the main document; all items appear in the group list. Provide at least one of `document` or `url`; include `url` when group switching is needed.

- **3rd parameter `prefix` (optional)**: the UI mount path, default `/`. Leading and trailing `/` are added automatically.

  > The plugin registers routes directly on the underlying HTTP adapter and does not inherit the NestJS global prefix automatically. Therefore, when the app uses `app.setGlobalPrefix("t")`, pass the same value `/t` here so the UI (`/t/doc.html`) stays aligned with the global prefix.

- **4th parameter `options` (optional)**: UI and document extension settings. Common fields:

| Field          | Purpose                                                                                                            |
| -------------- | ------------------------------------------------------------------------------------------------------------------ |
| `title`        | Browser tab title                                                                                                  |
| `brand`        | Displayed title, logo and footer text; see "Branding and footer" below                                             |
| `extensions`   | Custom values injected into the OpenAPI `x-nextdoc4j` extension, such as `markdown` documents                      |
| `globalPrefix` | NestJS global prefix; read automatically from `app.setGlobalPrefix()`. Set manually only when auto-detection fails |

When the third parameter is set to the global prefix value (such as `/t`), the plugin reads the prefix automatically: it applies the prefix when fetching documents and strips it from document paths, preventing duplicated debug request paths such as `/t/t/xxx`. Pass `options.globalPrefix` only if auto-detection fails.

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

  await Doc4Nestjs(app, [{ name: 'Cats API', document, url: '/cats' }], '/')

  await app.listen(3000)
}

bootstrap()
```

Open [http://127.0.0.1:3000/doc.html](http://127.0.0.1:3000/doc.html).

If the app uses a global prefix, pass the same value as the third parameter:

```ts
app.setGlobalPrefix('t')
// Expose Swagger JSON with useGlobalPrefix: true
SwaggerModule.setup('api', app, document, { useGlobalPrefix: true })

await Doc4Nestjs(app, [{ name: 'Cats API', url: '/api-json' }], '/t')
```

The UI entry is now `/t/doc.html`, and the plugin automatically handles the global prefix for document fetching and debug URLs.

#### Reuse an existing Swagger JSON

If the project already exposes a JSON document via `SwaggerModule.setup()`, pass its `url` directly:

```ts
SwaggerModule.setup('api', app, document, {
  jsonDocumentUrl: 'api-json',
})

await Doc4Nestjs(app, [{ name: 'Default', url: '/api-json' }], '/')
```

Use a root-relative `url` such as `/api-json`; it is also used as the group route segment.

#### Multiple documents

The first service is the main document; all services appear in the group list:

```ts
await Doc4Nestjs(
  app,
  [
    { name: 'User Service', url: '/api-json' },
    { name: 'Order Service', url: '/api1-json' },
  ],
  '/',
)
```

Use the left sidebar to switch between all operations, tag groups and individual services.

### 🖼️ UI Preview

The home page shows document metadata, API metrics and quick actions:

![Home page and API metrics](https://raw.githubusercontent.com/jkhuangfu/doc4nestjs/2.x/npm/images/1.png)

The operation page shows the navigation tree, request parameters, live response and debug console:

![Operation details and live debugging](https://raw.githubusercontent.com/jkhuangfu/doc4nestjs/2.x/npm/images/2.png)

### 📖 UI Features

#### Home

The home page shows the document title, version, OpenAPI version and server URL, plus operation/model/tag counts and HTTP method distribution, with quick actions for:

- API documentation
- Entity models
- Global authentication
- Global parameters
- Document export
- Other documents

#### API documentation

The sidebar organizes services, tags and operations; press `Ctrl + K` to search. The operation page supports:

- `Params`, `Body`, `Headers`, `Cookies`
- pre/post processors
- live, formatted, raw and image responses
- headers, actual request and console output

#### Document management

- **Global auth**: configure Bearer Token, API Key and other credentials from OpenAPI `securitySchemes`; injected into debug requests.
- **Global parameters**: configure shared headers and query parameters; choose global defaults or the current service in multi-service mode.

Configuration is stored in the browser.

#### Entity models

Displays structures, enums and their fields from `components.schemas`, including field types, constraints and references.

#### Export

Export by scope to Word (`.docx`), PDF (`.pdf`), Markdown (`.md`), HTML (`.html`) and OpenAPI JSON (`.json`). In multi-service mode choose all services, selected services or fine-grained cross-service operations.

#### Other documents and preferences

If the document contains `x-nextdoc4j.markdown`, an "Other documents" entry appears:

```ts
await Doc4Nestjs(app, services, '/', {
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

The top-right settings panel controls theme, tab restoration, menu expansion, group overview, debug draft cache and local cache cleanup.

### 🎨 Branding and footer

```ts
await Doc4Nestjs(app, [{ name: 'Cats API', document, url: '/cats' }], '/', {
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

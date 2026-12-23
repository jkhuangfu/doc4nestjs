# doc4nestjs

[![NPM version](https://img.shields.io/npm/v/doc4nestjs?style=for-the-badge)](https://www.npmjs.com/package/doc4nestjs) [![License: MIT](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](https://github.com/jkhuangfu/doc4nestjs/blob/2.x/npm/LICENSE) [![GitHub issues](https://img.shields.io/github/issues/jkhuangfu/doc4nestjs?style=for-the-badge)](https://github.com/jkhuangfu/doc4nestjs/issues)

Enhanced Swagger UI for NestJS, supporting Express, Fastify and @nestjs/platform-node (NodeAdapter) adapters. It provides a powerful API documentation UI. Thanks to [@NextDoc4j](https://github.com/NextDoc4j) for the open-source Web UI.

> [中文](https://github.com/jkhuangfu/doc4nestjs/blob/2.x/npm/README.md)

## 📦 Installation

```bash
# Install the package
npm install doc4nestjs @nestjs/swagger

# For Fastify adapter, also install:
npm install @fastify/static

# For @nestjs/platform-node adapter, also install:
npm install @nestjs/platform-node
```

## 🔄 Compatibility Matrix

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

## 🚀 Usage

### Parameters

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

### Generate a document in the app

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

### Reuse an existing Swagger JSON

If the project already exposes a JSON document via `SwaggerModule.setup()`, pass its `url` directly:

```ts
SwaggerModule.setup('api', app, document, {
  jsonDocumentUrl: 'api-json',
})

await Doc4Nestjs(app, [{ name: 'Default', url: '/api-json' }], '/')
```

Use a root-relative `url` such as `/api-json`; it is also used as the group route segment.

### Multiple documents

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

## 🖼️ UI Preview

The home page shows document metadata, API metrics and quick actions:

![Home page and API metrics](https://raw.githubusercontent.com/jkhuangfu/doc4nestjs/2.x/npm/images/1.png)

The operation page shows the navigation tree, request parameters, live response and debug console:

![Operation details and live debugging](https://raw.githubusercontent.com/jkhuangfu/doc4nestjs/2.x/npm/images/2.png)

## 📖 UI Features

### Home

The home page shows the document title, version, OpenAPI version and server URL, plus operation/model/tag counts and HTTP method distribution, with quick actions for:

- API documentation
- Entity models
- Global authentication
- Global parameters
- Document export
- Other documents

### API documentation

The sidebar organizes services, tags and operations; press `Ctrl + K` to search. The operation page supports:

- `Params`, `Body`, `Headers`, `Cookies`
- pre/post processors
- live, formatted, raw and image responses
- headers, actual request and console output

### Document management

- **Global auth**: configure Bearer Token, API Key and other credentials from OpenAPI `securitySchemes`; injected into debug requests.
- **Global parameters**: configure shared headers and query parameters; choose global defaults or the current service in multi-service mode.

Configuration is stored in the browser.

### Entity models

Displays structures, enums and their fields from `components.schemas`, including field types, constraints and references.

### Export

Export by scope to Word (`.docx`), PDF (`.pdf`), Markdown (`.md`), HTML (`.html`) and OpenAPI JSON (`.json`). In multi-service mode choose all services, selected services or fine-grained cross-service operations.

### Other documents and preferences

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

## 🎨 Branding and footer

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

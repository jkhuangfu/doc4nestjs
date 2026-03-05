## Description

NestJS 的 Swagger UI 增强工具.同时支持 Express 和 Fastify 两种主流 HTTP 适配器. 感谢 [@NextDoc4j](https://github.com/NextDoc4j) 开源提供的webui.

[![NPM version](https://img.shields.io/npm/v/doc4nestjs?style=for-the-badge)](https://www.npmjs.com/package/doc4nestjs) [![License: MIT](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE) [![GitHub issues](https://img.shields.io/github/issues/jkhuangfu/nestjs-knife4j-plus?style=for-the-badge)](https://github.com/jkhuangfu/doc4nestjs/issues)

## 📦 Installation

```bash
# Install the package
npm install doc4nestjs @nestjs/swagger

# For Fastify adapter, also install:
npm install @fastify/static
```

## 🔄 Compatibility Matrix

| @fastify/static version | Fastify version |
| ----------------------- | --------------- |
| `^8.x`                  | `^5.x`          |
| `^7.x`                  | `^4.x`          |
| `^5.x`                  | `^3.x`          |
| `^2.x`                  | `^2.x`          |
| `^1.x`                  | `^1.x`          |

## 🚀 Usage

```typescript
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger'
import { Doc4Nestjs } from 'doc4nestjs'

// To use this with Fastify, first install @fastify/static. Please ensure version compatibility.

async function bootstrap() {
  const options = new DocumentBuilder()
    .setTitle('Cats example')
    .setDescription('The cats API description')
    .setVersion('1.0')
    .addTag('cats')
    .build()
  const document = SwaggerModule.createDocument(app, options)
  // 如果想自定义访问路径前缀，需要在 Swagger 配置中开启全局前缀（useGlobalPrefix:true）同时 Doc4Nestjs 也需要配置全局前缀(Doc4Nestjs第三个参数为前缀)
  // app.setGlobalPrefix('customerPrefix')
  SwaggerModule.setup('api', app, document)

  Doc4Nestjs(app, [
    {
      name: '2.0 version',
      url: `/api-json`,
    },
  ])
  await app.listen(3000)
}
```

启动后访问 [http://127.0.0.1:3000/doc.html](http://127.0.0.1:3000/doc.html)

如果设置了全局前缀 `customerPrefix`, 则在 Doc4Nestjs UI 中访问路径为 `/customerPrefix/doc.html`

### UI预览图

![Preview](./images/2.png)
![Preview](./images/1.png)
![Preview](./images/3.png)
![Preview](./images/4.png)


import type { INestApplication } from '@nestjs/common';
/**
 * 服务配置接口
 */
export interface Service {
    /** 服务名称 */
    name: string;
    /**
     * OpenAPI JSON 地址，通常为 Swagger 配置的路径 + '-json'
     * @example 如果 Swagger 访问路径为 '/api'，则 OpenAPI JSON 地址为 '/api-json'
     */
    url: string;
}
/**
 * 配置Doc4n
 *
 * @param app - NestFactory.create() 创建的应用实例 (支持 Express / Fastify)
 * @param services - Doc4Nestjs 多服务配置数组，每项需实现 {@link Service} 接口
 * @param prefix - Doc4Nestjs 访问UI 路径前缀，默认 '/'，可自定义路径前缀
 * @example
 * ```typescript
 * // in main.ts
 *
 * import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger";
 * import { Doc4Nestjs, type Service } from 'doc4nestjs';
 * // To use this with Fastify, first install `@fastify/static`. Please ensure version compatibility.
 *
 * async function bootstrap() {
 *   const app = await NestFactory.create(AppModule);
 *   const config = new DocumentBuilder()
 *     .setTitle("API")
 *     .setDescription("API接口文档")
 *     .build();
 *   const document = SwaggerModule.createDocument(app, config);
 *   // 如果想同步使用全局前缀，需要在 Swagger 配置中开启全局前缀（useGlobalPrefix:true）同时 Doc4Nestjs 也需要配置全局前缀
 *   // 服务启动文件中配置app.setGlobalPrefix("customerPrefix");
 *
 *   SwaggerModule.setup("api", app, document, { useGlobalPrefix:true });
 *   await Doc4Nestjs(app, [
 *     {
 *       name: '用户服务',
 *       url: '/api-json'
 *     }
 *   ],'customPrefix');
 *   await app.listen(3000);
 * }
 * bootstrap();
 * ```
 */
export declare function Doc4Nestjs(app: INestApplication, services: Service[], prefix?: string): Promise<void>;

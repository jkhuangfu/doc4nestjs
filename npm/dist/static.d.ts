import type { INestApplication } from '@nestjs/common';
/**
 * 根据 HTTP 适配器挂载构建后的 UI 静态资源。
 * Mounts the built UI static assets according to the HTTP adapter.
 *
 * @param app - Nest 应用实例 / Nest application instance
 * @param type - 适配器类型：express / fastify / node / Adapter type: express / fastify / node
 * @param server - 底层 HTTP server 实例 / Underlying HTTP server instance
 * @param uiRoot - UI 构建目录 / UI build directory
 * @param uiPrefix - 带尾斜杠的挂载前缀 / Mount prefix with trailing slash
 * @param staticPrefix - 去掉尾斜杠的静态前缀 / Static prefix without trailing slash
 * @throws 当适配器不支持或缺少必要方法时 / When the adapter is unsupported or required methods are missing
 */
export declare function mountStaticAssets(app: INestApplication, type: string, server: any, uiRoot: string, uiPrefix: string, staticPrefix: string): Promise<void>;

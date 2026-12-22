import type { INestApplication } from '@nestjs/common';
import type { Service, SetupOptions } from './types';
/**
 *
 * @param app - Nest 应用实例 / Nest application instance
 * @param services - UI 中展示的文档；第一个为主文档 / Documents shown in the UI; the first one is the main document
 * @param prefix - UI 挂载路径，默认 `/` / UI mount path, `/` by default
 * @param options - 浏览器标题与 `x-nextdoc4j` 配置 / Browser title and `x-nextdoc4j` config
 *
 * @example
 * ```ts
 * await nextdoc4jSetup(app, [{ name: 'API', document: documentFactory }], '/docs', {
 *   brand: { footerText: 'Copyright © 2027 版权所有' },
 * })
 * ```
 */
export declare function nextdoc4jSetup(app: INestApplication, services: readonly Service[], prefix?: string, options?: SetupOptions): Promise<void>;
export declare const Doc4Nestjs: typeof nextdoc4jSetup;

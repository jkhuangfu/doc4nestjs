import type { OpenApiDocument, Service, SetupOptions } from './types';
/**
 * 为根相对文档地址补上 NestJS 全局前缀。
 * 避免应用调用 setGlobalPrefix() 后，fetch service.url 命中 404。
 * Prefixes a root-relative document URL with the NestJS global prefix.
 *
 * @param url - 原始文档地址 / Raw document URL
 * @param globalPrefix - 全局前缀 / Global prefix
 * @returns 补上前缀后的地址 / URL with the global prefix applied
 */
export declare function withGlobalPrefix(url: string, globalPrefix: string): string;
/**
 * 当 UI 挂载路径与 NestJS 全局前缀一致时，剥离文档 paths 中的全局前缀。
 * 前端以 UI 部署目录作为 API base，若文档 paths 仍含全局前缀会导致调试请求重复拼接（/t/t/xxx）。
 * Strips the global prefix from document paths when the UI is mounted under the same prefix.
 *
 * @param document - OpenAPI 文档 / OpenAPI document
 * @param globalPrefix - NestJS 全局前缀 / NestJS global prefix
 * @param uiPrefix - UI 挂载路径 / UI mount path
 * @returns 处理后的文档 / Processed document
 */
export declare function stripGlobalPrefixFromPaths(document: OpenApiDocument, globalPrefix: string, uiPrefix: string): OpenApiDocument;
/**
 * 获取服务的 OpenAPI 文档，来源为内联 document 或远程 url，并注入配置。
 * Resolves a service's document from an inline document or a remote url, then injects config.
 *
 * @param service - 服务配置 / Service configuration
 * @param options - 注入配置 / Injection options
 * @param request - 当前请求，用于解析相对 url / Current request, used to resolve relative urls
 * @param globalPrefix - NestJS 全局前缀，用于拉取相对 url / NestJS global prefix used for relative urls
 * @returns 最终的 OpenAPI 文档 / Final OpenAPI document
 * @throws 当文档无效或远程加载失败时 / When the document is invalid or remote loading fails
 */
export declare function getDocument(service: Service, options: SetupOptions, request?: any, globalPrefix?: string): Promise<OpenApiDocument>;

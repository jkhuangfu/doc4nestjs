import type { Service, SetupOptions } from './types';
/**
 * 标准化 UI 挂载前缀，保证以 `/` 开头和结尾；拒绝非法字符与路径穿越。
 * Normalizes the UI mount prefix to start and end with `/`; rejects invalid characters and traversal.
 *
 * @param prefix - 原始前缀 / Raw prefix
 * @returns 标准化后的前缀，根路径返回 `/` / Normalized prefix, `/` for root
 * @throws 当前缀不是字符串或包含非法字符时 / When prefix is not a string or contains invalid characters
 */
export declare function normalizePrefix(prefix: unknown): string;
/**
 * 校验并规范化 setup 配置对象。
 * Validates and normalizes the setup options object.
 *
 * @param options - 用户配置 / User options
 * @returns 通过校验的配置对象 / The validated options object
 * @throws 当配置不是对象或字段类型错误时 / When options is not an object or a field has the wrong type
 */
export declare function normalizeOptions(options: SetupOptions): SetupOptions;
/**
 * 校验服务数组，确保每项有名称且提供 document 或 url，并修剪 url。
 * Validates the service array, ensuring each item has a name and a document or url, and trims urls.
 *
 * @param services - 服务列表 / Service list
 * @returns 校验后的服务列表 / Validated service list
 * @throws 当数组为空或某项配置非法时 / When the array is empty or an item is invalid
 */
export declare function validateServices(services: readonly Service[]): Service[];
/**
 * 解析构建产物的 UI 目录，确认其中的 index.html 存在。
 * Resolves the built UI directory and confirms its index.html exists.
 *
 * @returns 有效的 UI 根目录 / Valid UI root directory
 * @throws 当找不到 index.html 时 / When index.html cannot be found
 */
export declare function resolveUiRoot(): string;
/**
 * 从请求中安全推导来源地址，清洗 Host 与转发协议头。
 * Safely derives the origin from a request, sanitizing Host and forwarded protocol headers.
 *
 * @param request - HTTP 请求对象 / HTTP request object
 * @returns 形如 `http(s)://host` 的来源地址 / Origin string like `http(s)://host`
 */
export declare function origin(request: any): string;

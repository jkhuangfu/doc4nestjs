/**
 * 以 JSON 形式发送响应，并禁用缓存。
 * Sends a JSON response with caching disabled.
 *
 * @param res - HTTP 响应对象 / HTTP response object
 * @param body - 响应体 / Response body
 * @param code - 状态码，默认 200 / Status code, defaults to 200
 */
export declare function json(res: any, body: unknown, code?: number): void;
/**
 * 将错误以 500 JSON 响应返回；响应已不可用时静默忽略。
 * Replies with a 500 JSON error; silently ignores when the response is unusable.
 *
 * @param res - HTTP 响应对象 / HTTP response object
 * @param error - 原始错误 / Original error
 */
export declare function fail(res: any, error: unknown): void;
/**
 * 将 HTML 中的 `<title>` 替换为指定标题，并对标题做 HTML 转义。
 * Replaces the `<title>` in HTML with the given title, HTML-escaped.
 *
 * @param html - 原始 HTML / Original HTML
 * @param title - 浏览器标题，可为空 / Browser title, may be omitted
 * @returns 替换标题后的 HTML / HTML with the title replaced
 */
export declare function withTitle(html: string, title?: string): string;
/**
 * 以 HTML 形式发送 UI 入口页。
 * Sends the UI entry page as HTML.
 *
 * @param res - HTTP 响应对象 / HTTP response object
 * @param html - HTML 内容 / HTML content
 * @param adapterType - 适配器类型，用于选择 MIME / Adapter type used to pick the MIME type
 */
export declare function sendHtml(res: any, html: string, adapterType: string): void;

/**
 * 跨 Express / Fastify 设置响应头。
 * Sets a response header across Express / Fastify response objects.
 *
 * @param res - HTTP 响应对象 / HTTP response object
 * @param name - 响应头名称 / Header name
 * @param value - 响应头值 / Header value
 */
export function setHeader(res: any, name: string, value: string): void {
  if (typeof res.setHeader === 'function') res.setHeader(name, value)
  else if (typeof res.header === 'function') res.header(name, value)
}

/**
 * 跨 Express / Fastify / Node 设置响应状态码，返回可继续调用的对象。
 * Sets the response status code across Express / Fastify / Node, returning the chainable object.
 *
 * @param res - HTTP 响应对象 / HTTP response object
 * @param code - 状态码 / Status code
 * @returns 设置状态码后的响应对象 / Response object after setting the status
 */
function status(res: any, code: number): any {
  if (code === 200) return res
  if (typeof res.status === 'function') return res.status(code)
  if (typeof res.code === 'function') return res.code(code)
  if ('statusCode' in res) res.statusCode = code
  return res
}

/**
 * 跨 Express / Fastify / Node 发送响应体。
 * Sends a response body across Express / Fastify / Node.
 *
 * @param res - HTTP 响应对象 / HTTP response object
 * @param body - 响应体 / Response body
 * @param contentType - 使用原生 end 时的 Content-Type / Content-Type when using native end
 * @throws 当响应对象不受支持时 / When the response object is unsupported
 */
function send(res: any, body: unknown, contentType: string): void {
  if (typeof res.send === 'function') return res.send(body)
  if (typeof res.end === 'function') {
    setHeader(res, 'Content-Type', contentType)
    return res.end(typeof body === 'string' ? body : JSON.stringify(body))
  }
  throw new Error('Unsupported HTTP response object')
}

/**
 * 以 JSON 形式发送响应，并禁用缓存。
 * Sends a JSON response with caching disabled.
 *
 * @param res - HTTP 响应对象 / HTTP response object
 * @param body - 响应体 / Response body
 * @param code - 状态码，默认 200 / Status code, defaults to 200
 */
export function json(res: any, body: unknown, code = 200): void {
  const target = status(res, code)
  setHeader(target, 'Cache-Control', 'no-cache')
  if (typeof target.json === 'function') return target.json(body)
  send(target, JSON.stringify(body), 'application/json; charset=utf-8')
}

/**
 * 将错误以 500 JSON 响应返回；响应已不可用时静默忽略。
 * Replies with a 500 JSON error; silently ignores when the response is unusable.
 *
 * @param res - HTTP 响应对象 / HTTP response object
 * @param error - 原始错误 / Original error
 */
export function fail(res: any, error: unknown): void {
  try {
    json(res, { message: error instanceof Error ? error.message : String(error) }, 500)
  } catch {
    // Response is already unusable; nothing else can be sent.
  }
}

/**
 * 将 HTML 中的 `<title>` 替换为指定标题，并对标题做 HTML 转义。
 * Replaces the `<title>` in HTML with the given title, HTML-escaped.
 *
 * @param html - 原始 HTML / Original HTML
 * @param title - 浏览器标题，可为空 / Browser title, may be omitted
 * @returns 替换标题后的 HTML / HTML with the title replaced
 */
export function withTitle(html: string, title?: string): string {
  if (!title?.trim()) return html
  const escaped = title.trim().replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }
    return entities[char]
  })
  const tag = `<title>${escaped}</title>`
  return /<title\b[^>]*>[\s\S]*?<\/title>/i.test(html)
    ? html.replace(/<title\b[^>]*>[\s\S]*?<\/title>/i, tag)
    : html.replace(/<head\b[^>]*>/i, (head) => `${head}${tag}`)
}

/**
 * 以 HTML 形式发送 UI 入口页。
 * Sends the UI entry page as HTML.
 *
 * @param res - HTTP 响应对象 / HTTP response object
 * @param html - HTML 内容 / HTML content
 * @param adapterType - 适配器类型，用于选择 MIME / Adapter type used to pick the MIME type
 */
export function sendHtml(res: any, html: string, adapterType: string): void {
  const response =
    typeof res.type === 'function' ? res.type(adapterType === 'fastify' ? 'text/html; charset=utf-8' : 'html') : res
  send(response, html, 'text/html; charset=utf-8')
}

/**
 * 跨 Express / Fastify / Node 发送重定向响应。
 * Sends a redirect response across Express / Fastify / Node.
 *
 * @param res - HTTP 响应对象 / HTTP response object
 * @param location - 目标地址 / Redirect target location
 * @param code - 状态码，默认 302 / Status code, defaults to 302
 */
export function redirect(res: any, location: string, code = 302): void {
  const target = status(res, code)
  setHeader(target, 'Location', location)
  setHeader(target, 'Cache-Control', 'no-store')
  send(target, '', 'text/plain; charset=utf-8')
}

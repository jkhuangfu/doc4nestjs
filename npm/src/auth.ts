import { randomBytes, timingSafeEqual } from 'node:crypto'
import { readFileSync as readTextFile } from 'node:fs'
import { resolve } from 'node:path'
import { json, redirect, sendHtml, setHeader } from './response'

/** 规范化后的鉴权运行配置 / Normalized runtime authentication config. */
export interface AuthConfig {
  password: string
  cookieName: string
  maxAge: number
  /** 服务端会话表：token -> 过期时间戳（毫秒） / Server-side session store: token -> expiry (ms) */
  sessions: Map<string, number>
  /** 兼容旧版确定性令牌（无 sessions 时使用） / Legacy deterministic token fallback */
  token?: string
}

export interface ResolvedAuth {
  enabled: boolean
  config?: AuthConfig
}

let loginTemplate: { file: string; raw: string } | undefined

/**
 * 解析并校验访问鉴权配置；未开启时返回 `{ enabled: false }`。
 * Resolves and validates authentication options; returns disabled when not enabled.
 */
export function normalizeAuth(auth: unknown): ResolvedAuth {
  if (auth === undefined || auth === false) return { enabled: false }
  const opts = auth === true ? {} : auth
  if (!opts || typeof opts !== 'object' || Array.isArray(opts)) {
    throw new TypeError('options.auth must be a boolean or an object')
  }
  const input = opts as Record<string, unknown>
  if (input.enabled === false) return { enabled: false }
  if (input.enabled !== undefined && typeof input.enabled !== 'boolean') {
    throw new TypeError('options.auth.enabled must be a boolean')
  }
  if (input.cookieName !== undefined && typeof input.cookieName !== 'string') {
    throw new TypeError('options.auth.cookieName must be a string')
  }
  if (
    input.maxAge !== undefined &&
    (typeof input.maxAge !== 'number' || !Number.isFinite(input.maxAge) || input.maxAge <= 0)
  ) {
    throw new TypeError('options.auth.maxAge must be a positive number')
  }
  if (input.password !== undefined && typeof input.password !== 'string') {
    throw new TypeError('options.auth.password must be a string')
  }
  const password =
    (typeof input.password === 'string' ? input.password.trim() : '') ||
    process.env.NEXTDOC4J_AUTH_PASSWORD ||
    process.env.DOC4NESTJS_AUTH_PASSWORD ||
    ''
  if (!password) {
    throw new Error(
      'Auth is enabled but no password is configured: set options.auth.password or NEXTDOC4J_AUTH_PASSWORD',
    )
  }
  const cookieName =
    typeof input.cookieName === 'string' && input.cookieName.trim() ? input.cookieName.trim() : 'doc4nestjs_auth'
  if (!/^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/.test(cookieName)) {
    throw new TypeError('options.auth.cookieName is not a valid cookie name')
  }
  const maxAge = typeof input.maxAge === 'number' ? Math.floor(input.maxAge) : 43200
  return { enabled: true, config: { password, cookieName, maxAge, sessions: new Map() } }
}

/** 解析请求 Cookie 头 / Parses the request Cookie header. */
export function parseCookies(header: string): Record<string, string> {
  const result: Record<string, string> = {}
  for (const part of String(header || '').split(';')) {
    const index = part.indexOf('=')
    if (index <= 0) continue
    const key = part.slice(0, index).trim()
    const value = part.slice(index + 1).trim()
    try {
      result[key] = decodeURIComponent(value)
    } catch {
      result[key] = value
    }
  }
  return result
}

/** 校验会话 Cookie / Verifies the session cookie. */
export function isAuthenticated(req: any, auth: AuthConfig): boolean {
  const cookies = parseCookies(req?.headers?.cookie)
  const value = cookies[auth.cookieName] || ''
  if (!/^[0-9a-f]{64}$/.test(value)) return false
  if (!auth.sessions) {
    const expected = Buffer.from(auth.token || '', 'hex')
    const actual = Buffer.from(value, 'hex')
    return expected.length > 0 && expected.length === actual.length && timingSafeEqual(expected, actual)
  }
  const expiresAt = auth.sessions.get(value)
  if (expiresAt === undefined) return false
  if (expiresAt <= Date.now()) {
    auth.sessions.delete(value)
    return false
  }
  return true
}

/** 校验 Basic 认证头中的密码（用户名忽略）/ Verifies password in a Basic Authorization header. */
export function verifyBasicPassword(authorization: string, password: string): boolean {
  const encoded = String(authorization || '').replace(/^Basic\s+/i, '').trim()
  if (!encoded || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) return false
  let decoded: string
  try {
    decoded = Buffer.from(encoded, 'base64').toString('utf8')
  } catch {
    return false
  }
  const colon = decoded.indexOf(':')
  if (colon < 0) return false
  const left = Buffer.from(decoded.slice(colon + 1), 'utf8')
  const right = Buffer.from(password, 'utf8')
  return left.length === right.length && timingSafeEqual(left, right)
}

/** 签发新会话并写入 Cookie / Issues a new session and sets its cookie. */
export function setSessionCookie(res: any, auth: AuthConfig): void {
  if (!auth.sessions) {
    setHeader(
      res,
      'Set-Cookie',
      `${auth.cookieName}=${auth.token}; Path=/; Max-Age=${auth.maxAge}; HttpOnly; SameSite=Lax`,
    )
    return
  }
  const now = Date.now()
  for (const [token, expiresAt] of auth.sessions) {
    if (expiresAt <= now) auth.sessions.delete(token)
  }
  const token = randomBytes(32).toString('hex')
  auth.sessions.set(token, now + auth.maxAge * 1000)
  setHeader(
    res,
    'Set-Cookie',
    `${auth.cookieName}=${token}; Path=/; Max-Age=${auth.maxAge}; HttpOnly; SameSite=Lax`,
  )
}

/** 注销服务端会话并清除 Cookie / Revokes the server-side session and clears the cookie. */
export function clearSessionCookie(req: any, res: any, auth: AuthConfig): void {
  const cookies = parseCookies(req?.headers?.cookie)
  const token = cookies[auth.cookieName]
  if (token) auth.sessions?.delete(token)
  setHeader(
    res,
    'Set-Cookie',
    `${auth.cookieName}=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Lax`,
  )
}

/** 读取并渲染 `auth/doclogin.html` 登录页 / Reads and renders the login page. */
export function loadLoginHtml(title?: string): string {
  const file = resolve(__dirname, '../auth/doclogin.html')
  if (!loginTemplate || loginTemplate.file !== file) {
    loginTemplate = { file, raw: readTextFile(file, 'utf8') }
  }
  return renderLoginTemplate(loginTemplate.raw, title)
}

/** 替换登录页模板占位符 / Replaces login page template placeholders. */
function renderLoginTemplate(raw: string, title?: string): string {
  const pageTitle = title?.trim() || 'API 文档'
  const escapedTitle = pageTitle.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }
    return entities[char]
  })
  return raw
    .replace(/\$\{title\}/g, escapedTitle)
    .replace(/TITLE_PLACEHOLDER/g, escapedTitle)
    .replace(/LOGO_SRC_PLACEHOLDER/g, '')
    .replace(/\s*<!-- LOGO_PLACEHOLDER_START -->[\s\S]*?<!-- LOGO_PLACEHOLDER_END -->/g, '')
    .replace(/\bLOGO_CLASS_PLACEHOLDER\b/g, 'logo-only')
    .replace(/\bTITLE_CLASS_PLACEHOLDER\b/g, '')
}

/**
 * 构建挂载在 UI 前缀下的鉴权中间件：
 * 未认证访问 `doc.html` 重定向到 `doclogin.html`；登录页按 Basic 密码校验并签发会话 Cookie；
 * 已认证请求放行文档入口、API 文档与静态资源。
 */
export function createAuthGuard(
  auth: AuthConfig,
  uiPrefix: string,
  title?: string,
): (req: any, res: any, next: () => void) => void {
  const loginPath = `${uiPrefix}doclogin.html`
  const docPath = `${uiPrefix}doc.html`
  const logoutPath = `${uiPrefix}doclogout.html`

  return (req: any, res: any, next: () => void) => {
    const url = String(req?.url || req?.originalUrl || '')
    const pathname = url.split('?')[0]
    const params = new URLSearchParams(url.split('?')[1] || '')

    // 退出登录：清除会话 Cookie 并回到登录页显示「已安全退出」提示
    if (pathname === logoutPath || (pathname === docPath && params.get('action') === 'logout')) {
      clearSessionCookie(req, res, auth)
      redirect(res, `${loginPath}?action=logout`)
      return
    }

    if (pathname === loginPath) {
      const authorization = String(req?.headers?.authorization || '')
      if (/^Basic\s+/i.test(authorization)) {
        if (verifyBasicPassword(authorization, auth.password)) {
          setSessionCookie(res, auth)
          if (isJsonRequest(req)) {
            json(res, { success: true, message: '认证成功' })
          } else {
            redirect(res, docPath)
          }
          return
        }
        json(res, { message: '密码错误，请重新输入' }, 401)
        return
      }
      if (isAuthenticated(req, auth)) {
        redirect(res, docPath)
        return
      }
      try {
        sendHtml(res, loadLoginHtml(title), 'express')
      } catch (error) {
        json(res, { message: error instanceof Error ? error.message : String(error) }, 500)
      }
      return
    }

    if (isAuthenticated(req, auth)) {
      next()
      return
    }

    if (pathname === docPath) {
      redirect(res, `${loginPath}?redirect=${encodeURIComponent(url)}`)
      return
    }

    const accept = String(req?.headers?.accept || '')
    if (accept.includes('text/html')) {
      redirect(res, `${loginPath}?redirect=${encodeURIComponent(url)}`)
      return
    }
    json(res, { message: 'Unauthorized' }, 401)
  }
}

/** Fastify 响应对象兼容层 / Minimal response shim for Fastify replies. */
export function wrapFastifyReply(reply: any): { res: any; sent: () => boolean } {
  let sent = false
  const wrap = (): any => ({
    get statusCode() {
      return reply.statusCode
    },
    set statusCode(value: number) {
      reply.statusCode = value
    },
    setHeader: (name: string, value: string) => reply.header(name, value),
    header: (name: string, value: string) => reply.header(name, value),
    status: (code: number) => {
      reply.code(code)
      return wrap()
    },
    code: (code: number) => {
      reply.code(code)
      return wrap()
    },
    type: () => wrap(),
    json: (body: unknown) => {
      sent = true
      return reply.send(body)
    },
    send: (body: unknown) => {
      sent = true
      return reply.send(body)
    },
    end: (body: string = '') => {
      sent = true
      return reply.send(body)
    },
  })
  return { res: wrap(), sent: () => sent }
}

function isJsonRequest(req: any): boolean {
  return (
    String(req?.headers?.['x-requested-with'] || '').toLowerCase() === 'xmlhttprequest' ||
    String(req?.headers?.accept || '').includes('application/json')
  )
}

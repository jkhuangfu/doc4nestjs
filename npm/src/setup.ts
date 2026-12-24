import type { INestApplication } from '@nestjs/common'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createAuthGuard, normalizeAuth, wrapFastifyReply, type AuthConfig } from './auth'
import { normalizeOptions, normalizePrefix, resolveUiRoot, validateServices } from './config'
import { getDocument, stripGlobalPrefixFromPaths } from './document'
import { fail, json, sendHtml, withTitle } from './response'
import { mountStaticAssets } from './static'
import type { Service, SetupOptions } from './types'

/**
 * 读取 NestJS 应用通过 setGlobalPrefix() 设置的全局前缀。
 * 不直接依赖 @nestjs/core，兼容未暴露该类型的运行环境。
 * Reads the global prefix set via setGlobalPrefix() without importing @nestjs/core.
 *
 * @param app - Nest 应用实例 / Nest application instance
 * @returns 全局前缀，未设置时为空串 / Global prefix, empty when unset
 */
function readGlobalPrefix(app: INestApplication): string {
  const internal = app as unknown as {
    config?: { getGlobalPrefix?: () => unknown }
  }
  try {
    const value = internal.config?.getGlobalPrefix?.()
    if (typeof value === 'string' && value.trim()) return value.trim()
  } catch {
    // 不同 Nest 版本内部结构可能不同，读取失败时按无前缀处理。
  }
  return ''
}

/**
 * 为文档入口、API 文档与静态资源装配鉴权中间件。
 * Attaches the authentication guard to the docs entry, API docs and static assets.
 */
function attachAuth(
  auth: AuthConfig,
  type: string,
  server: any,
  uiPrefix: string,
  staticPrefix: string,
  title?: string,
): void {
  const matchesUi = (url: string): boolean => {
    const pathname = url.split('?')[0]
    return pathname === staticPrefix || pathname.startsWith(`${staticPrefix}/`) || pathname.startsWith(uiPrefix)
  }
  const guard = createAuthGuard(auth, uiPrefix, title)
  if (type === 'fastify') {
    if (typeof server.addHook !== 'function') {
      throw new TypeError('FastifyAdapter requires server.addHook() for authentication')
    }
    server.addHook('onRequest', async (request: any, reply: any) => {
      const raw = request.raw || request
      const url = String(raw.url || request.url || '')
      if (!matchesUi(url)) return
      const { res, sent } = wrapFastifyReply(reply)
      guard(raw, res, () => {})
      if (sent()) return reply
    })
  } else {
    if (typeof server.use !== 'function') {
      throw new TypeError('HTTP adapter requires server.use() for authentication')
    }
    server.use((req: any, res: any, next: () => void) => {
      const url = String(req?.url || req?.originalUrl || '')
      if (!matchesUi(url)) {
        next()
        return
      }
      guard(req, res, next)
    })
  }
}

/**
 *
 * @param app - Nest 应用实例 / Nest application instance
 * @param services - UI 中展示的文档；第一个为主文档 / Documents shown in the UI; the first one is the main document
 * @param options - 浏览器标题与 `x-nextdoc4j` 配置 / Browser title and `x-nextdoc4j` config
 *
 * @example
 * ```ts
 * await nextdoc4jSetup(app, [{ name: 'API', document: documentFactory }], {
 *   brand: { footerText: 'Copyright © 2027 版权所有' },
 * })
 * ```
 */
export async function nextdoc4jSetup(
  app: INestApplication,
  services: readonly Service[],
  options: SetupOptions = {},
): Promise<void> {
  if (!app || typeof app.getHttpAdapter !== 'function') throw new TypeError('app must be a NestJS application')
  const list = validateServices(services)
  const opts = normalizeOptions(options)
  const auth = normalizeAuth(opts.auth)
  const useGlobalPrefix = opts.useGlobalPrefix ?? false
  const globalPrefix = useGlobalPrefix ? readGlobalPrefix(app) : ''
  const uiPrefix = normalizePrefix(useGlobalPrefix && globalPrefix ? globalPrefix : '/')
  const apiPrefix = `${uiPrefix}v3/api-docs`
  const configUrl = `${apiPrefix}/swagger-config`
  const staticPrefix = uiPrefix === '/' ? '' : uiPrefix.slice(0, -1)
  const uiRoot = resolveUiRoot()
  const adapter = app.getHttpAdapter() as any
  if (typeof adapter?.getType !== 'function' || typeof adapter?.getInstance !== 'function') {
    throw new TypeError('app.getHttpAdapter() returned an invalid adapter')
  }
  const type = adapter.getType()
  const server = adapter.getInstance() as any
  if (typeof server?.get !== 'function') {
    throw new Error(`HTTP adapter "${type}" does not support route registration`)
  }

  const getEntryHtml = () => {
    return readFile(resolve(uiRoot, 'index.html'), 'utf8').then((html) => withTitle(html, opts.title))
  }

  const sendDocument = async (service: Service, req: any, res: any) => {
    try {
      const document = await getDocument(service, opts, req, globalPrefix, auth.config)
      json(res, stripGlobalPrefixFromPaths(document, globalPrefix, uiPrefix))
    } catch (error) {
      fail(res, error)
    }
  }

  if (auth.enabled && auth.config) {
    attachAuth(auth.config, type, server, uiPrefix, staticPrefix, opts.title)
  }

  server.get(apiPrefix, (req: any, res: any) => sendDocument(list[0], req, res))

  server.get(configUrl, (_req: any, res: any) => {
    json(res, {
      configUrl,
      urls: list.map((service) => ({
        name: service.name,
        url: `${staticPrefix}/v3/api-docs${service.url}`,
      })),
    })
  })

  list.forEach((service) => {
    server.get(`${apiPrefix}${service.url}`, (req: any, res: any) => sendDocument(service, req, res))
  })

  server.get(`${uiPrefix}doc.html`, async (_req: any, res: any) => {
    try {
      sendHtml(res, await getEntryHtml(), type)
    } catch (error) {
      fail(res, error)
    }
  })

  await mountStaticAssets(app, type, server, uiRoot, uiPrefix, staticPrefix)
}

export const Doc4Nestjs = nextdoc4jSetup

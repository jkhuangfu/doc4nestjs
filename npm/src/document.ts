import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { origin } from './config'
import { isAuthenticated, type AuthConfig } from './auth'
import { absoluteUrl, isObject, requestTimeoutMs } from './shared'
import type { OpenApiDocument, Service, SetupOptions } from './types'

/**
 * 优先从外层 workspace 根目录的 package.json 读取版本号，找不到时回退到包内 package.json。
 * Reads the version from the workspace root package.json first, falling back to the package's own package.json.
 *
 * @returns 包版本号或 undefined / Package version or undefined
 */
function readPackageVersion(): string | undefined {
  for (const relativePath of ['../../package.json', '../package.json']) {
    try {
      const pkg = JSON.parse(readFileSync(resolve(__dirname, relativePath), 'utf8')) as { version?: unknown }
      if (typeof pkg.version === 'string') return pkg.version
    } catch {
      // Try the next candidate / 继续尝试下一个候选路径
    }
  }
  return undefined
}

const packageVersion = readPackageVersion()

/**
 * 将 brand / version / extensions 注入文档的 `x-nextdoc4j` 扩展。
 * Injects brand / version / extensions into the document's `x-nextdoc4j` extension.
 *
 * @param document - 原始 OpenAPI 文档 / Original OpenAPI document
 * @param options - 注入配置 / Injection options
 * @returns 注入后的文档；无配置时原样返回 / Document with config injected; unchanged when no options
 */
function mergeConfig(document: OpenApiDocument, options: SetupOptions): OpenApiDocument {
  if (!options.brand && !options.extensions) return document
  const current = isObject(document['x-nextdoc4j']) ? document['x-nextdoc4j'] : {}
  const brand = isObject(current.brand) ? current.brand : {}
  return {
    ...document,
    'x-nextdoc4j': {
      ...current,
      ...(options.extensions || {}),
      ...(options.brand ? { brand: { ...brand, ...options.brand } } : {}),
      version: packageVersion,
    },
  }
}

/**
 * 通过 fetch 拉取远程 OpenAPI JSON，带 10 秒超时。
 * Fetches a remote OpenAPI JSON via fetch with a 10-second timeout.
 *
 * @param url - 完整的 JSON 地址 / Full JSON URL
 * @param name - 服务名，用于错误信息 / Service name used in error messages
 * @returns 拉取到的 OpenAPI 文档 / Fetched OpenAPI document
 * @throws 当 fetch 缺失、HTTP 失败或请求超时时 / When fetch is missing, HTTP fails, or the request times out
 */
async function fetchDocument(url: string, name: string, auth?: AuthConfig, req?: any): Promise<OpenApiDocument> {
  if (typeof fetch !== 'function') throw new Error('Global fetch is required for url services (Node 18+)')
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), requestTimeoutMs)
  try {
    const headers: Record<string, string> = { Accept: 'application/json' }
    if (auth && req && isAuthenticated(req, auth)) {
      headers.Cookie = String(req?.headers?.cookie || '')
    }
    const response = await fetch(url, { headers, signal: controller.signal })
    if (!response.ok) throw new Error(`Failed to load ${name}: HTTP ${response.status}`)
    return (await response.json()) as OpenApiDocument
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw new Error(`Timed out loading ${name}`)
    throw error
  } finally {
    clearTimeout(timer)
  }
}

/**
 * 为根相对文档地址补上 NestJS 全局前缀。
 * 避免应用调用 setGlobalPrefix() 后，fetch service.url 命中 404。
 * Prefixes a root-relative document URL with the NestJS global prefix.
 *
 * @param url - 原始文档地址 / Raw document URL
 * @param globalPrefix - 全局前缀 / Global prefix
 * @returns 补上前缀后的地址 / URL with the global prefix applied
 */
export function withGlobalPrefix(url: string, globalPrefix: string): string {
  const prefix = globalPrefix.replace(/^\/+|\/+$/g, '')
  if (!prefix || absoluteUrl.test(url)) return url
  const root = `/${prefix}`
  if (url === root || url.startsWith(`${root}/`)) return url
  return `${root}${url.startsWith('/') ? '' : '/'}${url}`
}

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
export function stripGlobalPrefixFromPaths(
  document: OpenApiDocument,
  globalPrefix: string,
  uiPrefix: string,
): OpenApiDocument {
  const prefix = globalPrefix.replace(/^\/+|\/+$/g, '')
  if (!prefix) return document
  const ui = uiPrefix.replace(/^\/+|\/+$/g, '')
  // 仅当 UI 部署在全局前缀下时才剥离，否则前端不会重复拼接
  if (ui !== prefix) return document
  const paths = document.paths
  if (!isObject(paths)) return document
  const root = `/${prefix}`
  const next: Record<string, unknown> = {}
  let changed = false
  for (const [path, value] of Object.entries(paths)) {
    if (path === root || path.startsWith(`${root}/`)) {
      next[path.slice(root.length) || '/'] = value
      changed = true
    } else {
      next[path] = value
    }
  }
  return changed ? { ...document, paths: next } : document
}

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
export async function getDocument(
  service: Service,
  options: SetupOptions,
  request?: any,
  globalPrefix = '',
  auth?: AuthConfig,
): Promise<OpenApiDocument> {
  let document: OpenApiDocument
  if (service.document) {
    const source = service.document
    document = typeof source === 'function' ? await source() : source
  } else {
    const rawUrl = service.url!
    const url = absoluteUrl.test(rawUrl)
      ? rawUrl
      : new URL(withGlobalPrefix(rawUrl, globalPrefix), origin(request)).href
    document = await fetchDocument(url, service.name, auth, request)
  }
  if (!isObject(document)) throw new Error(`Service ${service.name} did not return an OpenAPI document`)
  return mergeConfig(document, options)
}

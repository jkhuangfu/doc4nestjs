import { resolve } from 'node:path'
import { existsSync, statSync } from 'node:fs'
import { absoluteUrl, anyScheme, isObject } from './shared'
import type { Service, SetupOptions } from './types'

/**
 * 标准化 UI 挂载前缀，保证以 `/` 开头和结尾；拒绝非法字符与路径穿越。
 * Normalizes the UI mount prefix to start and end with `/`; rejects invalid characters and traversal.
 *
 * @param prefix - 原始前缀 / Raw prefix
 * @returns 标准化后的前缀，根路径返回 `/` / Normalized prefix, `/` for root
 * @throws 当前缀不是字符串或包含非法字符时 / When prefix is not a string or contains invalid characters
 */
export function normalizePrefix(prefix: unknown): string {
  if (typeof prefix !== 'string') throw new TypeError('prefix must be a string')
  const trimmed = prefix.trim()
  if (/[\s\\?#]/.test(trimmed)) throw new TypeError('prefix contains invalid characters')
  const clean = trimmed.replace(/^\/+|\/+$/g, '')
  if (!clean) return '/'
  if (!/^[\p{L}\p{N}._~%-]+(?:\/[\p{L}\p{N}._~%-]+)*$/u.test(clean) || clean.split('/').includes('..')) {
    throw new TypeError('prefix must be a valid URL path')
  }
  return `/${clean}/`
}

/**
 * 校验并规范化 setup 配置对象。
 * Validates and normalizes the setup options object.
 *
 * @param options - 用户配置 / User options
 * @returns 通过校验的配置对象 / The validated options object
 * @throws 当配置不是对象或字段类型错误时 / When options is not an object or a field has the wrong type
 */
export function normalizeOptions(options: SetupOptions): SetupOptions {
  if (!isObject(options)) throw new TypeError('options must be an object')
  for (const key of ['title', 'version'] as const) {
    if (options[key] !== undefined && typeof options[key] !== 'string') {
      throw new TypeError(`options.${key} must be a string`)
    }
  }
  if (options.useGlobalPrefix !== undefined && typeof options.useGlobalPrefix !== 'boolean') {
    throw new TypeError('options.useGlobalPrefix must be a boolean')
  }
  if (options.brand !== undefined && !isObject(options.brand)) throw new TypeError('options.brand must be an object')
  if (options.extensions !== undefined && !isObject(options.extensions)) {
    throw new TypeError('options.extensions must be an object')
  }
  if (options.auth !== undefined && typeof options.auth !== 'boolean' && !isObject(options.auth)) {
    throw new TypeError('options.auth must be a boolean or an object')
  }
  return options
}

/**
 * 校验服务数组，确保每项有名称且提供 document 或 url，并修剪 url。
 * Validates the service array, ensuring each item has a name and a document or url, and trims urls.
 *
 * @param services - 服务列表 / Service list
 * @returns 校验后的服务列表 / Validated service list
 * @throws 当数组为空或某项配置非法时 / When the array is empty or an item is invalid
 */
export function validateServices(services: readonly Service[]): Service[] {
  if (!Array.isArray(services) || services.length === 0) {
    throw new Error('services must be a non-empty array')
  }
  return services.map((service, index) => {
    if (!isObject(service) || typeof service.name !== 'string' || !service.name.trim()) {
      throw new TypeError(`services[${index}].name must be a non-empty string`)
    }
    const source = service.document
    if (source !== undefined && source !== null && typeof source !== 'function' && !isObject(source)) {
      throw new TypeError(`services[${index}].document must be an object or function`)
    }
    const url = typeof service.url === 'string' ? service.url.trim() : undefined
    if (service.url !== undefined && typeof service.url !== 'string') {
      throw new TypeError(`services[${index}].url must be a string`)
    }
    if (url) {
      if (url.startsWith('//') || (anyScheme.test(url) && !absoluteUrl.test(url))) {
        throw new TypeError(`services[${index}].url must be http(s) or a root-relative path`)
      }
      try {
        new URL(url, 'http://localhost')
      } catch {
        throw new TypeError(`services[${index}].url is not a valid URL`)
      }
    }
    if (!url && source === undefined) throw new TypeError(`services[${index}] needs document or url`)
    return { ...service, name: service.name.trim(), url }
  })
}

/**
 * 解析构建产物的 UI 目录，确认其中的 index.html 存在。
 * Resolves the built UI directory and confirms its index.html exists.
 *
 * @returns 有效的 UI 根目录 / Valid UI root directory
 * @throws 当找不到 index.html 时 / When index.html cannot be found
 */
export function resolveUiRoot(): string {
  const root = resolve(__dirname, '../ui')
  const index = resolve(root, 'index.html')
  if (!existsSync(index) || !statSync(index).isFile()) {
    throw new Error(`NextDoc4j UI build not found at ${root}`)
  }
  return root
}

/**
 * 从请求中安全推导来源地址，清洗 Host 与转发协议头。
 * Safely derives the origin from a request, sanitizing Host and forwarded protocol headers.
 *
 * @param request - HTTP 请求对象 / HTTP request object
 * @returns 形如 `http(s)://host` 的来源地址 / Origin string like `http(s)://host`
 */
export function origin(request: any): string {
  const rawHost = String(request?.headers?.host || 'localhost')
    .split(',')[0]
    .trim()
  const host = /^[A-Za-z0-9.:[\]-]+$/.test(rawHost) ? rawHost : 'localhost'
  const protocol = String(request?.headers?.['x-forwarded-proto'] || request?.protocol || '')
    .split(',')[0]
    .trim()
    .toLowerCase()
  return `${protocol === 'https' ? 'https' : 'http'}://${host}`
}

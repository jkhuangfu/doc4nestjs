/** OpenAPI document consumed by the UI. */
export type OpenApiDocument = Record<string, unknown>

/** Document object or factory, matching `SwaggerModule.createDocument()` usage. */
export type DocumentSource = OpenApiDocument | (() => OpenApiDocument | Promise<OpenApiDocument>)

/** One document shown in the UI navigation. */
export interface Service {
  name: string
  document?: DocumentSource
  url?: string
}

/** Brand metadata read by the unchanged frontend from `x-nextdoc4j.brand`. */
export interface Brand {
  title?: string
  logo?: string
  footerText?: string
}

/** 文档访问鉴权配置 / Access authentication options for the docs UI. */
export interface AuthOptions {
  /** 是否开启鉴权，默认 true（传对象时）/ Enable auth, defaults to true when an object is given */
  enabled?: boolean
  /**
   * 访问密码；未设置时依次读取环境变量 NEXTDOC4J_AUTH_PASSWORD、DOC4NESTJS_AUTH_PASSWORD。
   * Access password; falls back to NEXTDOC4J_AUTH_PASSWORD / DOC4NESTJS_AUTH_PASSWORD.
   */
  password?: string
  /** 会话 Cookie 名称，默认 `doc4nestjs_auth` / Session cookie name */
  cookieName?: string
  /** 会话 Cookie 有效期（秒），默认 43200 / Session cookie Max-Age in seconds */
  maxAge?: number
}

export interface SetupOptions {
  title?: string
  brand?: Brand
  version?: string
  extensions?: Record<string, unknown>
  /** 访问鉴权配置；传 true 时从环境变量读取密码 / Auth config; `true` reads the password from env */
  auth?: AuthOptions | boolean
  /**
   * NestJS 全局前缀（setGlobalPrefix）。
   * 默认自动从 app 读取；自动读取失败时可手动指定。
   */
  globalPrefix?: string
}

/** Aliases kept for compatibility with the original package API. */
export type OpenApiDocumentLike = OpenApiDocument
export type OpenApiDocumentSource = DocumentSource
export type NextDocService = Service
export type NextDocBrand = Brand
export type NextDocSetupOptions = SetupOptions

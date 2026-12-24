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
   * 是否采用 `app.setGlobalPrefix()` 设置的全局前缀作为 UI 挂载与文档处理前缀。
   * 默认 `false`；应与 `SwaggerModule.setup()` 的 `useGlobalPrefix` 保持一致。
   * 设为 `true` 时 UI 挂在全局前缀下，并拼接/剥离文档路径前缀；设为 `false` 时 UI 挂在 `/` 下。
   * Whether to adopt the NestJS global prefix as the UI mount prefix and for document path handling.
   * Defaults to `false`; keep it in sync with `SwaggerModule.setup()`'s `useGlobalPrefix`.
   */
  useGlobalPrefix?: boolean
}

/** Aliases kept for compatibility with the original package API. */
export type OpenApiDocumentLike = OpenApiDocument
export type OpenApiDocumentSource = DocumentSource
export type NextDocService = Service
export type NextDocBrand = Brand
export type NextDocSetupOptions = SetupOptions

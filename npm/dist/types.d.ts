/** OpenAPI document consumed by the UI. */
export type OpenApiDocument = Record<string, unknown>;
/** Document object or factory, matching `SwaggerModule.createDocument()` usage. */
export type DocumentSource = OpenApiDocument | (() => OpenApiDocument | Promise<OpenApiDocument>);
/** One document shown in the UI navigation. */
export interface Service {
    name: string;
    document?: DocumentSource;
    url?: string;
}
/** Brand metadata read by the unchanged frontend from `x-nextdoc4j.brand`. */
export interface Brand {
    title?: string;
    logo?: string;
    footerText?: string;
}
export interface SetupOptions {
    title?: string;
    brand?: Brand;
    version?: string;
    extensions?: Record<string, unknown>;
    /**
     * NestJS 全局前缀（setGlobalPrefix）。
     * 默认自动从 app 读取；自动读取失败时可手动指定。
     */
    globalPrefix?: string;
}
/** Aliases kept for compatibility with the original package API. */
export type OpenApiDocumentLike = OpenApiDocument;
export type OpenApiDocumentSource = DocumentSource;
export type NextDocService = Service;
export type NextDocBrand = Brand;
export type NextDocSetupOptions = SetupOptions;

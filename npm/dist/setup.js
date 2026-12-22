"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Doc4Nestjs = void 0;
exports.nextdoc4jSetup = nextdoc4jSetup;
const promises_1 = require("node:fs/promises");
const node_path_1 = require("node:path");
const config_1 = require("./config");
const document_1 = require("./document");
const response_1 = require("./response");
const static_1 = require("./static");
function readGlobalPrefix(app) {
    const internal = app;
    try {
        const value = internal.config?.getGlobalPrefix?.();
        if (typeof value === 'string' && value.trim())
            return value.trim();
    }
    catch {
    }
    return '';
}
async function nextdoc4jSetup(app, services, prefix = '/', options = {}) {
    if (!app || typeof app.getHttpAdapter !== 'function')
        throw new TypeError('app must be a NestJS application');
    const list = (0, config_1.validateServices)(services);
    const opts = (0, config_1.normalizeOptions)(options);
    const uiPrefix = (0, config_1.normalizePrefix)(prefix);
    const apiPrefix = `${uiPrefix}v3/api-docs`;
    const configUrl = `${apiPrefix}/swagger-config`;
    const staticPrefix = uiPrefix === '/' ? '' : uiPrefix.slice(0, -1);
    const uiRoot = (0, config_1.resolveUiRoot)();
    const globalPrefix = opts.globalPrefix ?? readGlobalPrefix(app);
    const adapter = app.getHttpAdapter();
    if (typeof adapter?.getType !== 'function' || typeof adapter?.getInstance !== 'function') {
        throw new TypeError('app.getHttpAdapter() returned an invalid adapter');
    }
    const type = adapter.getType();
    const server = adapter.getInstance();
    if (typeof server?.get !== 'function') {
        throw new Error(`HTTP adapter "${type}" does not support route registration`);
    }
    let entryHtml;
    const getEntryHtml = () => {
        entryHtml ?? (entryHtml = (0, promises_1.readFile)((0, node_path_1.resolve)(uiRoot, 'index.html'), 'utf8').then((html) => (0, response_1.withTitle)(html, opts.title)));
        return entryHtml;
    };
    const sendDocument = async (service, req, res) => {
        try {
            const document = await (0, document_1.getDocument)(service, opts, req, globalPrefix);
            (0, response_1.json)(res, (0, document_1.stripGlobalPrefixFromPaths)(document, globalPrefix, uiPrefix));
        }
        catch (error) {
            (0, response_1.fail)(res, error);
        }
    };
    server.get(apiPrefix, (req, res) => sendDocument(list[0], req, res));
    server.get(configUrl, (_req, res) => {
        (0, response_1.json)(res, {
            configUrl,
            urls: list.map((service) => ({
                name: service.name,
                url: `${staticPrefix}/v3/api-docs${service.url}`,
            })),
        });
    });
    list.forEach((service) => {
        server.get(`${apiPrefix}${service.url}`, (req, res) => sendDocument(service, req, res));
    });
    server.get(`${uiPrefix}doc.html`, async (_req, res) => {
        try {
            (0, response_1.sendHtml)(res, await getEntryHtml(), type);
        }
        catch (error) {
            (0, response_1.fail)(res, error);
        }
    });
    await (0, static_1.mountStaticAssets)(app, type, server, uiRoot, uiPrefix, staticPrefix);
}
exports.Doc4Nestjs = nextdoc4jSetup;

"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.withGlobalPrefix = withGlobalPrefix;
exports.stripGlobalPrefixFromPaths = stripGlobalPrefixFromPaths;
exports.getDocument = getDocument;
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const config_1 = require("./config");
const shared_1 = require("./shared");
function readPackageVersion() {
    for (const relativePath of ['../../package.json', '../package.json']) {
        try {
            const pkg = JSON.parse((0, node_fs_1.readFileSync)((0, node_path_1.resolve)(__dirname, relativePath), 'utf8'));
            if (typeof pkg.version === 'string')
                return pkg.version;
        }
        catch {
        }
    }
    return undefined;
}
const packageVersion = readPackageVersion();
function mergeConfig(document, options) {
    if (!options.brand && !options.extensions)
        return document;
    const current = (0, shared_1.isObject)(document['x-nextdoc4j']) ? document['x-nextdoc4j'] : {};
    const brand = (0, shared_1.isObject)(current.brand) ? current.brand : {};
    return {
        ...document,
        'x-nextdoc4j': {
            ...current,
            ...(options.extensions || {}),
            ...(options.brand ? { brand: { ...brand, ...options.brand } } : {}),
            version: packageVersion,
        },
    };
}
async function fetchDocument(url, name) {
    if (typeof fetch !== 'function')
        throw new Error('Global fetch is required for url services (Node 18+)');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), shared_1.requestTimeoutMs);
    try {
        const response = await fetch(url, { headers: { Accept: 'application/json' }, signal: controller.signal });
        if (!response.ok)
            throw new Error(`Failed to load ${name}: HTTP ${response.status}`);
        return (await response.json());
    }
    catch (error) {
        if (error instanceof Error && error.name === 'AbortError')
            throw new Error(`Timed out loading ${name}`);
        throw error;
    }
    finally {
        clearTimeout(timer);
    }
}
function withGlobalPrefix(url, globalPrefix) {
    const prefix = globalPrefix.replace(/^\/+|\/+$/g, '');
    if (!prefix || shared_1.absoluteUrl.test(url))
        return url;
    const root = `/${prefix}`;
    if (url === root || url.startsWith(`${root}/`))
        return url;
    return `${root}${url.startsWith('/') ? '' : '/'}${url}`;
}
function stripGlobalPrefixFromPaths(document, globalPrefix, uiPrefix) {
    const prefix = globalPrefix.replace(/^\/+|\/+$/g, '');
    if (!prefix)
        return document;
    const ui = uiPrefix.replace(/^\/+|\/+$/g, '');
    if (ui !== prefix)
        return document;
    const paths = document.paths;
    if (!(0, shared_1.isObject)(paths))
        return document;
    const root = `/${prefix}`;
    const next = {};
    let changed = false;
    for (const [path, value] of Object.entries(paths)) {
        if (path === root || path.startsWith(`${root}/`)) {
            next[path.slice(root.length) || '/'] = value;
            changed = true;
        }
        else {
            next[path] = value;
        }
    }
    return changed ? { ...document, paths: next } : document;
}
async function getDocument(service, options, request, globalPrefix = '') {
    let document;
    if (service.document) {
        const source = service.document;
        document = typeof source === 'function' ? await source() : source;
    }
    else {
        const rawUrl = service.url;
        const url = shared_1.absoluteUrl.test(rawUrl)
            ? rawUrl
            : new URL(withGlobalPrefix(rawUrl, globalPrefix), (0, config_1.origin)(request)).href;
        document = await fetchDocument(url, service.name);
    }
    if (!(0, shared_1.isObject)(document))
        throw new Error(`Service ${service.name} did not return an OpenAPI document`);
    return mergeConfig(document, options);
}

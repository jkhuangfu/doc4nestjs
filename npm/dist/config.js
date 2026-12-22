"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizePrefix = normalizePrefix;
exports.normalizeOptions = normalizeOptions;
exports.validateServices = validateServices;
exports.resolveUiRoot = resolveUiRoot;
exports.origin = origin;
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const shared_1 = require("./shared");
function normalizePrefix(prefix) {
    if (typeof prefix !== 'string')
        throw new TypeError('prefix must be a string');
    const trimmed = prefix.trim();
    if (/[\s\\?#]/.test(trimmed))
        throw new TypeError('prefix contains invalid characters');
    const clean = trimmed.replace(/^\/+|\/+$/g, '');
    if (!clean)
        return '/';
    if (!/^[\p{L}\p{N}._~%-]+(?:\/[\p{L}\p{N}._~%-]+)*$/u.test(clean) || clean.split('/').includes('..')) {
        throw new TypeError('prefix must be a valid URL path');
    }
    return `/${clean}/`;
}
function normalizeOptions(options) {
    if (!(0, shared_1.isObject)(options))
        throw new TypeError('options must be an object');
    for (const key of ['title', 'version', 'globalPrefix']) {
        if (options[key] !== undefined && typeof options[key] !== 'string') {
            throw new TypeError(`options.${key} must be a string`);
        }
    }
    if (options.brand !== undefined && !(0, shared_1.isObject)(options.brand))
        throw new TypeError('options.brand must be an object');
    if (options.extensions !== undefined && !(0, shared_1.isObject)(options.extensions)) {
        throw new TypeError('options.extensions must be an object');
    }
    return options;
}
function validateServices(services) {
    if (!Array.isArray(services) || services.length === 0) {
        throw new Error('services must be a non-empty array');
    }
    return services.map((service, index) => {
        if (!(0, shared_1.isObject)(service) || typeof service.name !== 'string' || !service.name.trim()) {
            throw new TypeError(`services[${index}].name must be a non-empty string`);
        }
        const source = service.document;
        if (source !== undefined && source !== null && typeof source !== 'function' && !(0, shared_1.isObject)(source)) {
            throw new TypeError(`services[${index}].document must be an object or function`);
        }
        const url = typeof service.url === 'string' ? service.url.trim() : undefined;
        if (service.url !== undefined && typeof service.url !== 'string') {
            throw new TypeError(`services[${index}].url must be a string`);
        }
        if (url) {
            if (url.startsWith('//') || (shared_1.anyScheme.test(url) && !shared_1.absoluteUrl.test(url))) {
                throw new TypeError(`services[${index}].url must be http(s) or a root-relative path`);
            }
            try {
                new URL(url, 'http://localhost');
            }
            catch {
                throw new TypeError(`services[${index}].url is not a valid URL`);
            }
        }
        if (!url && source === undefined)
            throw new TypeError(`services[${index}] needs document or url`);
        return { ...service, name: service.name.trim(), url };
    });
}
function resolveUiRoot() {
    const root = (0, node_path_1.resolve)(__dirname, '../ui');
    const index = (0, node_path_1.resolve)(root, 'index.html');
    if (!(0, node_fs_1.existsSync)(index) || !(0, node_fs_1.statSync)(index).isFile()) {
        throw new Error(`NextDoc4j UI build not found at ${root}`);
    }
    return root;
}
function origin(request) {
    const rawHost = String(request?.headers?.host || 'localhost')
        .split(',')[0]
        .trim();
    const host = /^[A-Za-z0-9.:[\]-]+$/.test(rawHost) ? rawHost : 'localhost';
    const protocol = String(request?.headers?.['x-forwarded-proto'] || request?.protocol || '')
        .split(',')[0]
        .trim()
        .toLowerCase();
    return `${protocol === 'https' ? 'https' : 'http'}://${host}`;
}

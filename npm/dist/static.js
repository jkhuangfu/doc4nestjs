"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mountStaticAssets = mountStaticAssets;
async function loadPeer(name) {
    try {
        return (await Promise.resolve(`${name}`).then(s => require(s)));
    }
    catch (error) {
        const code = error?.code;
        const message = error?.message || '';
        if ((code === 'MODULE_NOT_FOUND' || code === 'ERR_MODULE_NOT_FOUND') &&
            (message.includes(`'${name}'`) || message.includes(`"${name}"`))) {
            throw new Error(`${name} is not installed. Install it and try again.`);
        }
        throw error;
    }
}
async function mountStaticAssets(app, type, server, uiRoot, uiPrefix, staticPrefix) {
    if (type === 'express') {
        if (typeof server.use !== 'function')
            throw new TypeError('ExpressAdapter requires server.use()');
        const express = await loadPeer('express');
        server.use(uiPrefix, express.static(uiRoot));
    }
    else if (type === 'fastify') {
        if (typeof server.register !== 'function')
            throw new TypeError('FastifyAdapter requires server.register()');
        const plugin = await loadPeer('@fastify/static');
        await server.register(plugin.default || plugin, {
            root: uiRoot,
            prefix: staticPrefix,
            decorateReply: false,
        });
    }
    else if (type === 'node') {
        if (typeof app.useStaticAssets !== 'function') {
            throw new TypeError('NodeAdapter requires app.useStaticAssets()');
        }
        ;
        app.useStaticAssets(uiRoot, { prefix: uiPrefix });
    }
    else {
        throw new Error(`Unsupported HTTP adapter: "${type}". Only "express", "fastify" and "node" are supported.`);
    }
}

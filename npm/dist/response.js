"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.json = json;
exports.fail = fail;
exports.withTitle = withTitle;
exports.sendHtml = sendHtml;
function setHeader(res, name, value) {
    if (typeof res.setHeader === 'function')
        res.setHeader(name, value);
    else if (typeof res.header === 'function')
        res.header(name, value);
}
function status(res, code) {
    if (code === 200)
        return res;
    if (typeof res.status === 'function')
        return res.status(code);
    if (typeof res.code === 'function')
        return res.code(code);
    if ('statusCode' in res)
        res.statusCode = code;
    return res;
}
function send(res, body, contentType) {
    if (typeof res.send === 'function')
        return res.send(body);
    if (typeof res.end === 'function') {
        setHeader(res, 'Content-Type', contentType);
        return res.end(typeof body === 'string' ? body : JSON.stringify(body));
    }
    throw new Error('Unsupported HTTP response object');
}
function json(res, body, code = 200) {
    const target = status(res, code);
    setHeader(target, 'Cache-Control', 'no-cache');
    if (typeof target.json === 'function')
        return target.json(body);
    send(target, JSON.stringify(body), 'application/json; charset=utf-8');
}
function fail(res, error) {
    try {
        json(res, { message: error instanceof Error ? error.message : String(error) }, 500);
    }
    catch {
    }
}
function withTitle(html, title) {
    if (!title?.trim())
        return html;
    const escaped = title.trim().replace(/[&<>"']/g, (char) => {
        const entities = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;',
        };
        return entities[char];
    });
    const tag = `<title>${escaped}</title>`;
    return /<title\b[^>]*>[\s\S]*?<\/title>/i.test(html)
        ? html.replace(/<title\b[^>]*>[\s\S]*?<\/title>/i, tag)
        : html.replace(/<head\b[^>]*>/i, (head) => `${head}${tag}`);
}
function sendHtml(res, html, adapterType) {
    const response = typeof res.type === 'function' ? res.type(adapterType === 'fastify' ? 'text/html; charset=utf-8' : 'html') : res;
    send(response, html, 'text/html; charset=utf-8');
}

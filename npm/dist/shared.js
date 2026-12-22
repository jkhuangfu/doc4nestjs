"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requestTimeoutMs = exports.anyScheme = exports.absoluteUrl = void 0;
exports.isObject = isObject;
exports.absoluteUrl = /^https?:\/\//i;
exports.anyScheme = /^[a-z][a-z\d+.-]*:/i;
exports.requestTimeoutMs = 10000;
function isObject(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export declare const absoluteUrl: RegExp;
export declare const anyScheme: RegExp;
export declare const requestTimeoutMs = 10000;
/**
 * 判断值是否为普通对象（排除 null 与数组）。
 * Checks whether a value is a plain object (excluding null and arrays).
 *
 * @param value - 待检查的值 / Value to check
 * @returns 是普通对象时返回 true / True when the value is a plain object
 */
export declare function isObject(value: unknown): value is Record<string, unknown>;

export const absoluteUrl = /^https?:\/\//i
export const anyScheme = /^[a-z][a-z\d+.-]*:/i
export const requestTimeoutMs = 10_000

/**
 * 判断值是否为普通对象（排除 null 与数组）。
 * Checks whether a value is a plain object (excluding null and arrays).
 *
 * @param value - 待检查的值 / Value to check
 * @returns 是普通对象时返回 true / True when the value is a plain object
 */
export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

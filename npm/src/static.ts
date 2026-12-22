import type { INestApplication } from '@nestjs/common'

/**
 * 动态加载可选 peer 依赖，缺失时给出明确的安装提示。
 * Dynamically loads an optional peer dependency with a clear install hint when missing.
 *
 * @template T - 模块类型 / Module type
 * @param name - 包名 / Package name
 * @returns 加载到的模块 / Loaded module
 * @throws 当目标包未安装时 / When the target package is not installed
 */
async function loadPeer<T>(name: string): Promise<T> {
  try {
    return (await import(name)) as T
  } catch (error) {
    const code = (error as { code?: string })?.code
    const message = (error as { message?: string })?.message || ''
    if (
      (code === 'MODULE_NOT_FOUND' || code === 'ERR_MODULE_NOT_FOUND') &&
      (message.includes(`'${name}'`) || message.includes(`"${name}"`))
    ) {
      throw new Error(`${name} is not installed. Install it and try again.`)
    }
    throw error
  }
}

/**
 * 根据 HTTP 适配器挂载构建后的 UI 静态资源。
 * Mounts the built UI static assets according to the HTTP adapter.
 *
 * @param app - Nest 应用实例 / Nest application instance
 * @param type - 适配器类型：express / fastify / node / Adapter type: express / fastify / node
 * @param server - 底层 HTTP server 实例 / Underlying HTTP server instance
 * @param uiRoot - UI 构建目录 / UI build directory
 * @param uiPrefix - 带尾斜杠的挂载前缀 / Mount prefix with trailing slash
 * @param staticPrefix - 去掉尾斜杠的静态前缀 / Static prefix without trailing slash
 * @throws 当适配器不支持或缺少必要方法时 / When the adapter is unsupported or required methods are missing
 */
export async function mountStaticAssets(
  app: INestApplication,
  type: string,
  server: any,
  uiRoot: string,
  uiPrefix: string,
  staticPrefix: string,
): Promise<void> {
  if (type === 'express') {
    if (typeof server.use !== 'function') throw new TypeError('ExpressAdapter requires server.use()')
    const express = await loadPeer<{ static: (root: string) => unknown }>('express')
    server.use(uiPrefix, express.static(uiRoot))
  } else if (type === 'fastify') {
    if (typeof server.register !== 'function') throw new TypeError('FastifyAdapter requires server.register()')
    const plugin = await loadPeer<any>('@fastify/static')
    await server.register(plugin.default || plugin, {
      root: uiRoot,
      prefix: staticPrefix,
      decorateReply: false,
    })
  } else if (type === 'node') {
    if (typeof (app as any).useStaticAssets !== 'function') {
      throw new TypeError('NodeAdapter requires app.useStaticAssets()')
    }
    ;(app as any).useStaticAssets(uiRoot, { prefix: uiPrefix })
  } else {
    throw new Error(`Unsupported HTTP adapter: "${type}". Only "express", "fastify" and "node" are supported.`)
  }
}

import { cp, mkdir, rm } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { patchUiBrand } from './patch-ui-brand.mjs'

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const source = path.resolve(
  process.env.NEXTDOC4J_UI_DIST || path.join(packageRoot, '..', 'web', 'dist'),
)
const target = path.join(packageRoot, 'ui')

if (!existsSync(path.join(source, 'index.html'))) {
  throw new Error(`NextDoc4j UI build not found at ${source}. Build the frontend first or set NEXTDOC4J_UI_DIST.`)
}

await rm(target, { recursive: true, force: true })
await mkdir(target, { recursive: true })
await cp(source, target, { recursive: true })
const { files, replacements } = await patchUiBrand(target)

console.log(
  `Copied NextDoc4j UI from ${source} to ${target} (patched ${replacements} brand occurrence(s) in ${files} file(s))`,
)

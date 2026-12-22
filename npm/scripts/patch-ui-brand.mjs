import { existsSync } from 'node:fs';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FROM = 'Nextdoc4j v';
const TO = 'doc4nestjs v';
const TEXT_EXTENSIONS = new Set(['.js', '.mjs', '.cjs', '.html', '.css', '.json', '.svg', '.txt']);

/**
 * Replace the built-in engine brand label in a built UI directory.
 *
 * @param {string} root - Directory containing the built UI assets.
 * @returns {Promise<{ files: number, replacements: number }>} Number of modified files and replacements.
 */
export async function patchUiBrand(root) {
  if (!existsSync(root)) {
    throw new Error(`UI build directory not found at ${root}`);
  }

  let files = 0;
  let replacements = 0;

  const walk = async (dir) => {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        await walk(full);
      } else if (entry.isFile() && TEXT_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
        const content = await readFile(full, 'utf8');
        const count = content.split(FROM).length - 1;
        if (count === 0) continue;
        await writeFile(full, content.replaceAll(FROM, TO), 'utf8');
        files += 1;
        replacements += count;
      }
    }
  };

  await walk(root);
  return { files, replacements };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const target = path.resolve(process.argv[2] || path.join(packageRoot, '..', 'web', 'dist'));
  const { files, replacements } = await patchUiBrand(target);
  console.log(
    `Patched ${replacements} occurrence(s) in ${files} file(s) under ${target}: "${FROM}" -> "${TO}"`,
  );
}

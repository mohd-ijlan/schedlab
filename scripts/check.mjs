import { readdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
async function check(directory) {
  for (const item of await readdir(directory, { withFileTypes: true })) {
    const file = new URL(item.name, directory);
    if (item.isDirectory()) await check(new URL(`${item.name}/`, directory));
    else if (/\.(mjs|js)$/.test(item.name)) {
      const result = spawnSync(process.execPath, ['--check', fileURLToPath(file)], { stdio: 'inherit' });
      if (result.status !== 0) process.exit(result.status ?? 1);
    }
  }
}
for (const dir of ['src', 'scripts', 'test']) await check(new URL(`../${dir}/`, import.meta.url));
console.log('All JavaScript syntax checks passed.');

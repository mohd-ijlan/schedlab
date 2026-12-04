import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { once } from 'node:events';
const child = spawn(process.execPath, [fileURLToPath(new URL('./serve.mjs', import.meta.url))], { env: { ...process.env, PORT: '0' }, stdio: ['ignore', 'pipe', 'pipe'] });
try {
  const base = await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Server startup timed out')), 10000);
    child.once('error', (error) => { clearTimeout(timeout); reject(error); });
    child.once('exit', (code) => { clearTimeout(timeout); reject(new Error(`Server exited: ${code}`)); });
    child.stdout.on('data', (data) => {
      const match = data.toString().match(/http:\/\/127\.0\.0\.1:\d+/);
      if (match) { clearTimeout(timeout); resolve(match[0]); }
    });
  });
  for (const [path, type, content] of [
    ['/', 'text/html', '<title>SchedLab'],
    ['/src/app.js', 'text/javascript', 'renderPlayback'],
    ['/src/engine.js', 'text/javascript', 'export function simulate'],
    ['/src/style.css', 'text/css', '@media'],
    ['/public/favicon.svg', 'image/svg+xml', '<svg'],
  ]) {
    const response = await fetch(base + path);
    assert.equal(response.status, 200);
    assert.ok(response.headers.get('content-type').startsWith(type));
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.ok((await response.text()).includes(content));
  }
  for (const path of ['/package.json', '/.env', '/missing', '/src/missing.js', '/%2e%2e/package.json']) {
    assert.equal((await fetch(base + path)).status, 404);
  }
  assert.equal((await fetch(base, { method: 'POST' })).status, 405);
  assert.equal((await (await fetch(base, { method: 'HEAD' })).text()), '');
  console.log('HTTP smoke checks passed: entry point, modules, styles, icon, restricted paths, methods.');
} finally {
  const exited = once(child, 'exit');
  child.kill();
  await exited;
}

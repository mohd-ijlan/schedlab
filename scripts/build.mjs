import { cp, mkdir, rm } from 'node:fs/promises';
const destination = new URL('../dist/', import.meta.url);
await rm(destination, { recursive: true, force: true });
await mkdir(destination, { recursive: true });
for (const path of ['index.html', 'src', 'public']) await cp(new URL(`../${path}`, import.meta.url), new URL(path, destination), { recursive: true });
console.log('Built static app in dist/ (no compilation or dependencies required).');

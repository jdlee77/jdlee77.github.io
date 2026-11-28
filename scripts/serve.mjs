// Local preview that resolves folders the way GitHub Pages does, including
// index.htm (which the Lifeline Dashboard uses and "npx serve" ignores).
//
//   node scripts/serve.mjs [port]

import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const port = Number(process.argv[2] ?? 8000);

const TYPES = {
  '.css': 'text/css', '.html': 'text/html', '.htm': 'text/html', '.js': 'text/javascript',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
  '.ico': 'image/x-icon', '.xml': 'application/xml', '.md': 'text/plain',
};

const isFile = (path) => stat(path).then((info) => info.isFile(), () => false);
const isFolder = (path) => stat(path).then((info) => info.isDirectory(), () => false);

createServer(async (request, response) => {
  const reply = (status, body, headers = {}) => {
    response.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', ...headers });
    response.end(body);
  };
  try {
    const url = new URL(request.url, 'http://localhost');
    const pathname = decodeURIComponent(url.pathname);
    let file = join(root, pathname);
    const inside = file === root || file.startsWith(root + sep) || file === root + sep;
    // Dot files (such as .git) are not published, so do not serve them.
    if (!inside || pathname.split(/[/\\]/).some((part) => part.startsWith('.'))) return reply(404, 'Not found');

    if (await isFolder(file)) {
      if (!pathname.endsWith('/')) return reply(301, '', { Location: `${url.pathname}/${url.search}` });
      const html = join(file, 'index.html');
      file = (await isFile(html)) ? html : join(file, 'index.htm');
    }
    if (!(await isFile(file))) return reply(404, 'Not found');

    const type = TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream';
    reply(200, await readFile(file), { 'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': 'no-store' });
  } catch {
    reply(400, 'Bad request');
  }
}).listen(port, '127.0.0.1', () => console.log(`Preview: http://127.0.0.1:${port}/`));

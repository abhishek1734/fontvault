// =============================================================
//  FONTVAULT — scripts/dev-server.mjs
//  Local Zero-Cost Static + Vercel Serverless API Emulator
// =============================================================

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const fontsHandler = require('../api/fonts.js');
const downloadHandler = require('../api/download.js');
const blogsHandler = require('../api/blogs.js');

const PORT = Number(process.env.PORT || 3000);
const ROOT = process.cwd();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.otf': 'font/otf',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2'
};

function createRes(nodeRes) {
  return {
    statusCode: 200,
    setHeader: (k, v) => nodeRes.setHeader(k, v),
    status: code => {
      nodeRes.statusCode = code;
      return createResWrapper(nodeRes);
    },
    json: data => {
      nodeRes.setHeader('Content-Type', 'application/json; charset=utf-8');
      nodeRes.end(JSON.stringify(data));
    },
    send: buf => nodeRes.end(buf),
    end: () => nodeRes.end()
  };
}

function createResWrapper(nodeRes) {
  return {
    setHeader: (k, v) => nodeRes.setHeader(k, v),
    json: data => {
      nodeRes.setHeader('Content-Type', 'application/json; charset=utf-8');
      nodeRes.end(JSON.stringify(data));
    },
    send: buf => nodeRes.end(buf),
    end: () => nodeRes.end()
  };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = url.pathname;

  if (pathname === '/api/fonts') {
    const query = Object.fromEntries(url.searchParams.entries());
    return fontsHandler({ method: req.method, query }, createRes(res));
  }
  if (pathname === '/api/blogs') {
    const query = Object.fromEntries(url.searchParams.entries());
    return blogsHandler({ method: req.method, query }, createRes(res));
  }
  if (pathname === '/api/download') {
    const query = Object.fromEntries(url.searchParams.entries());
    return downloadHandler({ method: req.method, query }, createRes(res));
  }

  // Emulate vercel.json rewrites
  let filePath;
  if (pathname === '/' || pathname === '/ai/font-finder' || pathname === '/ai/font-similarity-search' || pathname.startsWith('/category/')) {
    filePath = path.join(ROOT, 'index.html');
  } else if (pathname.startsWith('/fonts/')) {
    filePath = path.join(ROOT, 'font.html');
  } else if (pathname.startsWith('/collections/')) {
    filePath = path.join(ROOT, 'collections.html');
  } else if (pathname === '/ai/font-pair-generator' || pathname === '/ai/font-recommender' || pathname === '/ai/logo-font-generator') {
    filePath = path.join(ROOT, 'font-pairing.html');
  } else {
    filePath = path.join(ROOT, decodeURIComponent(pathname.replace(/^\//, '')));
  }

  if (!filePath.startsWith(ROOT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.statusCode = 404;
    return res.end('Not found');
  }

  const ext = path.extname(filePath).toLowerCase();
  res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, () => {
  console.log(`FontVault local dev server listening on http://localhost:${PORT}`);
});

// Local testing only (Vercel does not use this). Run: npm run local
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import handler from './api/game.js';

const files = { '/': ['index.html', 'text/html'], '/app.js': ['app.js', 'text/javascript'], '/style.css': ['style.css', 'text/css'] };

http.createServer((req, res) => {
  const path = req.url.split('?')[0];
  if (path === '/api/game') {
    let raw = '';
    req.on('data', c => (raw += c));
    req.on('end', () => { req.body = raw; handler(req, res); });
    return;
  }
  const f = files[path];
  if (!f) { res.statusCode = 404; return res.end('Not found'); }
  readFile(new URL(`./public/${f[0]}`, import.meta.url)).then(data => { res.setHeader('Content-Type', f[1]); res.end(data); });
}).listen(3000, () => console.log('http://localhost:3000'));

// One in-memory Little L world per loopback server. No files are writable over HTTP.
import {randomBytes, timingSafeEqual} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';

const host = '127.0.0.1';
const maxBytes = 256 * 1024;
const tooLarge = () => Object.assign(new Error('Request exceeds 256 KiB'), {code: 'TOO_LARGE'});

export async function readBody(stream) {
  if (Number(stream.headers?.['content-length']) > maxBytes) throw tooLarge();
  const chunks = [];
  let size = 0;
  for await (const chunk of stream.iterator({destroyOnReturn: false})) {
    size += chunk.length;
    if (size > maxBytes) throw tooLarge();
    chunks.push(chunk);
  }
  return new TextDecoder('utf-8', {fatal: true}).decode(Buffer.concat(chunks, size));
}

function authorized(req, secret) {
  if (req.headersDistinct.authorization?.length !== 1) return false;
  const sent = Buffer.from(req.headers.authorization);
  return sent.length === secret.length && timingSafeEqual(sent, secret);
}

export async function startLive({source, html, port = 0}) {
  const {World} = await import('../src/language.mjs');
  const world = new World(source);
  const waiting = new Set();
  const token = randomBytes(32).toString('hex');
  const secret = Buffer.from('Bearer ' + token);
  const server = createServer({requestTimeout: 10_000, headersTimeout: 8_000}, async (req, res) => {
    const {url, method, headers} = req;
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'self'; worker-src blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
    function json(status, data) {
      res.writeHead(status, {'Content-Type':'application/json; charset=utf-8'});
      res.end(JSON.stringify(data));
    }
    function reject(status, code, error) {
      if (!req.complete) res.setHeader('Connection', 'close');
      return json(status, {code, error});
    }

    const authority = host + ':' + req.socket.localPort;
    const site = headers['sec-fetch-site'];
    if (req.headersDistinct.host?.length !== 1 || headers.host !== authority ||
        (headers.origin !== undefined && headers.origin !== 'http://' + authority) ||
        (site !== undefined && site !== 'none' && site !== 'same-origin')) {
      return reject(403, 'ORIGIN', 'Local requests only');
    }
    if (url !== '/' && url !== '/state' && url !== '/apply') {
      return reject(404, 'NOT_FOUND', 'Unknown endpoint');
    }
    const allowed = url === '/apply' ? 'POST' : 'GET';
    if (method !== allowed) {
      res.setHeader('Allow', allowed);
      return reject(405, 'METHOD', 'Expected ' + allowed);
    }
    if (url === '/') {
      res.writeHead(200, {'Content-Type':'text/html; charset=utf-8'});
      return res.end(html);
    }
    if (!authorized(req, secret)) return reject(401, 'AUTH', 'Bearer token required');
    if (url === '/state') {
      if (headers['x-little-l-after'] === String(world.revision)) {
        if (waiting.size >= 32) return reject(429, 'BUSY', 'Too many waiting readers');
        const wake = () => { waiting.delete(wake); clearTimeout(timer); json(200, world.snapshot()); };
        const timer = setTimeout(() => {
          waiting.delete(wake);
          res.writeHead(204); res.end();
        }, 10000);
        waiting.add(wake);
        res.once('close', () => { waiting.delete(wake); clearTimeout(timer); });
        return;
      }
      return json(200, world.snapshot());
    }
    if (headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json' ||
        headers['content-encoding'] !== undefined) {
      return reject(415, 'TYPE', 'Expected uncompressed application/json');
    }
    let patch;
    try {
      patch = JSON.parse(await readBody(req));
    } catch (error) {
      if (error.code === 'TOO_LARGE') return reject(413, error.code, error.message);
      return reject(400, 'JSON', 'Invalid UTF-8 JSON');
    }
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
      return reject(400, 'PATCH', 'Expected a JSON object');
    }
    try {
      // apply checks the base revision and commits synchronously, after the last await.
      world.apply(patch);
    } catch (e) {
      return reject(e.code === 'CONFLICT' ? 409 : 400, e.code || 'PATCH', e.message);
    }
    json(200, world.snapshot());
    for (const wake of waiting) wake();
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, resolve);
  });
  return {
    url: `http://` + host + ':' + server.address().port + '/#' + token,
    close: () => new Promise(resolve => {
      server.close(resolve);
      server.closeAllConnections();
    })
  };
}

if (pathToFileURL(process.argv[1] || '').href === import.meta.url) {
  const [file, flag, value, ...rest] = process.argv.slice(2);
  try {
    if (!file || rest.length || (flag !== undefined &&
        (flag !== '--port' || !/^\d{1,5}$/.test(value) || +value > 65535))) {
      throw new Error('Usage: node tools/live.mjs world.ll [--port 0..65535]');
    }
    const source = await readFile(file, 'utf8');
    const html = await readFile(new URL('../dist/index.html', import.meta.url));
    const {url} = await startLive({source, html, port: Number(value || 0)});
    console.log(url);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

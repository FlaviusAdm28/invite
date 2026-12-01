// Gravador de interações (só para testes; o convite publicado não o inclui).
//   node scripts/gravador.js   → imprime o endereço a abrir no telemóvel (rede de casa)
// Serve o convite como está na pasta, com um gravador injetado: dedos, scroll, barra do browser,
// posições das cenas e erros, com um relógio no ecrã para acertar com a gravação do ecrã.
// Em /enviar recebe o vídeo. Tudo fica em .gravacoes/ (fora do git). Só responde a quem tem a chave.
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, '.gravacoes'), PORT = Number(process.env.PORT) || 5190;
fs.mkdirSync(OUT, { recursive: true });
const KEY = process.env.KEY || crypto.randomBytes(4).toString('hex');
const MAX_CHUNK = 2e6, MAX_VIDEO = 2e9;
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.mp4': 'video/mp4' };
const allowed = /^\/(index\.html|manifest\.webmanifest|src\/[\w.-]+|media\/web\/[\w.-]+\.(jpg|png|mp4))$/;
const stamp = () => new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);

function recorder() {
  const T0 = performance.now(), id = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19) + '-' + Math.random().toString(36).slice(2, 6);
  const now = () => +(performance.now() - T0).toFixed(1);
  let buf = [];
  const put = (k, ...v) => buf.push([now(), k, ...v]);
  const send = (last) => {
    if (!buf.length) return;
    const body = JSON.stringify({ id, rows: buf }); buf = [];
    if (last && navigator.sendBeacon) navigator.sendBeacon('/__rec', body);
    else fetch('/__rec', { method: 'POST', body, keepalive: body.length < 60000 }).catch(() => {});
  };
  // programmatic scrolls, with who asked for them
  const who = () => (new Error().stack || '').split('\n').slice(2, 5).map((l) => l.replace(/https?:\/\/[^/]+/, '').trim()).join(' < ');
  const st = window.scrollTo.bind(window);
  window.scrollTo = (...a) => { put('scrollTo', typeof a[0] === 'object' ? a[0] : a, who()); return st(...a); };
  const est = Element.prototype.scrollTo;
  Element.prototype.scrollTo = function (...a) { put('scrollTo', typeof a[0] === 'object' ? a[0] : a, who()); return est.apply(this, a); };
  const siv = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function (...a) { put('scrollIntoView', this.id || this.className, who()); return siv.apply(this, a); };
  addEventListener('error', (e) => put('error', String(e.message), e.filename, e.lineno));
  addEventListener('unhandledrejection', (e) => put('error', 'promise: ' + e.reason));
  addEventListener('pagehide', () => { put('pagehide'); send(true); });
  document.addEventListener('visibilitychange', () => { put('visibility', document.visibilityState); send(document.hidden); });
  addEventListener('resize', () => put('resize', innerWidth, innerHeight));
  addEventListener('orientationchange', () => put('orientation'));
  addEventListener('DOMContentLoaded', () => {
    const q = (s) => document.querySelector(s), hero = q('.hero'), root = document.documentElement;
    const len = (v) => { const p = document.createElement('div'); p.style.cssText = 'position:absolute;visibility:hidden;width:1px;height:' + v; document.body.append(p); const h = p.offsetHeight; p.remove(); return h; };
    put('meta', { ua: navigator.userAgent, w: innerWidth, h: innerHeight, sw: screen.width, sh: screen.height, dpr: devicePixelRatio, lvh: len('100lvh'), svh: len('100svh'), dvh: len('100dvh'), safeT: len('env(safe-area-inset-top)'), safeB: len('env(safe-area-inset-bottom)'), standalone: !!navigator.standalone, cls: root.className, reduce: matchMedia('(prefers-reduced-motion: reduce)').matches, docH: root.scrollHeight, start: new Date().toISOString() });
    // touches: seen last, so "prevented" tells whether the page took the gesture
    ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach((t) => addEventListener(t, (e) => {
      const c = e.touches[0] || e.changedTouches[0];
      setTimeout(() => put(t, e.touches.length, c ? Math.round(c.clientX) : -1, c ? Math.round(c.clientY) : -1, e.cancelable ? 1 : 0, e.defaultPrevented ? 1 : 0), 0);
    }, { passive: true, capture: true }));
    addEventListener('click', (e) => put('click', (e.target.closest('button,a') || e.target).className || e.target.tagName), true);
    new MutationObserver((m) => m.forEach((x) => put('state', x.attributeName, hero.getAttribute(x.attributeName)))).observe(hero, { attributes: true, attributeFilter: ['data-phase', 'data-reel', 'data-colour', 'data-watched'] });
    new MutationObserver(() => put('class', root.className)).observe(root, { attributes: true, attributeFilter: ['class'] });
    const sc = q('.scroller') && getComputedStyle(q('.scroller')).overflowY === 'scroll' ? q('.scroller') : null;
    const els = ['.hero', '.passage', '.passage__stage', '.finale', '.finale__stage'].map(q);
    let prev = '', lastT = performance.now();
    const frame = (t) => {
      const dt = t - lastT; lastT = t;
      const row = [+(sc ? sc.scrollTop : scrollY).toFixed(1), +scrollY.toFixed(1), innerHeight, +visualViewport.height.toFixed(1), +visualViewport.offsetTop.toFixed(1), root.scrollHeight, window.__cenas ? Math.round(window.__cenas.time) : null, ...els.map((e) => (e ? +e.getBoundingClientRect().top.toFixed(1) : null))];
      const key = row.join();
      if (key !== prev) { put('f', +dt.toFixed(1), ...row); prev = key; } else if (dt > 34) put('slow', +dt.toFixed(1));
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    // the clock, in the middle of the edge (far from the bars, which Safari tints from what is near
    // them); a tap on it marks the moment
    if (!/[?&]sem/.test(location.search)) {
      const tag = document.createElement('div');
      tag.style.cssText = 'position:fixed;z-index:99;left:0;top:46%;padding:12px 8px;font:600 11px/1 ui-monospace,monospace;color:#fff;background:rgba(190,30,30,.8);border-radius:0 8px 8px 0;-webkit-user-select:none;user-select:none;touch-action:manipulation;font-variant-numeric:tabular-nums';
      document.body.append(tag);
      let marks = 0, hold = 0;
      setInterval(() => { tag.textContent = (now() / 1000).toFixed(1) + (marks ? ' ·' + marks : ''); }, 100);
      ['touchstart', 'touchmove', 'touchend', 'pointerdown', 'pointerup', 'click'].forEach((t) => tag.addEventListener(t, (e) => e.stopPropagation(), { passive: true }));
      tag.addEventListener('click', () => { if (performance.now() - hold < 300) return; hold = performance.now(); marks++; put('MARCA', marks); send(); tag.style.background = 'rgba(30,130,60,.9)'; setTimeout(() => { tag.style.background = 'rgba(190,30,30,.8)'; }, 500); });
    }
    setInterval(() => send(false), 1500);
  });
}
const page = (body) => `<!doctype html><html lang="pt-PT"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Gravador</title><style>body{margin:0;padding:28px 20px;background:#141210;color:#f2ede4;font:17px/1.5 -apple-system,sans-serif}h1{font-size:22px;margin:0 0 14px}a,button,label{display:block;box-sizing:border-box;width:100%;margin:14px 0;padding:16px;border:0;border-radius:12px;background:#f2ede4;color:#141210;font:600 17px/1.2 -apple-system,sans-serif;text-align:center;text-decoration:none}li{margin:6px 0}input{position:absolute;opacity:0;width:1px}progress{width:100%}</style>${body}`;
const HOME = page(`<h1>Gravador do convite</h1><ol><li>Liga a gravação de ecrã do iPhone (Centro de Controlo).</li><li>Abre o convite aqui em baixo e usa-o à vontade.</li><li>Quando vires um problema, toca no relógio vermelho à esquerda: fica verde um instante e marca o momento.</li><li>Pára a gravação, volta a esta página e envia o vídeo.</li></ol><a href="/index.html">Abrir o convite e gravar</a><a href="/index.html?scroll">Abrir a versão só de scroll e gravar</a><a href="/index.html?sem">Abrir sem o relógio</a><a href="/enviar">Enviar o vídeo</a>`);
const SEND = page(`<h1>Enviar o vídeo</h1><label>Escolher a gravação<input id="f" type="file" accept="video/*"></label><progress id="p" max="1" value="0" hidden></progress><p id="s" aria-live="polite"></p><a href="/">Voltar</a><script>f.onchange=()=>{const v=f.files[0];if(!v)return;const x=new XMLHttpRequest();x.open('PUT','/__video?n='+encodeURIComponent(v.name));p.hidden=false;s.textContent='A enviar '+(v.size/1e6).toFixed(0)+' MB…';x.upload.onprogress=e=>{p.value=e.loaded/e.total};x.onload=()=>{s.textContent=x.status===200?'Recebido. Já podes fechar e avisar.':'Não foi recebido ('+x.status+'). Tenta outra vez.'};x.onerror=()=>{s.textContent='A ligação falhou. Confirma o Wi-Fi e tenta outra vez.'};x.send(v)}</script>`);

http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.searchParams.get('k') === KEY) { u.searchParams.delete('k'); res.writeHead(302, { 'Set-Cookie': `k=${KEY}; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800`, Location: u.pathname.replace(/^\/+/, '/') + u.search }); return res.end(); }
  if (!new RegExp(`(^|; )k=${KEY}(;|$)`).test(req.headers.cookie || '')) { res.writeHead(404); return res.end('Not found'); }
  const html = (b) => { res.writeHead(200, { 'Content-Type': types['.html'], 'Cache-Control': 'no-store' }); res.end(b); };
  if (u.pathname === '/__rec' && req.method === 'POST') {
    let b = ''; req.on('data', (d) => { b += d; if (b.length > MAX_CHUNK) req.destroy(); });
    req.on('end', () => { try { const j = JSON.parse(b); if (!/^[\w-]{10,40}$/.test(j.id)) throw 0; fs.appendFileSync(path.join(OUT, j.id + '.jsonl'), j.rows.map((r) => JSON.stringify(r)).join('\n') + '\n'); res.end('ok'); } catch (e) { res.writeHead(400); res.end(); } });
    return;
  }
  if (u.pathname === '/__video' && req.method === 'PUT') {
    const ext = (/\.(mov|mp4|m4v|webm)$/i.exec(u.searchParams.get('n') || '') || ['.mov'])[0].toLowerCase();
    const file = path.join(OUT, 'video-' + stamp() + ext), w = fs.createWriteStream(file); let n = 0;
    req.on('data', (d) => { n += d.length; if (n > MAX_VIDEO) req.destroy(); });
    req.on('aborted', () => { w.destroy(); fs.unlink(file, () => {}); });
    req.pipe(w); w.on('finish', () => { console.log('vídeo:', file, (n / 1e6).toFixed(1) + ' MB'); res.end('ok'); }); w.on('error', () => { res.writeHead(500); res.end(); });
    return;
  }
  if (u.pathname === '/') return html(HOME);
  if (u.pathname === '/enviar') return html(SEND);
  let p; try { p = decodeURIComponent(u.pathname); } catch (e) { p = ''; }
  const file = path.join(ROOT, p);
  if (!allowed.test(p) || !fs.existsSync(file)) { res.writeHead(404); return res.end('Not found'); }
  if (p === '/index.html') return html(fs.readFileSync(file, 'utf8').replace('<script src="src/main.js" defer></script>', `<script>(${recorder})()</script>\n  <script src="src/main.js" defer></script>`));
  const size = fs.statSync(file).size, h = { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' };
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (m && (m[1] || m[2])) {
    const a = m[1] ? +m[1] : Math.max(0, size - +m[2]), b = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
    if (a > b || a >= size) { res.writeHead(416, { 'Content-Range': `bytes */${size}` }); return res.end(); }
    res.writeHead(206, { ...h, 'Content-Range': `bytes ${a}-${b}/${size}`, 'Content-Length': b - a + 1 }); return fs.createReadStream(file, { start: a, end: b }).pipe(res);
  }
  res.writeHead(200, { ...h, 'Content-Length': size }); fs.createReadStream(file).pipe(res);
}).listen(PORT, '0.0.0.0', () => {
  const ips = Object.values(os.networkInterfaces()).flat().filter((a) => a && a.family === 'IPv4' && !a.internal).map((a) => a.address);
  ips.forEach((ip) => console.log(`no telemóvel → http://${ip}:${PORT}/?k=${KEY}`));
});

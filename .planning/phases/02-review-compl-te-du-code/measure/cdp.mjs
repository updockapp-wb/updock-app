// Minimal CDP driver (Node >= 22 global WebSocket) — measurement helper for plan 02-01.
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

export async function launch(port = 9333) {
  const userDir = mkdtempSync(join(process.env.SCRATCH || tmpdir(), 'chrome-'));
  const proc = spawn(CHROME, [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${userDir}`,
    '--no-first-run', '--no-default-browser-check',
    '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
    '--window-size=390,844',
    'about:blank',
  ], { stdio: 'ignore' });
  let info;
  for (let i = 0; i < 50; i++) {
    try { info = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); break; } catch { await sleep(200); }
  }
  if (!info) throw new Error('chrome did not start');
  const ws = new WebSocket(info.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0;
  const pending = new Map();
  const listeners = [];
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { res, rej } = pending.get(msg.id); pending.delete(msg.id);
      msg.error ? rej(new Error(JSON.stringify(msg.error))) : res(msg.result);
    } else if (msg.method) {
      for (const l of listeners) l(msg);
    }
  };
  const send = (method, params = {}, sessionId) => new Promise((res, rej) => {
    const mid = ++id; pending.set(mid, { res, rej });
    ws.send(JSON.stringify({ id: mid, method, params, ...(sessionId ? { sessionId } : {}) }));
  });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId);
  const page = {
    send: s,
    browserSend: send,
    on: (fn) => listeners.push(fn),
    async eval(expr) {
      const r = await s('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error('eval: ' + JSON.stringify(r.exceptionDetails).slice(0, 500));
      return r.result.value;
    },
    async close() { try { await send('Browser.close'); } catch { /* */ } proc.kill(); },
  };
  return page;
}

// Records every request; returns helpers to slice by time window.
export function recordNetwork(page) {
  const reqs = [];
  page.on((m) => {
    if (m.method === 'Network.requestWillBeSent') {
      reqs.push({ id: m.params.requestId, url: m.params.request.url, method: m.params.request.method, type: m.params.type });
    }
  });
  return {
    mark: () => reqs.length,
    since: (i) => reqs.slice(i),
    all: () => reqs,
  };
}

export function summarize(list) {
  const out = {};
  for (const r of list) {
    if (r.method === 'OPTIONS') continue;
    let key = null;
    const u = new URL(r.url);
    if (u.pathname.includes('/rest/v1/')) {
      const table = u.pathname.split('/rest/v1/')[1];
      const sel = u.searchParams.get('select') || '';
      const filters = [...u.searchParams.entries()].filter(([k]) => !['select', 'order', 'limit'].includes(k)).map(([k, v]) => `${k}=${v.length > 40 ? v.slice(0, 20) + '…' : v}`).join('&');
      key = `REST ${r.method} ${table} select=${sel}${filters ? ' ' + filters : ''}`;
    } else if (u.pathname.includes('/auth/v1/')) key = `AUTH ${r.method} ${u.pathname}`;
    else if (u.pathname.includes('/storage/v1/')) key = `STORAGE ${r.method} ${u.pathname.split('/').slice(0, 6).join('/')}`;
    if (key) out[key] = (out[key] || 0) + 1;
  }
  return out;
}

export async function setupMobile(page, origin) {
  await page.send('Network.enable');
  await page.send('Page.enable');
  await page.send('Runtime.enable');
  await page.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 3, mobile: true });
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await page.browserSend('Browser.grantPermissions', { origin, permissions: ['geolocation'] });
  await page.send('Emulation.setGeolocationOverride', { latitude: 46.2044, longitude: 6.1432, accuracy: 10 });
}

export async function clickNav(page, label) {
  return page.eval(`(() => {
    const btns = [...document.querySelectorAll('div.md\\\\:hidden button')];
    const b = btns.find(b => b.textContent.trim() === ${JSON.stringify(label)});
    if (!b) return 'NOT FOUND';
    b.click(); return 'ok';
  })()`);
}

// Opens a spot through the SearchModal (map tab must be active).
export async function openSpotViaSearch(page, name) {
  const r = await page.eval(`(() => {
    const b = document.querySelector('button:has(svg.lucide-search)');
    if (!b) return 'NO SEARCH BUTTON';
    b.click(); return 'ok';
  })()`);
  if (r !== 'ok') return r;
  await sleep(600);
  await page.eval(`(() => { const i = document.querySelector('input[type=text]'); i && i.focus(); })()`);
  await page.send("Input.insertText", { text: name.trim() });
  await sleep(500);
  return page.eval(`(() => {
    const hs = [...document.querySelectorAll('h4')].filter(h => h.textContent.trim() === ${JSON.stringify(name.trim())});
    if (!hs.length) return 'NO RESULT';
    hs[0].closest('button').click(); return 'ok';
  })()`);
}

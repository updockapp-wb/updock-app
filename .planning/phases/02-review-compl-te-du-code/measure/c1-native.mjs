// C1n-C3n (02-08) : mesure complémentaire C1-C3 « fix sans erreur » : le rappel de succès de watchPosition est
// appelé directement (comme le plugin natif iOS/Android), sans passer par
// Emulation.setGeolocationOverride qui émet POSITION_UNAVAILABLE (code 2) avant chaque position.
import { launch, setupMobile, sleep } from './cdp.mjs';

const ORIGIN = process.env.ORIGIN || 'http://localhost:5174';
const page = await launch(Number(process.env.CDP_PORT || 9337));
const pre = `
(() => {
  const g = navigator.geolocation;
  const orig = g.watchPosition.bind(g);
  g.watchPosition = (ok, err, opts) => { window.__ok = ok; return orig(ok, err, opts); };
  window.__fire = (latitude, longitude) => window.__ok({ coords: { latitude, longitude, accuracy: 10, altitude: null, altitudeAccuracy: null, heading: null, speed: null }, timestamp: Date.now() });
})();`;
try {
  await setupMobile(page, ORIGIN);
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: pre });
  await page.send('Page.navigate', { url: ORIGIN + '/' });
  await sleep(5000);
  const ready = await page.eval(`({ canvas: !!document.querySelector('canvas.mapboxgl-canvas'), profiler: typeof window.__commits === 'number', ok: typeof window.__ok === 'function' })`);
  console.log('ready', JSON.stringify(ready));
  const reset = () => page.eval('window.__commits = 0; window.__renderMs = 0; true');
  const read = async (label) => console.log(label, JSON.stringify(await page.eval('({ commits: window.__commits, ms: Math.round((window.__renderMs || 0) * 10) / 10 })')));
  const fire = (a, b) => page.eval(`window.__fire(${a}, ${b}); true`);
  await reset();
  for (let i = 0; i < 3; i++) { await fire(46.2044, 6.1432); await sleep(1000); }
  await sleep(1000);
  await read('C1n');
  await reset(); await fire(46.20444, 6.1432); await sleep(1000); await read('C2n');
  await reset(); await fire(46.2089, 6.1432); await sleep(1000); await read('C3n');
} finally {
  await page.close();
}

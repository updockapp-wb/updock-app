// C1-C5 : commits React (dev + 02-measure-profiler.patch appliqué). Port CDP 9335.
import { launch, setupMobile, clickNav, openSpotViaSearch, sleep } from './cdp.mjs';

const ORIGIN = process.env.ORIGIN || 'http://localhost:5173';
const SPOT = process.env.SPOT || 'Lac d’Aydat';
const page = await launch(9335);
const reset = () => page.eval('window.__commits = 0; window.__renderMs = 0; true');
const read = async (label) => {
  const v = await page.eval('({ commits: window.__commits, ms: Math.round((window.__renderMs || 0) * 10) / 10 })');
  console.log(label, JSON.stringify(v));
  return v;
};
const geo = (latitude, longitude) => page.send('Emulation.setGeolocationOverride', { latitude, longitude, accuracy: 10 });
try {
  await setupMobile(page, ORIGIN);
  await page.send('Page.navigate', { url: ORIGIN + '/' });
  await sleep(5000);
  const state = await page.eval(`({ canvas: !!document.querySelector('canvas.mapboxgl-canvas'), profiler: typeof window.__commits === 'number' })`);
  console.log('ready', JSON.stringify(state));

  // C1 — GPS immobile : 3 x même position
  await reset();
  for (let i = 0; i < 3; i++) { await geo(46.2044, 6.1432); await sleep(1000); }
  await sleep(1000);
  await read('C1');

  // C2 — déplacement ~5 m
  await reset();
  await geo(46.20444, 6.1432); await sleep(1000);
  await read('C2');

  // C3 — déplacement ~500 m
  await reset();
  await geo(46.2089, 6.1432); await sleep(1000);
  await read('C3');

  // retour à la position de référence avant C4 (hors mesure)
  await geo(46.2044, 6.1432); await sleep(1500);

  // C4 — ouverture de fiche par la recherche
  await reset();
  console.log('open', await openSpotViaSearch(page, SPOT));
  await sleep(2000);
  await read('C4');
  const titles = await page.eval(`[...document.querySelectorAll('h1, h2, h3')].filter(h => h.textContent.trim() === ${JSON.stringify(SPOT.trim())}).length`);
  const visibleTitles = await page.eval(`[...document.querySelectorAll('h1, h2, h3')].filter(h => h.textContent.trim() === ${JSON.stringify(SPOT.trim())} && h.getClientRects().length > 0 && h.offsetParent !== null).length`);
  console.log('C4 titles', titles, 'visible', visibleTitles);

  // C5 — fermer la fiche (bouton X visible), puis Carte -> Liste -> Carte
  const closed = await page.eval(`(() => { const b = [...document.querySelectorAll('button:has(svg.lucide-x)')].find(b => b.offsetParent !== null); if (!b) return 'NO CLOSE'; b.click(); return 'ok'; })()`);
  await sleep(1000);
  const left = await page.eval(`[...document.querySelectorAll('h1, h2, h3')].filter(h => h.textContent.trim() === ${JSON.stringify(SPOT.trim())}).length`);
  console.log('close', closed, 'titles left', left);
  await reset();
  console.log(await clickNav(page, 'Carte')); await sleep(1000);
  console.log(await clickNav(page, 'Liste')); await sleep(1000);
  console.log(await clickNav(page, 'Carte')); await sleep(1000);
  await read('C5');
} finally {
  await page.close();
}

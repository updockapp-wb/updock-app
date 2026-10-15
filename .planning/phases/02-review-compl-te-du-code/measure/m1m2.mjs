import { launch, recordNetwork, summarize, setupMobile, clickNav, sleep } from './cdp.mjs';

const ORIGIN = 'http://localhost:4173';
const page = await launch(9333);
try {
  const net = recordNetwork(page);
  await setupMobile(page, ORIGIN);
  // M1
  await page.send('Page.navigate', { url: ORIGIN + '/' });
  await sleep(5000);
  const m1 = net.mark();
  console.log('M1', JSON.stringify(summarize(net.since(0)), null, 1));
  const canvas = await page.eval(`!!document.querySelector('canvas.mapboxgl-canvas')`);
  console.log('map canvas present:', canvas);
  // M2: Profil, Carte, Profil
  console.log(await clickNav(page, 'Profil'));
  await sleep(2000);
  const afterVisit1 = net.mark();
  console.log('M2 visit1', JSON.stringify(summarize(net.since(m1)), null, 1));
  console.log(await clickNav(page, 'Carte'));
  await sleep(2000);
  const backToMap = net.mark();
  console.log('M2 back to map', JSON.stringify(summarize(net.since(afterVisit1)), null, 1));
  console.log(await clickNav(page, 'Profil'));
  await sleep(2000);
  console.log('M2 visit2', JSON.stringify(summarize(net.since(backToMap)), null, 1));
  console.log('M2 total since M1', JSON.stringify(summarize(net.since(m1)), null, 1));
  // candidate spots (from the app's own cache)
  const cands = await page.eval(`(() => { const c = JSON.parse(localStorage.getItem('updock_spots_cache') || '[]'); return { total: c.length, withUser: c.filter(s => s.user_id && s.is_approved).map(s => s.name) }; })()`);
  console.log('cache total', cands.total, 'approved with user_id', cands.withUser.length);
  console.log(JSON.stringify(cands.withUser));
} finally {
  await page.close();
}

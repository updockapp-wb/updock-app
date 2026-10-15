// M3: find (through the app itself) a spot with >=1 review and an uploader, then measure
// the requests fired by opening its fiche on a freshly reloaded page.
import { launch, recordNetwork, summarize, setupMobile, openSpotViaSearch, sleep } from './cdp.mjs';

const ORIGIN = process.env.ORIGIN || 'http://localhost:4173';
const candidates = JSON.parse(process.argv[2]);
const page = await launch(9334);
try {
  const net = recordNetwork(page);
  const bodies = {};
  page.on((m) => {
    if (m.method === 'Network.loadingFinished') bodies[m.params.requestId] = true;
  });
  await setupMobile(page, ORIGIN);
  let chosen = null;
  for (const name of candidates) {
    await page.send('Page.navigate', { url: ORIGIN + '/' });
    await sleep(4000);
    const start = net.mark();
    const r = await openSpotViaSearch(page, name);
    await sleep(3000);
    const reqs = net.since(start);
    const rev = reqs.find((q) => q.url.includes('/rest/v1/reviews') && q.method === 'GET');
    let n = -1;
    if (rev) {
      try {
        const b = await page.send('Network.getResponseBody', { requestId: rev.id });
        n = JSON.parse(b.body).length;
      } catch (e) { n = -2; }
    }
    console.log(JSON.stringify(name), r, 'reviews:', n, JSON.stringify(summarize(reqs)));
    if (n > 0) { chosen = name; break; }
  }
  console.log('CHOSEN', JSON.stringify(chosen));
} finally {
  await page.close();
}

// Visual QA v1: headless Chrome at iPhone 390x844 @2x against the Expo web export, served on port 8784.
const { chromium } = require(process.env.PW || 'playwright-core');
const fs = require('fs');
const OUT = 'qa-v1'; const URL = 'http://localhost:8784/';
const states = JSON.parse(fs.readFileSync(OUT + '/states.json', 'utf8'));
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const errs = [];
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const shot = async (n) => { await p.waitForTimeout(450); await p.screenshot({ path: OUT + '/' + n }); console.log('shot', n); };
  const tid = (id) => p.getByTestId(id).first();
  const tap = async (id) => { await tid(id).click(); await p.waitForTimeout(350); };
  const load = async (state, meta) => { await p.goto(URL); await p.evaluate(([s, m]) => { localStorage.clear(); if (s) localStorage.setItem('spreadthegospel-run-v1', JSON.stringify(s)); localStorage.setItem('spreadthegospel-meta-v1', JSON.stringify(m)); }, [state, meta]); await p.goto(URL); await p.waitForTimeout(1300); };
  const vet = { wins: 2, winsBy: { missionary: 1, pilgrim: 1 }, best: 78, bestDays: 1290, played: 4, tutorialDone: true, rated: true, sound: true, haptics: true, saints: ['St Patrick', 'St Benedict of Nursia', 'St Juan Diego'] };
  // 1. Fresh title + origin select + tutorial + live start
  await load(null, { tutorialDone: false }); await shot('01-title.png');
  await tap('new-mission'); await tap('origin-ireland'); await shot('02-origin-select.png');
  await tid('begin').click(); await p.waitForTimeout(900); await shot('03-tutorial.png');
  await tap('tutorial-next'); await tap('tutorial-next'); await tap('tutorial-next'); await tap('speed-2'); await p.waitForTimeout(5000); await tap('speed-0'); await shot('04-early-mission.png');
  // 2. Mid-game illuminated map with sparks
  await load(states.mid, vet); await shot('05-title-continue.png'); await tap('continue'); await p.waitForTimeout(400); await shot('06-live-map-sparks.png');
  const spark = p.locator('[data-testid^="spark-"]').first(); if (await spark.count()) { await spark.click(); await p.waitForTimeout(200); await shot('07-spark-collected.png'); }
  await tap('open-gifts'); await shot('08-tree-outreach.png');
  const g1 = p.locator('[data-testid^="gift-"]').nth(4); await g1.click(); await p.waitForTimeout(300); await shot('08b-tree-outreach-node.png');
  await tap('tree-mercy'); await tid('gift-art').click(); await p.waitForTimeout(300); await shot('09-tree-mercy.png');
  await tap('tree-steadfast'); await tid('gift-martyrs').click(); await p.waitForTimeout(300); await shot('10-tree-steadfast.png'); await tap('sheet-close');
  await tap('region-eastAsia'); await shot('11-region-inspector.png'); await tap('sheet-close');
  await tap('open-regions'); await shot('12-regions-list.png'); await tap('sheet-close');
  await tap('ticker'); await shot('13-chronicle.png'); await tap('sheet-close');
  // event modal: force one
  await load({ ...states.mid, grace: 30, pending: { id: 'famine', region: 'subSaharanAfrica' } }, vet); await tap('continue'); await shot('14-event-modal.png'); await tap('choice-a'); await shot('14b-after-event.png');
  await tap('open-settings'); await shot('15-settings.png'); await tap('privacy'); await shot('15b-privacy.png'); await tap('sheet-close'); await tap('sheet-close');
  // 3. Victory
  await load(states.near, vet); await tap('continue'); await tap('speed-2');
  await p.waitForSelector('[data-testid="end-screen"]', { timeout: 30000 }); await p.waitForTimeout(500); await shot('16-victory.png');
  // 4. Setup screen with unlocks
  await tap('again'); await p.waitForTimeout(300); await tid('scn-modern').evaluate((el) => el.scrollIntoView({ block: 'center' })); await shot('17-setup-unlocks.png');
  console.log('ERRORS', errs.length, errs.slice(0, 8).join('\n'));
  await b.close();
})().catch((e) => { console.error('QA FAILED', e); process.exit(1); });

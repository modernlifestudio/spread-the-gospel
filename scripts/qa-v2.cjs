// Visual QA v2: headless Chrome at iPhone 390x844 (and 375x667) @2x against the Expo web export served on PORT (default 8791).
const { chromium } = require(process.env.PW || 'playwright-core');
const fs = require('fs');
const OUT = 'qa-v2'; const URL = 'http://localhost:' + (process.env.PORT || 8791) + '/';
const states = JSON.parse(fs.readFileSync(OUT + '/states.json', 'utf8'));
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const errs = []; const overflow = [];
  for (const [W, H, tag] of [[390, 844, ''], [375, 667, 'se-']]) {
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const checkOverflow = async (n) => { const bad = await p.evaluate((w) => { const out = []; for (const el of document.querySelectorAll('div')) { const r = el.getBoundingClientRect(); if (r.width > 0 && r.height > 0 && (r.right > w + 1 || r.left < -1) && getComputedStyle(el).position !== 'absolute') { let sc = false; for (let a = el.parentElement; a; a = a.parentElement) { const cs = getComputedStyle(a); if (cs.overflowX === 'auto' || cs.overflowX === 'scroll' || cs.overflowX === 'hidden') { sc = true; break; } } if (!sc) out.push((el.innerText || '').slice(0, 40)); } } const t = []; for (const el of document.querySelectorAll('div[dir="auto"]')) { if (el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).textOverflow !== 'ellipsis' && getComputedStyle(el).whiteSpace === 'nowrap') t.push(el.innerText.slice(0, 40)); } return out.concat(t); }, W); if (bad.length) overflow.push(tag + n + ': ' + bad.slice(0, 3).join(' / ')); };
  const shot = async (n) => { await p.waitForTimeout(450); await p.screenshot({ path: OUT + '/' + tag + n }); await checkOverflow(n); console.log('shot', tag + n); };
  const tid = (id) => p.getByTestId(id).first();
  const tap = async (id) => { await tid(id).click(); await p.waitForTimeout(350); };
  const load = async (state, meta) => { await p.goto(URL); await p.evaluate(([s, m]) => { localStorage.clear(); if (s) localStorage.setItem('spreadthegospel-run-v2', JSON.stringify(s)); localStorage.setItem('spreadthegospel-meta-v1', JSON.stringify(m)); }, [state, meta]); await p.goto(URL); await p.waitForTimeout(1300); };
  const vet = { wins: 2, winsBy: { missionary: 1, pilgrim: 1 }, best: 78, bestDays: 1650, played: 4, tutorialDone: true, rated: true, sound: false, haptics: true, saints: ['St Patrick', 'St Benedict of Nursia', 'St Juan Diego'] };
  await load(null, { tutorialDone: false }); await shot('01-title.png');
  await tap('new-mission'); await shot('02-setup-modes.png');
  await tid('begin').click(); await p.waitForTimeout(900); await shot('03-tutorial.png');
  for (let i = 0; i < 4; i++) await tap('tutorial-next'); await tap('speed-2'); await p.waitForTimeout(4000); await tap('speed-0'); await shot('04-ad33-start.png');
  await load(states.early, vet); await tap('continue'); await shot('05-early-church-map.png');
  await tap('open-gifts'); await shot('06-gifts-outreach-eras.png'); await tid('gift-roads').click(); await p.waitForTimeout(250); await tap('tree-mercy'); await shot('07-gifts-mercy.png'); await tap('tree-steadfast'); await shot('08-gifts-steadfast.png'); await tap('sheet-close');
  await tap('region-westernEurope'); await shot('09-region-missions.png'); await tap('sheet-close');
  await load(states.dawn, vet); await tap('continue'); await shot('10-era-unlocked-broadcast.png'); await tap('era-go');
  await load(states.broadcast, vet); await tap('continue'); await shot('11-broadcast-era-map.png');
  await tap('open-regions'); await shot('12-regions-list.png'); await tap('sheet-close');
  await tap('ticker'); await shot('13-chronicle.png'); await tap('sheet-close');
  await load({ ...states.digital, grace: 40, pending: { id: 'smartphone' } }, vet); await tap('continue'); await shot('14-event-smartphone.png'); await tap('choice-a');
  await shot('15-digital-era-map.png');
  await tap('open-gifts'); await tid('gift-satellite').evaluate((el) => el.scrollIntoView({ block: 'center' })); await shot('16-gifts-future-locked.png'); await tap('sheet-close');
  await tap('open-settings'); await shot('17-settings.png'); await tap('sheet-close');
  await load(states.near, vet); await tap('continue'); await tap('speed-2');
  await p.waitForSelector('[data-testid="end-screen"]', { timeout: 30000 }); await p.waitForTimeout(500); await shot('18-victory.png');
  await ctx.close();
  }
  console.log('OVERFLOW', overflow.length, overflow.join('\n'));
  console.log('ERRORS', errs.length, errs.slice(0, 8).join('\n'));
  await b.close();
})().catch((e) => { console.error('QA FAILED', e); process.exit(1); });

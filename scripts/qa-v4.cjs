// Build 4 visual QA and App Store captures against the Expo web export (dist-web) served on PORT (default 8796).
// MODE=qa    -> qa-v4/*.png at 390x844 and 375x667 (se-*) incl. paywall, setup locks, settings unlock card; overflow + console error check
// MODE=store -> appstore/raw/{69,65}-*.png at 440x769 and 428x744 @3x (the band is added by scripts/compose_screens.py)
// MODE=video -> appstore/raw/preview.webm at 443x960 (886x1920) real play capture
const { chromium } = require(process.env.PW || 'playwright-core');
const fs = require('fs');
const MODE = process.env.MODE || 'qa'; const URL = 'http://localhost:' + (process.env.PORT || 8796) + '/';
const states = JSON.parse(fs.readFileSync('qa-v4/states.json', 'utf8'));
const ENT = 'spreadthegospel.entitlements.v1'; const FULL = { v: 1, fullUnlock: true, source: 'purchase' };
const vet = { wins: 2, winsBy: { missionary: 1, pilgrim: 1 }, best: 78, bestDays: 1650, played: 4, tutorialDone: true, rated: true, sound: false, haptics: true, saints: ['St Patrick', 'St Benedict of Nursia', 'St Juan Diego'] };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const errs = []; const overflow = [];
  const sizes = MODE === 'qa' ? [[390, 844, 2, 'qa-v4/', ''], [375, 667, 2, 'qa-v4/', 'se-']] : MODE === 'store' ? [[440, 769, 3, 'appstore/raw/', '69-'], [428, 744, 3, 'appstore/raw/', '65-']] : [[443, 960, 2, 'appstore/raw/', 'vid-']];
  fs.mkdirSync('qa-v4', { recursive: true }); fs.mkdirSync('appstore/raw', { recursive: true });
  for (const [W, H, DSF, OUT, tag] of sizes) {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DSF, isMobile: true, hasTouch: true, ...(MODE === 'video' ? { recordVideo: { dir: 'appstore/raw/vid', size: { width: 886, height: 1920 } } } : {}) });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    const checkOverflow = async (n) => { const bad = await p.evaluate((w) => { const out = []; for (const el of document.querySelectorAll('div')) { const r = el.getBoundingClientRect(); if (r.width > 0 && r.height > 0 && (r.right > w + 1 || r.left < -1) && getComputedStyle(el).position !== 'absolute') { let sc = false; for (let a = el.parentElement; a; a = a.parentElement) { const cs = getComputedStyle(a); if (cs.overflowX === 'auto' || cs.overflowX === 'scroll' || cs.overflowX === 'hidden') { sc = true; break; } } if (!sc) out.push((el.innerText || '').slice(0, 40)); } } return out; }, W); if (bad.length) overflow.push(tag + n + ': ' + bad.slice(0, 3).join(' / ')); };
    const shot = async (n) => { await p.waitForTimeout(500); await p.screenshot({ path: OUT + tag + n }); await checkOverflow(n); console.log('shot', OUT + tag + n); };
    const tid = (id) => p.getByTestId(id).first();
    const tap = async (id) => { await tid(id).click(); await p.waitForTimeout(350); };
    const load = async (state, meta, full) => { await p.goto(URL); await p.evaluate(([s, m, f, k, F]) => { localStorage.clear(); if (s) localStorage.setItem('spreadthegospel-run-v2', JSON.stringify(s)); localStorage.setItem('spreadthegospel-meta-v1', JSON.stringify(m)); if (f) localStorage.setItem(k, JSON.stringify(F)); }, [state, meta, full, ENT, FULL]); await p.goto(URL); await p.waitForTimeout(1300); };
    if (MODE === 'qa') {
      await load(null, { tutorialDone: false }, false); await shot('01-title.png');
      await tap('new-mission'); await shot('02-setup-free.png');
      await tap('diff-apostle'); await shot('03-paywall-sheet.png'); await tap('paywall-later');
      await tap('scn-renewal'); await tid('paywall').waitFor(); await tap('paywall-later');
      await tid('begin').click(); await p.waitForTimeout(900); await shot('04-tutorial.png');
      await load(states.dawn, vet, false); await tap('continue'); await shot('05-paywall-1900.png');
      await tap('paywall-restore'); await p.waitForTimeout(400); await shot('06-paywall-restore-msg.png');
      await tap('paywall-later'); await shot('07-title-saved.png');
      await tap('title-settings'); await shot('08-settings-free.png'); await tap('sheet-close');
      await load(states.dawn, vet, true); await tap('continue'); await shot('09-era-card-full.png'); await tap('era-go');
      await load(states.broadcast, vet, true); await tap('continue'); await shot('10-broadcast-map.png');
      await tap('open-settings'); await shot('11-settings-full.png'); await tap('sheet-close');
      await load(states.near, vet, true); await tap('continue'); await tap('speed-2');
      await p.waitForSelector('[data-testid="end-screen"]', { timeout: 30000 }); await shot('12-victory.png');
    } else if (MODE === 'store') {
      await load(states.digital, vet, true); await tap('continue'); await shot('1-light-up.png');
      await load(states.early, vet, true); await tap('continue'); await shot('2-ad33.png');
      await tap('open-gifts'); await shot('3-gifts.png'); await tap('sheet-close');
      await load(states.dawn, vet, true); await tap('continue'); await shot('4-eras.png'); await tap('era-go');
      await load(states.broadcast, vet, true); await tap('continue'); await tap('region-southAmerica'); await shot('5-saints.png'); await tap('sheet-close');
      await load({ ...states.digital, grace: 40, pending: { id: 'smartphone' } }, vet, true); await tap('continue'); await shot('6-choose.png');
      await load(states.near, vet, true); await tap('continue'); await tap('speed-2'); await p.waitForSelector('[data-testid="end-screen"]', { timeout: 30000 }); await shot('7-victory.png');
    } else {
      const mark = []; const t0 = Date.now(); const m = (k) => mark.push([k, (Date.now() - t0) / 1000]);
      await load(states.early, vet, true); m('early'); await tap('continue'); await tap('speed-2');
      for (let i = 0; i < 3; i++) { await p.waitForTimeout(700); const sp = p.locator('[data-testid^="spark-"]'); if (await sp.count()) { await sp.first().click({ force: true }).catch(() => {}); } }
      m('gifts'); await tap('open-gifts'); await p.waitForTimeout(900); const g = p.locator('[data-testid^="gift-"]'); if (await g.count()) await g.first().click().catch(() => {}); await p.waitForTimeout(700); const bb = tid('buy'); if (await bb.count()) await bb.click().catch(() => {}); await p.waitForTimeout(900); await tap('sheet-close');
      m('dawn'); await load(states.dawn, vet, true); await tap('continue'); await p.waitForTimeout(2200); await tap('era-go'); await tap('speed-2'); await p.waitForTimeout(2500);
      m('event'); await load({ ...states.digital, grace: 40, pending: { id: 'smartphone' } }, vet, true); await tap('continue'); await p.waitForTimeout(2000); await tap('choice-a'); await tap('speed-2'); await p.waitForTimeout(2500);
      m('near'); await load(states.near, vet, true); await tap('continue'); await tap('speed-2'); await p.waitForSelector('[data-testid="end-screen"]', { timeout: 30000 }); m('end'); await p.waitForTimeout(3000); m('stop');
      fs.writeFileSync('appstore/raw/vid-marks.json', JSON.stringify(mark));
    }
    await ctx.close();
  }
  console.log('OVERFLOW', overflow.length, overflow.join('\n'));
  console.log('ERRORS', errs.length, errs.slice(0, 8).join('\n'));
  await b.close();
})().catch((e) => { console.error('QA FAILED', e); process.exit(1); });

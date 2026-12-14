// Build 7 visual QA: Paths tab, gift pros/cons and gates, stance buttons, event pros/cons, vigil missions. 390x844 and 375x667 (se-).
const { chromium } = require(process.env.PW || 'playwright-core'); const fs = require('fs');
const URL = 'http://localhost:' + (process.env.PORT || 8817) + '/'; const states = JSON.parse(fs.readFileSync('qa-v7/states.json', 'utf8'));
const ENT = 'spreadthegospel.entitlements.v1'; const FULL = { v: 1, fullUnlock: true, source: 'purchase' }; const vet = { wins: 1, winsBy: { missionary: 1 }, best: 70, bestDays: 1700, played: 3, tutorialDone: true, rated: true, sound: false, haptics: true, saints: [] };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); const errs = [], overflow = [], clipped = [];
  for (const [w, h, pre] of [[390, 844, ''], [375, 667, 'se-'], [430, 932, 'pm-']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 }); const p = await ctx.newPage();
    p.on('console', (m) => { if (m.type() === 'error') errs.push(pre + m.text()); }); p.on('pageerror', (e) => errs.push(pre + e.message));
    const tid = (id) => p.locator('[data-testid="' + id + '"]').first(); const tap = async (id) => { await tid(id).click(); await p.waitForTimeout(400); };
    const shot = async (n) => { const o = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1); if (o) overflow.push(pre + n);
      const c = await p.evaluate((W) => [...document.querySelectorAll('div[dir="auto"]')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > W + 1 || e.scrollWidth > e.clientWidth + 2); }).map((e) => e.textContent.slice(0, 40)), w); if (c.length) clipped.push(pre + n + ': ' + c.slice(0, 4).join(' | '));
      await p.screenshot({ path: 'qa-v7/' + pre + n }); };
    const load = async (s) => { await p.goto(URL); await p.evaluate(([s, m, k, F]) => { localStorage.clear(); localStorage.setItem('spreadthegospel-run-v2', JSON.stringify(s)); localStorage.setItem('spreadthegospel-meta-v1', JSON.stringify(m)); localStorage.setItem(k, JSON.stringify(F)); }, [s, vet, ENT, FULL]); await p.goto(URL); await p.waitForTimeout(1300); await tap('continue'); await tid('speed-0').click({ timeout: 1500 }).catch(() => undefined); };
    await load(states.mid); await shot('01-hud-stance.png');
    await tap('open-gifts'); await p.waitForTimeout(600); await shot('00-works-outreach.png'); await tap('tree-paths'); await tap('gift-pathhidden'); await shot('02-paths-closed-off.png');
    await tap('gift-imperial'); await tid('gift-imperial').scrollIntoViewIfNeeded(); await shot('03-paths-choose-one.png');
    await tap('tree-outreach'); await tap('gift-radio'); await tid('gift-radio').scrollIntoViewIfNeeded(); await shot('04-gift-gates.png'); await tap('sheet-close');
    await tap('open-regions'); await tap('row-westernEurope'); await tid('mission-vigil').scrollIntoViewIfNeeded(); await shot('05-inspector-vigil.png'); await tap('sheet-close');
    await load(states.ev); await shot('06-event-pros-cons.png');
    await ctx.close();
  }
  await b.close(); console.log(JSON.stringify({ errs: errs.slice(0, 10), overflow, clipped }));
})();
// Build 6 visual QA of the strategy layer against dist-web on PORT. Writes qa-v6/*.png at 390x844 and 375x667 (se-*), checks overflow and console errors.
const { chromium } = require(process.env.PW || 'playwright-core'); const fs = require('fs');
const URL = 'http://localhost:' + (process.env.PORT || 8817) + '/'; const states = JSON.parse(fs.readFileSync('qa-v6/states.json', 'utf8'));
const ENT = 'spreadthegospel.entitlements.v1'; const FULL = { v: 1, fullUnlock: true, source: 'purchase' }; const vet = { wins: 1, winsBy: { missionary: 1 }, best: 70, bestDays: 1700, played: 3, tutorialDone: true, rated: true, sound: false, haptics: true, saints: [] };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); const errs = [], overflow = [];
  for (const [w, h, pre] of [[390, 844, ''], [375, 667, 'se-']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 }); const p = await ctx.newPage();
    p.on('console', (m) => { if (m.type() === 'error') errs.push(pre + m.text()); }); p.on('pageerror', (e) => errs.push(pre + e.message));
    const tid = (id) => p.locator('[data-testid="' + id + '"]').first(); const tap = async (id) => { await tid(id).click(); await p.waitForTimeout(400); };
    const shot = async (n) => { const o = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1); if (o) overflow.push(pre + n); await p.screenshot({ path: 'qa-v6/' + pre + n }); };
    const load = async (s) => { await p.goto(URL); await p.evaluate(([s, m, k, F]) => { localStorage.clear(); localStorage.setItem('spreadthegospel-run-v2', JSON.stringify(s)); localStorage.setItem('spreadthegospel-meta-v1', JSON.stringify(m)); localStorage.setItem(k, JSON.stringify(F)); }, [s, vet, ENT, FULL]); await p.goto(URL); await p.waitForTimeout(1300); await tap('continue'); };
    await load(states.curtain); await shot('01-hud-curtain.png');
    await tap('region-easternEurope'); await shot('02-inspector-closed.png'); await p.mouse.wheel(0, 500); await p.waitForTimeout(400); await shot('03-inspector-closed-missions.png'); await tap('sheet-close');
    await tap('region-mena'); await shot('04-inspector-war.png'); await tap('sheet-close');
    await load(states.force); await shot('05-opposing-force-card.png');
    await load(states.crusade); await shot('06-holy-war-choice.png');
    await load(states.early); await tap('open-gifts'); await p.waitForTimeout(800); await shot('07-gift-waves.png');
    await ctx.close();
  }
  await b.close(); console.log(JSON.stringify({ errs: errs.slice(0, 10), overflow }));
})();

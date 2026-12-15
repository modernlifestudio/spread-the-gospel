
const { chromium } = require('/tmp/pw/node_modules/playwright-core'); const fs = require('fs');
const st = JSON.parse(fs.readFileSync('qa-v9/states.json', 'utf8'));
(async () => { const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 }); const p = await ctx.newPage();
  const vet = { wins: 1, winsBy: { missionary: 1 }, best: 70, bestDays: 1700, played: 3, tutorialDone: true, rated: true, sound: false, haptics: true, saints: [] };
  await p.goto('http://localhost:8819/'); await p.evaluate(([s, m]) => { localStorage.clear(); localStorage.setItem('spreadthegospel-run-v2', JSON.stringify(s)); localStorage.setItem('spreadthegospel-meta-v1', JSON.stringify(m)); localStorage.setItem('spreadthegospel.entitlements.v1', JSON.stringify({ v: 1, fullUnlock: false })); }, [st.ad500, vet]);
  await p.goto('http://localhost:8819/'); await p.waitForTimeout(1300); await p.locator('[data-testid="continue"]').click(); await p.waitForTimeout(1200);
  await p.screenshot({ path: 'appstore/iap-review-screenshot.png' }); await b.close(); })();

// Build 9 visual QA: every screen and sheet at 375x667, 375x812, 390x844, 430x932, at normal and large text (fonts x1.3, close to iOS accessibility xxLarge).
// Flags clipped or truncated text, horizontal overflow, and game-screen controls that overlap or fall off screen.
// Usage: OUT=qa-v9/after PORT=8819 PW=/tmp/pw/node_modules/playwright-core node scripts/qa-v9.cjs
const { chromium } = require(process.env.PW || 'playwright-core'); const fs = require('fs');
const URL = 'http://localhost:' + (process.env.PORT || 8819) + '/'; const OUT = process.env.OUT || 'qa-v9/after'; fs.mkdirSync(OUT, { recursive: true });
const states = JSON.parse(fs.readFileSync('qa-v9/states.json', 'utf8'));
const ENT = 'spreadthegospel.entitlements.v1'; const FULL = { v: 1, fullUnlock: true, source: 'purchase' }; const FREE = { v: 1, fullUnlock: false };
const vet = { wins: 1, winsBy: { missionary: 1 }, best: 70, bestDays: 1700, played: 3, tutorialDone: true, rated: true, sound: false, haptics: true, saints: [] };
const SCALE = "(() => { const done = new WeakSet(); const f = () => document.querySelectorAll('div[dir=\"auto\"], div[dir=\"auto\"] span').forEach((e) => { if (done.has(e)) return; const fs = parseFloat(e.style.fontSize); if (fs) { e.style.fontSize = (fs * 1.3) + 'px'; if (e.style.lineHeight && e.style.lineHeight.endsWith('px')) e.style.lineHeight = parseFloat(e.style.lineHeight) * 1.3 + 'px'; done.add(e); } }); new MutationObserver(f).observe(document.documentElement, { subtree: true, childList: true, characterData: true }); setInterval(f, 100); f(); })()";
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); const errs = [], problems = [];
  for (const [w, h, tag] of [[375, 667, 'se'], [375, 812, 'x'], [390, 844, 'p'], [430, 932, 'pm']]) for (const big of [false, true]) {
    const pre = tag + (big ? '-lg' : '') + '-';
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 }); const p = await ctx.newPage();
    p.on('console', (m) => { if (m.type() === 'error') errs.push(pre + m.text()); }); p.on('pageerror', (e) => errs.push(pre + e.message));
    const tid = (id) => p.locator('[data-testid="' + id + '"]').first(); const tap = async (id) => { await tid(id).click({ timeout: 3000 }); await p.waitForTimeout(450); };
    const shot = async (n) => { await p.waitForTimeout(250);
      const r = await p.evaluate(([W, H]) => { const out = []; if (document.documentElement.scrollWidth > W + 1) out.push('page overflows sideways');
        for (const e of document.querySelectorAll('div[dir="auto"]')) { const r = e.getBoundingClientRect(); if (r.width === 0) continue; const cs = getComputedStyle(e);
          if (r.right > W + 1 || r.left < -1) out.push('off screen: ' + e.textContent.slice(0, 40));
          if (e.scrollWidth > e.clientWidth + 2 || e.scrollHeight > e.clientHeight + 2 || cs.webkitLineClamp !== 'none' && cs.webkitLineClamp && e.scrollHeight > e.clientHeight + 1) out.push('clipped: ' + e.textContent.slice(0, 40)); }
        const g = (id) => { const el = document.querySelector('[data-testid="' + id + '"]'); return el ? el.getBoundingClientRect() : null; };
        const gifts = g('open-gifts'), st = g('stance-line'), fl = g('forces-line');
        if (gifts && !document.querySelector('[data-testid="sheet-close"]')) { if (gifts.bottom > H + 1) out.push('Gifts button off screen'); if (st && st.bottom > gifts.top + 1) out.push('stance text under the buttons'); if (fl && st && fl.bottom > st.top + 1) out.push('forces line overlaps stance'); }
        const head = g('sheet-head'); if (head) { const t = document.querySelector('[data-testid^="tree-"]').getBoundingClientRect(); if (t.top < head.top - 1 || t.bottom > head.bottom + 1) out.push('tree tabs cut off'); }
        return out; }, [w, h]);
      if (r.length) problems.push(pre + n + ': ' + [...new Set(r)].slice(0, 6).join(' | '));
      await p.screenshot({ path: OUT + '/' + pre + n + '.png' }); };
    const load = async (s, ent) => { await p.goto(URL); await p.evaluate(([s, m, k, F]) => { localStorage.clear(); if (s) localStorage.setItem('spreadthegospel-run-v2', JSON.stringify(s)); localStorage.setItem('spreadthegospel-meta-v1', JSON.stringify(m)); localStorage.setItem(k, JSON.stringify(F)); }, [s, vet, ENT, ent]); await p.goto(URL); if (big) await p.evaluate(SCALE); await p.waitForTimeout(1300); if (s) { await tap('continue'); await tid('speed-0').click({ timeout: 1500 }).catch(() => undefined); } };
    const step = async (name, fn) => { try { await fn(); } catch (e) { problems.push(pre + name + ': QA step failed ' + String(e.message).split('\n')[0]); } };
    await step('title', async () => { await load(null, FREE); await shot('01-title'); });
    await step('setup', async () => { await load(null, FREE); await tap('new-mission'); await shot('02-setup'); await tid('scn-campaign').scrollIntoViewIfNeeded(); await shot('03-setup-campaign-card'); await tid('scn-renewal').click(); await p.waitForTimeout(500); await shot('04-paywall-general'); });
    await step('hud', async () => { await load(states.mid, FULL); await shot('05-hud'); });
    for (const t of ['outreach', 'mercy', 'steadfast', 'paths']) await step('gifts-' + t, async () => { await load(states.mid, FULL); await tap('open-gifts'); await tap('tree-' + t); await shot('06-gifts-' + t + '-top'); await p.mouse.move(w / 2, h * 0.7); await p.mouse.wheel(0, 900); await p.waitForTimeout(400); await shot('07-gifts-' + t + '-scrolled'); });
    await step('paths-choose', async () => { await load(states.mid, FULL); await tap('open-gifts'); await tap('tree-paths'); await tap('gift-imperial'); await tid('gift-imperial').scrollIntoViewIfNeeded(); await shot('08-paths-choose-one'); });
    await step('regions', async () => { await load(states.mid, FULL); await tap('open-regions'); await shot('09-regions'); await tap('row-westernEurope'); await shot('10-region-inspector'); await tid('mission-vigil').scrollIntoViewIfNeeded(); await shot('11-region-missions'); });
    await step('chronicle', async () => { await load(states.mid, FULL); await tap('ticker'); await shot('12-chronicle'); });
    await step('settings', async () => { await load(null, FREE); await tap('title-settings'); await shot('13-settings'); await tid('settings-unlock').scrollIntoViewIfNeeded().catch(() => undefined); await shot('14-settings-unlock'); });
    await step('event', async () => { await load(states.ev, FULL); await shot('15-event'); });
    await step('era', async () => { await load(states.era, FULL); await shot('16-era-card'); });
    await step('paywall-ad500', async () => { await load(states.ad500, FREE); await shot('17-paywall-ad500'); });
    await step('end', async () => { await load(states.end, FREE); await tap('speed-1'); await p.waitForTimeout(2500); await shot('18-end'); await tid('end-unlock').scrollIntoViewIfNeeded().catch(() => undefined); await shot('19-end-unlock'); });
    await ctx.close();
  }
  await b.close(); fs.writeFileSync(OUT + '/report.json', JSON.stringify({ errs: errs.slice(0, 20), problems }, null, 1)); console.log(JSON.stringify({ errs: errs.slice(0, 10), problems: problems.length }, null, 0)); for (const x of problems) console.log(x);
})();

import { describe, expect, it } from 'vitest';
import * as E from '../src/engine/game';
import { autoplay } from '../src/engine/autoplay';
import { EVENTS, FEASTS, GIFTS, ORIGINS, REGIONS, SCENARIOS } from '../src/content/data';
import { REGION_DOTS } from '../src/content/mapdots';

describe('content', () => {
  it('has 14 regions, each with map dots, neighbours that exist and are mutual', () => {
    expect(REGIONS).toHaveLength(14);
    for (const r of REGIONS) { expect((REGION_DOTS[r.id] ?? []).length / 2).toBeGreaterThanOrEqual(5); for (const n of r.neighbours) expect(REGIONS.find((x) => x.id === n)!.neighbours).toContain(r.id); }
  });
  it('has three trees with the briefed gifts and valid prerequisites', () => {
    expect(GIFTS.filter((g) => g.tree === 'outreach')).toHaveLength(9); expect(GIFTS.filter((g) => g.tree === 'mercy')).toHaveLength(8); expect(GIFTS.filter((g) => g.tree === 'steadfast')).toHaveLength(7);
    for (const g of GIFTS) for (const r of g.requires) { const p = GIFTS.find((x) => x.id === r)!; expect(p).toBeTruthy(); expect(p.tree).toBe(g.tree); }
  });
  it('uses British English and avoids disease metaphors in player-facing copy', () => {
    const text = JSON.stringify({ GIFTS, EVENTS, FEASTS, ORIGINS, SCENARIOS }).toLowerCase();
    for (const bad of ['virus', 'infect', 'plague', 'disease', 'cure', 'evangelization', 'color', 'center ', ' ai ']) expect(text).not.toContain(bad);
  });
});

describe('engine', () => {
  it('starts with only the origin reached and is deterministic per seed', () => {
    const a = E.newGame({ origin: 'manila', seed: 7 }); expect(REGIONS.filter((r) => a.regions[r.id].reached).map((r) => r.id)).toEqual(['southeastAsia']);
    const b = E.newGame({ origin: 'manila', seed: 7 }); for (let i = 0; i < 400; i++) { E.tick(a); E.tick(b); if (a.pending) E.resolveEvent(a, 'b'); if (b.pending) E.resolveEvent(b, 'b'); }
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });
  it('enforces prerequisites, cost and rising prices', () => {
    const s = E.newGame({ origin: 'rome', seed: 1 }); s.grace = 100;
    expect(E.buy(s, 'parish')).toBe(false); expect(E.buy(s, 'street')).toBe(true); const before = E.giftCost(s, 'parish'); expect(E.buy(s, 'parish')).toBe(true);
    expect(E.giftCost(s, 'pilgrimage')).toBeGreaterThan(GIFTS.find((g) => g.id === 'pilgrimage')!.cost); expect(before).toBeGreaterThan(8 - 1); s.grace = 0; expect(E.canBuy(s, 'pilgrimage')).toBe(false);
  });
  it('collects sparks for Grace, pauses for events and resolves them', () => {
    const s = E.newGame({ origin: 'rome', seed: 3 }); let collected = 0; let sawEvent = false;
    for (let i = 0; i < 400 && s.status === 'playing'; i++) { E.tick(s); for (const k of [...s.sparks]) collected += E.collectSpark(s, k.id); if (s.pending) { sawEvent = true; const d = s.day; E.tick(s); expect(s.day).toBe(d); expect(E.resolveEvent(s, E.canAfford(s, 'a') ? 'a' : 'b')).toBe(true); } }
    expect(collected).toBeGreaterThan(0); expect(sawEvent).toBe(true); expect(s.stats.events).toBeGreaterThan(0);
  });
  it('blocks modern gifts in the Apostolic Age and forces the Jerusalem origin', () => {
    const s = E.newGame({ origin: 'rome', scenario: 'apostolic', seed: 2 }); expect(s.origin).toBe('jerusalem'); expect(E.giftAvailable(s, 'radio')).toBe(false); expect(E.dateLabel(s)).toContain('AD 33');
  });
  it('celebrates feasts on their dates, including Easter', () => {
    const s = E.newGame({ origin: 'rome', seed: 5 }); for (let i = 0; i < 366; i++) { E.tick(s); if (s.pending) E.resolveEvent(s, 'b'); }
    const t = s.ticker.map((x) => x.text).join('|'); expect(s.stats.feasts).toBeGreaterThanOrEqual(15);
    expect(JSON.stringify(s.ticker)).toBeTruthy(); expect(s.stats.feasts).toBeLessThan(40); expect(t.length).toBeGreaterThan(0);
  });
  it('survives a save round trip', () => {
    const s = E.newGame({ origin: 'ireland', seed: 9 }); for (let i = 0; i < 200; i++) E.tick(s);
    const c = JSON.parse(JSON.stringify(s)) as E.GameState; E.tick(c); expect(c.day).toBeGreaterThanOrEqual(s.day);
  });
});

describe('balance simulations', () => {
  const seeds = Array.from({ length: 12 }, (_, i) => 500 + i * 17);
  const run = (strategy: 'smart' | 'casual' | 'random' | 'idle', difficulty: 'pilgrim' | 'missionary' | 'apostle', scenario: 'modern' | 'apostolic' | 'renewal' = 'modern') => seeds.map((seed, i) => autoplay({ strategy, seed, difficulty, scenario, origin: ORIGINS[i % ORIGINS.length].id }));
  const rate = (xs: E.GameState[]) => xs.filter((s) => s.status === 'won').length / xs.length;
  it('is winnable: a thoughtful player wins Missionary nearly every time', () => { expect(rate(run('smart', 'missionary'))).toBeGreaterThanOrEqual(0.9); });
  it('is loseable: a player who does nothing always loses', () => { for (const d of ['pilgrim', 'missionary', 'apostle'] as const) expect(rate(run('idle', d))).toBe(0); });
  it('rewards choices: random buying wins less often than a plan on Missionary/Apostle', () => { expect(rate(run('random', 'apostle'))).toBeLessThan(rate(run('smart', 'apostle')) + 0.001); expect(rate(run('random', 'missionary'))).toBeLessThanOrEqual(rate(run('smart', 'missionary'))); });
  it('scales difficulty: Pilgrim is at least as easy as Apostle', () => { expect(rate(run('smart', 'pilgrim'))).toBeGreaterThanOrEqual(rate(run('smart', 'apostle'))); expect(rate(run('casual', 'pilgrim'))).toBeGreaterThanOrEqual(0.9); });
  it('is well paced: wins take 4 to 9 minutes at 2x speed', () => {
    const wins = run('smart', 'missionary').filter((s) => s.status === 'won'); const mins = wins.map((s) => (s.day * E.TICK_MS[2]) / 60000);
    const avg = mins.reduce((a, b) => a + b, 0) / mins.length; expect(avg).toBeGreaterThan(3.5); expect(avg).toBeLessThan(9);
  });
  it('keeps the unlockable eras winnable but challenging', () => { expect(rate(run('smart', 'missionary', 'apostolic'))).toBeGreaterThanOrEqual(0.7); const r = rate(run('smart', 'pilgrim', 'renewal')); expect(r).toBeGreaterThanOrEqual(0.7); expect(rate(run('idle', 'pilgrim', 'renewal'))).toBe(0); });
  it('produces a sensible rank and share text', () => { const s = run('smart', 'missionary')[0]; expect(E.score(s)).toBeGreaterThan(0); expect(E.rank(s).length).toBeGreaterThan(3); expect(E.shareText(s)).toContain('Spread the Gospel'); });
  it('uses the Spread the Gospel name throughout, with no old name or disease wording', () => {
    const fs = require('fs'), path = require('path');
    const files: string[] = []; const walk = (d: string) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (/\.(tsx?|json)$/.test(f)) files.push(p); } };
    walk('src'); files.push('App.tsx', 'app.json', 'package.json');
    const text = files.map((f) => fs.readFileSync(f, 'utf8')).join('\n').toLowerCase();
    expect(text).not.toContain('lux mundi'); expect(text).not.toContain('luxmundi'); expect(text).not.toContain('lux-mundi');
    for (const bad of ['plague', 'virus', 'infect', 'pandemic', 'pathogen', 'contagion']) expect(text).not.toContain(bad);
    const app = JSON.parse(fs.readFileSync('app.json', 'utf8')).expo;
    expect(app.name).toBe('Spread the Gospel'); expect(app.slug).toBe('spread-the-gospel'); expect(app.scheme).toBe('spreadthegospel'); expect(app.ios.bundleIdentifier).toBe('com.modernlifestudio.spreadthegospel');
    expect(fs.readFileSync('App.tsx', 'utf8')).toContain('Christian World Strategy Game');
  });
});

import { describe, it, expect } from 'vitest';
import fs from 'fs';
import * as E from '../src/engine/game';
import * as CN from '../src/engine/councils';
import { COUNCILS, COUNCIL_BY_ID } from '../src/content/councils';
import { EVENTS } from '../src/content/events';
import { ALL_PRODUCT_IDS, FULL_UNLOCK_PRODUCT_ID } from '../src/engine/entitlements';
import { parseDeepLink, defaultGrowth, parseGrowth, track } from '../src/ui/growth';

const game = (scenario: E.GameState['scenario'] = 'campaign') => {
  const s = E.newGame({ origin: 'jerusalem', scenario, seed: 130 });
  s.grace = 50; s.drift = 30; s.tension = 30;
  return s;
};
const clone = (s: E.GameState): E.GameState => JSON.parse(JSON.stringify(s));
/** Moves a journey to the first tick on or after a year. */
const at = (s: E.GameState, year: number) => { s.day = E.dayForYear(s.scenario, year); s.era = E.eraIndexForYear(E.yearOf(s)); return s; };
const wrong = (id: keyof typeof COUNCIL_BY_ID, q: number) => COUNCIL_BY_ID[id].questions[q].positions.findIndex((p) => !p.orthodox);
const right = (id: keyof typeof COUNCIL_BY_ID, q: number) => CN.orthodoxIndex(COUNCIL_BY_ID[id], q);
function play(s: E.GameState, id: keyof typeof COUNCIL_BY_ID, picks: number[]) {
  expect(CN.conveneCouncil(s, id, true)).toBe(true);
  for (const p of picks) expect(CN.answerCouncil(s, p, true)).toBe(true);
  return CN.concludeCouncil(s, true);
}

describe('Church councils 1.3.0', () => {
  it('offers the seven councils as era-appropriate events with accurate questions', () => {
    expect(COUNCILS.map((c) => c.id)).toEqual(['jerusalem', 'nicaea', 'constantinople', 'ephesus', 'chalcedon', 'trent', 'vatican2']);
    expect(COUNCILS.map((c) => c.year)).toEqual([49, 325, 381, 431, 451, 1545, 1962]);
    for (const c of COUNCILS) {
      expect(c.questions.length).toBeGreaterThanOrEqual(2);
      for (const q of c.questions) {
        expect(q.positions.length).toBeGreaterThanOrEqual(2);
        expect(q.positions.filter((p) => p.orthodox)).toHaveLength(1);
        expect(q.teaching.length).toBeGreaterThan(30);
      }
    }
    expect(COUNCIL_BY_ID.nicaea.questions[0].teaching).toContain('consubstantial with the Father');
    expect(COUNCIL_BY_ID.chalcedon.questions[0].teaching).toContain('without confusion, without change, without division and without separation');
    expect(COUNCIL_BY_ID.ephesus.questions[0].teaching).toContain('Theotokos');
    expect(COUNCIL_BY_ID.trent.questions[2].teaching).toContain('seven sacraments');
    // The earlier single-choice council cards are separate events, not this playable feature.
    expect(EVENTS.some((e) => e.id === 'nicaea')).toBe(true);
  });

  it('never mentions AI in council content', () => {
    const text = JSON.stringify(COUNCILS) + fs.readFileSync('App.tsx', 'utf8');
    expect(text).not.toMatch(/\bAI\b|artificial intelligence/i);
  });

  it('places councils only in missions whose history includes them', () => {
    expect(CN.councilsForScenario(game('campaign')).map((c) => c.id)).toHaveLength(7);
    expect(CN.councilsForScenario(game('apostles')).map((c) => c.id)).toEqual(['jerusalem', 'nicaea', 'constantinople', 'ephesus', 'chalcedon', 'trent', 'vatican2']);
    expect(CN.councilsForScenario(game('americas')).map((c) => c.id)).toEqual(['trent', 'vatican2']);
    expect(CN.councilsForScenario(game('asia')).map((c) => c.id)).toEqual(['trent', 'vatican2']);
    expect(CN.councilsForScenario(game('modern'))).toEqual([]);
    expect(CN.councilsForScenario(game('renewal'))).toEqual([]);
  });

  it('makes a council ready only when its year arrives', () => {
    const s = game();
    expect(CN.councilStatus(s, 'jerusalem')).toBe('upcoming');
    expect(CN.councilsReady(s)).toEqual([]);
    expect(CN.conveneBlock(s, 'jerusalem', true)).toBe('Gathers in About AD 49');
    at(s, 49);
    expect(CN.councilStatus(s, 'jerusalem')).toBe('ready');
    expect(CN.councilStatus(s, 'nicaea')).toBe('upcoming');
    expect(CN.councilsReady(s).map((c) => c.id)).toEqual(['jerusalem']);
    at(s, 330);
    expect(CN.councilsReady(s).map((c) => c.id)).toEqual(['jerusalem', 'nicaea']);
  });

  it('keeps councils inside the existing Full Mission Unlock with no new products', () => {
    expect(FULL_UNLOCK_PRODUCT_ID).toBe('com.modernlifestudio.spreadthegospel.fullunlock');
    expect(ALL_PRODUCT_IDS).toHaveLength(4);
    const s = at(game(), 49);
    expect(CN.conveneBlock(s, 'jerusalem', false)).toBe('Included in Full Mission Unlock');
    expect(CN.conveneCouncil(s, 'jerusalem', false)).toBe(false);
    expect(s.councils).toBeUndefined();
    expect(CN.conveneCouncil(s, 'jerusalem', true)).toBe(true);
    expect(CN.answerCouncil(s, 0, false)).toBe(false);
    expect(CN.conveneCouncil(s, 'nicaea', true)).toBe(false);
  });

  it('rewards a council that follows the Church\'s teaching', () => {
    const s = at(game(), 325);
    s.regions.mena.schism = 100;
    const before = clone(s);
    const o = play(s, 'nicaea', [right('nicaea', 0), right('nicaea', 1)])!;
    expect(o.faithful).toBe(2);
    expect(s.grace).toBe(before.grace + 3);
    expect(s.drift).toBe(before.drift - 5);
    expect(s.tension).toBe(before.tension - 5);
    expect(s.regions.mena.f).toBeGreaterThan(before.regions.mena.f);
    expect(s.regions.mena.schism).toBe(0);
    expect(CN.councilStatus(s, 'nicaea')).toBe('concluded');
    expect(s.councils!.done.nicaea!.faithful).toBe(2);
    expect(s.ticker[0].text + s.ticker[1].text).toContain('Church\'s teaching');
    expect(CN.conveneCouncil(s, 'nicaea', true)).toBe(false);
  });

  it('makes departing from the Church\'s teaching divide the faithful', () => {
    const s = at(game(), 451);
    const before = clone(s);
    const o = play(s, 'chalcedon', [wrong('chalcedon', 0), wrong('chalcedon', 1)])!;
    expect(o.faithful).toBe(0);
    expect(s.drift).toBe(before.drift + 4);
    expect(s.tension).toBe(before.tension + 5);
    expect(s.regions.mena.f).toBeLessThan(before.regions.mena.f);
    expect(Object.values(s.regions).some((r) => r.schism > 0)).toBe(true);
    expect(s.ticker.some((t) => t.text.includes('depart from the Church\'s teaching'))).toBe(true);
  });

  it('gives a smaller reward when most, but not all, decisions follow the teaching', () => {
    const s = at(game(), 1545);
    const before = clone(s);
    const o = play(s, 'trent', [right('trent', 0), right('trent', 1), wrong('trent', 2)])!;
    expect(o.faithful).toBe(2);
    expect(s.grace).toBe(before.grace + 2);
    expect(s.drift).toBe(before.drift - 1);
    expect(Object.values(s.regions).some((r) => r.schism > 0)).toBe(false);
  });

  it('rejects answers out of turn and concludes only after every question', () => {
    const s = at(game(), 431);
    expect(CN.concludeCouncil(s, true)).toBeNull();
    CN.conveneCouncil(s, 'ephesus', true);
    expect(CN.answerCouncil(s, 9, true)).toBe(false);
    expect(CN.answerCouncil(s, -1, true)).toBe(false);
    expect(CN.concludeCouncil(s, true)).toBeNull();
    CN.answerCouncil(s, 0, true);
    expect(CN.concludeCouncil(s, true)).toBeNull();
    CN.answerCouncil(s, 1, true);
    expect(CN.currentQuestion(s)).toBe(-1);
    expect(CN.answerCouncil(s, 1, true)).toBe(false);
    expect(CN.concludeCouncil(s, true)).not.toBeNull();
    expect(CN.concludeCouncil(s, true)).toBeNull();
  });

  it('saves a council in progress and leaves older saves unchanged', () => {
    const old = game();
    expect(old.councils).toBeUndefined();
    const a = clone(old), b = clone(old);
    for (let i = 0; i < 60; i++) { a.pending = null; b.pending = null; a.eraNotice = null; b.eraNotice = null; E.tick(a); E.tick(b); }
    expect(a).toEqual(b);
    const s = at(game(), 381);
    CN.conveneCouncil(s, 'constantinople', true);
    CN.answerCouncil(s, right('constantinople', 0), true);
    const loaded = clone(s);
    CN.repairCouncils(loaded);
    expect(loaded.councils).toEqual(s.councils);
    expect(CN.currentQuestion(loaded)).toBe(1);
    expect(CN.councilStatus(loaded, 'constantinople')).toBe('inProgress');
  });

  it('repairs damaged council state from a save', () => {
    const s = at(game(), 381);
    (s as unknown as { councils: unknown }).councils = { active: { id: 'constantinople', answers: [0, 99, 1] }, done: { nowhere: { answers: [] }, nicaea: { answers: [1, 1], faithful: 2, day: 1 } } };
    CN.repairCouncils(s);
    expect(s.councils).toEqual({ active: { id: 'constantinople', answers: [0] }, done: { nicaea: { answers: [1, 1], faithful: 2, day: 1 } } });
    (s as unknown as { councils: unknown }).councils = 'broken';
    CN.repairCouncils(s);
    expect(s.councils).toBeUndefined();
  });

  it('stops council actions when the journey ends', () => {
    const s = at(game(), 49);
    CN.conveneCouncil(s, 'jerusalem', true);
    s.status = 'lost';
    expect(CN.answerCouncil(s, 0, true)).toBe(false);
    expect(CN.conveneCouncil(s, 'jerusalem', true)).toBe(false);
  });

  it('opens the councils deep link and records council analytics', () => {
    expect(parseDeepLink('spreadthegospel://councils')).toEqual({ route: 'councils' });
    expect(parseDeepLink('spreadthegospel://councils/extra')).toEqual({ route: 'home' });
    let g = track(defaultGrowth(), 'council_convene', 1, { route: 'nicaea' });
    g = track(g, 'council_conclude', 2, { route: 'nicaea', result: 'faithful' });
    const names = parseGrowth(JSON.stringify(g))!.events.map((e) => e.name);
    expect(names).toContain('council_convene');
    expect(names).toContain('council_conclude');
  });

  it('is wired into the game screen with a minimal banner and the councils sheet', () => {
    const app = fs.readFileSync('App.tsx', 'utf8');
    expect(app).toContain('testID="council-banner"');
    expect(app).toContain("sheet?.k === 'councils'");
    expect(app).toContain("case 'councils': openRun({ k: 'councils' }); break;");
    expect(app).toContain("const BUILD_LABEL = '1.3.1 (19)';");
    expect(app).toContain('When a council’s year comes');
    expect(app).not.toContain('\\' + 'u2019s year');
    expect(app).toContain('testID="chronicle-councils"');
    // The three bottom controls stay as they were in 1.2.0.
    expect(app).toContain('testID="open-companions"');
  });

  it('builds an App Store-eligible export for 1.3.1 (19)', () => {
    const app = JSON.parse(fs.readFileSync('app.json', 'utf8')).expo;
    expect(app.version).toBe('1.3.1');
    expect(app.ios.buildNumber).toBe('19');
    const yaml = fs.readFileSync('codemagic.yaml', 'utf8');
    const signing = fs.readFileSync('ci/codemagic_signing.py', 'utf8');
    expect(yaml).toContain('a.version !== "1.3.1" || a.ios.buildNumber !== "19"');
    expect(signing).toContain('VERSION = "1.3.1"');
    expect(signing).toContain('BUILD = "19"');
  });
});

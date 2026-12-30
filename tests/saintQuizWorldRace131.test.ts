import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { QUIZ_SAINTS } from '../src/content/saintQuiz';
import * as SQ from '../src/engine/saintQuiz';
import * as WR from '../src/engine/worldRace';

const addDays = (day: string, n: number) => new Date((SQ.dayNumber(day) + n) * 86400000).toISOString().slice(0, 10);

describe('Daily Saint Quiz content', () => {
  it('has a good run of saints, each with five well-formed questions and a source', () => {
    expect(QUIZ_SAINTS.length).toBeGreaterThanOrEqual(20);
    expect(new Set(QUIZ_SAINTS.map((s) => s.id)).size).toBe(QUIZ_SAINTS.length);
    for (const s of QUIZ_SAINTS) {
      expect(s.questions.length, s.id).toBe(5);
      expect(s.source.length, s.id).toBeGreaterThan(10);
      expect(s.intro.length, s.id).toBeGreaterThan(20);
      for (const q of s.questions) {
        expect(q.options.length).toBe(4);
        expect(new Set(q.options).size, q.q).toBe(4);
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.answer).toBeLessThan(4);
        expect(q.note.length).toBeGreaterThan(10);
      }
    }
  });
  it('never mentions AI in quiz or race copy', () => {
    const files = ['src/content/saintQuiz.ts', 'src/engine/saintQuiz.ts', 'src/engine/worldRace.ts', 'src/ui/dailyPlay.tsx'].map((f) => readFileSync(f, 'utf8')).join('\n');
    expect(/\bAI\b|artificial intelligence/i.test(files)).toBe(false);
  });
});

describe('Daily Saint Quiz schedule', () => {
  it('gives the same quiz for the same day and varies across days', () => {
    const a = SQ.quizForDay('2026-12-30'); const b = SQ.quizForDay('2026-12-30');
    expect(a).toEqual(b);
    expect(a.questions.length).toBe(SQ.QUIZ_LENGTH);
    const saints = new Set(Array.from({ length: 10 }, (_, i) => SQ.quizForDay(addDays('2026-12-30', i)).saint.id));
    expect(saints.size).toBeGreaterThan(5);
  });
  it('shows every saint once before any saint repeats', () => {
    const n = QUIZ_SAINTS.length;
    for (const start of ['2026-01-01', '2027-03-15']) {
      const base = SQ.dayNumber(start); const cycleStart = base - (((base % n) + n) % n);
      const ids = Array.from({ length: n }, (_, i) => SQ.saintForDay(addDays('2000-01-01', cycleStart + i - SQ.dayNumber('2000-01-01'))).id);
      expect(new Set(ids).size).toBe(n);
    }
  });
  it('keeps the correct answer pointing at the right option after shuffling', () => {
    for (let i = 0; i < 40; i++) {
      const day = addDays('2026-12-01', i); const q = SQ.quizForDay(day);
      for (const x of q.questions) {
        const orig = q.saint.questions.find((o) => o.q === x.q)!;
        expect(x.options[x.answer]).toBe(orig.options[orig.answer]);
      }
    }
  });
  it('uses the UTC day', () => {
    expect(SQ.utcDayKey(new Date('2026-12-30T23:30:00Z'))).toBe('2026-12-30');
    expect(SQ.utcDayKey(new Date('2026-12-31T00:10:00Z'))).toBe('2026-12-31');
  });
});

describe('Daily Saint Quiz progress and streaks', () => {
  const play = (s: SQ.SaintQuizState, day: string, correct: boolean) => {
    const q = SQ.quizForDay(day);
    for (let i = 0; i < q.questions.length; i++) s = SQ.answerQuestion(s, day, correct ? q.questions[i].answer : (q.questions[i].answer + 1) % 4, q);
    return s;
  };
  it('scores answers and finishes after five', () => {
    let s = SQ.defaultSaintQuiz();
    const q = SQ.quizForDay('2026-12-30');
    s = SQ.answerQuestion(s, '2026-12-30', q.questions[0].answer, q);
    expect(s.done).toBe(false); expect(s.answers.length).toBe(1);
    s = SQ.answerQuestion(s, '2026-12-30', 9, q); // invalid ignored
    expect(s.answers.length).toBe(1);
    for (let i = 1; i < 5; i++) s = SQ.answerQuestion(s, '2026-12-30', i === 3 ? (q.questions[i].answer + 1) % 4 : q.questions[i].answer, q);
    expect(s.done).toBe(true); expect(s.score).toBe(4); expect(s.streak).toBe(1);
    const again = SQ.answerQuestion(s, '2026-12-30', 0, q);
    expect(again).toBe(s);
  });
  it('builds a streak on consecutive days and resets after a missed day', () => {
    let s = SQ.defaultSaintQuiz();
    s = play(s, '2026-12-28', true); s = play(s, '2026-12-29', false); s = play(s, '2026-12-30', true);
    expect(s.streak).toBe(3); expect(s.bestStreak).toBe(3);
    expect(SQ.currentStreak(s, '2026-12-31')).toBe(3);
    expect(SQ.currentStreak(s, '2027-01-01')).toBe(0);
    s = play(s, '2027-01-02', true);
    expect(s.streak).toBe(1); expect(s.bestStreak).toBe(3); expect(s.played).toBe(4); expect(s.perfect).toBe(3);
  });
  it('starts a fresh quiz on a new day and survives bad saved data', () => {
    let s = play(SQ.defaultSaintQuiz(), '2026-12-29', true);
    expect(SQ.answersForToday(s, '2026-12-30')).toEqual([]);
    expect(SQ.doneToday(s, '2026-12-30')).toBe(false);
    expect(SQ.parseSaintQuiz('nonsense')).toEqual(SQ.defaultSaintQuiz());
    expect(SQ.parseSaintQuiz(JSON.stringify(s))).toEqual(s);
  });
  it('writes a share card with the saint, score and streak', () => {
    const s = play(SQ.defaultSaintQuiz(), '2026-12-30', true);
    const text = SQ.quizShareText(s, '2026-12-30');
    expect(text).toContain(SQ.quizForDay('2026-12-30').saint.name);
    expect(text).toContain('5/5 correct');
    expect(text).toContain('1-day quiz streak');
  });
});

describe('Weekly World Race', () => {
  const won = (days: number): WR.RaceResult => ({ won: true, days, lit: 14, faithful: 80 });
  const lost = (lit: number, faithful = 30): WR.RaceResult => ({ won: false, days: 900, lit, faithful });
  it('runs weeks from Monday to Sunday in UTC', () => {
    expect(WR.weekKey(new Date('2026-12-30T12:00:00Z'))).toBe('2026-12-28');
    expect(WR.weekKey(new Date('2027-01-03T23:59:00Z'))).toBe('2026-12-28');
    expect(WR.weekKey(new Date('2027-01-04T00:00:00Z'))).toBe('2027-01-04');
    expect(WR.weekLabel('2026-12-28')).toBe('28 Dec to 3 Jan');
  });
  it('uses one seed per week for everyone', () => {
    expect(WR.weekSeed('2026-12-28')).toBe(WR.weekSeed('2026-12-28'));
    expect(WR.weekSeed('2026-12-28')).not.toBe(WR.weekSeed('2027-01-04'));
  });
  it('ranks finished races by speed, ahead of unfinished ones', () => {
    const rows = [lost(10), won(800), lost(12), won(600)].sort(WR.compareResults);
    expect(rows).toEqual([won(600), won(800), lost(12), lost(10)]);
  });
  it('keeps the best result of the week', () => {
    let s = WR.defaultWorldRace();
    s = WR.recordRaceResult(s, '2026-12-28', won(800));
    s = WR.recordRaceResult(s, '2026-12-28', won(900));
    expect(s.best['2026-12-28']).toEqual(won(800));
    s = WR.recordRaceResult(s, '2026-12-28', won(700));
    expect(s.best['2026-12-28']).toEqual(won(700));
  });
  it('round-trips share codes and links, and rejects tampering', () => {
    const code = WR.encodeRaceCode('2026-12-28', 'Mum & Dad', won(640));
    const e = WR.decodeRaceCode(code)!;
    expect(e.name).toBe('Mum & Dad'); expect(e.week).toBe('2026-12-28'); expect(e.days).toBe(640); expect(e.won).toBe(true);
    expect(WR.decodeRaceCode(WR.raceShareLink(code))!.name).toBe('Mum & Dad');
    const text = WR.raceShareText({ ...WR.defaultWorldRace(), name: 'Tom', best: { '2026-12-28': won(640) } }, '2026-12-28')!;
    expect(WR.decodeRaceCode(text.split('\n')[2])!.name).toBe('Tom');
    expect(WR.decodeRaceCode(code.replace('*640*', '*600*'))).toBeNull();
    expect(WR.decodeRaceCode('hello')).toBeNull();
  });
  it('adds family results, keeps each member\'s best and builds the board', () => {
    let s: WR.WorldRaceState = { ...WR.defaultWorldRace(), name: 'Tom', best: { '2026-12-28': won(700) } };
    const mum = WR.decodeRaceCode(WR.encodeRaceCode('2026-12-28', 'Mum', won(650)))!;
    let r = WR.addFamilyResult(s, mum); expect(r.outcome).toBe('added'); s = r.state;
    r = WR.addFamilyResult(s, { ...mum, days: 720 }); expect(r.outcome).toBe('kept');
    r = WR.addFamilyResult(s, { ...mum, days: 600 }); expect(r.outcome).toBe('updated'); s = r.state;
    s = WR.addFamilyResult(s, WR.decodeRaceCode(WR.encodeRaceCode('2026-12-28', 'Dad', lost(9)))!).state;
    s = WR.addFamilyResult(s, WR.decodeRaceCode(WR.encodeRaceCode('2026-12-21', 'Gran', won(100)))!).state;
    const board = WR.weeklyBoard(s, '2026-12-28');
    expect(board.map((b) => b.name)).toEqual(['Mum', 'Tom', 'Dad']);
    expect(board[1].me).toBe(true);
  });
  it('survives bad saved data', () => {
    expect(WR.parseWorldRace('{')).toEqual(WR.defaultWorldRace());
    const s = WR.recordRaceResult(WR.defaultWorldRace(), '2026-12-28', won(500));
    expect(WR.parseWorldRace(JSON.stringify(s))).toEqual(s);
  });
});

describe('1.3.1 wiring', () => {
  const app = readFileSync('App.tsx', 'utf8');
  it('adds both features to the title screen and keeps the version at 1.3.1', () => {
    expect(app).toContain('<DailyExtrasCard');
    expect(app).toContain('<SaintQuizSheet');
    expect(app).toContain('<WorldRaceSheet');
    expect(app).toContain("const BUILD_LABEL = '1.3.1 (19)';");
    expect(JSON.parse(readFileSync('app.json', 'utf8')).expo.version).toBe('1.3.1');
  });
  it('keeps race runs apart from the saved mission and opens family links', () => {
    expect(app).toContain('const persist = (g: E.GameState | null) => { if (racingRef.current) saveRaceRun(g); else saveRun(g); };');
    expect(app).toContain('spreadthegospel:\\/\\/race\\//i');
    expect(app).toContain('if (racingRef.current) { finishRace(s); return; }');
  });
  it('adds no new entitlements', () => {
    const json = JSON.parse(readFileSync('app.json', 'utf8')).expo.ios;
    expect(Object.keys(json.entitlements)).toEqual(['com.apple.developer.game-center']);
  });
});

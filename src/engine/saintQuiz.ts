/** Daily Saint Quiz (1.3.1): one short quiz a day, the same for everyone, with streak tracking. Pure logic, stored on the device only. */
import { QUIZ_SAINTS, type QuizQuestion, type QuizSaint } from '../content/saintQuiz';

export const SAINT_QUIZ_KEY = 'spreadthegospel.saintquiz.v1';
export const QUIZ_LENGTH = 5;

/** UTC calendar day, YYYY-MM-DD, so the quiz changes at the same moment for everyone. */
export function utcDayKey(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return d.getUTCFullYear() + '-' + p(d.getUTCMonth() + 1) + '-' + p(d.getUTCDate());
}
export function dayNumber(key: string): number { const [y, m, d] = key.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000); }

/** Small deterministic hash of a string (FNV-1a). */
export function hashString(s: string): number { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; }
/** mulberry32 seeded generator. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function shuffled<T>(list: readonly T[], rnd: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export interface DailyQuizQuestion { q: string; options: string[]; answer: number; note: string }
export interface DailyQuiz { day: string; saint: QuizSaint; questions: DailyQuizQuestion[] }

/** Saints are dealt in a shuffled cycle, so every saint appears once before any repeats. */
export function saintForDay(day: string, saints: readonly QuizSaint[] = QUIZ_SAINTS): QuizSaint {
  const n = saints.length; const num = dayNumber(day);
  const cycle = Math.floor(num / n); const pos = ((num % n) + n) % n;
  const order = shuffled(saints.map((_, i) => i), seededRandom(hashString('saint-cycle-' + cycle)));
  return saints[order[pos]];
}

function shuffleQuestion(q: QuizQuestion, rnd: () => number): DailyQuizQuestion {
  const idx = shuffled([0, 1, 2, 3], rnd);
  return { q: q.q, options: idx.map((i) => q.options[i]), answer: idx.indexOf(q.answer), note: q.note };
}

/** Today's quiz: the same saint, questions and answer order on every device for a given UTC day. */
export function quizForDay(day: string, saints: readonly QuizSaint[] = QUIZ_SAINTS): DailyQuiz {
  const saint = saintForDay(day, saints);
  const rnd = seededRandom(hashString('saint-quiz-' + day + '-' + saint.id));
  const picked = shuffled(saint.questions, rnd).slice(0, QUIZ_LENGTH);
  return { day, saint, questions: picked.map((q) => shuffleQuestion(q, rnd)) };
}

export interface SaintQuizState {
  v: 1;
  /** Day of the quiz in progress or completed. */ day: string | null;
  /** Chosen option index for each answered question of that day's quiz. */ answers: number[];
  done: boolean;
  score: number;
  streak: number; bestStreak: number; lastDoneDay: string | null;
  played: number; perfect: number;
}

export function defaultSaintQuiz(): SaintQuizState {
  return { v: 1, day: null, answers: [], done: false, score: 0, streak: 0, bestStreak: 0, lastDoneDay: null, played: 0, perfect: 0 };
}

export function parseSaintQuiz(json: string | null | undefined): SaintQuizState {
  if (!json) return defaultSaintQuiz();
  try {
    const o = JSON.parse(json) as Partial<SaintQuizState>;
    if (!o || o.v !== 1) return defaultSaintQuiz();
    const d = defaultSaintQuiz();
    const answers = Array.isArray(o.answers) ? o.answers.filter((x) => Number.isInteger(x) && x >= 0 && x <= 3).slice(0, QUIZ_LENGTH) : [];
    return { ...d, ...o, v: 1, answers, streak: Math.max(0, o.streak ?? 0), bestStreak: Math.max(0, o.bestStreak ?? 0) };
  } catch { return defaultSaintQuiz(); }
}

/** Streak still alive today: completed today or yesterday. */
export function currentStreak(s: SaintQuizState, today: string): number {
  if (!s.lastDoneDay) return 0;
  const gap = dayNumber(today) - dayNumber(s.lastDoneDay);
  return gap <= 1 && gap >= 0 ? s.streak : 0;
}

export function answersForToday(s: SaintQuizState, today: string): number[] { return s.day === today ? s.answers : []; }
export function doneToday(s: SaintQuizState, today: string): boolean { return s.day === today && s.done; }

/** Records one answer for today's quiz. Ignored if the quiz is already finished or the question is not the next one. */
export function answerQuestion(s: SaintQuizState, today: string, choice: number, quiz: DailyQuiz = quizForDay(today)): SaintQuizState {
  if (!Number.isInteger(choice) || choice < 0 || choice > 3) return s;
  const answers = answersForToday(s, today);
  if (s.day === today && s.done) return s;
  if (answers.length >= quiz.questions.length) return s;
  const next = [...answers, choice];
  if (next.length < quiz.questions.length) return { ...s, day: today, answers: next, done: false, score: 0 };
  const score = next.filter((c, i) => c === quiz.questions[i].answer).length;
  const continued = s.lastDoneDay !== null && dayNumber(today) - dayNumber(s.lastDoneDay) === 1;
  const alreadyCounted = s.lastDoneDay === today;
  const streak = alreadyCounted ? s.streak : continued ? s.streak + 1 : 1;
  return {
    ...s, day: today, answers: next, done: true, score,
    streak, bestStreak: Math.max(s.bestStreak, streak), lastDoneDay: today,
    played: s.played + 1, perfect: s.perfect + (score === quiz.questions.length ? 1 : 0),
  };
}

/** Text for the share card. */
export function quizShareText(s: SaintQuizState, today: string, quiz: DailyQuiz = quizForDay(today)): string {
  const score = s.day === today ? s.score : 0;
  const marks = (s.day === today ? s.answers : []).map((c, i) => (c === quiz.questions[i]?.answer ? '\u2713' : '\u2717')).join(' ');
  const streak = currentStreak(s, today);
  return 'Daily Saint Quiz \u00b7 ' + quiz.saint.name + '\n' + score + '/' + quiz.questions.length + ' correct' + (marks ? '  ' + marks : '')
    + (streak > 0 ? '\n' + streak + (streak === 1 ? '-day' : '-day') + ' quiz streak' : '')
    + '\nCan you beat my score in today\'s Daily Saint Quiz in Spread the Gospel?';
}

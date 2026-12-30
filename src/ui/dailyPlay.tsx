/** Daily Saint Quiz and Weekly World Race screens (1.3.1). Minimal layout matching the app's cards. */
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { C, SERIF } from './theme';
import * as SQ from '../engine/saintQuiz';
import * as WR from '../engine/worldRace';

function T(p: { children: React.ReactNode; s?: number; c?: string; b?: boolean; serif?: boolean; center?: boolean; mt?: number; testID?: string }) {
  return <Text testID={p.testID} style={{ fontSize: p.s ?? 15, color: p.c ?? C.ink, fontWeight: p.b ? '700' : '400', fontFamily: p.serif ? SERIF : undefined, textAlign: p.center ? 'center' : 'left', marginTop: p.mt ?? 0 }}>{p.children}</Text>;
}
function Btn(p: { label: string; onPress: () => void; kind?: 'gold' | 'blue' | 'quiet'; disabled?: boolean; testID?: string }) {
  const k = p.kind ?? 'gold'; const bg = p.disabled ? '#D9D4C7' : k === 'gold' ? C.gold : k === 'blue' ? C.blue : C.white;
  return <Pressable testID={p.testID} accessibilityRole="button" disabled={p.disabled} onPress={p.onPress} style={({ pressed }) => ({ backgroundColor: bg, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 16, justifyContent: 'center', alignItems: 'center', marginTop: 10, borderWidth: k === 'quiet' ? 1 : 0, borderColor: C.line, opacity: pressed ? 0.8 : 1 })}>
    <Text style={{ color: k === 'quiet' ? C.blue : C.white, fontWeight: '700', fontSize: 15, textAlign: 'center' }}>{p.label}</Text></Pressable>;
}
function Card(p: { children: React.ReactNode; style?: object; testID?: string }) {
  return <View testID={p.testID} style={[{ backgroundColor: C.white, borderRadius: 16, padding: 14, marginTop: 10, borderWidth: 1, borderColor: C.line }, p.style]}>{p.children}</View>;
}
function Sheet(p: { title: string; sub?: string; onClose: () => void; children: React.ReactNode }) {
  return <View style={st.scrim}><View style={st.sheet}><View style={{ flexDirection: 'row', alignItems: 'center', padding: 16, paddingBottom: 6 }}><View style={{ flex: 1 }}><T s={24} serif b>{p.title}</T>{p.sub ? <T s={13} c={C.gold} b mt={2}>{p.sub}</T> : null}</View><Pressable testID="sheet-close" accessibilityRole="button" accessibilityLabel="Close" onPress={p.onClose} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#EFE9DC', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 20, color: C.blue }}>{'\u2715'}</Text></Pressable></View>
    <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={{ padding: 16, paddingTop: 0, paddingBottom: 40 }}>{p.children}</ScrollView></View></View>;
}
const field = { marginTop: 8, minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.parchment, paddingHorizontal: 12, paddingVertical: 8, fontSize: 15, color: C.ink } as const;

const streakLabel = (n: number) => (n > 0 ? n + '-day streak' : 'Start a streak today');

/** Two compact rows on the title screen, under Today's Goal. */
export function DailyExtrasCard(p: { quiz: SQ.SaintQuizState; race: WR.WorldRaceState; today: string; week: string; onQuiz: () => void; onRace: () => void }) {
  const done = SQ.doneToday(p.quiz, p.today); const streak = SQ.currentStreak(p.quiz, p.today);
  const saint = SQ.saintForDay(p.today); const best = p.race.best[p.week];
  const row = (id: string, label: string, title: string, line: string, onPress: () => void, divider: boolean) => (
    <Pressable testID={id} accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={{ minHeight: 56, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', borderTopWidth: divider ? 1 : 0, borderColor: C.line }}>
      <View style={{ flex: 1, paddingRight: 8 }}><T s={12} b c={C.gold}>{label}</T><T s={17} serif b c={C.blue} mt={2}>{title}</T><T s={13} c={C.sub} mt={1}>{line}</T></View>
      <T s={22} c={C.blue}>{'\u203a'}</T>
    </Pressable>);
  return <View testID="daily-extras" style={{ backgroundColor: C.white, borderRadius: 16, paddingHorizontal: 14, marginTop: 10, borderWidth: 1, borderColor: C.line }}>
    {row('open-saint-quiz', 'DAILY SAINT QUIZ', done ? 'Completed today \u00b7 ' + p.quiz.score + '/' + SQ.QUIZ_LENGTH : 'Who is today\'s saint?', done ? streakLabel(streak) + ' \u00b7 come back tomorrow' : saint.name + ' \u00b7 ' + streakLabel(streak), p.onQuiz, false)}
    {row('open-world-race', 'WEEKLY WORLD RACE', best ? WR.resultLine(best) : 'Light the world fastest this week', WR.weekLabel(p.week) + ' \u00b7 family challenge', p.onRace, true)}
  </View>;
}

export function SaintQuizSheet(p: { quiz: SQ.SaintQuizState; today: string; onAnswer: (choice: number) => void; onShare: () => void; onClose: () => void }) {
  const q = SQ.quizForDay(p.today);
  const answers = SQ.answersForToday(p.quiz, p.today);
  const done = SQ.doneToday(p.quiz, p.today);
  const n = q.questions.length;
  // step: question being shown; n means the result. revealed: the answer to the shown question is displayed.
  const [step, setStep] = useState(done ? n : Math.max(0, answers.length - 1));
  const [revealed, setRevealed] = useState(!done && answers.length > 0);
  const streak = SQ.currentStreak(p.quiz, p.today);
  const finished = done && step >= n;
  const i = Math.min(step, n - 1); const question = q.questions[i]; const chosen = answers[i];
  const answer = (c: number) => { if (revealed || chosen !== undefined) return; p.onAnswer(c); setRevealed(true); };
  const next = () => { if (i < n - 1) { setStep(i + 1); setRevealed(false); } else setStep(n); };
  return <Sheet title="Daily Saint Quiz" sub={streakLabel(streak)} onClose={p.onClose}>
    <Card testID="quiz-saint"><T s={12} b c={C.sub}>TODAY'S SAINT</T><T s={22} serif b c={C.blue} mt={2}>{q.saint.name}</T><T s={13} c={C.gold} b mt={1}>{q.saint.years}</T><T s={14} mt={6}>{q.saint.intro}</T></Card>
    {finished ? <View testID="quiz-share-card" style={{ backgroundColor: C.blue, borderRadius: 18, padding: 18, marginTop: 10, alignItems: 'center' }}>
      <T s={12} b c={C.amber} center>{'\u2726 DAILY SAINT QUIZ \u2726'}</T>
      <T s={24} serif b c={C.white} center mt={4}>{q.saint.name}</T>
      <T s={40} serif b c={C.amber} center mt={6} testID="quiz-score">{p.quiz.score + '/' + n}</T>
      <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>{answers.map((c, k) => <View key={k} testID={'quiz-mark-' + k} style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: c === q.questions[k].answer ? C.green : C.danger }}><Text style={{ color: C.white, fontWeight: '800' }}>{c === q.questions[k].answer ? '\u2713' : '\u2717'}</Text></View>)}</View>
      <T s={14} c={C.white} center mt={8}>{streakLabel(streak) + ' \u00b7 Best ' + p.quiz.bestStreak}</T>
      <T s={12} c="#DCE5F2" center mt={4}>Spread the Gospel</T>
    </View> : null}
    {finished ? <>
      <Btn testID="quiz-share" label="Share my result" onPress={p.onShare} />
      <Card testID="quiz-review"><T s={12} b c={C.sub}>ANSWERS</T>{q.questions.map((x, k) => <View key={k} style={{ marginTop: 8 }}><T s={14} b>{(answers[k] === x.answer ? '\u2713 ' : '\u2717 ') + x.q}</T><T s={13} c={C.sub} mt={1}>{x.options[x.answer] + '. ' + x.note}</T></View>)}</Card>
      <Card><T s={12} b c={C.sub}>SOURCES</T><T s={13} c={C.sub} mt={2}>{q.saint.source}</T></Card>
      <T s={13} c={C.sub} center mt={10}>A new saint arrives tomorrow.</T>
    </> : <Card testID="quiz-question">
      <T s={12} b c={C.sub}>{'QUESTION ' + (i + 1) + ' OF ' + n}</T>
      <T s={18} serif b mt={4}>{question.q}</T>
      {question.options.map((o, k) => {
        const isAnswer = k === question.answer; const isChosen = chosen === k;
        const bg = !revealed ? C.white : isAnswer ? '#E3F1E8' : isChosen ? '#F6E3E0' : C.white;
        const border = !revealed ? C.line : isAnswer ? C.green : isChosen ? C.danger : C.line;
        return <Pressable key={k} testID={'quiz-option-' + k} accessibilityRole="button" disabled={revealed} onPress={() => answer(k)} style={{ marginTop: 8, minHeight: 48, borderRadius: 12, borderWidth: 1.5, borderColor: border, backgroundColor: bg, paddingHorizontal: 12, paddingVertical: 10, justifyContent: 'center' }}><T b c={C.blue}>{o}</T></Pressable>;
      })}
      {revealed ? <View testID="quiz-note" style={{ marginTop: 10 }}><T b c={chosen === question.answer ? C.green : C.danger}>{chosen === question.answer ? 'Correct' : 'The answer is ' + question.options[question.answer]}</T><T s={13} c={C.sub} mt={2}>{question.note}</T>
        <Btn testID="quiz-next" kind="blue" label={i < n - 1 ? 'Next question' : 'See my result'} onPress={next} /></View> : null}
    </Card>}
  </Sheet>;
}

export function WorldRaceSheet(p: { race: WR.WorldRaceState; week: string; hasRun: boolean; onPlay: () => void; onShare: () => void; onAddCode: (code: string) => string; onName: (name: string) => void; onClose: () => void }) {
  const [code, setCode] = useState(''); const [msg, setMsg] = useState<string | null>(null);
  const [name, setName] = useState(p.race.name);
  const board = WR.weeklyBoard(p.race, p.week); const best = p.race.best[p.week];
  const left = WR.daysLeftInWeek();
  return <Sheet title="Weekly World Race" sub={WR.weekLabel(p.week) + ' \u00b7 ' + left + (left === 1 ? ' day' : ' days') + ' left'} onClose={p.onClose}>
    <Card testID="race-intro"><T s={14}>Carry the Gospel to all 14 regions as fast as you can. Everyone races the same world this week, in a Quick Modern Run on Missionary. Play as often as you like; your best result counts.</T>
      {best ? <T s={14} b c={C.blue} mt={6} testID="race-best">{'Your best: ' + WR.resultLine(best)}</T> : null}
      <Btn testID="race-play" label={p.hasRun ? 'Continue this week\'s race' : best ? 'Race again' : 'Start the race'} onPress={p.onPlay} />
    </Card>
    <Card testID="race-board"><T s={12} b c={C.sub}>THIS WEEK \u00b7 YOU AND YOUR FAMILY</T>
      {board.length === 0 ? <T s={14} c={C.sub} mt={6}>No results yet this week. Finish a race to join the board.</T> : board.map((r, i) => <View key={r.name + i} testID={'race-row-' + i} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
        <T b c={C.gold} s={16}>{String(i + 1)}</T><View style={{ flex: 1, marginLeft: 10 }}><T b c={r.me ? C.blue : C.ink}>{(r.me ? r.name + ' (you)' : r.name)}</T><T s={12} c={C.sub}>{WR.resultLine(r)}</T></View></View>)}
    </Card>
    <Card testID="race-family"><T s={12} b c={C.sub}>FAMILY CHALLENGE</T>
      <T s={13} c={C.sub} mt={4}>Share your result with your family. When they send theirs back, add their code here to compare.</T>
      <T s={13} b mt={8}>Your name on the board</T>
      <TextInput testID="race-name" value={name} onChangeText={setName} onEndEditing={() => p.onName(name)} placeholder="Your name" placeholderTextColor={C.sub} maxLength={16} style={field} />
      <Btn testID="race-share" kind="blue" disabled={!best} label={best ? 'Share my result and invite family' : 'Finish a race to share'} onPress={p.onShare} />
      <T s={13} b mt={10}>Add a family member's code</T>
      <TextInput testID="race-code" value={code} onChangeText={setCode} placeholder="Paste a code or link" placeholderTextColor={C.sub} autoCapitalize="none" autoCorrect={false} style={field} />
      <Btn testID="race-add-code" kind="quiet" label="Add to this week's board" onPress={() => { setMsg(p.onAddCode(code)); setCode(''); }} />
      {msg ? <T s={13} c={C.sub} mt={6} testID="race-code-msg">{msg}</T> : null}
    </Card>
    <T s={12} c={C.sub} center mt={10}>Results stay on your device and are shared only when you choose to share them. Weeks run Monday to Sunday.</T>
  </Sheet>;
}

export function RaceEndCard(p: { result: WR.RaceResult; best: boolean; week: string; onBoard: () => void; onShare: () => void; onAgain: () => void }) {
  return <View style={st.scrim}><View testID="race-end" style={st.modal}>
    <T s={12} b c={C.gold} center>{'\u2726 WEEKLY WORLD RACE \u2726'}</T>
    <T s={28} serif b c={C.blue} center mt={4}>{p.result.won ? 'The world is illuminated' : 'The race is over'}</T>
    <T center c={C.sub} mt={6}>{WR.resultLine(p.result) + (p.best ? ' \u00b7 your best this week' : '')}</T>
    <Btn testID="race-end-board" label="See this week's board" onPress={p.onBoard} />
    <Btn testID="race-end-share" kind="blue" label="Share with family" onPress={p.onShare} />
    <Btn testID="race-end-again" kind="quiet" label="Race again" onPress={p.onAgain} />
  </View></View>;
}

const st = StyleSheet.create({
  scrim: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(20,32,52,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: C.parchment, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '88%', minHeight: '55%' },
  modal: { backgroundColor: C.parchment, margin: 16, marginBottom: 40, borderRadius: 24, padding: 20 },
});

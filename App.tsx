import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Linking, Pressable, ScrollView, Share, StyleSheet, Text, View, type DimensionValue } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import Svg, { Circle, G, Path, Rect, Line } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { Audio } from 'expo-av';
import { C, SERIF } from './src/ui/theme';
import { GEO, MAP_H, MAP_W, dotsPath, litColour } from './src/ui/atlas';
import * as E from './src/engine/game';
import { authenticateGameCenterForAchievement, configureGameCenterStore, evaluateGameCenterAchievements, isGameCenterSignedIn, openGameCenterDashboard, queuePreviousGameCenterWins, reportPendingGameCenter, setGameCenterAccessPoint, syncGameCenter, syncGameCenterRetention } from './src/ui/gameCenter';
import * as EU from './modules/email-updates/emailUpdates';
import { EmailUpdatesForm, type EmailPalette } from './modules/email-updates/EmailUpdatesUI';
import { WORKS, DIFFICULTIES, ERAS, ERA_IDX, GIFTS, MISSIONS, ORIGINS, REGIONS, REGION_BY_ID, SCENARIOS, TREES, type Difficulty, type MissionId, type RegionId, type ScenarioId, type TreeId } from './src/content/data';
import { PACK_PRICE_FALLBACK, campaignLocked, canStart, packForScenario, type PackId } from './src/engine/entitlements';
import * as RT from './src/engine/retention';
import * as CP from './src/engine/companions';
import * as CN from './src/engine/councils';
import { COUNCIL_BY_ID, type CouncilId } from './src/content/councils';
import { COMPANIONS, COMPANION_BY_ID, type CompanionDef, type CompanionId } from './src/content/companions';
import { EVENTS } from './src/content/events';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchPackProducts, fetchProduct, listenForPurchases, loadEntitlements, purchaseFullUnlock, purchasePack, restorePurchases } from './src/ui/iap';
import { DailyExtrasCard, SaintQuizSheet, WorldRaceSheet, RaceEndCard } from './src/ui/dailyPlay';
import * as SQ from './src/engine/saintQuiz';
import * as WR from './src/engine/worldRace';
import { DEFAULT_META, loadMeta, loadRun, saveMeta, saveRun, unlockedDifficulties, unlockedScenarios, type Meta } from './src/ui/storage';
import * as GR from './src/ui/growth';
import { askNotificationPermission, cancelReminders, growthStore, listenForReminderTaps, notificationPermission, openCrossLinkApp, openInAppBrowser, openSystemSettings, openWebLink, requestNativeReview, scheduleWeeklyReminder, scheduleDailyReminder, cancelDailyReminder } from './src/ui/growthNative';

const REMINDER_TITLE = 'Spread the Gospel';
const REMINDER_BODY = 'Your mission is waiting. Continue carrying the light to every region.';

/** App Store page added to shared results so a share leads straight to the App Store. */
const APP_STORE_LINK = 'https://apps.apple.com/app/id6846736972';
const SUPPORT = { email: 'hello@modernlife.studio', privacy: 'https://modernlife.studio/spread-the-gospel-privacy-policy/', terms: 'https://modernlife.studio/terms/' };
type Sheet = null | { k: 'packs' } | { k: 'journey' } | { k: 'tree'; tree: TreeId; sel?: string } | { k: 'region'; id: RegionId } | { k: 'regions' } | { k: 'chronicle' } | { k: 'settings' } | { k: 'email' } | { k: 'legal'; doc: 'privacy' | 'terms' } | { k: 'unlock'; back?: 'companions' | 'councils' } | { k: 'companions' } | { k: 'councils' } | { k: 'quiz' } | { k: 'race' };
const BUILD_LABEL = '1.3.1 (19)';
const DAILY_TITLE = "Today's mission awaits";
const DAILY_BODY = 'Your daily goal in Spread the Gospel is ready. A few minutes can carry the light a little further.';
const PACK_INFO: Record<PackId, { years: string; preview: string }> = {
  apostles: { years: 'From AD 46', preview: 'Travel with Barnabas and Paul from Antioch to Cyprus, Macedonia, Athens, Ephesus, Malta and Rome, and meet the Council of Jerusalem.' },
  americas: { years: 'From 1524', preview: 'Walk with the first friars in Mexico, the devotion of Guadalupe, the defence of native peoples by Bartolomé de las Casas, and missions from Lima to New France.' },
  asia: { years: 'From 1542', preview: 'Follow Francis Xavier from Goa to Japan, Matteo Ricci and Xu Guangqi in China, and the first Christian communities of the Philippines and Korea.' },
};
const EMAIL_PALETTE: EmailPalette = { card: C.white, text: C.ink, sub: C.sub, border: C.line, accent: C.blue, accentText: C.white, field: C.parchment, error: C.danger, good: C.green };
let MAP_SCALE = 0.95; let VIEW_W = MAP_W * MAP_SCALE; let VIEW_H = MAP_H * MAP_SCALE;
function setMapScale(h: number) { MAP_SCALE = Math.max(0.45, Math.min(1.9, h / MAP_H)); VIEW_W = MAP_W * MAP_SCALE; VIEW_H = MAP_H * MAP_SCALE; }
const pct = (f: number) => Math.round(f * 100) + '%';

function T(p: { children: React.ReactNode; s?: number; c?: string; b?: boolean; serif?: boolean; center?: boolean; mt?: number; n?: number; testID?: string }) {
  return <Text testID={p.testID} numberOfLines={p.n} style={{ fontSize: p.s ?? 15, color: p.c ?? C.ink, fontWeight: p.b ? '700' : '400', fontFamily: p.serif ? SERIF : undefined, textAlign: p.center ? 'center' : 'left', marginTop: p.mt ?? 0 }}>{p.children}</Text>;
}
function Btn(p: { label: string; onPress: () => void; kind?: 'gold' | 'blue' | 'quiet'; disabled?: boolean; testID?: string; flex?: boolean | number; small?: boolean; compact?: boolean }) {
  const k = p.kind ?? 'gold'; const bg = p.disabled ? '#D9D4C7' : k === 'gold' ? C.gold : k === 'blue' ? C.blue : C.white;
  return <Pressable testID={p.testID} disabled={p.disabled} onPress={p.onPress} style={({ pressed }) => [{ backgroundColor: bg, borderRadius: 14, paddingVertical: p.small ? 10 : 15, paddingHorizontal: p.compact ? 4 : 16, justifyContent: 'center', alignItems: 'center', marginTop: 10, borderWidth: k === 'quiet' ? 1 : 0, borderColor: C.line, opacity: pressed ? 0.8 : 1 }, p.flex ? { flex: typeof p.flex === 'number' ? p.flex : 1 } : null]}>
    <Text style={{ color: k === 'quiet' ? C.blue : C.white, fontWeight: '700', fontSize: p.small ? 14 : 17, textAlign: 'center' }} numberOfLines={p.compact ? 1 : undefined} adjustsFontSizeToFit={p.compact ? true : undefined} minimumFontScale={p.compact ? 0.8 : undefined}>{p.label}</Text></Pressable>;
}
function Bar(p: { v: number; colour: string; h?: number; testID?: string }) { return <View testID={p.testID} style={{ height: p.h ?? 8, backgroundColor: '#E9E3D6', borderRadius: 6, overflow: 'hidden', marginTop: 6 }}><View style={{ width: (Math.max(0, Math.min(100, p.v * 100)) + '%') as DimensionValue, height: '100%', backgroundColor: p.colour, borderRadius: 6 }} /></View>; }
function Card(p: { children: React.ReactNode; style?: object; testID?: string; onPress?: () => void; selected?: boolean }) {
  const st = [{ backgroundColor: C.white, borderRadius: 16, padding: 14, marginTop: 10, borderWidth: p.selected ? 2 : 1, borderColor: p.selected ? C.gold : C.line }, p.style];
  return p.onPress ? <Pressable testID={p.testID} onPress={p.onPress} style={st}>{p.children}</Pressable> : <View testID={p.testID} style={st}>{p.children}</View>;
}

function WorldMap(p: { g: E.GameState | null; onRegion?: (id: RegionId) => void; onSpark?: (id: number) => void; preview?: RegionId }) {
  const g = p.g; const day = g?.day ?? 0;
  const layers = REGIONS.map((r) => {
    const n = GEO[r.id].dots.length; const f = g ? g.regions[r.id].f : r.id === p.preview ? 0.35 : 0; const lit = f > 0 ? Math.max(1, Math.round(n * f)) : 0;
    return { id: r.id, n, lit, f, persecuted: !!g && (g.regions[r.id].persecution > 0 || g.regions[r.id].war > 0), closed: !!g && g.regions[r.id].closed > 0 };
  });
  const key = layers.map((l) => l.lit).join(',');
  const paths = useMemo(() => layers.map((l) => ({ id: l.id, dim: dotsPath(l.id, l.lit, l.n), bright: dotsPath(l.id, 0, l.lit), f: l.f, persecuted: l.persecuted, closed: l.closed })), [key, layers.map((l) => (l.persecuted ? 'p' : '') + (l.closed ? 'c' : '')).join(',')]);
  const routes = g ? g.routes.filter((x) => day - x.day < 150) : [];
  return (<View style={{ width: VIEW_W, height: VIEW_H }}>
    <Svg width={VIEW_W} height={VIEW_H} viewBox={'0 0 ' + MAP_W + ' ' + MAP_H}>
      <Rect x={0} y={0} width={MAP_W} height={MAP_H} fill={C.ocean} />
      {[1, 2, 3, 4, 5].map((i) => <Line key={'h' + i} x1={0} x2={MAP_W} y1={(MAP_H / 6) * i} y2={(MAP_H / 6) * i} stroke="#CBD9E8" strokeWidth={1} />)}
      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => <Line key={'v' + i} y1={0} y2={MAP_H} x1={(MAP_W / 12) * i} x2={(MAP_W / 12) * i} stroke="#CBD9E8" strokeWidth={1} />)}
      {paths.map((l) => <G key={l.id}><Path d={l.dim} fill={l.persecuted ? '#C9A9A3' : l.closed ? '#9C9AA3' : C.dot} />{l.bright ? <><Path d={l.bright} fill={C.amber} opacity={0.35} transform="translate(0,0)" strokeWidth={3} stroke={C.amber} /><Path d={l.bright} fill={litColour(l.f)} /></> : null}</G>)}
      {routes.map((x, i) => { const a = GEO[x.from], b = GEO[x.to]; const mx = (a.cx + b.cx) / 2, my = Math.min(a.cy, b.cy) - 40; return <Path key={i} d={'M' + a.cx + ' ' + a.cy + ' Q' + mx + ' ' + my + ' ' + b.cx + ' ' + b.cy} stroke={C.gold} strokeWidth={2.2} strokeDasharray={x.kind === 'digital' ? '2 6' : x.kind === 'mission' ? '14 5' : '8 6'} fill="none" opacity={Math.max(0.2, 1 - (day - x.day) / 150)} />; })}
    </Svg>
    {g && p.onRegion ? REGIONS.map((r) => { const ge = GEO[r.id]; const st = g.regions[r.id]; return (
      <Pressable key={r.id} testID={'region-' + r.id} onPress={() => p.onRegion!(r.id)} style={{ position: 'absolute', left: ge.cx * MAP_SCALE - (st.reached ? 26 : 11), top: ge.cy * MAP_SCALE - (st.reached ? 36 : 11), width: st.reached ? 52 : 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: st.persecution > 0 || st.war > 0 ? C.danger : st.closed > 0 ? '#55525E' : st.lit ? C.gold : st.reached ? 'rgba(27,54,93,0.82)' : 'rgba(27,54,93,0.18)' }}>
        <Text style={{ fontSize: 11, fontWeight: '700', color: st.reached ? C.white : C.sub }}>{(st.closed > 0 ? '\u26D4 ' : st.war > 0 ? '\u2694 ' : '') + (st.lit ? '\u2726 ' + pct(st.f) : st.reached ? pct(st.f) : st.closed > 0 ? '' : '\u2022')}</Text></Pressable>); }) : null}
    {/* 19 Dec: Grace Sparks are drawn above the region percentage labels so they are never hidden behind them. */}
    {g ? <Svg pointerEvents="none" width={VIEW_W} height={VIEW_H} viewBox={'0 0 ' + MAP_W + ' ' + MAP_H} style={{ position: 'absolute', left: 0, top: 0 }}>
      {g.sparks.map((k) => { const d = GEO[k.region].dots[Math.min(k.dot, GEO[k.region].dots.length - 1)]; return <G key={k.id}><Circle cx={d[0]} cy={d[1]} r={k.blessed ? 17 : 13} fill={C.amber} opacity={0.35} /><Circle cx={d[0]} cy={d[1]} r={k.blessed ? 9 : 7} fill={k.blessed ? C.white : C.amber} stroke={C.gold} strokeWidth={2.5} /></G>; })}
    </Svg> : null}
    {g && p.onSpark ? g.sparks.map((k) => { const d = GEO[k.region].dots[Math.min(k.dot, GEO[k.region].dots.length - 1)]; return <Pressable key={'s' + k.id} testID={'spark-' + k.id} accessibilityLabel="Grace Spark" onPress={() => p.onSpark!(k.id)} style={{ position: 'absolute', left: d[0] * MAP_SCALE - 24, top: d[1] * MAP_SCALE - 24, width: 48, height: 48, borderRadius: 24 }} />; }) : null}
  </View>);
}

export default function App() { return <SafeAreaProvider><Root /></SafeAreaProvider>; }
function Root() {
  const [meta, setMeta] = useState<Meta>(DEFAULT_META); const [ready, setReady] = useState(false);
  const [screen, setScreen] = useState<'title' | 'setup' | 'game'>('title');
  const [saved, setSavedState] = useState<E.GameState | null>(null); const setSaved = (v: E.GameState | null) => { savedRef.current = v; setSavedState(v); };
  const gRef = useRef<E.GameState | null>(null); const [, setFrame] = useState(0); const redraw = () => setFrame((n) => n + 1);
  const [speed, setSpeed] = useState<0 | 1 | 2>(1); const [mapH, setMapH] = useState(0); const [sheet, setSheet] = useState<Sheet>(null); const [tutorial, setTutorial] = useState(-1);
  const [setup, setSetup] = useState<{ scenario: ScenarioId; difficulty: Difficulty; origin: string }>({ scenario: 'campaign', difficulty: 'missionary', origin: 'jerusalem' });
  const [toast, setToast] = useState<string | null>(null); const sounds = useRef<{ chime?: Audio.Sound; bless?: Audio.Sound }>({});
  const metaRef = useRef(meta); metaRef.current = meta;
  const [full, setFull] = useState(false); const [price, setPrice] = useState<string | null>(null);
  const [packs, setPacks] = useState<PackId[]>([]); const packsRef = useRef<PackId[]>([]); packsRef.current = packs;
  const [packPrices, setPackPrices] = useState<Partial<Record<PackId, string>>>({});
  const [ret, setRet] = useState<RT.RetentionState>(RT.defaultRetention()); const retRef = useRef(ret);
  const [dailyAsk, setDailyAsk] = useState(false); const [today, setToday] = useState(RT.dayKey()); const reachedSeen = useRef(0);
  const updateRet = (fn: (r: RT.RetentionState) => RT.RetentionState) => { const n = fn(retRef.current); if (n === retRef.current) return n; retRef.current = n; setRet(n); AsyncStorage.setItem(RT.RETENTION_KEY, JSON.stringify(n)).catch(() => undefined); syncGameCenterRetention(n).catch(() => undefined); return n; };
  const goalProgress = (kind: RT.GoalKind, amount = 1) => { const res = RT.addGoalProgress(retRef.current, kind, amount, RT.dayKey()); updateRet(() => res.state); if (res.completed) { flash('Daily goal complete! ' + (res.state.streak > 1 ? res.state.streak + '-day streak' : 'Well done')); buzz('success'); notificationPermission().then((perm) => { if (RT.shouldAskDailyReminder(retRef.current, true, perm === 'denied')) setDailyAsk(true); }).catch(() => undefined); } };
  const [growth, setGrowth] = useState<GR.GrowthState | null>(null); const growthRef = useRef<GR.GrowthState | null>(null);
  const [growthReady, setGrowthReady] = useState(false); const [moreApps, setMoreApps] = useState(false); const [reminderNote, setReminderNote] = useState<string | null>(null);
  const pendingLink = useRef<string | null>(null); const linkArrived = useRef(false); const savedRef = useRef<E.GameState | null>(null);
  const screenRef = useRef(screen); screenRef.current = screen; const tutorialRef = useRef(tutorial); tutorialRef.current = tutorial;
  const updateGrowth = (fn: (g: GR.GrowthState) => GR.GrowthState) => { const cur = growthRef.current; if (!cur) return; const n = fn(cur); if (n === cur) return; growthRef.current = n; setGrowth(n); GR.saveGrowth(growthStore, n); };
  const trackGrowth = (name: GR.AnalyticsEventName, props?: GR.AnalyticsProps) => updateGrowth((g) => GR.track(g, name, Date.now(), props));
  useEffect(() => { loadEntitlements().then((e) => { setFull(e.fullUnlock); setPacks(e.packs ?? []); }).catch(() => undefined); fetchProduct().then((p) => setPrice(p?.price ?? null)).catch(() => undefined); fetchPackProducts().then((m) => { const o: Partial<Record<PackId, string>> = {}; for (const k of Object.keys(m) as PackId[]) o[k] = m[k]?.price; setPackPrices(o); }).catch(() => undefined);
    AsyncStorage.getItem(RT.RETENTION_KEY).then((j) => { const n = RT.refreshDay(RT.parseRetention(j), RT.dayKey()); retRef.current = n; setRet(n); }).catch(() => undefined);
    return listenForPurchases((e) => { setFull(e.fullUnlock); setPacks(e.packs ?? []); redraw(); }); }, []);
  useEffect(() => { const t = setInterval(() => setToday(RT.dayKey()), 60000); return () => clearInterval(t); }, []);
  const buyUnlock = async () => { const r = await purchaseFullUnlock(); setFull(r.entitlements.fullUnlock); setPacks(r.entitlements.packs ?? []); if (r.ok) { trackGrowth('purchase', { product: 'full_unlock' }); buzz('success'); play('bless'); redraw(); } return r.message; };
  const buyPack = async (id: PackId) => { const r = await purchasePack(id); setFull(r.entitlements.fullUnlock); setPacks(r.entitlements.packs ?? []); if (r.ok) { trackGrowth('purchase', { product: 'pack_' + id }); buzz('success'); play('bless'); } return r.message; };
  const playPack = (id: PackId) => { setSetup((x) => ({ ...x, scenario: id })); setSheet(null); setScreen('setup'); };
  const turnOnDailyReminder = async () => {
    setDailyAsk(false);
    const perm = await notificationPermission();
    const ok = perm === 'granted' ? true : perm === 'denied' ? false : await askNotificationPermission();
    if (ok) await scheduleDailyReminder(18, 30, DAILY_TITLE, DAILY_BODY, 'play');
    updateRet((r) => ({ ...r, dailyAsked: true, dailyReminder: ok }));
    if (!ok) flash('Notifications are off for Spread the Gospel in iPhone Settings.');
  };
  const declineDailyReminder = () => { setDailyAsk(false); updateRet((r) => ({ ...r, dailyAsked: true })); };
  const toggleDailyReminder = async (on: boolean) => {
    if (!on) { await cancelDailyReminder(); updateRet((r) => ({ ...r, dailyReminder: false, dailyAsked: true })); return; }
    await turnOnDailyReminder();
  };
  const restoreUnlock = async () => { const r = await restorePurchases(); setFull(r.entitlements.fullUnlock); setPacks(r.entitlements.packs ?? []); if (r.ok) redraw(); return r.message; };
  useEffect(() => { (async () => { const [m, r, gs] = await Promise.all([loadMeta(), loadRun(), GR.loadGrowth(growthStore)]); if (r) CN.repairCouncils(r); setMeta(m); setSaved(r); savedRef.current = r; setReady(true);
    // Preserve earlier progress without asking for Game Center sign-in at launch.
    (async () => {
      await configureGameCenterStore(growthStore);
      await queuePreviousGameCenterWins(m.wins, m.bestDays);
      if (r) await syncGameCenter(r);
    })().catch(() => undefined);
    const existing = !!r || m.played > 0 || m.tutorialDone || m.wins > 0;
    const g0 = GR.startSession(gs, Date.now(), existing, m.rated); growthRef.current = g0; setGrowth(g0); GR.saveGrowth(growthStore, g0); setGrowthReady(true);
    if (m.tutorialDone) updateGrowth((g) => GR.markOnboardingComplete(g, Date.now()));
    try { const [a, b] = await Promise.all([Audio.Sound.createAsync(require('./assets/chime.wav')), Audio.Sound.createAsync(require('./assets/bless.wav'))]); sounds.current = { chime: a.sound, bless: b.sound }; } catch { /* audio unavailable */ } })(); }, []);
  // ---- 1.3.1: Daily Saint Quiz and Weekly World Race (stored on the device only).
  const [quiz, setQuiz] = useState<SQ.SaintQuizState>(SQ.defaultSaintQuiz()); const quizRef = useRef(quiz);
  const [race, setRace] = useState<WR.WorldRaceState>(WR.defaultWorldRace()); const raceRef = useRef(race);
  const [quizDay, setQuizDay] = useState(SQ.utcDayKey()); const [raceWeek, setRaceWeek] = useState(WR.weekKey());
  const racingRef = useRef(false); const [racing, setRacing] = useState(false); const [raceRunSaved, setRaceRunSaved] = useState(false);
  const raceWeekOfRun = useRef<string | null>(null); const [raceBestNow, setRaceBestNow] = useState(false);
  const setRacingBoth = (v: boolean) => { racingRef.current = v; setRacing(v); };
  const updateQuiz = (fn: (q: SQ.SaintQuizState) => SQ.SaintQuizState) => { const n = fn(quizRef.current); if (n === quizRef.current) return; quizRef.current = n; setQuiz(n); AsyncStorage.setItem(SQ.SAINT_QUIZ_KEY, JSON.stringify(n)).catch(() => undefined); };
  const updateRace = (fn: (r: WR.WorldRaceState) => WR.WorldRaceState) => { const n = fn(raceRef.current); if (n === raceRef.current) return; raceRef.current = n; setRace(n); AsyncStorage.setItem(WR.WORLD_RACE_KEY, JSON.stringify(n)).catch(() => undefined); };
  const saveRaceRun = (g: E.GameState | null) => { if (!g || g.status !== 'playing') { AsyncStorage.removeItem(WR.RACE_RUN_KEY).catch(() => undefined); setRaceRunSaved(false); } else { AsyncStorage.setItem(WR.RACE_RUN_KEY, JSON.stringify(g)).catch(() => undefined); setRaceRunSaved(true); } };
  /** Saves the current run: a race run goes to its own slot so the player's mission is never overwritten. */
  const persist = (g: E.GameState | null) => { if (racingRef.current) saveRaceRun(g); else saveRun(g); };
  useEffect(() => { Promise.all([AsyncStorage.getItem(SQ.SAINT_QUIZ_KEY), AsyncStorage.getItem(WR.WORLD_RACE_KEY), AsyncStorage.getItem(WR.RACE_RUN_KEY)]).then(([a, b, c]) => {
    const q = SQ.parseSaintQuiz(a); quizRef.current = q; setQuiz(q);
    const r = WR.parseWorldRace(b); raceRef.current = r; setRace(r);
    let run: E.GameState | null = null; try { run = c ? JSON.parse(c) as E.GameState : null; } catch { run = null; }
    setRaceRunSaved(!!run && run.v === 4 && run.status === 'playing' && r.runWeek === WR.weekKey());
  }).catch(() => undefined); }, []);
  useEffect(() => { const t = setInterval(() => { setQuizDay(SQ.utcDayKey()); setRaceWeek(WR.weekKey()); }, 60000); return () => clearInterval(t); }, []);
  const updateMeta = (fn: (m: Meta) => Meta) => { const n = fn(metaRef.current); setMeta(n); saveMeta(n); };
  const play = (k: 'chime' | 'bless') => { if (!metaRef.current.sound) return; const s = sounds.current[k]; if (s) s.replayAsync().catch(() => undefined); };
  const buzz = (k: 'light' | 'success') => { if (!metaRef.current.haptics) return; try { (k === 'light' ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light) : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)).catch(() => undefined); } catch { /* no haptics */ } };
  const flash = (t: string) => { setToast(t); setTimeout(() => setToast((x) => (x === t ? null : x)), 1800); };
  const g = gRef.current;
  const paused = speed === 0 || !!sheet || !!g?.pending || (g?.eraNotice ?? null) !== null || tutorial >= 0 || g?.status !== 'playing' || (!!g && campaignLocked(g, full));
  useEffect(() => {
    if (screen !== 'game' || paused) return;
    const id = setInterval(() => { const s = gRef.current; if (!s) return; const before = s.status; const lit = E.litCount(s); CP.syncCompanionAccess(s, fullRef.current); E.tick(s);
      if (E.litCount(s) > lit) { play('bless'); buzz('success'); }
      if (s.day % 15 === 0 || s.pending || s.eraNotice !== null) { persist(s); if (!racingRef.current) syncGameCenter(s).catch(() => undefined); if (s.eraNotice !== null) { play('bless'); buzz('success'); } }
      if (s.status !== before) finish(s); const reachedNow = E.reachedCount(s); if (reachedNow > reachedSeen.current) (racingRef.current ? undefined : goalProgress('regions', reachedNow - reachedSeen.current)); reachedSeen.current = reachedNow; redraw(); }, E.TICK_MS[speed === 2 ? 2 : 1]);
    return () => clearInterval(id);
  }, [screen, paused, speed]);
  // ---- Game Center: queue progress on the device; sign in only on an achievement during play or when the player opens Game Center.
  const [gcReady, setGcReady] = useState(false);
  const gcAuthActive = useRef(false);
  useEffect(() => { configureGameCenterStore(growthStore).then(() => setGcReady(true)).catch(() => undefined); }, []);
  const gcProgress = g ? evaluateGameCenterAchievements(g).map((x) => x.id + ':' + x.percent).join(',') + ':' + g.status : '';
  const gcCanPrompt = screen === 'game' && tutorial < 0 && !sheet;
  useEffect(() => {
    if (!ready || !gcReady || !g) return;
    (async () => {
      await syncGameCenter(g);
      if (!gcCanPrompt || screenRef.current !== 'game' || tutorialRef.current >= 0) return;
      if (!evaluateGameCenterAchievements(g).some((x) => x.percent >= 100) && !isGameCenterSignedIn()) return;
      if (isGameCenterSignedIn()) { await reportPendingGameCenter(); return; }
      if (gcAuthActive.current) return;
      gcAuthActive.current = true;
      try {
        const ok = await authenticateGameCenterForAchievement();
        if (ok) setGameCenterAccessPoint((screenRef.current as string) === 'title');
      } finally { gcAuthActive.current = false; }
    })().catch(() => undefined);
  }, [ready, gcReady, g, gcProgress, gcCanPrompt]);
  const openAchievements = async (which: 'default' | 'achievements' = 'default') => {
    try {
      await configureGameCenterStore(growthStore);
      if (savedRef.current && savedRef.current !== gRef.current) await syncGameCenter(savedRef.current);
      if (gRef.current) await syncGameCenter(gRef.current);
    } catch { /* the stored queue is still reported */ }
    const ok = await openGameCenterDashboard(which);
    if (!ok) flash('Sign in to Game Center in iOS Settings to view achievements and leaderboards');
  };
  useEffect(() => { setGameCenterAccessPoint(screen === 'title' && !sheet); }, [screen, sheet]);
  useEffect(() => { const sub = AppState.addEventListener('change', (st) => { if (st !== 'active' && gRef.current) { persist(gRef.current); setSpeed(0); } }); return () => sub.remove(); }, []);
  const finishRace = (s: E.GameState) => {
    const week = raceWeekOfRun.current ?? WR.weekKey();
    const result: WR.RaceResult = { won: s.status === 'won', days: Math.round(s.day), lit: E.litCount(s), faithful: Math.round(E.regionAvgPct(s) * 100) };
    setRaceBestNow(WR.isBetter(result, raceRef.current.best[week]));
    updateRace((r) => WR.recordRaceResult(r, week, result));
    saveRaceRun(null);
  };
  const finish = (s: E.GameState) => {
    if (racingRef.current) { finishRace(s); return; }
    syncGameCenter(s).catch(() => undefined);
    saveRun(null); setSaved(null);
    updateMeta((m) => { const won = s.status === 'won'; const saints = won ? Array.from(new Set([...m.saints, ...REGIONS.map((r) => r.patron)])) : Array.from(new Set([...m.saints, ...REGIONS.filter((r) => s.regions[r.id].lit).map((r) => r.patron)]));
      return { ...m, played: m.played + 1, wins: m.wins + (won ? 1 : 0), winsBy: won ? { ...m.winsBy, [s.difficulty]: (m.winsBy[s.difficulty] ?? 0) + 1 } : m.winsBy, best: Math.max(m.best, E.score(s)), bestDays: won ? Math.min(m.bestDays ?? 99999, s.day) : m.bestDays, saints }; });
    // The automatic review prompt now waits for the growth-standard guards (milestone, 3rd session, 3 per 365 days).
    if (s.status === 'won') updateGrowth((g) => GR.markReviewMilestone(g));
    updateRet((r) => RT.recordFinish(r, s.scenario, s.status === 'won', RT.dayKey()));
  };
  const start = (origin?: string) => { setRacingBoth(false); if (!canStart(setup.scenario, setup.difficulty, full, packsRef.current)) { setSheet(packForScenario(setup.scenario) ? { k: 'packs' } : { k: 'unlock' }); return; } updateRet((r) => RT.recordStart(r, setup.scenario, RT.dayKey())); const s = E.newGame({ origin: origin ?? setup.origin, scenario: setup.scenario, difficulty: setup.difficulty }); gRef.current = s; reachedSeen.current = E.reachedCount(s); setSaved(null); saveRun(s); setSpeed(1); setSheet(null); setScreen('game'); if (!metaRef.current.tutorialDone) setTutorial(0); redraw(); };
  const resume = () => { setRacingBoth(false); if (!saved) return; gRef.current = saved; reachedSeen.current = E.reachedCount(saved); setSpeed(0); setScreen('game'); redraw(); };
  const startRace = async () => {
    const week = WR.weekKey(); setRaceWeek(week);
    let run: E.GameState | null = null;
    if (raceRef.current.runWeek === week) { try { const c = await AsyncStorage.getItem(WR.RACE_RUN_KEY); const x = c ? JSON.parse(c) as E.GameState : null; if (x && x.v === 4 && x.status === 'playing') run = x; } catch { run = null; } }
    if (!run) { run = E.newGame({ origin: WR.RACE_ORIGIN, scenario: WR.RACE_SCENARIO, difficulty: WR.RACE_DIFFICULTY, seed: WR.weekSeed(week) }); updateRace((r) => WR.recordRaceAttempt(r, week)); }
    raceWeekOfRun.current = week; setRacingBoth(true); gRef.current = run; reachedSeen.current = E.reachedCount(run); saveRaceRun(run);
    setSpeed(run.day > 0 ? 0 : 1); setTutorial(-1); setSheet(null); setScreen('game'); redraw();
  };
  const leaveRace = (openBoard: boolean) => { setRacingBoth(false); gRef.current = null; setSheet(openBoard ? { k: 'race' } : null); setScreen('title'); };
  const shareRace = async () => { const text = WR.raceShareText(raceRef.current, WR.weekKey()); if (!text) { flash('Finish a race this week to share your result'); return; } trackGrowth('share_tap', { placement: 'result' }); try { await Share.share({ message: text + '\n' + APP_STORE_LINK }); } catch { flash('Sharing is not available here'); } };
  const addRaceCode = (code: string): string => {
    const e = WR.decodeRaceCode(code);
    if (!e) return 'That code could not be read. Check it and try again.';
    if (e.week !== WR.weekKey()) return 'That result is from another week. Ask for this week\'s code.';
    const res = WR.addFamilyResult(raceRef.current, e); updateRace(() => res.state);
    return res.outcome === 'added' ? e.name + ' joined this week\'s board.' : res.outcome === 'updated' ? e.name + '\'s best result was updated.' : res.outcome === 'kept' ? e.name + ' is already on the board with a better result.' : 'This week\'s family board is full.';
  };
  const shareQuiz = async () => { trackGrowth('share_tap', { placement: 'result' }); try { await Share.share({ message: SQ.quizShareText(quizRef.current, SQ.utcDayKey()) + '\n' + APP_STORE_LINK }); } catch { flash('Sharing is not available here'); } };
  const spark = (id: number) => { const s = gRef.current; if (!s) return; const k = s.sparks.find((x) => x.id === id); const v = E.collectSpark(s, id); if (v) { if (!racingRef.current) goalProgress('sparks'); play(k?.blessed ? 'bless' : 'chime'); buzz('light'); flash('+' + v + ' Grace'); redraw(); } };
  const buyWork = (id: string) => { const s = gRef.current; if (s && E.buyWork(s, id)) { if (!racingRef.current) goalProgress('gifts'); play('bless'); buzz('success'); persist(s); if (!racingRef.current) syncGameCenter(s).catch(() => undefined); redraw(); } };
  const buyGift = (id: string) => { const s = gRef.current; if (s && E.buy(s, id)) { if (!racingRef.current) goalProgress('gifts'); play('bless'); buzz('success'); persist(s); if (!racingRef.current) syncGameCenter(s).catch(() => undefined); redraw(); } };
  const onEra = () => { const s = gRef.current; if (s) { E.dismissEra(s); persist(s); redraw(); } };
  const fullRef = useRef(full); fullRef.current = racing ? false : full;
  const syncCompanions = (s: E.GameState) => CP.syncCompanionAccess(s, fullRef.current);
  const companionAction = (event: 'companion_invite' | 'companion_rest' | 'companion_travel', id: string, fn: (s: E.GameState) => boolean) => {
    const s = gRef.current; if (!s || s.status !== 'playing' || campaignLocked(s, fullRef.current)) return;
    syncCompanions(s);
    if (fn(s)) { trackGrowth(event, { route: id.toLowerCase() }); buzz(event === 'companion_invite' ? 'success' : 'light'); if (event === 'companion_invite') play('bless'); persist(s); redraw(); }
  };
  const companionTravel = (id: RegionId) => companionAction('companion_travel', id, (s) => E.travelWithCompanions(s, id, fullRef.current));
  const councilAction = (event: 'council_convene' | 'council_answer', id: string, fn: (s: E.GameState) => boolean) => {
    const s = gRef.current; if (!s) return;
    CN.repairCouncils(s);
    if (fn(s)) { trackGrowth(event, { route: id.toLowerCase() }); buzz('light'); persist(s); redraw(); }
  };
  const concludeCouncil = () => {
    const s = gRef.current; if (!s) return;
    const id = CN.activeCouncil(s)?.id ?? '';
    const o = CN.concludeCouncil(s, fullRef.current);
    if (o) { trackGrowth('council_conclude', { route: id, result: o.faithful === o.total ? 'faithful' : 'departed' }); if (!racingRef.current) goalProgress('decisions'); buzz('success'); play('bless'); persist(s); redraw(); }
  };
  const mission = (k: MissionId, id: RegionId) => { const s = gRef.current; if (s) syncCompanions(s); if (s && E.runMission(s, k, id)) { play('bless'); buzz('success'); flash(MISSIONS[k].name + ' ✓'); persist(s); redraw(); } };
  const setStance = (x: E.Stance) => { const s = gRef.current; if (s && E.setStance(s, x)) { buzz('light'); persist(s); redraw(); } };
  const choose = (c: 'a' | 'b') => { const s = gRef.current; if (s && E.resolveEvent(s, c)) { if (!racingRef.current) goalProgress('decisions'); buzz('light'); persist(s); redraw(); } };
  const share = async (placement: 'result' | 'map' | 'settings' = 'settings') => { const s = gRef.current; const msg = s && s.status !== 'playing' ? E.shareText(s) : placement === 'map' && s ? 'My world map in Spread the Gospel: ' + E.litCount(s) + ' of 14 regions illuminated so far. Can you illuminate every region?' : 'I am spreading the light of faith across the world in Spread the Gospel. Can you illuminate every region?'; trackGrowth('share_tap', { placement }); try { await Share.share({ message: GR.shareMessage(msg, placement) }); } catch { flash('Sharing is not available here'); } };
  // Rate opens the App Store write-review page directly (Tom, 22 Dec 2026). The automatic prompt after the first win is unchanged.
  const rate = () => Linking.openURL('https://apps.apple.com/app/id6846736972?action=write-review').catch(() => flash('Please rate us on the App Store.'));
  const openLegal = (d: 'privacy' | 'terms') => Linking.openURL(d === 'privacy' ? SUPPORT.privacy : SUPPORT.terms).catch(() => undefined);
  const contact = () => Linking.openURL('mailto:' + SUPPORT.email + '?subject=Spread%20the%20Gospel').catch(() => flash(SUPPORT.email));

  // ---- Incoming links (cold start and warm), applied only after saved progress has loaded.
  const applyLink = (url: string | null) => {
    const raceEntry = WR.decodeRaceCode(url && /spreadthegospel:\/\/race\//i.test(url) ? url : null);
    if (raceEntry) {
      setScreen('title');
      if (racingRef.current) { persist(gRef.current); setRacingBoth(false); gRef.current = null; }
      if (raceEntry.week === WR.weekKey()) { const res = WR.addFamilyResult(raceRef.current, raceEntry); updateRace(() => res.state); flash(res.outcome === 'full' ? 'This week\'s family board is full.' : raceEntry.name + ' joined this week\'s board.'); }
      else flash('That family result is from another week.');
      setSheet({ k: 'race' });
      return;
    }
    const r = GR.parseDeepLink(url);
    updateGrowth((g) => GR.track(g, 'deep_link_open', Date.now(), { route: GR.routeName(r) }));
    const cur = gRef.current; const run = cur && cur.status === 'playing' ? cur : savedRef.current;
    const openRun = (sh: Sheet) => { if (!run) { setScreen('setup'); return; } if (gRef.current !== run) { gRef.current = run; setSpeed(0); } setScreen('game'); setTutorial(-1); setSheet(sh); redraw(); };
    switch (r.route) {
      case 'play': if (run) openRun(null); else { setSheet(null); setScreen('setup'); } break;
      case 'setup': if (r.scenario) { setSetup((x) => ({ ...x, scenario: r.scenario! })); const pk = packForScenario(r.scenario); setSheet(pk && !packsRef.current.includes(pk) ? { k: 'packs' } : null); } else setSheet(null); setScreen('setup'); break;
      case 'start': setSetup((x) => ({ ...x, origin: r.origin })); setSheet(null); setScreen('setup'); break;
      case 'map': if (run) openRun(null); break;
      case 'regions': openRun({ k: 'regions' }); break;
      case 'region': openRun({ k: 'region', id: r.id as RegionId }); break;
      case 'gifts': openRun({ k: 'tree', tree: r.tree }); break;
      case 'chronicle': openRun({ k: 'chronicle' }); break;
      case 'companions': openRun({ k: 'companions' }); break;
      case 'councils': openRun({ k: 'councils' }); break;
      case 'unlock': setSheet({ k: 'unlock' }); break;
      case 'packs': setSheet({ k: 'packs' }); setScreen('title'); break;
      default: break; // unknown links keep the normal start screen
    }
  };
  const queueLink = (url: string | null) => { if (!url) return; linkArrived.current = true; pendingLink.current = url; };
  useEffect(() => {
    Linking.getInitialURL().then((u) => { if (u && !linkArrived.current) queueLink(u); }).catch(() => undefined);
    const sub = Linking.addEventListener('url', (e) => queueLink(e.url));
    const stopReminders = listenForReminderTaps((route) => queueLink(GR.DEEP_LINK_SCHEME + '://' + route));
    return () => { sub.remove(); stopReminders(); };
  }, []);
  useEffect(() => {
    if (!ready || !growthReady || pendingLink.current === null) return;
    const u = pendingLink.current; pendingLink.current = null; applyLink(u);
  }, [ready, growthReady, growth]);

  // ---- Sessions: returning after 30+ minutes in the background counts as a new session.
  useEffect(() => { const sub = AppState.addEventListener('change', (st) => { if (st === 'active') updateGrowth((g) => GR.resumeSession(g, Date.now())); else updateGrowth((g) => GR.touch(g, Date.now())); }); return () => sub.remove(); }, []);

  // ---- Milestones: first region illuminated or an era completed.
  const lit = g ? E.litCount(g) : 0; const era = g ? g.era : 0; const ended = !!g && g.status !== 'playing';
  useEffect(() => {
    if (!growthReady) return;
    const sv = savedRef.current;
    const reached = lit > 0 || era > 0 || ended || (!!sv && (E.litCount(sv) > 0 || sv.era > 0)) || metaRef.current.played > 0 || metaRef.current.wins > 0;
    if (reached) updateGrowth((g) => GR.markNotificationMilestone(GR.markReviewMilestone(g)));
  }, [lit, era, ended, growthReady, saved]);

  const paywallOpen = sheet?.k === 'unlock' || (!!g && screen === 'game' && campaignLocked(g, full) && g.status === 'playing');
  const onboardingNow = screen === 'setup' || tutorial >= 0 || (screen === 'title' && !meta.tutorialDone && !saved);
  const busyNow = !!sheet || moreApps || dailyAsk || !!g?.pending || (g?.eraNotice ?? null) !== null || tutorial >= 0 || toast !== null;
  const notifDue = !!growth && GR.shouldOfferNotifications(growth, { now: Date.now(), onboarding: onboardingNow, busy: busyNow, purchasing: paywallOpen });

  // ---- Optional email updates: from the 3rd session, snoozed 30 days by "Not now", hidden after subscribing.
  const emailVisibleRef = useRef(false);
  const [emailState, setEmailState] = useState<EU.EmailUpdatesState | null>(null); const emailRef = useRef<EU.EmailUpdatesState | null>(null);
  const emailLoad = useRef<Promise<EU.EmailUpdatesState> | null>(null); const emailWrites = useRef<Promise<void>>(Promise.resolve());
  const [emailClock, setEmailClock] = useState(0);
  const ensureEmail = (): Promise<EU.EmailUpdatesState> => {
    if (!emailLoad.current) emailLoad.current = EU.loadEmailUpdates(growthStore).then((x) => { emailRef.current = x; setEmailState(x); return x; });
    return emailLoad.current;
  };
  const updateEmail = (fn: (e: EU.EmailUpdatesState) => EU.EmailUpdatesState) => {
    ensureEmail().then(() => {
      const cur = emailRef.current; if (!cur) return;
      const n = fn(cur); emailRef.current = n; setEmailState(n);
      emailWrites.current = emailWrites.current.then(() => EU.saveEmailUpdates(growthStore, n)).catch(() => undefined);
    }).catch(() => undefined);
  };
  useEffect(() => {
    ensureEmail().then((x) => EU.startEmailSignups(growthStore, x.subscribed)).then((o) => {
      if (o && (o.kind === 'pending' || o.kind === 'already_subscribed')) {
        updateEmail((e) => e.subscribed ? e : EU.recordEmailEvent(EU.markEmailSubscribed(e, Date.now()), 'email_signup_succeeded', Date.now(), { result: o.kind }));
      }
    }).catch(() => undefined);
  }, []);
  useEffect(() => {
    const until = emailState?.dismissedUntil ?? 0; const wait = until - Date.now();
    if (wait <= 0) return;
    const t = setTimeout(() => setEmailClock((x) => x + 1), Math.min(wait + 50, 2147483647));
    return () => clearTimeout(t);
  }, [emailState?.dismissedUntil, emailClock]);

  // ---- Native review prompt (Apple decides whether it appears). Never in onboarding or before the 3rd session.
  useEffect(() => {
    if (!growthReady || !growth) return;
    const t = setTimeout(() => {
      const cur = growthRef.current; if (!cur) return;
      if (emailVisibleRef.current) return;
      if (!GR.canRequestReview(cur, { now: Date.now(), onboarding: onboardingNow, purchasing: paywallOpen, busy: busyNow, notificationOfferDue: notifDue })) return;
      updateGrowth((g) => GR.recordReviewRequest(g, Date.now()));
      requestNativeReview().catch(() => undefined);
    }, 2500);
    return () => clearTimeout(t);
  }, [growthReady, growth, onboardingNow, paywallOpen, busyNow, notifDue, screen]);

  const [offerOpen, setOfferOpen] = useState(false);
  useEffect(() => { if (notifDue && !offerOpen) { setOfferOpen(true); updateGrowth((g) => GR.recordNotificationOffer(g, Date.now())); } }, [notifDue, offerOpen]);
  useEffect(() => { if (offerOpen && (onboardingNow || paywallOpen)) setOfferOpen(false); }, [offerOpen, onboardingNow, paywallOpen]);
  const showOffer = offerOpen && !onboardingNow && !paywallOpen && !busyNow;
  const showEmailCard = !!emailState && !!growth && screen === 'title' && EU.shouldShowEmailCard(emailState, { sessions: growth.sessions, now: Date.now(), onboarding: onboardingNow, busy: busyNow || notifDue || offerOpen, purchasing: paywallOpen });
  emailVisibleRef.current = showEmailCard;
  const emailShownSession = useRef(0);
  useEffect(() => {
    if (!showEmailCard || !growth || emailShownSession.current === growth.sessions) return;
    emailShownSession.current = growth.sessions;
    updateEmail((e) => EU.recordEmailEvent(e, 'email_signup_shown', Date.now(), { placement: 'card' }));
  }, [showEmailCard, growth?.sessions]);
  const turnOnReminders = async () => {
    setOfferOpen(false);
    const ok = await askNotificationPermission();
    updateGrowth((g) => GR.recordNotificationPermission(g, ok, Date.now(), 'card'));
    if (ok) await scheduleWeeklyReminder(REMINDER_TITLE, REMINDER_BODY, 'play');
  };
  const notNowReminders = () => { setOfferOpen(false); updateGrowth((g) => GR.declineNotificationOffer(g, Date.now())); };
  const toggleReminders = async (on: boolean) => {
    setReminderNote(null);
    if (!on) { await cancelReminders(); updateGrowth((g) => GR.setRemindersEnabled(g, false)); return; }
    const perm = await notificationPermission();
    const action = GR.settingsEnableAction(perm);
    if (action === 'open_settings') { setReminderNote('Notifications are off for Spread the Gospel in iPhone Settings.'); return; }
    const ok = action === 'schedule' ? true : await askNotificationPermission();
    updateGrowth((g) => GR.recordNotificationPermission(g, ok, Date.now(), 'settings'));
    if (ok) await scheduleWeeklyReminder(REMINDER_TITLE, REMINDER_BODY, 'play'); else setReminderNote('Notifications are off for Spread the Gospel in iPhone Settings.');
  };
  const openCrossLink = (x: GR.CrossLink) => { trackGrowth('cross_link_tap', { placement: x.id }); if (x.kind === 'app' && x.appId) openCrossLinkApp(x.appId, x.url); else openWebLink(x.url); };

  const paywallVisible = sheet?.k === 'unlock' || (!!g && screen === 'game' && campaignLocked(g, full) && g.status === 'playing' && !sheet);
  useEffect(() => { if (paywallVisible) trackGrowth('paywall_view', { placement: sheet?.k === 'unlock' ? 'sheet' : 'era_gate' }); }, [paywallVisible]);

  const [emailCardConfirmation, setEmailCardConfirmation] = useState(false);
  const emailOutcome = (placement: 'card' | 'settings') => (o: EU.SubscribeOutcome) => {
    if (o.kind === 'invalid' || o.kind === 'busy') return;
    const accepted = o.kind === 'pending' || o.kind === 'already_subscribed';
    if (accepted && placement === 'card') setEmailCardConfirmation(true);
    updateEmail((e) => {
      const now = Date.now();
      let n = EU.recordEmailEvent(e, 'email_signup_submitted', now, { placement });
      if (accepted) n = EU.recordEmailEvent(EU.markEmailSubscribed(n, now), 'email_signup_succeeded', now, { placement });
      else n = EU.recordEmailEvent(n, 'email_signup_failed', now, { placement });
      return n;
    });
  };
  const emailForm = (placement: 'card' | 'settings') => emailState ? <EmailUpdatesForm palette={EMAIL_PALETTE} subscribed={emailState.subscribed} placement={placement} onOutcome={emailOutcome(placement)} dismissLabel={placement === 'card' ? EU.EMAIL_COPY.notNow : EU.EMAIL_COPY.close} onDismiss={() => {
    if (placement === 'card') { setEmailCardConfirmation(false); updateEmail((e) => e.subscribed ? e : EU.dismissEmailCard(e, Date.now())); }
    else setSheet({ k: 'settings' });
  }} /> : null;

  if (g) CP.syncCompanionAccess(g, racing ? false : full);
  if (!ready) return <View style={{ flex: 1, backgroundColor: C.parchment }} />;
  const promptCards = <>{showOffer ? <ReminderCard onTurnOn={turnOnReminders} onNotNow={notNowReminders} /> : null}{moreApps ? <MoreAppsSheet onOpen={openCrossLink} onClose={() => setMoreApps(false)} /> : null}</>;
  const overlay = sheet?.k === 'quiz' ? <SaintQuizSheet quiz={quiz} today={quizDay} onAnswer={(c) => updateQuiz((q) => SQ.answerQuestion(q, SQ.utcDayKey(), c))} onShare={() => { shareQuiz().catch(() => undefined); }} onClose={() => setSheet(null)} /> : sheet?.k === 'race' ? <WorldRaceSheet race={race} week={raceWeek} hasRun={raceRunSaved && race.runWeek === raceWeek} onPlay={() => { startRace().catch(() => undefined); }} onShare={() => { shareRace().catch(() => undefined); }} onAddCode={addRaceCode} onName={(n) => updateRace((r) => ({ ...r, name: WR.cleanName(n) }))} onClose={() => setSheet(null)} /> : sheet?.k === 'packs' ? <PackStore packs={packs} prices={packPrices} onBuy={buyPack} onPlay={playPack} onRestore={restoreUnlock} onClose={() => setSheet(null)} /> : sheet?.k === 'journey' ? <JourneySheet ret={ret} dailyReminder={ret.dailyReminder} onToggleDaily={toggleDailyReminder} onClose={() => setSheet(null)} /> : sheet?.k === 'unlock' ? <Paywall price={price} full={full} onBuy={buyUnlock} onRestore={restoreUnlock} onClose={() => setSheet(sheet.k === 'unlock' && sheet.back && gRef.current && screen === 'game' ? { k: sheet.back } : null)} onLegal={openLegal} /> : sheet?.k === 'email' ? <SheetView title="Email updates" onClose={() => setSheet({ k: 'settings' })}><Card>{emailForm('settings')}</Card></SheetView> : sheet?.k === 'settings' || sheet?.k === 'legal' ? <SheetView title={sheet.k === 'settings' ? 'Settings' : sheet.doc === 'privacy' ? 'Privacy Policy' : 'Terms of Use'} onClose={() => setSheet(sheet.k === 'legal' ? { k: 'settings' } : null)}>
    {sheet.k === 'settings' ? <Settings meta={meta} setMeta={updateMeta} onTutorial={() => { setSheet(null); if (gRef.current && screen === 'game') setTutorial(0); else updateMeta((m) => ({ ...m, tutorialDone: false })); }} onLegal={(doc) => setSheet({ k: 'legal', doc })} full={full} onUnlock={() => setSheet({ k: 'unlock' })} onRestore={restoreUnlock} onShare={() => share('settings')} onRate={rate} reminders={!!growth?.notif.enabled} onToggleReminders={toggleReminders} reminderNote={reminderNote} onMoreApps={() => setMoreApps(true)} onContact={contact} onGameCenter={() => { openAchievements('default').catch(() => undefined); }} onEmailUpdates={() => { ensureEmail().then(() => { updateEmail((e) => EU.recordEmailEvent(e, 'email_signup_settings_opened', Date.now(), { placement: 'settings' })); setSheet({ k: 'email' }); }).catch(() => undefined); }} /> : <Legal doc={sheet.doc} />}
  </SheetView> : null;

  if (screen !== 'game' || !g) return (<SafeAreaView style={{ flex: 1, backgroundColor: C.parchment }}><StatusBar style="dark" />
    {screen === 'title' ? <Title meta={meta} saved={saved} onContinue={resume} onNew={() => setScreen('setup')} onSettings={() => setSheet({ k: 'settings' })} extras={<DailyExtrasCard quiz={quiz} race={race} today={quizDay} week={raceWeek} onQuiz={() => setSheet({ k: 'quiz' })} onRace={() => setSheet({ k: 'race' })} />} dailyCard={<DailyGoalCard today={today} ret={ret} onPacks={() => setSheet({ k: 'packs' })} onJourney={() => setSheet({ k: 'journey' })} dailyAsk={dailyAsk} onDailyYes={turnOnDailyReminder} onDailyNo={declineDailyReminder} />} emailCard={showEmailCard || (emailCardConfirmation && screen === 'title') ? <View testID="email-updates-card" style={{ backgroundColor: C.white, borderRadius: 18, padding: 16, borderWidth: 1, borderColor: C.line, marginTop: 16 }}>{emailForm('card')}</View> : null} />
      : <Setup meta={meta} full={full} packs={packs} onPacks={() => setSheet({ k: 'packs' })} onLocked={() => setSheet({ k: 'unlock' })} setup={setup} setSetup={setSetup} onBack={() => setScreen('title')} onStart={start} />}
    {overlay}{promptCards}</SafeAreaView>);

  const avg = E.regionAvgPct(g); const affordable = GIFTS.some((x) => E.canBuy(g, x.id)) || WORKS.some((w) => E.canWork(g, w.id)); setMapScale(mapH || 353); const ev = E.eventDef(g);
  return (<SafeAreaView style={{ flex: 1, backgroundColor: C.blue }} edges={['top']}><StatusBar style="light" />
    <View style={{ flex: 1, backgroundColor: C.parchment }}>
      <View style={st.header}>
        <Pressable testID="menu" onPress={() => { persist(g); if (racingRef.current) { leaveRace(true); return; } setSaved(g.status === 'playing' ? g : null); setScreen('title'); }} style={st.hbtn}><Text style={st.hbtxt}>{'\u2039'}</Text></Pressable>
        <View style={{ flex: 1, marginLeft: 8 }}><Text numberOfLines={1} style={{ color: C.amber, fontSize: 11, fontWeight: '700', letterSpacing: 1.5 }}>{'ERA ' + E.eraOf(g).n + ' OF 5'}</Text><Text testID="date" numberOfLines={1} style={{ color: C.white, fontSize: 17, fontWeight: '700', fontFamily: SERIF }}>{E.dateLabel(g)}</Text></View>
        {([0, 1, 2] as const).map((v) => <Pressable key={v} testID={'speed-' + v} onPress={() => setSpeed(v)} style={[st.speed, speed === v ? { backgroundColor: C.amber } : null]}><Text style={{ color: speed === v ? C.blue : C.white, fontWeight: '800', fontSize: 14 }}>{v === 0 ? '\u275A\u275A' : v + '\u00d7'}</Text></Pressable>)}
        <Pressable testID="open-settings" onPress={() => setSheet({ k: 'settings' })} style={st.hbtn}><Text style={st.hbtxt}>{'\u2699'}</Text></Pressable>
      </View>
       <View testID="era-banner" style={st.eraBar}><Text style={{ color: C.blue, fontWeight: '800', fontSize: 13, flexShrink: 1 }}>{E.eraBanner(g)}</Text><View style={{ flexDirection: 'row', gap: 4, marginLeft: 8 }}>{ERAS.map((e, i) => <View key={e.id} style={{ width: 22, height: 6, borderRadius: 3, backgroundColor: i < g.era ? C.gold : i === g.era ? C.amber : '#D9D2C2' }} />)}</View></View>
      <Pressable testID="ticker" onPress={() => setSheet({ k: 'chronicle' })} style={st.ticker}><Text style={{ color: C.gold, fontSize: 10, fontWeight: '800', letterSpacing: 1.5 }}>WORLD CHRONICLE</Text><Text numberOfLines={2} style={{ color: C.ink, fontSize: 13, lineHeight: 17, height: 34, marginTop: 2, fontFamily: SERIF }}>{g.ticker[0]?.text ?? ''}</Text></Pressable>
      {g.status === 'playing' && CN.councilsReady(g).length ? (() => { const ready = CN.councilsReady(g); const active = CN.activeCouncil(g); const c = active ?? ready[0]; return <Pressable testID="council-banner" accessibilityRole="button" onPress={() => setSheet({ k: 'councils' })} style={st.councilBanner}><Text numberOfLines={2} style={{ color: C.blue, fontWeight: '800', fontSize: 13, flex: 1 }}>{(active ? 'Council in session: ' : ready.length > 1 ? ready.length + ' councils ready · ' : 'Council ready: ') + c.name}</Text><Text style={{ color: '#85601B', fontWeight: '800', fontSize: 13 }}>{(racing ? false : full) ? (active ? 'Continue ›' : 'Convene ›') : 'Full Unlock ›'}</Text></Pressable>; })() : null}
      <View style={{ flex: 1, overflow: 'hidden' }} onLayout={(e) => setMapH(Math.round(e.nativeEvent.layout.height))}>{mapH > 0 ? <MapScroller g={g} onRegion={(id) => setSheet({ k: 'region', id })} onSpark={spark} /> : null}</View>
      <View style={{ paddingHorizontal: 12, paddingBottom: 8 }}>
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
          <Stat label="Faithful" value={pct(avg)} testID="stat-faithful" /><Stat label="Illuminated" value={E.litCount(g) + ' / 14'} testID="stat-lit" /><Stat label="Grace" value={'\u2726 ' + g.grace} gold testID="stat-grace" />
        </View>
        <View style={{ marginTop: 6, backgroundColor: C.white, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 8, borderWidth: 1, borderColor: C.line }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T s={11} b c={C.sub}>{'SECULAR DRIFT \u00b7 LIGHT 14 TO ' + pct(E.diff(g).target)}</T><T s={11} b c={g.drift > 75 ? C.danger : C.sub} testID="drift-value">{Math.round(g.drift) + ' / 100'}</T></View>
          <Bar v={g.drift / 100} colour={g.drift > 75 ? C.danger : C.drift} h={7} testID="drift-bar" />
          <T s={10} c={C.sub} mt={2} testID="drift-help">Lower it: Plant a Mission, Persecution Shield, Mercy gifts.</T>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}><T s={11} b c={C.sub}>OPPOSITION</T><T s={11} b c={g.tension >= 50 ? C.danger : C.sub} testID="opposition-value">{E.oppTier(g).name + ' \u00b7 ' + Math.round(g.tension) + ' / 100'}</T></View>
          <Bar v={g.tension / 100} colour={g.tension >= 50 ? C.danger : '#8C6D5A'} h={6} testID="opposition-bar" />
          {(() => { const c = REGIONS.filter((r) => g.regions[r.id].closed > 0).length, w = REGIONS.filter((r) => g.regions[r.id].war > 0).length, sc = REGIONS.filter((r) => g.regions[r.id].schism > 0).length, rv = REGIONS.filter((r) => g.regions[r.id].rival > 0).length; const bits = [c ? c + ' closed' : '', w ? w + ' at war' : '', sc ? sc + ' in schism' : '', rv ? rv + ' rival' + (rv > 1 ? 's' : '') : ''].filter(Boolean); return <T s={11} b c={bits.length ? C.danger : C.sub} mt={3} testID="forces-line">{bits.length ? 'Opposing forces: ' + bits.join(' \u00b7 ') : E.oppTier(g).line}</T>; })()}
          <View style={{ flexDirection: 'row', gap: 5, marginTop: 6, alignItems: 'center' }}><T s={11} b c={C.sub}>STANCE</T>{E.STANCES.map((x) => <Pressable key={x.id} testID={'stance-' + x.id} disabled={g.stance !== x.id && !E.canSetStance(g, x.id)} onPress={() => setStance(x.id)} style={{ flex: 1, paddingVertical: 6, borderRadius: 9, alignItems: 'center', backgroundColor: g.stance === x.id ? C.blue : C.white, borderWidth: 1, borderColor: C.line, opacity: g.stance === x.id || E.canSetStance(g, x.id) ? 1 : 0.5 }}><Text style={{ color: g.stance === x.id ? C.white : C.blue, fontWeight: '700', fontSize: 12 }}>{x.name}</Text></Pressable>)}</View>
          <T s={11} c={C.sub} mt={3} testID="stance-line">{E.STANCES.find((x) => x.id === g.stance)!.line + (E.canSetStance(g, g.stance === 'bold' ? 'quiet' : 'bold') || g.grace < 2 ? ' Change for \u2726 2.' : ' Can change in ' + Math.max(0, 20 - (g.day - g.stanceDay)) + ' days.')}</T>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Btn flex={1.2} small compact testID="open-gifts" label={affordable ? 'Gifts of Grace \u2022' : 'Gifts of Grace'} onPress={() => setSheet({ k: 'tree', tree: 'outreach' })} />
          <Btn flex={0.85} small compact testID="open-regions" kind="blue" label="Regions" onPress={() => setSheet({ k: 'regions' })} />
          <Btn flex={1.1} small compact testID="open-companions" kind="quiet" label="Companions" onPress={() => setSheet({ k: 'companions' })} />
        </View>
      </View>
      {toast ? <View pointerEvents="none" style={st.toast}><Text style={{ color: C.blue, fontWeight: '800' }}>{toast}</Text></View> : null}
    </View>
    {sheet?.k === 'tree' ? <SheetView title="Gifts of Grace" sub={'\u2726 ' + g.grace + ' Grace to spend'} head={<TreeTabs tree={sheet.tree} setTree={(t) => setSheet({ k: 'tree', tree: t })} />} onClose={() => setSheet(null)}><Tree g={g} tree={sheet.tree} sel={sheet.sel} setTree={(t, sel) => setSheet({ k: 'tree', tree: t, sel })} onBuy={buyGift} onWork={buyWork} /></SheetView> : null}
    {sheet?.k === 'region' ? <SheetView title={REGION_BY_ID[sheet.id].name} onClose={() => setSheet(null)}><RegionInspector g={g} id={sheet.id} onMission={mission} onTravel={companionTravel} onCompanions={() => setSheet({ k: 'companions' })} /></SheetView> : null}
    {sheet?.k === 'companions' && g.status === 'playing' ? <SheetView title="Companions" sub={CP.activeCompanions(g).length + ' of ' + CP.companionCapacity(racing ? false : full) + ' travelling · ✦ ' + g.grace + ' Grace'} onClose={() => setSheet(null)}><Companions g={g} full={racing ? false : full} onInvite={(id) => companionAction('companion_invite', id, (s) => CP.recruitCompanion(s, id, fullRef.current))} onRest={(id) => companionAction('companion_rest', id, (s) => CP.restCompanion(s, id))} onTravel={companionTravel} onUnlock={() => setSheet({ k: 'unlock', back: 'companions' })} /></SheetView> : null}
    {sheet?.k === 'councils' && g.status === 'playing' ? <SheetView key={(g.councils?.active?.id ?? 'list') + '-' + (g.councils?.active?.answers.length ?? 0)} title="Church Councils" sub={'✦ ' + g.grace + ' Grace'} onClose={() => setSheet(null)}><Councils g={g} full={racing ? false : full} onConvene={(id) => councilAction('council_convene', id, (s) => CN.conveneCouncil(s, id, fullRef.current))} onAnswer={(i) => councilAction('council_answer', CN.activeCouncil(g)?.id ?? '', (s) => CN.answerCouncil(s, i, fullRef.current))} onConclude={() => concludeCouncil()} onUnlock={() => setSheet({ k: 'unlock', back: 'councils' })} /></SheetView> : null}
    {sheet?.k === 'regions' ? <SheetView title="Regions" sub={E.litCount(g) + ' of 14 illuminated'} onClose={() => setSheet(null)}>{<><Btn kind="quiet" small testID="share-map" label="Share your world map" onPress={() => share('map')} />{[...REGIONS].sort((a, b) => g.regions[b.id].f - g.regions[a.id].f).map((r) => <Card key={r.id} testID={'row-' + r.id} onPress={() => setSheet({ k: 'region', id: r.id })}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><View style={{ flex: 1, paddingRight: 8 }}><T b>{(g.regions[r.id].lit ? '✦ ' : '') + r.name}</T>{g.regions[r.id].war > 0 ? <T s={11} b c={C.danger}>HOLY WAR</T> : g.regions[r.id].closed > 0 ? <T s={11} b c={C.danger}>BORDERS CLOSED</T> : g.regions[r.id].schism > 0 ? <T s={11} b c={C.danger}>SCHISM</T> : g.regions[r.id].rival > 0 ? <T s={11} b c={C.danger}>RIVAL MOVEMENT</T> : g.regions[r.id].persecution > 0 ? <T s={11} b c={C.danger}>PERSECUTED</T> : g.day < g.regions[r.id].boostUntil ? <T s={11} b c={C.gold}>MISSION BOOST</T> : g.day < g.regions[r.id].shieldUntil ? <T s={11} b c={C.green}>SHIELDED</T> : null}</View><T b c={g.regions[r.id].reached ? C.gold : C.sub}>{g.regions[r.id].reached ? pct(g.regions[r.id].f) : 'Not yet reached'}</T></View><Bar v={g.regions[r.id].f / E.diff(g).target} colour={g.regions[r.id].lit ? C.gold : C.blueSoft} /></Card>)}</>}</SheetView> : null}
    {sheet?.k === 'chronicle' ? <SheetView title="World Chronicle" onClose={() => setSheet(null)}>{g.status === 'playing' && CN.councilsForScenario(g).length ? <Btn small kind="quiet" testID="chronicle-councils" label="Church Councils" onPress={() => setSheet({ k: 'councils' })} /> : null}{g.ticker.map((t, i) => <Card key={i}><T s={11} c={C.gold} b>{E.yearLabel(Math.floor(E.yearAt(g.scenario, t.day)))}</T><T serif mt={2}>{t.text}</T></Card>)}</SheetView> : null}
    {campaignLocked(g, full) && g.status === 'playing' && !sheet ? <Paywall era price={price} full={full} onBuy={buyUnlock} onRestore={restoreUnlock} onLegal={openLegal} onClose={() => { saveRun(g); setSaved(g); setScreen('title'); }} /> : g.eraNotice !== null && g.status === 'playing' && !sheet ? <EraCard g={g} onGo={onEra} /> : null}
    {ev && g.status === 'playing' && !sheet && g.eraNotice === null ? <View style={st.scrim}><View testID="event" style={st.modal}><T s={11} b c={C.gold}>{E.eraBanner(g).toUpperCase() + (ev.force ? ' · OPPOSING FORCE' : ' · DECISION')}</T><T s={24} serif b mt={4}>{ev.title}</T><T mt={8} c={C.sub}>{E.eventText(g, ev.body)}</T>
      {(['a', 'b'] as const).map((c) => <Pressable key={c} testID={'choice-' + c} disabled={!E.canAfford(g, c)} onPress={() => choose(c)} style={[st.choice, !E.canAfford(g, c) ? { opacity: 0.45 } : null]}><T b s={17}>{ev[c].label}</T>{E.canAfford(g, c) ? null : <T s={12} c={C.sub} mt={2}>Not enough Grace</T>}{(() => { const q = E.choiceParts(g, c); return <View testID={'parts-' + c} style={{ marginTop: 4 }}>{q.pros.length ? <T s={12} b c={C.green}>{'+ ' + q.pros.map((x) => x.replace(/^\+\s*/, '')).join(' \u00b7 ')}</T> : null}{q.cons.length ? <T s={12} b c={C.danger}>{'\u2212 ' + q.cons.map((x) => x.replace(/^[-\u2212]\s*/, '')).join(' \u00b7 ')}</T> : null}</View>; })()}</Pressable>)}</View></View> : null}
    {g.status !== 'playing' && racing ? <RaceEndCard result={{ won: g.status === 'won', days: Math.round(g.day), lit: E.litCount(g), faithful: Math.round(E.regionAvgPct(g) * 100) }} best={raceBestNow} week={raceWeek} onBoard={() => leaveRace(true)} onShare={() => { shareRace().catch(() => undefined); }} onAgain={() => { startRace().catch(() => undefined); }} /> : g.status !== 'playing' ? <EndScreen g={g} meta={meta} full={full} onUnlock={() => setSheet({ k: 'unlock' })} onShare={() => share('result')} onAgain={() => { gRef.current = null; setScreen('setup'); }} onHome={() => { gRef.current = null; setScreen('title'); }} /> : null}
    {tutorial >= 0 ? <Tutorial step={tutorial} onNext={() => { if (tutorial >= 3) { setTutorial(-1); updateMeta((m) => ({ ...m, tutorialDone: true })); updateGrowth((g) => GR.markOnboardingComplete(g, Date.now())); } else setTutorial(tutorial + 1); }} /> : null}
    {overlay}
    {promptCards}
  </SafeAreaView>);
}
function ReminderCard(p: { onTurnOn: () => void; onNotNow: () => void }) {
  return <View pointerEvents="box-none" style={{ position: 'absolute', left: 12, right: 12, bottom: 24 }}><View testID="reminder-card" style={{ backgroundColor: C.white, borderRadius: 18, padding: 16, borderWidth: 1, borderColor: C.line, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 8 }}>
    <T b s={17} c={C.blue}>A weekly reminder?</T>
    <T s={14} c={C.sub} mt={4}>Get one gentle reminder a week to continue your mission. You can change this any time in Settings.</T>
    <View style={{ flexDirection: 'row', gap: 8 }}><Btn flex small testID="reminder-on" label="Turn on reminders" onPress={p.onTurnOn} /><Btn flex small kind="quiet" testID="reminder-not-now" label="Not now" onPress={p.onNotNow} /></View>
  </View></View>;
}
function MoreAppsSheet(p: { onOpen: (x: GR.CrossLink) => void; onClose: () => void }) {
  return <SheetView title="More from Modern Life Studio" onClose={p.onClose}>{GR.crossLinks().map((x) => <Card key={x.id} testID={'cross-' + x.id} onPress={() => p.onOpen(x)}><T b c={C.blue}>{x.title}</T><T s={13} c={C.sub} mt={2}>{x.subtitle}</T></Card>)}</SheetView>;
}
function MapScroller(p: { g: E.GameState; onRegion: (id: RegionId) => void; onSpark: (id: number) => void }) {
  const ref = useRef<ScrollView>(null); const [x, setX] = useState(0); const W = 390;
  const originRegion = ORIGINS.find((o) => o.id === p.g.origin)?.region ?? 'westernEurope';
  useEffect(() => { const t = setTimeout(() => { const cx = Math.max(0, Math.min(VIEW_W - W, GEO[originRegion].cx * MAP_SCALE - W / 2)); ref.current?.scrollTo({ x: cx, animated: false }); setX(cx); }, 60); return () => clearTimeout(t); }, [p.g.seed]);
  const sx = (k: E.Spark) => GEO[k.region].dots[Math.min(k.dot, GEO[k.region].dots.length - 1)][0] * MAP_SCALE;
  const left = p.g.sparks.filter((k) => sx(k) < x + 10); const right = p.g.sparks.filter((k) => sx(k) > x + W - 10);
  const go = (k: E.Spark) => { const nx = Math.max(0, Math.min(VIEW_W - W, sx(k) - W / 2)); ref.current?.scrollTo({ x: nx, animated: true }); setX(nx); };
  return <View>
    <ScrollView ref={ref} horizontal showsHorizontalScrollIndicator={false} scrollEventThrottle={32} onScroll={(e) => setX(e.nativeEvent.contentOffset.x)} style={{ flexGrow: 0 }}><WorldMap g={p.g} onRegion={p.onRegion} onSpark={p.onSpark} /></ScrollView>
    {left.length ? <Pressable testID="sparks-left" onPress={() => go(left[0])} style={[st.edge, { left: 6 }]}><Text style={st.edgeTxt}>{'‹ ✦' + left.length}</Text></Pressable> : null}
    {right.length ? <Pressable testID="sparks-right" onPress={() => go(right[0])} style={[st.edge, { right: 6 }]}><Text style={st.edgeTxt}>{'✦' + right.length + ' ›'}</Text></Pressable> : null}
  </View>;
}
function Stat(p: { label: string; value: string; gold?: boolean; testID?: string }) { return <View testID={p.testID} style={{ flex: 1, backgroundColor: p.gold ? C.blue : C.white, borderRadius: 12, paddingHorizontal: 9, paddingVertical: 6, borderWidth: 1, borderColor: p.gold ? C.blue : C.line }}><T s={11} b c={p.gold ? C.amber : C.sub}>{p.label.toUpperCase()}</T><T s={18} b serif c={p.gold ? C.white : C.ink} mt={1}>{p.value}</T></View>; }
function SheetView(p: { title: string; sub?: string; head?: React.ReactNode; onClose: () => void; children: React.ReactNode }) {
  return <View style={st.scrim}><View style={st.sheet}><View style={{ flexDirection: 'row', alignItems: 'center', padding: 16, paddingBottom: 6 }}><View style={{ flex: 1 }}><T s={24} serif b>{p.title}</T>{p.sub ? <T s={13} c={C.gold} b mt={2}>{p.sub}</T> : null}</View><Pressable testID="sheet-close" onPress={p.onClose} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#EFE9DC', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 20, color: C.blue }}>{'\u2715'}</Text></Pressable></View>
    {p.head ? <View testID="sheet-head" style={{ paddingHorizontal: 16, paddingBottom: 8 }}>{p.head}</View> : null}
    <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={{ padding: 16, paddingTop: 0, paddingBottom: 40 }}>{p.children}</ScrollView></View></View>;
}
/** Gift tree tabs: pinned above the sheet's scrolling list so they are never scrolled out of view or cut off. */
function TreeTabs(p: { tree: TreeId; setTree: (t: TreeId) => void }) {
  return <View style={{ flexDirection: 'row', gap: 6, marginTop: 2 }}>{TREES.map((t) => <Pressable key={t.id} testID={'tree-' + t.id} onPress={() => p.setTree(t.id)} style={{ flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center', backgroundColor: p.tree === t.id ? C.blue : C.white, borderWidth: 1, borderColor: C.line }}><Text style={{ color: p.tree === t.id ? C.white : C.blue, fontWeight: '700', fontSize: 13 }}>{t.name}</Text></Pressable>)}</View>;
}
function Tree(p: { g: E.GameState; tree: TreeId; sel?: string; setTree: (t: TreeId, sel?: string) => void; onBuy: (id: string) => void; onWork: (id: string) => void }) {
  const { g } = p; const list = GIFTS.filter((x) => x.tree === p.tree);
  return <>
    <T s={13} c={C.sub} mt={2}>{TREES.find((t) => t.id === p.tree)!.blurb}</T>
    {WORKS.filter((w) => w.tree === p.tree).map((w) => { const lv = E.workLevel(g, w.id), mx = E.workMax(g), cost = E.workCost(g, w.id); return <Card key={w.id} testID={'work-' + w.id}><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><View style={{ flex: 1 }}><T b>{w.name}</T><T s={12} b c={C.gold}>{'Level ' + lv + ' of ' + mx + ' \u00b7 repeatable \u00b7 more levels each era'}</T></View><T s={13} b c={E.canWork(g, w.id) ? C.gold : C.sub}>{lv < mx ? '\u2726 ' + cost : 'Max'}</T></View><T s={13} mt={6} c={C.green}>{'+ ' + w.line}</T><T s={13} mt={2} c={C.danger}>{'\u2212 ' + w.con}</T>{lv < mx ? <Btn small testID={'work-buy-' + w.id} disabled={!E.canWork(g, w.id)} label={E.canWork(g, w.id) ? 'Invest \u2726 ' + cost : 'Need \u2726 ' + cost + ' (you have ' + g.grace + ')'} onPress={() => p.onWork(w.id)} /> : <T s={12} c={C.sub} mt={6}>Reached the limit for this era. More levels open in the next era.</T>}</Card>; })}
    {ERAS.map((era, ei) => { const items = list.filter((x) => x.era === era.id); if (!items.length) return null; const open = ei <= g.era; return <View key={era.id}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16 }}><View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, backgroundColor: open ? C.blue : '#D9D2C2' }}><Text style={{ color: open ? C.white : C.sub, fontSize: 11, fontWeight: '800' }}>{'ERA ' + era.n}</Text></View><T s={13} b c={open ? C.blue : C.sub}>{'  ' + era.name + ' · ' + era.span}</T></View>
      {items.map((x) => { const owned = g.owned.includes(x.id); const avail = E.giftAvailable(g, x.id); const cost = E.giftCost(g, x.id); const sel = p.sel === x.id; const gates = E.giftGates(g, x.id); const ex = E.excludedBy(g, x.id); const shut = g.locked.includes(x.id) || !!ex; const half = g.discounts.includes(x.id); const rivals = x.excl ? GIFTS.filter((y) => y.excl === x.excl && y.id !== x.id).map((y) => y.name) : [];
      const status = owned ? 'Granted' : g.locked.includes(x.id) ? 'Closed off by an earlier choice' : ex ? 'Closed off: you chose ' + GIFTS.find((y) => y.id === ex)!.name : avail ? cost + ' Grace' + (half ? ' \u00b7 half price' : '') : 'Locked \u00b7 ' + gates.filter((q) => !q.ok).map((q) => q.label).join(' \u00b7 ');
      return <Card key={x.id} testID={'gift-' + x.id} selected={sel} onPress={() => p.setTree(p.tree, x.id)} style={{ opacity: avail || owned ? 1 : shut ? 0.45 : 0.7 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}><View style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: owned ? C.gold : avail ? '#F7EBCD' : '#ECE7DC', marginRight: 10 }}><Text style={{ color: owned ? C.white : C.gold, fontWeight: '800' }}>{owned ? '\u2713' : shut ? '\u2715' : avail ? '\u2726' : '\u{1F512}'}</Text></View>
          <View style={{ flex: 1 }}><T b>{x.name}</T><T s={12} c={avail || owned ? C.sub : shut ? C.danger : C.gold} b={!avail && !owned}>{status}</T></View>{avail && !owned ? <T s={13} b c={E.canBuy(g, x.id) ? C.gold : C.sub}>{'\u2726 ' + cost}</T> : null}</View>
        {sel ? <><T s={14} mt={8} c={C.green}>{'+ ' + x.line}</T><T s={14} mt={4} c={C.danger}>{'\u2212 ' + x.con}</T>
          {rivals.length ? <T s={12} mt={6} b c={C.gold} testID="choose-one">{'Choose one: taking this closes off ' + rivals.join(' and ') + ' for good.'}</T> : null}
          {!owned && !shut && gates.length ? <View testID="gates" style={{ marginTop: 8 }}>{gates.map((q, k) => <T key={k} s={12} c={q.ok ? C.green : C.sub}>{(q.ok ? '\u2713 ' : '\u2717 ') + q.label}</T>)}</View> : null}
          {!owned && avail ? <Btn testID="buy" label={E.canBuy(g, x.id) ? 'Buy for \u2726 ' + cost : 'Need \u2726 ' + cost + ' (you have ' + g.grace + ')'} disabled={!E.canBuy(g, x.id)} onPress={() => p.onBuy(x.id)} /> : null}</> : null}
      </Card>; })}</View>; })}
  </>;
}
function RegionInspector(p: { g: E.GameState; id: RegionId; onMission: (k: MissionId, id: RegionId) => void; onTravel: (id: RegionId) => void; onCompanions: () => void }) {
  const r = REGION_BY_ID[p.id]; const s = p.g.regions[p.id]; const level = (v: number) => (v > 0.66 ? 'High' : v > 0.33 ? 'Medium' : 'Low'); const target = E.diff(p.g).target;
  const recept = E.receptivity(p.g, p.id);
  return <>
    <Card><T s={12} b c={C.sub}>FAITHFUL</T><T s={34} serif b c={s.reached ? C.gold : C.sub}>{s.reached ? pct(s.f) : 'Not yet reached'}</T><Bar v={s.f / target} colour={s.lit ? C.gold : C.blueSoft} h={10} /><T s={13} c={C.sub} mt={6}>{(s.lit ? 'Illuminated. ' : 'Illuminated at ' + pct(target) + '. ') + Math.round(s.f * r.pop) + ' million of ' + r.pop + ' million people.'}</T></Card>
    {CP.activeCompanions(p.g).length ? <Card testID="region-companions">
      {CP.partyLocation(p.g) === p.id ? <T s={13} b c={C.blue}>{'Your missionary is here with ' + CP.activeCompanions(p.g).map((c) => c.name).join(', ') + '.'}</T>
        : <T s={13} c={C.sub}>{'Your missionary and companions are in ' + REGION_BY_ID[CP.partyLocation(p.g)].name + '.' + (!s.reached ? ' Planting a mission here brings them with you.' : '')}</T>}
      {CP.partyLocation(p.g) !== p.id && s.reached ? (() => { const why = E.partyTravelBlock(p.g, p.id); return <><Btn small kind="blue" testID="region-travel" disabled={!!why} label="Travel here with companions" onPress={() => p.onTravel(p.id)} />{why ? <T s={11} c={C.sub} mt={4}>{why}</T> : null}</>; })() : null}
      <Btn small kind="quiet" testID="region-open-companions" label="View companions" onPress={p.onCompanions} />
    </Card> : null}
    <Card testID="missions"><T s={12} b c={C.sub}>REGIONAL MISSIONS</T><T s={12} c={C.sub} mt={2}>Spend Grace here to respond to this region directly.</T>
      {((s.reached ? ['vigil', 'boost', 'shield', 'peace', 'lielow'] : ['plant']).concat(s.closed > 0 ? ['open'] : [], s.rival > 0 ? ['debate'] : []) as MissionId[]).map((k) => { const ok = E.missionAvailable(p.g, k, p.id); const cost = E.missionCost(p.g, k, p.id); const can = E.canMission(p.g, k, p.id);
        const why = !ok ? (k === 'plant' ? (s.closed > 0 ? 'Borders are closed: use Open Doors first' : s.war > 0 ? 'A holy war blocks the way' : 'Reach a neighbour first' + (r.newWorld && !E.mods(p.g).oceanic ? ', or buy Ocean Missions' : '')) : k === 'peace' ? 'Opposition is calm for now' : k === 'vigil' ? (s.lit ? 'Already illuminated' : p.g.tension >= 50 ? 'Too dangerous while Opposition is 50 or more' : s.closed > 0 ? 'Borders are closed' : 'Next vigil in ' + ((s.vigilDay ?? 0) - p.g.day) + ' days') : k === 'lielow' ? (p.g.tension < 10 ? 'Opposition is already quiet' : 'Can lie low again in ' + ((p.g.lowDay ?? 0) - p.g.day) + ' days') : k === 'open' ? 'Borders are open' : k === 'boost' ? 'Boost active for ' + (s.boostUntil - p.g.day) + ' more days' : 'Shielded for ' + (s.shieldUntil - p.g.day) + ' more days') : '';
        return <View key={k} style={{ marginTop: 10 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T b>{MISSIONS[k].name}</T><T b c={C.gold}>{'\u2726 ' + cost}</T></View><T s={12} c={C.sub}>{why || MISSIONS[k].line}</T><Btn small testID={'mission-' + k} disabled={!can} label={!ok ? 'Not available now' : can ? MISSIONS[k].name + ' \u00b7 \u2726 ' + cost : 'Need \u2726 ' + cost + ' (you have ' + p.g.grace + ')'} onPress={() => p.onMission(k, p.id)} /></View>; })}
    </Card>
    {s.closed > 0 ? <Card testID="force-closed" style={{ borderColor: C.danger }}><T b c={C.danger}>Borders closed</T><T s={13} c={C.sub} mt={4}>{'For about ' + s.closed + ' more days (until ' + E.yearLabel(Math.round(E.yearAt(p.g.scenario, p.g.day + s.closed))) + '). No missionaries can walk, sail or fly in or out, and faith grows slowly' + (s.hidden ? ', though an underground Church keeps it alive' : '') + '. Broadcasts still get through. Open Doors reopens it.'}</T></Card> : null}
    {s.rival > 0 ? <Card testID="force-rival" style={{ borderColor: C.danger }}><T b c={C.danger}>Rival movement</T><T s={13} c={C.sub} mt={4}>{'For about ' + s.rival + ' more days a rival movement draws people away here: growth is cut, faith slips and Drift rises. Answer the Critics ends it now.'}</T></Card> : null}
    {s.war > 0 ? <Card testID="force-war" style={{ borderColor: C.danger }}><T b c={C.danger}>Holy war</T><T s={13} c={C.sub} mt={4}>{'Fighting for about ' + s.war + ' more days. Faith is falling, growth has stalled and the roads are cut. Peace Envoys end it now.'}</T></Card> : null}
    {s.schism > 0 ? <Card testID="force-schism" style={{ borderColor: C.danger }}><T b c={C.danger}>Schism</T><T s={13} c={C.sub} mt={4}>{'The faithful here are divided for about ' + s.schism + ' more days: growth is halved and they pass nothing on to neighbours. Peace Envoys reconcile them.'}</T></Card> : null}
    {s.persecution > 0 ? <Card style={{ borderColor: C.danger }}><T b c={C.danger}>Persecution wave</T><T s={13} c={C.sub} mt={4}>{'Believers meet in secret for about ' + s.persecution + ' more days. A Persecution Shield ends it now; Steadfastness gifts weaken it.'}</T></Card> : null}
    <Card><T s={12} b c={C.sub}>CHARACTER</T>
      {[['Secularism', level(r.secular), 'Councils, Apologetics and Synods help'], ['Wealth', level(r.wealth), r.wealth > 0.6 ? 'Manuscripts, Radio, Television and the Web work best' : 'Almsgiving, Hospitals and Relief work best'], ['Hostility', level(r.hostility), 'Dialogue and Underground Church help'], ['Openness now', recept > 0.9 ? 'Warm' : recept > 0.5 ? 'Cautious' : 'Cold', 'How quickly faith grows here today']].map(([a, b, c]) => <View key={a} style={{ marginTop: 8 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T b>{a}</T><T b c={C.blue}>{b}</T></View><T s={12} c={C.sub}>{c}</T></View>)}</Card>
    <Card><T s={12} b c={C.sub}>ROUTES</T><T s={13} mt={4}>{'Neighbours: ' + r.neighbours.map((n) => REGION_BY_ID[n].name).join(', ')}</T><T s={13} mt={4}>{(r.sea ? (r.newWorld ? 'Across the ocean: needs Ocean Missions by sea' : 'Sea port') : 'Landlocked') + (r.air ? ' \u00b7 Airports' : '')}</T></Card>
    <Card><T s={12} b c={C.sub}>PATRON SAINT</T><T serif s={17} mt={4}>{s.lit ? r.patron : r.patron + ' (named when illuminated)'}</T></Card>
  </>;
}
function Councils(p: { g: E.GameState; full: boolean; onConvene: (id: CouncilId) => void; onAnswer: (i: number) => void; onConclude: () => void; onUnlock: () => void }) {
  const g = p.g; const list = CN.councilsForScenario(g); const active = CN.activeCouncil(g);
  const tally = (n: number, total: number, _concluded: boolean) => 'Decisions following the Church’s teaching: ' + n + ' of ' + total;
  if (active && g.councils?.active) {
    const answers = g.councils.active.answers; const q = CN.currentQuestion(g); const total = active.questions.length;
    const last = answers.length - 1;
    const feedback = last >= 0 ? (() => {
      const question = active.questions[last]; const chosen = question.positions[answers[last]]; const right = !!chosen?.orthodox;
      return <Card testID={'council-answered-' + last}>
        <T s={12} b c={C.sub}>{'QUESTION ' + (last + 1) + ' OF ' + total}</T>
        <T b mt={2}>{question.question}</T>
        <T s={13} mt={6}>{'Your position: ' + (chosen?.label ?? '')}</T>
        {chosen ? <T s={13} c={C.sub} mt={2}>{chosen.note}</T> : null}
        <T s={12} b c={right ? C.green : C.danger} mt={6}>{right ? 'THIS FOLLOWS THE CHURCH’S TEACHING' : 'THIS DEPARTS FROM THE CHURCH’S TEACHING'}</T>
        <T s={13} mt={2}>{question.teaching}</T>
      </Card>;
    })() : null;
    const o = CN.councilOutcome(active, answers); const all = o.faithful === o.total;
    return <>
      <Card testID="council-active" style={{ marginTop: 4 }}>
        <T s={11} b c="#85601B">{(active.years + ' · ' + active.place).toUpperCase()}</T>
        <T s={22} b serif mt={2}>{active.name}</T>
        {answers.length === 0 ? <T s={14} c={C.sub} mt={6}>{active.intro}</T> : null}
      </Card>
      {q >= 0 ? <>
        {feedback}
        <Card testID="council-question">
          <T s={12} b c={C.sub}>{'QUESTION ' + (q + 1) + ' OF ' + total}</T>
          <T s={18} b serif mt={2}>{active.questions[q].question}</T>
          {active.questions[q].positions.map((pos, i) => <Pressable key={i} testID={'council-position-' + i} accessibilityRole="button" disabled={!p.full} onPress={() => p.onAnswer(i)} style={[st.choice, !p.full ? { opacity: 0.45 } : null]}><T b s={16}>{pos.label}</T></Pressable>)}
        </Card>
        {!p.full ? <Btn small testID="council-active-unlock" label="See Full Mission Unlock" onPress={p.onUnlock} /> : null}
      </> : <>
        <Card testID="council-outcome">
          <T s={12} b c={C.sub}>OUTCOME</T>
          <T s={18} b serif mt={2}>{all ? 'The council proclaims the Church’s teaching' : tally(o.faithful, o.total, false)}</T>
          <T s={13} c={C.sub} mt={4}>{all ? active.outcome : 'The Church’s teaching remains the same. Where the mission departs from it, confusion affects the faithful.'}</T>
          <T s={13} b c={all ? C.green : C.blue} mt={6}>{o.lines.join(' · ')}</T>
          {p.full ? <Btn testID="council-conclude" label="Conclude the council" onPress={p.onConclude} /> : <Btn small testID="council-active-unlock" label="See Full Mission Unlock" onPress={p.onUnlock} />}
        </Card>
        {feedback}
      </>}
    </>;
  }
  const concluded = list.filter((c) => CN.councilStatus(g, c.id) === 'concluded');
  const upcoming = list.filter((c) => CN.councilStatus(g, c.id) === 'upcoming');
  return <>
    <Card testID="councils-intro" style={{ marginTop: 4 }}>
      <T s={13} c={C.sub}>When a council’s year comes, convene it and choose a position on each question. Following the Church’s teaching strengthens the mission; departing from it divides the faithful.</T>
    </Card>
    {!p.full && list.length ? <Card testID="councils-unlock"><T b c={C.blue}>Full Mission Unlock</T><T s={13} c={C.sub} mt={2}>Church councils are included in Full Mission Unlock.</T><Btn small testID="councils-unlock-btn" label="See Full Mission Unlock" onPress={p.onUnlock} /></Card> : null}
    {list.length === 0 ? <Card testID="councils-none"><T b>No council gathers during this mission</T><T s={13} c={C.sub} mt={2}>The great councils of the Church were held before this mission begins. Play The Great Commission to convene them.</T></Card> : null}
    {list.filter((c) => { const status = CN.councilStatus(g, c.id); return status === 'ready' || status === 'inProgress'; }).map((c) => {
      const block = CN.conveneBlock(g, c.id, p.full);
      return <Card key={c.id} testID={'council-' + c.id}>
        <T s={11} b c="#85601B">{(c.years + ' · ' + c.place).toUpperCase()}</T>
        <T s={19} b serif mt={2}>{c.name}</T>
        <T s={13} c={C.sub} mt={4}>{c.intro}</T>
        {p.full ? <Btn small kind="blue" testID={'convene-' + c.id} disabled={!!block} label={block || 'Convene the council'} onPress={() => p.onConvene(c.id)} /> : null}
      </Card>;
    })}
    {concluded.length ? <T s={12} b c={C.sub} mt={18}>CONCLUDED</T> : null}
    {concluded.map((c) => { const d = g.councils!.done[c.id]!; return <Card key={c.id} testID={'council-done-' + c.id}>
      <T s={11} b c="#85601B">{(c.years + ' · ' + c.place).toUpperCase()}</T>
      <T s={19} b serif mt={2}>{c.name}</T>
      <T s={13} b c={d.faithful === c.questions.length ? C.green : C.sub} mt={4}>{tally(d.faithful, c.questions.length, true)}</T>
      <T s={12} b c={C.blue} mt={6}>THE CHURCH’S TEACHING</T>
      {c.questions.map((question, i) => <T key={i} s={13} c={C.sub} mt={4}>{question.teaching}</T>)}
    </Card>; })}
    {upcoming.length ? <Card testID="councils-upcoming">
      <T b>Later in history</T>
      {upcoming.map((c) => <View key={c.id} testID={'council-' + c.id} style={{ marginTop: 10 }}>
        <T s={14} b>{c.name}</T>
        <T s={12} c={C.sub}>{c.years + ' · ' + c.place}</T>
      </View>)}
    </Card> : null}
  </>;
}
function Companions(p: { g: E.GameState; full: boolean; onInvite: (id: CompanionId) => void; onRest: (id: CompanionId) => void; onTravel: (id: RegionId) => void; onUnlock: () => void }) {
  const [choosing, setChoosing] = useState(false);
  const g = p.g; const party = g.companions; const here = CP.partyLocation(g); const y = E.yearOf(g);
  const active = CP.activeCompanions(g);
  const card = (c: CompanionDef) => {
    const travelling = !!party?.active.includes(c.id) && (c.free || p.full);
    const block = CP.companionBlock(g, c.id, p.full);
    const cost = CP.companionCost(g, c.id);
    const invited = !!party?.recruited.includes(c.id);
    return <Card key={c.id} testID={'companion-' + c.id} selected={travelling}>
      <T s={11} b c={C.gold}>{(c.role + ' · ' + (c.historical ? 'Historical' : 'Fictional') + (c.free ? ' · Free' : '')).toUpperCase()}</T>
      <T s={19} b serif mt={2}>{c.name}</T>
      <T s={13} c={C.sub} mt={4}>{c.bio}</T>
      <T s={13} b c={C.blue} mt={6}>{c.trait}</T>
      <T s={13} c={C.sub} mt={2}>{c.effect}</T>
      {c.historical ? <T s={11} c={C.sub} mt={4}>{'Serves from ' + E.yearLabel(c.from!) + ' to ' + E.yearLabel(c.until!) + '.'}</T> : null}
      {travelling ? <Btn small kind="quiet" testID={'rest-' + c.id} label="Let rest" onPress={() => p.onRest(c.id)} />
        : !c.free && !p.full ? <Btn small kind="quiet" testID={'locked-' + c.id} label="See Full Mission Unlock" onPress={p.onUnlock} />
        : <Btn small kind="blue" testID={'invite-' + c.id} disabled={!!block} label={block || (invited ? 'Travel together again' : cost ? 'Invite · ✦ ' + cost + ' Grace' : 'Invite · Free')} onPress={() => p.onInvite(c.id)} />}
    </Card>;
  };
  const available = COMPANIONS.filter((c) => !party?.active.includes(c.id) || (!c.free && !p.full)).filter((c) => CP.companionInTime(c, y));
  const upcoming = COMPANIONS.filter((c) => c.historical && Math.floor(y) < c.from!);
  return <>
    <Card testID="companion-party" style={{ marginTop: 4 }}>
      <T s={12} b c={C.sub}>YOUR MISSIONARY</T>
      <T s={19} b serif mt={2} testID="companion-location">{REGION_BY_ID[here].name}</T>
      <T s={13} c={C.sub} mt={4}>{active.length ? 'Travelling with ' + active.map((c) => c.name).join(', ') + '.' : 'Invite a companion to travel with your missionary.'}</T>
      <T s={12} c={C.sub} mt={4}>Companions help with missions where your party is. Planting a new mission takes everyone there.</T>
      {active.length ? <Btn small kind="quiet" testID="companion-choose-travel" label={choosing ? 'Hide destinations' : 'Travel to another region'} onPress={() => setChoosing(!choosing)} /> : null}
      {choosing ? REGIONS.filter((r) => r.id !== here && g.regions[r.id].reached).map((r) => {
        const why = E.partyTravelBlock(g, r.id);
        return <View key={r.id} style={{ marginTop: 8 }}>
          <Pressable testID={'companion-travel-' + r.id} accessibilityRole="button" disabled={!!why} onPress={() => { p.onTravel(r.id); setChoosing(false); }} style={{ paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: C.line, opacity: why ? 0.5 : 1 }}>
            <T b s={14} c={C.blue}>{r.name}</T>{why ? <T s={11} c={C.sub}>{why}</T> : null}
          </Pressable>
        </View>;
      }) : null}
    </Card>
    {active.map(card)}
    {available.length ? <T s={12} b c={C.sub} mt={18}>INVITE A COMPANION</T> : null}
    {available.map(card)}
    {upcoming.length ? <Card testID="companions-upcoming"><T b>Later in history</T>{upcoming.map((c) => <T key={c.id} s={13} c={C.sub} mt={4}>{c.name + ' · ' + c.role + ' · from ' + E.yearLabel(c.from!)}</T>)}</Card> : null}
    {party?.remembered.length ? <Card><T b>Remembered with gratitude</T>{party.remembered.map((id) => <T key={id} s={13} c={C.sub} mt={4}>{COMPANION_BY_ID[id].name}</T>)}</Card> : null}
    {!p.full ? <Card testID="companions-unlock"><T b c={C.blue}>Full Mission Unlock</T><T s={13} c={C.sub} mt={2}>Hanna travels with you for free. Full Mission Unlock opens every companion and lets up to three travel together.</T><Btn small testID="companions-unlock-btn" label="See Full Mission Unlock" onPress={p.onUnlock} /></Card> : null}
  </>;
}
function Title(p: { meta: Meta; saved: E.GameState | null; onContinue: () => void; onNew: () => void; onSettings: () => void; emailCard?: React.ReactNode; dailyCard?: React.ReactNode; extras?: React.ReactNode }) {
  return <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
    <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}><Pressable testID="title-settings" onPress={p.onSettings} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line }}><Text style={{ fontSize: 20, color: C.blue }}>{'\u2699'}</Text></Pressable></View>
    <T s={13} b c={C.gold} center mt={6}>{'\u2726  A GLOBAL MISSION  \u2726'}</T>
    <T s={40} serif b c={C.blue} center mt={2}>Spread the Gospel</T>
    <T s={16} serif c={C.sub} center>Christian World Strategy Game</T>
    <View style={{ marginTop: 18, borderRadius: 18, overflow: 'hidden', alignSelf: 'center', width: 350, height: 130, borderWidth: 1, borderColor: C.line }}><View style={{ transform: [{ scale: 350 / VIEW_W }], width: VIEW_W, height: VIEW_H, marginLeft: -(VIEW_W - 350) / 2, marginTop: -(VIEW_H - 130) / 2 }}><WorldMap g={null} preview="westernEurope" /></View></View>
    <T s={16} center mt={16}>Carry the Gospel from one small community to every corner of the world. Gather Grace, choose your gifts, and watch the map light up in gold.</T>
    {p.saved ? <Btn testID="continue" label={'Continue \u00b7 ' + E.dateLabel(p.saved)} onPress={p.onContinue} /> : null}
    <Btn testID="new-mission" kind={p.saved ? 'blue' : 'gold'} label="New Mission" onPress={p.onNew} />
    {p.dailyCard ?? null}
    {p.extras ?? null}
    {p.emailCard ?? null}
    <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}><Stat label="Missions won" value={String(p.meta.wins)} /><Stat label="Best score" value={String(p.meta.best)} /><Stat label="Saints" value={p.meta.saints.length + '/14'} /></View>
  </ScrollView>;
}
function Setup(p: { meta: Meta; full: boolean; packs: PackId[]; onPacks: () => void; onLocked: () => void; setup: { scenario: ScenarioId; difficulty: Difficulty; origin: string }; setSetup: (s: { scenario: ScenarioId; difficulty: Difficulty; origin: string }) => void; onBack: () => void; onStart: (origin: string) => void }) {
  const us = unlockedScenarios(p.meta, p.full, p.packs); const ud = unlockedDifficulties(p.meta, p.full); const sc = SCENARIOS.find((x) => x.id === p.setup.scenario)!; const originOk = (id: string) => !sc.ancientOnly || !!ORIGINS.find((o) => o.id === id)?.ancient; const chosen = originOk(p.setup.origin) ? p.setup.origin : 'jerusalem';
  return <View style={{ flex: 1 }}><ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 120 }}>
    <Pressable testID="back" onPress={p.onBack}><T c={C.blue} b>{'\u2039 Back'}</T></Pressable>
    <T s={30} serif b c={C.blue} mt={8}>Choose your mission</T>
    <T s={12} b c={C.sub} mt={14}>{'1 \u00b7 MODE'}</T>
    {SCENARIOS.filter((s) => !packForScenario(s.id)).map((s) => { const ok = us.includes(s.id); return <Card key={s.id} testID={'scn-' + s.id} selected={p.setup.scenario === s.id} onPress={ok ? () => p.setSetup({ ...p.setup, scenario: s.id }) : packForScenario(s.id) ? p.onPacks : p.onLocked} style={{ opacity: ok ? 1 : 0.5 }}><T b s={17}>{(ok ? '' : '\u{1F512} ') + s.name}</T><T s={13} c={C.sub} mt={2}>{s.line}</T>{!ok ? <T s={12} b c={C.gold} mt={4}>{'Unlock: ' + s.unlock}</T> : null}{s.id === 'campaign' && !p.full ? <T s={12} b c={C.green} mt={4}>Free: Eras 1 and 2, AD 33 to 1900. Unlock Eras 3 to 5.</T> : null}</Card>; })}
    <T s={12} b c={C.sub} mt={18}>{'MISSION PACKS'}</T>
    {SCENARIOS.filter((s) => !!packForScenario(s.id)).map((s) => { const ok = us.includes(s.id); return <Card key={s.id} testID={'scn-' + s.id} selected={p.setup.scenario === s.id} onPress={ok ? () => p.setSetup({ ...p.setup, scenario: s.id }) : p.onPacks}><T b s={17}>{(ok ? '' : '\u{1F512} ') + s.name}</T><T s={13} c={C.sub} mt={2}>{s.line}</T>{!ok ? <T s={12} b c={C.gold} mt={4}>{'Mission pack \u00b7 ' + PACK_PRICE_FALLBACK + ' \u00b7 tap for a free preview'}</T> : null}</Card>; })}
    <Btn kind="quiet" small testID="open-packs" label="Mission packs and free previews" onPress={p.onPacks} />
    <T s={12} b c={C.sub} mt={18}>{'2 \u00b7 WHERE DOES IT BEGIN?'}</T>
    {ORIGINS.filter((o) => originOk(o.id)).map((o) => { const locked = false; return <Card key={o.id} testID={'origin-' + o.id} selected={chosen === o.id} onPress={locked ? undefined : () => p.setSetup({ ...p.setup, origin: o.id })} style={{ opacity: locked ? 0.4 : 1 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T b s={17}>{o.city}</T><T s={13} c={C.sub}>{REGION_BY_ID[o.region].name}</T></View><T s={13} c={C.gold} b mt={4}>{o.trait}</T><T s={13} c={C.sub}>{o.traitLine}</T></Card>; })}
    <T s={12} b c={C.sub} mt={18}>{'3 \u00b7 DIFFICULTY'}</T>
    <View style={{ flexDirection: 'row', gap: 6 }}>{DIFFICULTIES.map((d) => { const ok = ud.includes(d.id); return <Pressable key={d.id} testID={'diff-' + d.id} onPress={ok ? () => p.setSetup({ ...p.setup, difficulty: d.id }) : p.onLocked} style={{ flex: 1, marginTop: 8, padding: 12, borderRadius: 12, alignItems: 'center', backgroundColor: p.setup.difficulty === d.id ? C.blue : C.white, borderWidth: 1, borderColor: C.line, opacity: ok ? 1 : 0.45 }}><Text style={{ fontWeight: '700', color: p.setup.difficulty === d.id ? C.white : C.blue }}>{(ok ? '' : '\u{1F512} ') + d.name}</Text></Pressable>; })}</View>
    <T s={13} c={C.sub} mt={6}>{DIFFICULTIES.find((d) => d.id === p.setup.difficulty)!.line}</T>
  </ScrollView><View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, backgroundColor: 'rgba(245,240,230,0.96)' }}><Btn testID="begin" label={sc.id === 'campaign' ? 'Begin in AD 33' : 'Begin Mission'} onPress={() => { if (chosen !== p.setup.origin) p.setSetup({ ...p.setup, origin: chosen }); p.onStart(chosen); }} /></View></View>;
}
function EndScreen(p: { g: E.GameState; meta: Meta; full: boolean; onUnlock: () => void; onShare: () => void; onAgain: () => void; onHome: () => void }) {
  const won = p.g.status === 'won';
  return <View style={st.scrim}><ScrollView style={st.sheet} contentContainerStyle={{ padding: 20, paddingBottom: 40 }}><View testID="end-screen">
    <T s={12} b c={C.gold} center>{won ? '\u2726 LEGACY VICTORY \u2726' : 'THE LIGHT GROWS DIM'}</T>
    <T s={32} serif b c={C.blue} center mt={4}>{won ? 'The world is illuminated' : 'The mission falters'}</T>
    <T center c={C.sub} mt={6}>{won ? 'Every region now shines with faith. Glory to God!' : 'Secular Drift overwhelmed the mission. Every great mission begins again.'}</T>
    <Card style={{ alignItems: 'center' }}><T s={12} b c={C.sub}>SAINT PATRON RANK</T><T s={24} serif b c={C.gold} mt={4}>{E.rank(p.g)}</T><T s={13} c={C.sub}>{'Score ' + E.score(p.g) + ' / 100'}</T></Card>
    <View style={{ flexDirection: 'row', gap: 8 }}><Stat label={E.scen(p.g).calendar ? 'Years' : 'Reached'} value={E.scen(p.g).calendar ? String(Math.round((p.g.day / 365) * 10) / 10) : E.yearLabel(E.dateOf(p.g).y)} /><Stat label="Lit" value={E.litCount(p.g) + '/14'} /><Stat label="Faithful" value={pct(E.regionAvgPct(p.g))} /></View>
    <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}><Stat label="Sparks" value={String(p.g.stats.sparks)} /><Stat label="Gifts" value={p.g.owned.length + '/' + GIFTS.length} /><Stat label="Peak drift" value={String(Math.round(p.g.stats.peakDrift))} /></View>
    {p.g.councils && Object.keys(p.g.councils.done ?? {}).length ? <Card testID="end-councils"><T s={12} b c={C.sub}>COUNCILS CONCLUDED</T>{(Object.keys(p.g.councils.done) as CouncilId[]).filter((id) => COUNCIL_BY_ID[id] && p.g.councils!.done[id]).map((id) => { const d = p.g.councils!.done[id]!; return <T key={id} s={14} serif mt={4}>{COUNCIL_BY_ID[id].name + ': ' + d.faithful + ' of ' + COUNCIL_BY_ID[id].questions.length + ' decisions followed the Church\'s teaching'}</T>; })}</Card> : null}
    {CP.activeCompanions(p.g).length || p.g.companions?.remembered.length ? <Card testID="end-companions"><T s={12} b c={C.sub}>COMPANIONS ON THIS JOURNEY</T><T s={14} serif mt={4}>{Array.from(new Set([...(p.g.companions?.remembered ?? []), ...CP.activeCompanions(p.g).map((c) => c.id)])).map((id) => COMPANION_BY_ID[id].name).join(', ')}</T></Card> : null}
    {!p.full ? <Card testID="end-unlock"><T b c={C.gold}>Go further</T><T s={13} c={C.sub} mt={2}>Full Mission Unlock opens Eras 3 to 5 of The Great Commission (Broadcast Era to the Future Horizon), the Age of Renewal, Apostle difficulty, all missionary companions and Church councils.</T><Btn small testID="end-unlock-btn" label="See Full Mission Unlock" onPress={p.onUnlock} /></Card> : null}
    <Btn testID="share" label="Share your legacy" onPress={p.onShare} /><Btn testID="again" kind="blue" label="Play again" onPress={p.onAgain} /><Btn kind="quiet" label="Home" onPress={p.onHome} />
  </View></ScrollView></View>;
}
function Settings(p: { meta: Meta; setMeta: (fn: (m: Meta) => Meta) => void; onTutorial: () => void; onLegal: (d: 'privacy' | 'terms') => void; full: boolean; onUnlock: () => void; onRestore: () => Promise<string>; onShare: () => void; onRate: () => void; onContact: () => void; onGameCenter: () => void; reminders: boolean; onToggleReminders: (on: boolean) => void; reminderNote: string | null; onMoreApps: () => void; onEmailUpdates: () => void }) {
  const Toggle = (q: { label: string; on: boolean; k: 'sound' | 'haptics' }) => <Pressable testID={'toggle-' + q.k} onPress={() => p.setMeta((m) => ({ ...m, [q.k]: !m[q.k] }))} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12 }}><T b>{q.label}</T><View style={{ width: 52, height: 30, borderRadius: 15, backgroundColor: q.on ? C.gold : '#D5D0C4', padding: 3, alignItems: q.on ? 'flex-end' : 'flex-start' }}><View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: C.white }} /></View></Pressable>;
  return <>
    <Card><Toggle label="Sound" on={p.meta.sound} k="sound" /><Toggle label="Haptics" on={p.meta.haptics} k="haptics" />
      <Pressable testID="toggle-reminders" accessibilityRole="switch" accessibilityState={{ checked: p.reminders }} onPress={() => p.onToggleReminders(!p.reminders)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12 }}><T b>Weekly reminder</T><View style={{ width: 52, height: 30, borderRadius: 15, backgroundColor: p.reminders ? C.gold : '#D5D0C4', padding: 3, alignItems: p.reminders ? 'flex-end' : 'flex-start' }}><View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: C.white }} /></View></Pressable>
      {p.reminderNote ? <><T s={13} c={C.sub}>{p.reminderNote}</T><Btn kind="quiet" small testID="open-ios-settings" label="Open iPhone Settings" onPress={() => { openSystemSettings(); }} /></> : null}</Card>
    <UnlockCard full={p.full} onUnlock={p.onUnlock} onRestore={p.onRestore} />
    <Card><Btn kind="quiet" small testID="game-center" label="Game Center" onPress={p.onGameCenter} /><Btn kind="quiet" small testID="replay-tutorial" label="Replay tutorial" onPress={p.onTutorial} /><Btn kind="quiet" small testID="share-app" label="Share Spread the Gospel" onPress={p.onShare} /><Btn kind="quiet" small testID="more-apps" label="More from Modern Life Studio" onPress={p.onMoreApps} /><Btn kind="quiet" small testID="rate" label="Rate Spread the Gospel" onPress={p.onRate} /></Card>
    <Card><Pressable testID="settings-email-updates" accessibilityRole="button" accessibilityLabel="Email updates" onPress={p.onEmailUpdates} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><T b c={C.blue}>Email updates</T><T c={C.sub}>{'\u203a'}</T></Pressable></Card>
    <Card><Btn kind="quiet" small testID="privacy" label="Privacy Policy" onPress={() => p.onLegal('privacy')} /><Btn kind="quiet" small testID="terms" label="Terms of Use" onPress={() => p.onLegal('terms')} /><Btn kind="quiet" small testID="contact" label={'Contact \u00b7 ' + SUPPORT.email} onPress={p.onContact} /></Card>
    <T s={12} c={C.sub} center mt={14}>{'Spread the Gospel ' + BUILD_LABEL + ' \u00b7 Modern Life Studio\nA game of hope inspired by the missionary saints. Regions and figures are simplified for play.'}</T>
  </>;
}
function Legal(p: { doc: 'privacy' | 'terms' }) {
  const body = p.doc === 'privacy' ? 'Spread the Gospel does not sell your personal data. Your progress, scores and settings are stored on your device. There are no accounts, no advertising and no tracking. If you choose to sign up for email updates, your email address is sent to Modern Life’s own website, modernlife.studio, which sends you new prayers, games and updates. If the sign-up cannot be sent, the app saves your address on this device and tries once more the next time you open it. Signing up is optional, and you can unsubscribe at any time using the link in any email. If you connect Game Center, your achievements and scores are shared with Apple Game Center. If you contact us by email, we use your message only to reply.' : 'Spread the Gospel is provided for personal entertainment. Historical and regional details are simplified for play and are not a statement about any real community. You may not copy or redistribute the game. The optional Full Mission Unlock is a one-time in-app purchase made through the App Store and governed by the Apple Media Services Terms and Conditions. It can be restored free of charge from Settings on any device signed in to the same Apple Account.';
  return <><Card><T>{body}</T></Card><Btn kind="quiet" small label={'Read the full ' + (p.doc === 'privacy' ? 'Privacy Policy' : 'Terms') + ' online'} onPress={() => Linking.openURL(p.doc === 'privacy' ? SUPPORT.privacy : SUPPORT.terms).catch(() => undefined)} /></>;
}
function UnlockCard(p: { full: boolean; onUnlock: () => void; onRestore: () => Promise<string> }) {
  const [msg, setMsg] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  return <Card testID="settings-unlock"><T b c={C.blue}>Full Mission Unlock</T><T s={13} c={C.sub} mt={2}>{p.full ? 'Active. Every era, mission and difficulty is open. Thank you!' : 'Eras 1 and 2 of The Great Commission (AD 33 to 1900) and the Quick Modern Run are free. One payment opens Eras 3 to 5, the Age of Renewal and Apostle difficulty.'}</T>
    {!p.full ? <Btn small testID="settings-buy" label="See Full Mission Unlock" onPress={p.onUnlock} /> : null}
    <Btn kind="quiet" small testID="settings-restore" disabled={busy} label={busy ? 'Restoring\u2026' : 'Restore Purchase'} onPress={async () => { setBusy(true); setMsg(await p.onRestore()); setBusy(false); }} />
    {msg ? <T s={13} c={C.sub} mt={6} testID="restore-msg">{msg}</T> : null}</Card>;
}
/** Full Mission Unlock offer. In a Great Commission run it appears when history reaches AD 1900 (the start of era 3) and pauses the run; progress is saved. Eras 1 and 2 are free. */
function Paywall(p: { era?: boolean; price: string | null; full: boolean; onBuy: () => Promise<string>; onRestore: () => Promise<string>; onClose: () => void; onLegal: (d: 'privacy' | 'terms') => void }) {
  const [msg, setMsg] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  const run = async (f: () => Promise<string>) => { setBusy(true); try { setMsg(await f()); } finally { setBusy(false); } };
  const perks = ['Broadcast Era: radio, television and jet flights', 'Digital Era: the web, phones and livestreams', 'Future Horizon: 2030 and beyond', 'Age of Renewal mission (2040)', 'Apostle difficulty', 'Travelling missionary companions', 'Playable Church councils'];
  return <View style={st.scrim}><ScrollView style={{ maxHeight: '96%' }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end' }}><View testID="paywall" style={[st.modal, { backgroundColor: C.blue }]}>
    <T s={12} b c={C.amber} center>{p.era ? '\u2726 AD 1900 \u00b7 ERA 3 OF 5 \u2726' : '\u2726 FULL MISSION UNLOCK \u2726'}</T>
    <T s={30} serif b c={C.white} center mt={4}>{p.era ? 'Carry It to Today' : 'Finish the Mission'}</T>
    <T s={15} c="#DCE5F2" center mt={8}>{p.era ? 'You have carried the Gospel through the Early Church and Christendom & Print, AD 33 to 1900. Eras 3 to 5 are next: radio, the web and the Future Horizon.' : 'Take the Gospel through every era of history, then face the toughest challenges.'}</T>
    <View style={{ backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 14, padding: 12, marginTop: 14 }}>{perks.map((x) => <T key={x} s={14} c={C.white} mt={4}>{'\u2726 ' + x}</T>)}<T s={13} c={C.amber} b mt={8}>One payment. No subscription. No adverts.</T></View>
    {p.full ? <Btn testID="paywall-continue" label="Unlocked: carry on" onPress={p.onClose} /> : <Btn testID="paywall-buy" disabled={busy} label={busy ? 'Please wait\u2026' : p.price ? 'Unlock for ' + p.price : 'Unlock Full Mission'} onPress={() => run(p.onBuy)} />}
    {!p.full ? <Btn kind="quiet" small testID="paywall-restore" disabled={busy} label="Restore Purchase" onPress={() => run(p.onRestore)} /> : null}
    {msg ? <T s={13} c={C.white} center mt={8} testID="paywall-msg">{msg}</T> : null}
    {!p.full ? <Pressable testID="paywall-later" onPress={p.onClose} style={{ paddingVertical: 12, marginTop: 4 }}><T s={14} b c="#DCE5F2" center>{p.era ? 'Not now \u00b7 your progress is saved' : 'Not now'}</T></Pressable> : null}
    {p.era && !p.full ? <T s={12} c="#AFC0D8" center>Quick Modern Run stays free to play.</T> : null}
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 18, marginTop: 10 }}><Pressable testID="paywall-terms" onPress={() => p.onLegal('terms')} style={{ padding: 6 }}><T s={12} c="#DCE5F2">Terms of Use</T></Pressable><Pressable testID="paywall-privacy" onPress={() => p.onLegal('privacy')} style={{ padding: 6 }}><T s={12} c="#DCE5F2">Privacy Policy</T></Pressable></View>
  </View></ScrollView></View>;
}
function EraCard(p: { g: E.GameState; onGo: () => void }) {
  const era = E.eraOf(p.g); const fresh = GIFTS.filter((x) => x.tech && ERA_IDX[x.era] === p.g.era);
  return <View style={st.scrim}><View testID="era-unlocked" style={[st.modal, { backgroundColor: C.blue }]}>
    <T s={12} b c={C.amber} center>{'\u2726 ERA ' + era.n + ' OF 5 UNLOCKED \u2726'}</T><T s={30} serif b c={C.white} center mt={4}>{era.name}</T><T s={14} c={C.amber} center b>{E.eraBanner(p.g)}</T>
    <T s={15} c="#DCE5F2" center mt={10}>{era.line}</T>
    <View style={{ backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 14, padding: 12, marginTop: 14 }}><T s={11} b c={C.amber}>{(fresh.length ? fresh.length + ' NEW INVENTIONS TO USE' : 'THE WORLD CHANGES') + ' \u00b7 +' + E.ERA_BONUS + ' GRACE'}</T>{fresh.map((x) => <T key={x.id} s={14} c={C.white} mt={4} n={1}>{'\u2726 ' + x.name}</T>)}</View>
    <Btn testID="era-go" label="Onward" onPress={p.onGo} /></View></View>;
}
function Tutorial(p: { step: number; onNext: () => void }) {
  const steps = [['Gather Grace', 'Golden sparks appear where faith is growing. Tap them quickly to collect Grace.'], ['Earn your gifts', 'Gifts open when you reach a goal, such as faith in a region or regions illuminated. Each has a benefit and a cost. In Paths you choose one of each set, and the others close for good.'], ['Act region by region', 'Tap any region to plant a mission, boost a hotspot, shield believers, reopen borders or answer a rival movement.'], ['Every success is noticed', 'Spreading fast in hostile lands raises Opposition. As it climbs, borders shut, schisms split churches, rivals rise and Drift speeds up. Go Bold to spread faster or Quiet to lie low. Light all 14 regions before Drift reaches 100.']];
  return <View style={st.scrim}><View testID="tutorial" style={st.modal}><T s={11} b c={C.gold}>{'HOW TO PLAY \u00b7 ' + (p.step + 1) + ' OF 4'}</T><T s={26} serif b mt={4}>{steps[p.step][0]}</T><T mt={8} c={C.sub} s={16}>{steps[p.step][1]}</T><Btn testID="tutorial-next" label={p.step >= 3 ? 'Begin' : 'Next'} onPress={p.onNext} /></View></View>;
}
const st = StyleSheet.create({
  header: { backgroundColor: C.blue, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 8 },
  hbtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }, hbtxt: { color: C.white, fontSize: 24 },
  speed: { minWidth: 44, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginLeft: 4, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  ticker: { backgroundColor: C.white, paddingHorizontal: 14, paddingVertical: 8, borderBottomWidth: 1, borderColor: C.line },
  scrim: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(20,32,52,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: C.parchment, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '88%', minHeight: '55%' },
  councilBanner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginHorizontal: 12, marginTop: 6, marginBottom: 6, minHeight: 44, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 12, backgroundColor: '#FBF3DF', borderWidth: 1, borderColor: C.gold },
  modal: { backgroundColor: C.parchment, margin: 16, marginBottom: 40, borderRadius: 24, padding: 20 },
  choice: { backgroundColor: C.white, borderRadius: 16, padding: 14, marginTop: 10, borderWidth: 1, borderColor: C.line, minHeight: 64 },
  edge: { position: 'absolute', bottom: 8, height: 36, paddingHorizontal: 12, borderRadius: 18, backgroundColor: C.amber, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 4 },
  edgeTxt: { color: C.blue, fontWeight: '800', fontSize: 14 },
  eraBar: { backgroundColor: '#F7EBCD', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 7, borderBottomWidth: 1, borderColor: C.line },
  toast: { position: 'absolute', top: 120, alignSelf: 'center', backgroundColor: C.amber, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
});

// ---------------------------------------------------------------- 1.1.0: daily goal, titles, achievements and mission packs

function DailyGoalCard(p: { today: string; ret: RT.RetentionState; onPacks: () => void; onJourney: () => void; dailyAsk: boolean; onDailyYes: () => void; onDailyNo: () => void }) {
  const c = RT.dailyCard(p.ret, p.today);
  return <Card testID="daily-goal" style={{ marginTop: 16 }}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T s={12} b c={C.gold}>TODAY'S GOAL</T><T s={12} b c={C.sub} testID="daily-streak">{c.streak > 0 ? c.streak + (c.streak === 1 ? '-day streak' : '-day streak') : 'Start a streak today'}</T></View>
    <T s={18} serif b c={C.blue} mt={4}>{c.goal.title}</T>
    <T s={13} c={C.sub} mt={2}>{c.done ? 'Completed today. Come back tomorrow for a new goal.' : c.goal.line}</T>
    <Bar v={c.done ? 1 : c.progress / c.goal.target} colour={c.done ? C.green : C.gold} testID="daily-progress" />
    <T s={12} c={C.sub} mt={4}>{c.done ? 'Done' : c.progress + ' of ' + c.goal.target}</T>
    <Pressable testID="journey" accessibilityRole="button" onPress={p.onJourney} style={{ marginTop: 10, minHeight: 44, justifyContent: 'center' }}><T s={13} b c={C.blue}>{'Title: ' + c.title + '  \u00b7  Achievements ' + c.achievements + '/' + c.total + '  \u203a'}</T></Pressable>
    <Btn kind="quiet" small testID="title-packs" label="Mission packs" onPress={p.onPacks} />
    {p.dailyAsk ? <View testID="daily-reminder-ask" style={{ marginTop: 10, padding: 12, borderRadius: 12, backgroundColor: C.parchment }}>
      <T b c={C.blue}>Well done on today's goal</T>
      <T s={13} c={C.sub} mt={2}>Would you like a gentle daily reminder when tomorrow's goal is ready? You can turn it off any time.</T>
      <Btn small testID="daily-reminder-yes" label="Remind me daily" onPress={p.onDailyYes} /><Btn kind="quiet" small testID="daily-reminder-no" label="No thanks" onPress={p.onDailyNo} />
    </View> : null}
  </Card>;
}

function JourneySheet(p: { ret: RT.RetentionState; dailyReminder: boolean; onToggleDaily: (on: boolean) => void; onClose: () => void }) {
  const titles = RT.unlockedTitles(p.ret).map((t) => t.id); const next = RT.nextTitle(p.ret);
  return <SheetView title="Your journey" onClose={p.onClose}>
    <Card testID="journey-title"><T s={12} b c={C.sub}>CURRENT TITLE</T><T s={22} serif b c={C.gold} mt={4}>{RT.currentTitle(p.ret).name}</T>{next ? <T s={13} c={C.sub} mt={2}>{'Next: ' + next.name + ' \u00b7 ' + next.line}</T> : null}</Card>
    <Card><T s={12} b c={C.sub}>TITLES</T>{RT.TITLES.map((t) => <T key={t.id} s={14} mt={4} c={titles.includes(t.id) ? C.ink : C.sub}>{(titles.includes(t.id) ? '\u2713 ' : '\u{1F512} ') + t.name + ' \u00b7 ' + t.line}</T>)}</Card>
    <Card><T s={12} b c={C.sub}>{'ACHIEVEMENTS \u00b7 ' + p.ret.achievements.length + '/' + RT.ACHIEVEMENTS.length}</T>{RT.ACHIEVEMENTS.map((a) => { const ok = p.ret.achievements.includes(a.id); return <T key={a.id} s={14} mt={4} c={ok ? C.ink : C.sub}>{(ok ? '\u2713 ' : '\u25CB ') + a.title + ' \u00b7 ' + a.line}</T>; })}</Card>
    <Card><T s={12} b c={C.sub}>DAILY GOALS</T><T s={14} mt={4}>{'Completed: ' + p.ret.goalsDone + ' \u00b7 Best streak: ' + p.ret.bestStreak + (p.ret.bestStreak === 1 ? ' day' : ' days')}</T>
      <Pressable testID="toggle-daily-reminder" accessibilityRole="switch" accessibilityState={{ checked: p.dailyReminder }} onPress={() => p.onToggleDaily(!p.dailyReminder)} style={{ minHeight: 44, marginTop: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><T b>Daily reminder</T><T b c={p.dailyReminder ? C.green : C.sub}>{p.dailyReminder ? 'On' : 'Off'}</T></Pressable></Card>
  </SheetView>;
}

function PackStore(p: { packs: PackId[]; prices: Partial<Record<PackId, string>>; onBuy: (id: PackId) => Promise<string>; onPlay: (id: PackId) => void; onRestore: () => Promise<string>; onClose: () => void }) {
  const [open, setOpen] = useState<PackId | null>(null); const [msg, setMsg] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  return <SheetView title="Mission packs" onClose={p.onClose}><View testID="pack-store">
    <T s={14} c={C.sub}>Three new missions, each with its own starting year and historic events. Preview any pack for free.</T>
    {SCENARIOS.filter((s) => !!packForScenario(s.id)).map((s) => { const id = packForScenario(s.id)!; const owned = p.packs.includes(id); const events = EVENTS.filter((e) => e.scenario === id); const price = p.prices[id] ?? PACK_PRICE_FALLBACK; return <Card key={id} testID={'pack-' + id}>
      <T s={12} b c={C.gold}>{PACK_INFO[id].years}</T><T s={19} serif b c={C.blue} mt={2}>{s.name}</T><T s={13} c={C.sub} mt={4}>{s.line}</T>
      {owned ? <Btn small testID={'pack-play-' + id} label="Play this mission" onPress={() => p.onPlay(id)} /> : <Btn small testID={'pack-buy-' + id} disabled={busy} label={'Unlock \u00b7 ' + price} onPress={async () => { setBusy(true); setMsg(await p.onBuy(id)); setBusy(false); }} />}
      <Btn kind="quiet" small testID={'pack-preview-' + id} label={open === id ? 'Hide free preview' : 'Free preview'} onPress={() => setOpen(open === id ? null : id)} />
      {open === id ? <View testID={'pack-preview-body-' + id} style={{ marginTop: 6 }}><T s={13}>{PACK_INFO[id].preview}</T><T s={12} b c={C.sub} mt={8}>{events.length + ' EVENTS IN THIS PACK'}</T>{events.slice(0, 3).map((e) => <T key={e.id} s={13} mt={3}>{'\u2726 ' + e.title + (e.year ? ' (' + e.year + ')' : '')}</T>)}{events.length > 3 ? <T s={12} c={C.sub} mt={3}>{'And ' + (events.length - 3) + ' more once the pack is open.'}</T> : null}</View> : null}
    </Card>; })}
    <Btn kind="quiet" small testID="pack-restore" label="Restore purchases" onPress={async () => setMsg(await p.onRestore())} />
    {msg ? <T s={13} center c={C.sub} mt={8} testID="pack-msg">{msg}</T> : null}
    <T s={12} c={C.sub} center mt={10}>Mission packs are one-time purchases. Restore purchases brings them back on a new device.</T>
  </View></SheetView>;
}

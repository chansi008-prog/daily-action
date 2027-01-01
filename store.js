// 저장소: 이 폰의 브라우저 안(localStorage)에만 저장한다.
// 목표는 한 벌(goals), 기록은 하루 = 한 칸. 하루 기록에는 그때의 목표를 같이 담아 둔다.
const PRE = 'dailyact-day-';
const GOALS = 'dailyact-goals';
const OPT = 'dailyact-opt-';
const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s);
const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
const list = (a, f) => ITEMS.map((_, i) => f(Array.isArray(a) ? a[i] : undefined));
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

// ── 목표 ── 정해진 항목: [이름, 숫자 앞, 숫자 뒤]
export const ITEMS = [['Call 10', ' - ', '명'], ['찾팅', ' - ', '회'], ['STP', ' - ', '번']];
export const digits = v => v.replace(/\D/g, '');
export const comma = n => n && Number(n).toLocaleString('ko-KR');
// 목표 하나: n = 숫자
const normGoals = g => ({ acts: list(g?.acts, v => ({ n: digits(str(v?.n, 12)) })), at: Number(g?.at) || 0 });
export const targetText = (i, it) => {
  const [name, mid, unit] = ITEMS[i];
  return it.n ? `${name}${mid}${comma(it.n)}${unit}` : name;
};
export const getGoals = () => normGoals(read(GOALS));
export const goalsEmpty = g => !g.acts.some(it => it.n);
// 목표를 바꾸면 오늘부터의 기록에만 새 목표를 쓴다. 지난 날은 그때 목표 그대로
export function saveGoals(g, today) {
  g = { ...normGoals(g), at: Date.now() };
  if (!write(GOALS, g)) return false;
  return allDates().filter(d => d >= today).every(d => write(PRE + d, { ...getDay(d), goals: g }));
}

// ── 하루 기록 ── acts = 목표 옆에 적은 글
const text = v => str(v, 2000);
// 이름 칸 ↔ 글: 저장은 "김OO, 이OO" 한 줄로 한다. 1,000 같은 숫자 속 쉼표에서는 나누지 않는다
export const toNames = v => v.split(/,(?!\d{3}(?!\d))/).map(s => s.trim()).filter(Boolean);
export const fromNames = a => a.map(s => s.trim()).filter(Boolean).join(', ');
const normDay = d => ({ goals: normGoals(d?.goals), acts: list(d?.acts, text), at: Number(d?.at) || 0 });
export const isEmpty = d => !d.acts.some(s => s.trim());
export function getDay(date) { const d = read(PRE + date); return d ? normDay(d) : null; }
// 기록이 없는 날은 지금 목표에 빈칸
export const openDay = date => getDay(date) || normDay({ goals: getGoals() });
// 다 지운 날은 기록도 없앤다
export function saveDay(date, d) {
  if (isEmpty(d)) { removeDay(date); return true; }
  return write(PRE + date, { ...d, at: Date.now() });
}
export const removeDay = date => localStorage.removeItem(PRE + date);

// 기록이 있는 날짜들 (오래된 순)
export function allDates() {
  const out = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k.startsWith(PRE) && isDate(k.slice(PRE.length))) out.push(k.slice(PRE.length));
  }
  return out.sort();
}

export const getOpt = k => { try { return localStorage.getItem(OPT + k); } catch { return null; } };
export const setOpt = (k, v) => { try { localStorage.setItem(OPT + k, v); } catch { /* 무시 */ } };

// ── 백업 ──
export function exportJson() {
  const days = {};
  allDates().forEach(d => { const r = getDay(d); if (r) days[d] = r; });
  return JSON.stringify({ app: 'daily-action', version: 1, exportedAt: new Date().toISOString(), goals: getGoals(), days }, null, 1);
}
// 합치기: 목표도 하루 기록도 둘 다 있으면 나중에 쓴 것을 남긴다. 바뀐 날 수를 돌려준다
export function importJson(json) {
  let p;
  try { p = JSON.parse(json); } catch { p = null; }
  if (!p || p.app !== 'daily-action' || !p.days) throw new Error('이 앱의 백업 파일이 아니에요');
  const g = normGoals(p.goals);
  let ok = true, n = 0;
  if (!goalsEmpty(g) && g.at > getGoals().at) ok = write(GOALS, g);
  for (const [date, raw] of Object.entries(p.days)) {
    if (!isDate(date)) continue;
    const d = normDay(raw), mine = getDay(date);
    if (isEmpty(d) || (mine && mine.at >= d.at)) continue;
    ok = write(PRE + date, d) && ok;
    n++;
  }
  if (!ok) throw new Error('저장 공간이 없어 다 불러오지 못했어요');
  return n;
}

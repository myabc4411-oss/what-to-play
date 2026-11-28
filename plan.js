'use strict';
/* 오늘 뭐 놀지 — 주간 놀이 계획 (월~일)
 * state.plan = { '그 주 월요일': {band, max, days:{'날짜': 놀이키}} }
 * 완료 여부는 따로 저장하지 않고 놀이 일기(state.log)에서 확인해요. */

const DAY_NAMES = ['월','화','수','목','금','토','일'];
const DAY_CATS = [                      // 요일별로 분야를 돌려가며 골라요
  ['body'], ['art','music'], ['book','hand'], ['think','play'], ['life','body'],
  ['nature','culture'], ['culture','play','nature']
];
let planWeek = 0;                       // 0 이번 주, 1 다음 주

const parseYmd = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate()+n); return ymd(d); };
const mondayOf = s => addDays(s, -((parseYmd(s).getDay()+6) % 7));
const shortDate = s => { const [,m,d] = s.split('-').map(Number); return m + '/' + d; };
const isDone = (key, date) => state.log.some(e => e.k === key && e.d === date);
const selectedMonday = () => addDays(mondayOf(ymd()), planWeek*7);

function planBandDefault(){
  const m = state.birth ? monthsFrom(state.birth) : null;
  return m !== null && m <= 155 ? bandForMonths(m).id : state.band;
}

function pickForDay(plan, monday, index){
  const date = addDays(monday, index), weekend = index >= 5, now = plan.days[date];
  const used = new Set(Object.entries(plan.days).filter(([d]) => d !== date).map(([,k]) => k));
  const prev = state.plan[addDays(monday, -7)];
  const before = new Set([...(prev ? Object.values(prev.days) : []), ...state.log.filter(e => e.d >= daysAgo(14)).map(e => e.k)]);
  const band = ALL.filter(a => a.band === plan.band && a.key !== now);
  const inTime = a => weekend || matchTime(a, plan.max);
  const inCat = a => DAY_CATS[index].includes(a.cat);
  /* 조건을 모두 만족하는 것부터, 없으면 하나씩 느슨하게 */
  const tries = [
    a => inCat(a) && inTime(a) && !used.has(a.key) && !before.has(a.key) && (!weekend || a.place !== 'i'),
    a => inCat(a) && inTime(a) && !used.has(a.key) && !before.has(a.key),
    a => inCat(a) && inTime(a) && !used.has(a.key),
    a => inTime(a) && !used.has(a.key),
    a => !used.has(a.key)
  ];
  for (const ok of tries) {
    const list = band.filter(ok);
    if (list.length) return list[Math.floor(Math.random()*list.length)].key;
  }
  return now || null;
}

/* 오늘부터 남은 날을 채워요. replace 면 아직 안 한 놀이도 새로 골라요. */
function fillPlan(plan, monday, replace){
  const today = ymd(), targets = [];
  for (let i = 0; i < 7; i++) {
    const date = addDays(monday, i), key = plan.days[date];
    if (date < today || (key && isDone(key, date))) continue;
    if (!key || replace) targets.push(i);
  }
  const old = {};
  targets.forEach(i => { const d = addDays(monday, i); old[d] = plan.days[d]; delete plan.days[d]; });
  targets.forEach(i => {
    const d = addDays(monday, i);
    let key = pickForDay(plan, monday, i);
    if (key && key === old[d]) { plan.days[d] = key; key = pickForDay(plan, monday, i); }  // 되도록 다른 놀이로
    if (key) plan.days[d] = key;
  });
  return targets.length;
}

function ensurePlan(monday){
  let plan = state.plan[monday];
  if (!plan) {
    const last = Object.keys(state.plan).sort().pop();
    plan = state.plan[monday] = {band: planBandDefault(), max: last ? state.plan[last].max : 0, days: {}};
    const oldest = addDays(mondayOf(ymd()), -7*8);         // 8주 지난 계획은 정리
    Object.keys(state.plan).forEach(w => { if (w < oldest) delete state.plan[w]; });
    fillPlan(plan, monday, false); save();
  } else if (fillPlan(plan, monday, false)) save();        // 비어 있는 남은 날만 채움
  return plan;
}

function viewPlan(){
  const today = ymd(), monday = selectedMonday(), plan = ensurePlan(monday);
  const bandLabel = id => BANDS.find(b => b.id === id).label;
  const dates = DAY_NAMES.map((_,i) => addDays(monday, i));
  const planned = dates.filter(d => plan.days[d]);
  const done = planned.filter(d => isDone(plan.days[d], d)).length;
  let html = `<section class="panel">
    <div class="chips">${[['0','이번 주'],['1','다음 주']].map(([v,l]) => `<button type="button" class="chip" data-act="week" data-val="${v}" aria-pressed="${String(planWeek)===v}">${l}</button>`).join('')}</div>
    <h2 style="margin-top:12px">${shortDate(dates[0])} ~ ${shortDate(dates[6])} 놀이 계획</h2>
    <p class="small" id="planSum">${bandLabel(plan.band)} · ${planned.length}개 중 ${done}개 완료</p>
    <div class="bar" style="--c:var(--brand);margin-top:6px"><i style="width:${planned.length ? done/planned.length*100 : 0}%"></i></div>
    <div class="flabel">평일 놀이 시간 (주말은 제한 없음)</div>${chips('plan.max', plan.max, [[0,'상관없음'],[10,'10분 이내'],[20,'20분 이내']])}
    ${plan.band !== state.band ? `<p class="warn" style="margin-top:10px">이 계획은 ${bandLabel(plan.band)} 기준이에요.<br><button type="button" class="btn" data-act="pband" style="margin-top:6px">지금 고른 ${bandLabel(state.band)}로 다시 짜기</button></p>` : ''}
    <button type="button" class="btn ghost block" data-act="remake" style="margin-top:12px">🎲 남은 날 다시 짜기</button>
  </section><section>`;
  dates.forEach((date, i) => {
    const a = plan.days[date] && BYKEY.get(plan.days[date]);
    const logs = a ? [] : state.log.filter(e => e.d === date).map(e => esc(BYKEY.get(e.k).title));
    const own = a ? state.log.filter(e => e.d === date && isMineKey(e.k)).map(e => esc(BYKEY.get(e.k).title)) : [];
    if (!a && !logs.length) return;                     // 계획도 기록도 없는 지난 날은 숨겨요
    html += `<div class="slot${date === today ? ' today' : ''}">${DAY_NAMES[i]} ${shortDate(date)}${date === today ? ' · 오늘' : ''}</div>`;
    if (!a) { html += `<p class="day-empty">이날 한 놀이: ${logs.join(', ')}</p>`; return; }
    const ok = isDone(a.key, date);
    html += `<div class="plan-day">${card(a, {done: ok, planSwap: date >= today && !ok ? date : ''})}` +
      (date <= today ? `<button type="button" class="plan-done" data-act="pdone" data-date="${date}" aria-pressed="${ok}">${ok ? '✅ 완료 (누르면 취소)' : '✓ 했어요'}</button>` : '') +
      (own.length ? `<p class="day-empty">✏️ 이날 만든 놀이: ${own.join(', ')}</p>` : '') + '</div>';
  });
  html += '</section>';
  if (planWeek === 0 && today === dates[6]) html += '<section><button type="button" class="btn block" data-act="week" data-val="1">다음 주 계획 보기</button></section>';
  if (BANDS.find(b => b.id === plan.band).min < 36) html += `<p class="warn" style="margin-top:12px">⚠️ 36개월 미만은 ${SMALL} ${WATER}</p>`;
  return html;
}

function planAction(act, el){
  if (act === 'week') { planWeek = Number(el.dataset.val); render(); window.scrollTo(0,0); return; }
  const monday = selectedMonday(), plan = ensurePlan(monday);
  if (act === 'remake') { const n = fillPlan(plan, monday, true); toast(n ? '남은 날을 새로 짰어요' : '새로 짤 날이 없어요'); }
  else if (act === 'pband') { plan.band = state.band; fillPlan(plan, monday, true); toast('계획을 새로 짰어요'); }
  else if (act === 'pmax') {
    plan.max = Number(el.dataset.val);
    for (let i = 0; i < 5; i++) {                           // 시간이 넘는 평일만 바꿔요
      const d = addDays(monday, i), a = plan.days[d] && BYKEY.get(plan.days[d]);
      if (a && d >= ymd() && !isDone(a.key, d) && !matchTime(a, plan.max)) plan.days[d] = pickForDay(plan, monday, i);
    }
  }
  else if (act === 'pswap') {
    const date = el.dataset.date, i = (parseYmd(date).getDay()+6) % 7, before = plan.days[date];
    const next = pickForDay(plan, monday, i);
    if (!next || next === before) toast('바꿀 놀이가 없어요'); else plan.days[date] = next;
  }
  else if (act === 'pdone') {
    const date = el.dataset.date, key = plan.days[date];
    if (!key || date > ymd()) return;
    const i = state.log.findIndex(e => e.k === key && e.d === date);
    if (i >= 0) state.log.splice(i,1); else state.log.push({k:key, d:date});
    if (state.log.length > 500) state.log = state.log.slice(-500);
    toast(i >= 0 ? '기록을 취소했어요' : '신나게 놀았네요! 기록했어요');
  }
  save(); render();
}

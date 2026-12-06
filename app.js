'use strict';
/* 오늘 뭐 놀지 — 화면과 동작 */

/* 데이터 → 객체 */
const ALL = [];
for (const band of Object.keys(DATA)) {
  for (const r of DATA[band]) {
    ALL.push({key:band+'|'+r[1], band, cat:r[0], title:r[1], min:r[2], place:r[3], energy:r[4], mat:r[5], steps:r[6].split('|'), good:r[7], safe:r[8]});
  }
}
const BYKEY = new Map(ALL.map(a => [a.key, a]));

/* ───────── 저장소 ───────── */
const STORE = 'nori_v1';
/* 저장소·백업에서 읽은 값은 모두 여기서 걸러요 */
function cleanData(s){
  const base = {birth:'', band:'m18', fav:[], log:[], plan:{}, mine:[]};
  const isDate = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
  if (!s || typeof s !== 'object') return base;
  if (isDate(s.birth)) base.birth = s.birth;
  if (BANDS.some(b => b.id === s.band)) base.band = s.band;
  base.mine = cleanMine(s.mine);
  const builtin = k => !isMineKey(k) && BYKEY.has(k);                 // 앱에 담긴 놀이
  const own = new Set(base.mine.map(m => 'my|' + m.id));              // 함께 읽은 내 놀이
  const known = k => builtin(k) || own.has(k);
  if (Array.isArray(s.fav)) base.fav = s.fav.filter(known);
  if (Array.isArray(s.log)) base.log = s.log.filter(e => e && known(e.k) && isDate(e.d)).map(e => ({k:e.k, d:e.d}));
  if (s.plan && typeof s.plan === 'object') {
    for (const [week, p] of Object.entries(s.plan)) {
      if (!isDate(week) || !p || !BANDS.some(b => b.id === p.band) || !p.days || typeof p.days !== 'object') continue;
      base.plan[week] = {band:p.band, max:[0,10,20].includes(p.max) ? p.max : 0,
        days: Object.fromEntries(Object.entries(p.days).filter(([d,k]) => isDate(d) && builtin(k)))};
    }
  }
  return base;
}
function loadState(){
  try{ return cleanData(JSON.parse(localStorage.getItem(STORE) || 'null')); }
  catch(e){ return cleanData(null); /* 저장이 막힌 환경에서는 기본값 사용 */ }
}
const state = loadState();
syncMine();
let storageOk = true;
function save(){
  try{ localStorage.setItem(STORE, JSON.stringify(state)); storageOk = true; }
  catch(e){ if (storageOk) toast('이 환경에서는 기록이 저장되지 않아요'); storageOk = false; }
  driveChanged();
}

/* ───────── 도우미 ───────── */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2,'0');
const ymd = (d = new Date()) => d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const daysAgo = n => { const d = new Date(); d.setDate(d.getDate()-n); return ymd(d); };
const placeName = p => p === 'i' ? '집' : p === 'o' ? '바깥' : '집·바깥';
const energyName = e => ['','차분하게','보통','신나게'][e];

function monthsFrom(birth){
  const [y,m,d] = birth.split('-').map(Number);
  const b = new Date(y, m-1, d), now = new Date();
  if (b.getFullYear() !== y || b.getMonth() !== m-1 || b.getDate() !== d || b > now) return null;
  let months = (now.getFullYear()-y)*12 + (now.getMonth()-(m-1));
  const lastDay = new Date(now.getFullYear(), now.getMonth()+1, 0).getDate();
  if (now.getDate() < Math.min(d, lastDay)) months--;
  return months;
}
function bandForMonths(m){ return BANDS.find(b => m >= b.min && m <= b.max) || BANDS[BANDS.length-1]; }

let toastTimer;
function toast(msg, actionLabel, action, ms){
  const t = $('toast'); t.textContent = msg;
  if (actionLabel) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = actionLabel;
    b.addEventListener('click', action); t.appendChild(b);
  }
  t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.hidden = true, ms || 1800);
}

/* ───────── 화면 상태 ───────── */
let tab = 'today';
const home = {place:'all', time:0, picks:null, sig:''};
const filter = {cat:'all', place:'all', time:0, energy:0, nomat:false, q:''};
const SLOTS = [
  {name:'몸으로 신나게', cats:['body','nature']},
  {name:'문화·예술', cats:['art','music','culture']},
  {name:'머리와 마음', cats:['hand','book','play','think','life']}
];

const matchPlace = (a,p) => p === 'all' || a.place === 'b' || a.place === p;
const matchTime = (a,t) => !t || a.min <= t;

function pool(slot){
  return playsForBand().filter(a => SLOTS[slot].cats.includes(a.cat) && matchPlace(a,home.place) && matchTime(a,home.time));
}
function pickOne(slot, exclude){
  let list = pool(slot);
  if (!list.length) return null;
  const others = list.filter(a => a.key !== exclude);
  if (others.length) list = others;
  const recent = new Set(state.log.filter(e => e.d >= daysAgo(2)).map(e => e.k));
  const fresh = list.filter(a => !recent.has(a.key));
  if (fresh.length) list = fresh;
  list = list.flatMap(a => a.mine ? [a,a,a] : [a]);          // 내가 만든 놀이는 뽑힐 확률을 조금 높여요
  return list[Math.floor(Math.random()*list.length)];
}
function ensurePicks(){
  const sig = [state.band, home.place, home.time, ymd()].join('/');
  if (home.sig !== sig || !home.picks || home.picks.some(k => k && !BYKEY.has(k))) {   // 지운 내 놀이가 남아 있으면 다시 뽑아요
    home.sig = sig;
    home.picks = SLOTS.map((_,i) => { const a = pickOne(i); return a ? a.key : null; });
  }
}

/* ───────── 그리기 ───────── */
function chips(group, current, options){
  return '<div class="chips">' + options.map(([v,label]) =>
    `<button type="button" class="chip" data-act="set" data-group="${group}" data-val="${v}" aria-pressed="${String(current)===String(v)}">${label}</button>`).join('') + '</div>';
}
function card(a, opts = {}){
  const c = CATS[a.cat], fav = state.fav.includes(a.key);
  const done = opts.done !== undefined ? opts.done : state.log.some(e => e.k === a.key && e.d === ymd());
  const bandTag = opts.showBand && !a.mine ? BANDS.find(b => b.id === a.band).label + ' · ' : '';
  const info = a.mine ? [mineMeta(a), a.memo.split('\n')[0].slice(0,60)]
    : [`${bandTag}${c.name} · 약 ${a.min}분 · ${placeName(a.place)} · ${energyName(a.energy)}`, a.good];
  return `<div class="card" style="--c:${c.color}">
    <span class="icon" aria-hidden="true">${c.icon}</span>
    <button type="button" class="card-main" data-act="open" data-key="${esc(a.key)}">
      <strong>${esc(a.title)}${done ? ' ✅' : ''}</strong>
      <span class="meta">${info[0]}</span>
      <span class="meta">${esc(info[1])}</span>
    </button>
    <span class="side">
      <button type="button" class="star" data-act="fav" data-key="${esc(a.key)}" aria-pressed="${fav}" aria-label="${esc(a.title)} 찜">${fav ? '★' : '☆'}</button>
      ${opts.slot !== undefined ? `<button type="button" class="swap" data-act="swap" data-slot="${opts.slot}">바꾸기</button>` : ''}
      ${opts.planSwap ? `<button type="button" class="swap" data-act="pswap" data-date="${opts.planSwap}">바꾸기</button>` : ''}
    </span>
  </div>`;
}

function viewToday(){
  ensurePicks();
  const young = BANDS.find(b => b.id === state.band).min < 36;
  let html = `<section class="panel">
    <div class="flabel" style="margin-top:0">어디서 놀까요?</div>${chips('home.place', home.place, [['all','상관없음'],['i','집'],['o','바깥']])}
    <div class="flabel">시간은 얼마나?</div>${chips('home.time', home.time, [[0,'상관없음'],[10,'10분 이내'],[20,'20분 이내'],[40,'40분 이내']])}
  </section>
  <section><div class="row-title"><h2>오늘의 놀이 3가지</h2><button type="button" class="btn" data-act="reroll">🎲 다시 뽑기</button></div>`;
  SLOTS.forEach((s,i) => {
    const a = home.picks[i] && BYKEY.get(home.picks[i]);
    html += `<div class="slot">${s.name}</div>` + (a ? card(a,{slot:i}) : '<div class="empty">이 조건에 맞는 놀이가 없어요. 장소나 시간을 바꿔 보세요.</div>');
  });
  html += '</section>';
  html += '<section><button type="button" class="btn ghost block" data-act="m-new">✏️ 우리가 만든 놀이 기록하기</button></section>';
  if (young) html += `<p class="warn">⚠️ 36개월 미만은 ${SMALL} ${WATER}</p>`;
  html += installHtml();
  return html;
}

function filtered(){
  const q = filter.q.trim().toLowerCase();
  return playsForBand().filter(a => (filter.cat === 'all' || a.cat === filter.cat)
    && matchPlace(a, filter.place) && matchTime(a, filter.time)
    && (!filter.energy || a.energy === filter.energy)
    && (!filter.nomat || !a.mat)
    && (!q || [a.title,a.mat,a.good,a.steps.join(' '),a.memo || '',CATS[a.cat].name].join(' ').toLowerCase().includes(q)));
}
function listHtml(){
  const list = filtered();
  return `<div class="row-title"><h2>놀이 ${list.length}개</h2><button type="button" class="btn ghost" data-act="reset">조건 지우기</button></div>` +
    (list.length ? list.map(a => card(a)).join('') : '<div class="empty">조건에 맞는 놀이가 없어요. 조건을 줄여 보세요.</div>');
}
function viewAll(){
  return `<section class="panel">
    <input type="search" id="q" placeholder="놀이·준비물 검색 (예: 공, 물감)" aria-label="놀이 검색" value="${esc(filter.q)}">
    <div class="flabel">분야</div>${chips('filter.cat', filter.cat, [['all','전체'], ...Object.entries(CATS).map(([k,c]) => [k, c.icon+' '+c.name])])}
    <div class="flabel">장소</div>${chips('filter.place', filter.place, [['all','전체'],['i','집'],['o','바깥']])}
    <div class="flabel">시간</div>${chips('filter.time', filter.time, [[0,'전체'],[10,'10분 이내'],[20,'20분 이내'],[40,'40분 이내']])}
    <div class="flabel">분위기</div>${chips('filter.energy', filter.energy, [[0,'전체'],[1,'차분하게'],[2,'보통'],[3,'신나게']])}
    <div class="flabel">준비물</div>${chips('filter.nomat', filter.nomat, [[false,'전체'],[true,'준비물 없이']])}
  </section><section id="list">${listHtml()}</section>`;
}

function viewRecord(){
  const since = daysAgo(6);
  const week = state.log.filter(e => e.d >= since);
  const counts = Object.fromEntries(Object.keys(CATS).map(k => [k,0]));
  week.forEach(e => counts[BYKEY.get(e.k).cat]++);
  const max = Math.max(1, ...Object.values(counts));
  let html = `<section class="panel"><h2>최근 7일 놀이 균형</h2><p class="small">총 ${week.length}번 놀았어요. 분야를 누르면 해당 놀이를 보여줘요.</p>` +
    Object.entries(CATS).map(([k,c]) => `<button type="button" class="bar-row" style="--c:${c.color}" data-act="gocat" data-val="${k}">
      <span>${c.icon} ${c.name}</span><span class="bar"><i style="width:${counts[k]/max*100}%"></i></span><span>${counts[k]}회</span></button>`).join('') + '</section>';
  html += mineSection();
  const favs = state.fav.map(k => BYKEY.get(k));
  html += '<section><div class="row-title"><h2>찜한 놀이</h2></div>' +
    (favs.length ? favs.map(a => card(a,{showBand:true})).join('') : '<div class="empty">☆를 누르면 여기에 모여요.<br><button type="button" class="btn" data-act="tab" data-val="all">놀이 둘러보기</button></div>') + '</section>';
  const recent = state.log.map((e,i) => ({...e,i})).sort((a,b) => b.d.localeCompare(a.d) || b.i - a.i).slice(0,30);
  html += '<section class="panel"><h2>놀이 일기</h2>' +
    (recent.length ? recent.map(e => `<div class="log"><span>${e.d.slice(5).replace('-','/')} · ${isMineKey(e.k) ? '✏️ ' : ''}${esc(BYKEY.get(e.k).title)}</span><button type="button" data-act="unlog" data-index="${e.i}">삭제</button></div>`).join('')
      : '<p class="small">놀이를 열고 “오늘 했어요”를 누르면 기록돼요.</p>') +
    '<p class="small" style="margin-top:10px">기록은 지금 쓰는 기기의 브라우저에 저장돼요. 아래 구글 백업을 켜면 내 드라이브에도 보관돼요.</p></section>';
  driveEnsureLib();
  html += backupHtml();
  html += `<section><button type="button" class="btn ghost block" data-act="wipe">${wipeArmed ? '한 번 더 누르면 모두 삭제돼요' : '저장된 데이터 모두 지우기'}</button></section>`;
  return html;
}

function viewGuide(){
  const g = GUIDE[state.band], b = BANDS.find(x => x.id === state.band);
  const ul = a => '<ul>' + a.map(t => `<li>${t}</li>`).join('') + '</ul>';
  return `<section class="panel"><h2>${b.label} 이런 시기예요</h2>${ul(g.traits)}</section>
    <section class="panel"><h3>⏰ 하루 생활 권장</h3>${ul(g.habit)}</section>
    <section class="panel"><h3>⚠️ 놀 때 안전</h3>${ul(g.safe)}</section>
    <section class="panel"><h3>🩺 이럴 땐 상담하세요</h3><ul><li>발달이 걱정되면 때를 기다리지 말고 소아청소년과에 상담해요.</li><li>전에 하던 말이나 동작을 못 하게 되면 바로 상담해요.</li><li>37주 전에 태어난 아기는 두 돌까지 출산예정일 기준 나이(교정연령)로 살펴요.</li></ul></section>
    <section class="panel src"><h3>참고 자료</h3><ul>${g.src.map(k => `<li><a href="${SRC[k][1]}" target="_blank" rel="noopener">${SRC[k][0]}</a></li>`).join('')}</ul>
    <p class="small">놀이 방법과 소요 시간은 위 기준을 참고해 구성한 예시이며 의료 진단을 대신하지 않아요. 아이의 상태에 맞게 조절해 주세요.</p>
    <p class="small" style="margin-top:8px"><a href="privacy.html">개인정보 처리방침</a></p></section>`;
}

const TABS = [['today','🎲','오늘 놀이'],['plan','📅','주간 계획'],['all','🔎','전체 놀이'],['record','⭐','찜·기록'],['meal','🍚','식단'],['guide','🌱','발달·안전']];
function renderHeader(){
  $('ruler').innerHTML = BANDS.map(b => `<button type="button" data-act="band" data-val="${b.id}" aria-pressed="${b.id===state.band}">${b.label}</button>`).join('');
  const m = state.birth ? monthsFrom(state.birth) : null;
  let note = '연령대를 고르거나 생일을 입력하세요.';
  if (m !== null) {
    const age = m < 36 ? `생후 ${m}개월` : `만 ${Math.floor(m/12)}세`;
    const rec = bandForMonths(m);
    note = m > 155 ? `${age} · 이 앱은 만 12세까지예요.` : `우리 아이 ${age}` + (rec.id !== state.band ? ` · 지금은 다른 연령(${BANDS.find(b => b.id===state.band).label})을 보는 중` : ' · 딱 맞는 놀이예요');
  }
  $('ageNote').textContent = note;
  $('birthBtn').textContent = m !== null ? '🎂 생일 수정' : '🎂 생일 입력';
}
function scrollRuler(){
  const r = $('ruler'), on = r.querySelector('[aria-pressed="true"]');
  if (on) r.scrollLeft = on.offsetLeft - r.offsetLeft - (r.clientWidth - on.offsetWidth)/2;
}
function render(){
  const prev = $('ruler').scrollLeft;
  renderHeader();
  $('ruler').scrollLeft = prev;
  $('main').innerHTML = {today:viewToday, plan:viewPlan, all:viewAll, record:viewRecord, meal:viewMeal, guide:viewGuide}[tab]();
  $('back').hidden = tab === 'today';
  $('nav').innerHTML = TABS.map(([id,icon,label]) => `<button type="button" data-act="tab" data-val="${id}"${id===tab?' aria-current="page"':''}><span aria-hidden="true">${icon}</span>${label}</button>`).join('');
}

/* ───────── 화면 전환 + 뒤로가기 (history API) ─────────
   주소: #/today(첫 화면) · #/plan · #/all · #/record · #/meal · #/guide · #/<탭>/p/<연령>/<놀이> · #/<탭>/birth
         #/<탭>/new(내 놀이 기록) · #/<탭>/edit/<id>(내 놀이 수정) · 내 놀이 상세는 p/my/<id>
   기록 깊이 d: 0 = 오늘 놀이(첫 화면). 뒤로가기는 상세 → 탭 → 첫 화면 → 앱 종료 순서. */
const depth = () => (history.state && history.state.d) || 0;
const scrolls = {};
let sheetKey = null, sheetMode = null, lastFocus = null, renderedHash = null, leaving = false, wipeArmed = false;

function parseRoute(){
  const p = location.hash.replace(/^#\/?/, '').split('/');
  const t = TABS.some(x => x[0] === p[0]) ? p[0] : 'today';
  if (p[1] === 'birth') return {tab:t, mode:'birth', key:null};
  if (p[1] === 'new') return {tab:t, mode:'new', key:null};
  if (p[1] === 'edit' && BYKEY.has('my|' + p[2])) return {tab:t, mode:'edit', key:'my|' + p[2]};
  if (p[1] === 'p' && p[2] && p[3]) {
    let key; try { key = p[2] + '|' + decodeURIComponent(p[3]); } catch(e) { key = ''; }
    if (BYKEY.has(key)) return {tab:t, mode:'activity', key};
  }
  return {tab:t, mode:null, key:null};
}
const keyPath = key => { const [b, title] = key.split('|'); return 'p/' + b + '/' + encodeURIComponent(title); };

function setHistory(hash, d, replace){
  try { history[replace ? 'replaceState' : 'pushState']({d}, '', hash); }
  catch(e) { /* 기록을 바꿀 수 없는 환경 */ }
}
function go(hash, replace){
  setHistory(hash, replace ? depth() : depth() + 1, replace);
  apply(false, hash);
}
function goTab(id){
  if (id === tab) { window.scrollTo(0,0); return; }
  if (id === 'today') { if (depth() > 0) goBack(); else go('#/today', true); }
  else go('#/' + id, depth() > 0);
}
function goBack(){
  if (leaving) return;                       // 빠르게 두 번 눌러 앱이 닫히는 것 방지
  if (depth() > 0) { leaving = true; setTimeout(() => leaving = false, 600); history.back(); }
  else go('#/today', true);
}
const closeSheet = goBack;

/* 주소 → 화면 */
function apply(fromHistory, wanted){
  const hash = wanted || location.hash;
  if (wanted && location.hash !== wanted) { try { location.hash = wanted; } catch(e) {} }
  const r = parseRoute(), tabChanged = r.tab !== tab, wasOpen = sheetMode !== null, wasKey = sheetKey;
  renderedHash = hash;
  if (r.tab !== tab) { planWeek = 0; drive.delArmed = false; }
  tab = r.tab; sheetMode = r.mode; sheetKey = r.key; wipeArmed = false; mineDelArmed = false;
  const y = window.scrollY;
  if (sheetKey) {                            // 공유 링크로 열면 그 놀이의 연령대를 보여줘요
    const b = BYKEY.get(sheetKey).band; if (b && tab === 'today' && state.band !== b) { state.band = b; save(); }
  }
  render();
  if (tabChanged) {
    window.scrollTo(0, fromHistory ? (scrolls[tab] || 0) : 0);
    const m = $('main'); m.classList.remove('page-in'); void m.offsetWidth; m.classList.add('page-in');
  } else window.scrollTo(0, y);
  if (sheetMode) {
    if (!wasOpen) lastFocus = document.activeElement;
    if (sheetMode === 'birth') drawBirth(); else if (sheetMode === 'activity') drawActivity(); else drawMineForm();
    $('overlay').hidden = false; document.body.style.overflow = 'hidden';
    $('sheet').scrollTop = 0; $('sheet').focus({preventScroll:true});
  } else if (wasOpen) {
    $('overlay').hidden = true; document.body.style.overflow = '';
    scrollRuler();
    let target = wasKey ? [...document.querySelectorAll('[data-act="open"]')].find(el => el.dataset.key === wasKey) : null;
    if (!target && lastFocus && lastFocus.isConnected) target = lastFocus;
    if (target) target.focus({preventScroll:true});
  }
}
function onNav(){ leaving = false; if (location.hash !== renderedHash) apply(true); }
window.addEventListener('popstate', onNav);
window.addEventListener('hashchange', onNav);
window.addEventListener('scroll', () => { if (!sheetMode) scrolls[tab] = window.scrollY; }, {passive:true});

/* ───────── 설치 / 공유 ───────── */
let deferredPrompt = null;
const isStandalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
function installHtml(){
  if (isStandalone()) return '';
  if (deferredPrompt) return '<section><button type="button" class="btn block" data-act="install">📲 홈 화면에 앱으로 설치하기</button></section>';
  if (/iphone|ipad|ipod/i.test(navigator.userAgent)) return '<p class="small" style="margin-top:12px">Safari 공유 버튼 → “홈 화면에 추가”로 앱처럼 쓸 수 있어요.</p>';
  return '';
}
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; if (tab === 'today') render(); });
window.addEventListener('appinstalled', () => { deferredPrompt = null; toast('설치가 끝났어요!'); render(); });
function share(key){
  const a = BYKEY.get(key);
  const url = location.origin + location.pathname + '#/today/' + keyPath(key);
  const text = '오늘은 “' + a.title + '” 놀이 어때요?';
  if (navigator.share) { navigator.share({title:'오늘 뭐 놀지', text, url}).catch(() => {}); return; }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text + ' ' + url).then(() => toast('링크를 복사했어요'), () => toast('복사에 실패했어요'));
  } else toast('이 브라우저에서는 공유를 지원하지 않아요');
}

/* ───────── 상세 시트 ───────── */
function drawActivity(){
  if (isMineKey(sheetKey)) return drawMineDetail();
  const a = BYKEY.get(sheetKey), c = CATS[a.cat];
  const fav = state.fav.includes(a.key);
  const done = state.log.some(e => e.k === a.key && e.d === ymd());
  const young = BANDS.find(b => b.id === a.band).min < 36;
  $('sheet').innerHTML = `<div class="sheet-head" style="--c:${c.color}"><span class="icon" aria-hidden="true">${c.icon}</span>
      <h2 id="sheetTitle">${esc(a.title)}</h2><button type="button" class="close" data-act="close" aria-label="닫기">✕</button></div>
    <p class="small" style="margin-top:6px">${BANDS.find(b => b.id===a.band).label} · ${c.name} · 약 ${a.min}분 · ${placeName(a.place)} · ${energyName(a.energy)}</p>
    <div class="panel"><h3>준비물</h3><p>${a.mat ? esc(a.mat) : '없어도 돼요'}</p></div>
    <div class="panel"><h3>이렇게 놀아요</h3><ol>${a.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>
    <div class="panel"><h3>자라는 힘</h3><p>${esc(a.good)}</p></div>
    ${(a.safe || young) ? `<div class="panel warn"><h3>⚠️ 안전</h3><p>${a.safe ? esc(a.safe) : '어른이 곁에서 지켜보며 놀아요.'}</p></div>` : ''}
    <div class="actions"><button type="button" class="btn ghost" data-act="fav" data-key="${esc(a.key)}" aria-pressed="${fav}">${fav ? '★ 찜 해제' : '☆ 찜하기'}</button>
    <button type="button" class="btn${done ? ' ghost' : ''}" data-act="done">${done ? '✅ 오늘 기록 취소' : '오늘 했어요!'}</button></div>
    <button type="button" class="btn ghost block" data-act="share" style="margin-top:8px">🔗 이 놀이 공유하기</button>`;
}
function drawBirth(){
  $('sheet').innerHTML = `<div class="sheet-head"><h2 id="sheetTitle">아이 생일</h2><button type="button" class="close" data-act="close" aria-label="닫기">✕</button></div>
    <div class="panel"><label for="birth" class="small">생일을 넣으면 연령대를 자동으로 맞춰요. 이 기기에 저장되고, 구글 백업을 켠 경우 내 드라이브에도 저장돼요.</label>
    <input type="date" id="birth" max="${ymd()}" value="${esc(state.birth)}"><p class="warn" id="birthErr" hidden style="margin-top:8px"></p></div>
    <div class="actions">${state.birth ? '<button type="button" class="btn ghost" data-act="clearBirth">생일 지우기</button>' : ''}<button type="button" class="btn" data-act="saveBirth">저장</button></div>`;
}

/* ───────── 이벤트 ───────── */
document.addEventListener('click', e => {
  if (e.target === $('overlay')) {
    if (sheetMode === 'new' || sheetMode === 'edit') return;   // 쓰던 글이 바깥 터치로 사라지지 않게
    return closeSheet();
  }
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const {act, val, key, group, slot, index} = el.dataset;
  if (sheetKey && !BYKEY.has(sheetKey)) return closeSheet();   // 삭제·복원으로 없어진 내 놀이
  if (act === 'tab') goTab(val);
  else if (act.startsWith('m-')) mineAction(act.slice(2), el);
  else if (act.startsWith('ml-')) mealAction(act.slice(3), el);
  else if (act === 'band') { state.band = val; save(); render(); scrollRuler(); }
  else if (act === 'set' && group === 'plan.max') planAction('pmax', el);
  else if (['week','remake','pband','pswap','pdone'].includes(act)) planAction(act, el);
  else if (act.startsWith('g-')) driveAction(act.slice(2));
  else if (act === 'set') {
    const [obj, prop] = group.split('.');
    const target = obj === 'home' ? home : filter;
    target[prop] = (prop === 'time' || prop === 'energy') ? Number(val) : prop === 'nomat' ? val === 'true' : val;
    render();
  }
  else if (act === 'reroll') {
    home.picks = home.picks.map((k,i) => { const a = pickOne(i,k); return a ? a.key : null; }); render();
    if (navigator.vibrate) { try { navigator.vibrate(20); } catch(e) {} }
  }
  else if (act === 'swap') {
    const i = Number(slot), before = home.picks[i], a = pickOne(i, before);
    if (a && a.key === before) toast('이 조건의 놀이는 하나뿐이에요');
    home.picks[i] = a ? a.key : null; render();
  }
  else if (act === 'open') go('#/' + tab + '/' + keyPath(key));
  else if (act === 'share') share(sheetKey);
  else if (act === 'install' && deferredPrompt) {
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(() => { deferredPrompt = null; render(); }, () => {});
  }
  else if (act === 'wipe') {
    if (!wipeArmed) { wipeArmed = true; render(); return; }
    const hadBackup = sync.on;
    driveForget();                              // 빈 내용이 백업에 덮어써지지 않게 먼저 연결 해제
    Object.assign(state, cleanData(null)); syncMine(); wipeArmed = false; home.picks = null;
    try { localStorage.removeItem(STORE); localStorage.removeItem(SYNC_KEY); } catch(e) {}
    render(); scrollRuler(); toast(hadBackup ? '이 기기 데이터를 지웠어요. 구글 백업은 남아 있어요' : '저장된 데이터를 모두 지웠어요', null, null, hadBackup ? 3500 : 0);
  }
  else if (act === 'close') closeSheet();
  else if (act === 'fav') {
    const i = state.fav.indexOf(key);
    if (i >= 0) state.fav.splice(i,1); else state.fav.push(key);
    save(); toast(i >= 0 ? '찜을 해제했어요' : '찜했어요');
    if (sheetMode === 'activity') { drawActivity(); $('sheet').focus(); } else render();
  }
  else if (act === 'done') {
    const i = state.log.findIndex(x => x.k === sheetKey && x.d === ymd());
    if (i >= 0) state.log.splice(i,1); else state.log.push({k:sheetKey, d:ymd()});
    if (state.log.length > 500) state.log = state.log.slice(-500);
    save(); toast(i >= 0 ? '기록을 취소했어요' : '신나게 놀았네요! 기록했어요');
    drawActivity(); $('sheet').focus();
  }
  else if (act === 'unlog') { state.log.splice(Number(index),1); save(); render(); toast('기록을 삭제했어요'); }
  else if (act === 'gocat') { Object.assign(filter, {cat:val, place:'all', time:0, energy:0, nomat:false, q:''}); goTab('all'); }
  else if (act === 'reset') { Object.assign(filter, {cat:'all', place:'all', time:0, energy:0, nomat:false, q:''}); render(); }
  else if (act === 'saveBirth') {
    const v = $('birth').value, m = v ? monthsFrom(v) : null, err = $('birthErr');
    if (m === null) { err.textContent = '오늘 이전의 날짜를 선택해 주세요.'; err.hidden = false; return; }
    if (m > 155) { err.textContent = '이 앱은 만 12세까지의 놀이를 담고 있어요. 날짜를 확인해 주세요.'; err.hidden = false; return; }
    state.birth = v; state.band = bandForMonths(m).id; save(); closeSheet(); scrollRuler(); toast('연령대를 맞췄어요');
  }
  else if (act === 'clearBirth') { state.birth = ''; save(); closeSheet(); }
});
$('birthBtn').addEventListener('click', () => go('#/' + tab + '/birth'));
$('back').addEventListener('click', goBack);
document.addEventListener('input', e => {
  if (e.target.id === 'q') { filter.q = e.target.value; $('list').innerHTML = listHtml(); }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.target.id === 'q' || e.target.id === 'mtitle')) e.target.blur(); });
document.addEventListener('keydown', e => {
  if ($('overlay').hidden) return;
  if (e.key === 'Escape') return closeSheet();
  if (e.key === 'Tab') {
    const f = [...$('sheet').querySelectorAll('button,input,textarea')];
    if (!f.length) return;
    const first = f[0], last = f[f.length-1], cur = document.activeElement;
    if (e.shiftKey && (cur === first || cur === $('sheet'))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && cur === last) { e.preventDefault(); first.focus(); }
  }
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && $('overlay').hidden) render();
  if (!document.hidden) driveCheck();         // 다른 기기에서 바뀐 백업 확인
});
window.addEventListener('online', driveCheck);

/* ───────── 서비스워커 & 자동 업데이트 ───────── */
let pendingReload = false;
if ('serviceWorker' in navigator) {
  let hadController = !!navigator.serviceWorker.controller;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js', {updateViaCache:'none'}).then(reg => {
      const check = () => reg.update().catch(() => {});
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
      setInterval(check, 30*60*1000);
    }).catch(() => { /* 등록에 실패해도 앱은 정상 동작 */ });
  });
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) { hadController = true; return; }   // 최초 설치는 알림 없이 통과
    pendingReload = true;
    toast('새 버전이 준비됐어요', '새로고침', () => location.reload(), 12000);
  });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && pendingReload) location.reload(); });
}

/* ───────── 시작 ───────── */
if (state.birth) {
  const m = monthsFrom(state.birth);
  if (m !== null && m <= 155) state.band = bandForMonths(m).id;
}
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
{
  const start = location.hash.startsWith('#/') ? location.hash : '#/today';
  if (!(history.state && typeof history.state.d === 'number')) {
    setHistory('#/today', 0, true);                          // 바닥에는 항상 첫 화면
    if (start !== '#/today') setHistory(start, 1, false);    // 공유 링크: 뒤로가면 첫 화면
  }
}
apply(false);
scrollRuler();
driveCheck();

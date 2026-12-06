'use strict';
/* 오늘 뭐 놀지 — 내가 만든 놀이 (직접 기록)
 * state.mine = [{id, title, cat, min, memo}]  ·  놀이 키 = 'my|id'
 * 기록(state.log)과 찜(state.fav)은 앱의 놀이와 같은 방식으로 저장해요. */

const MINE_TIMES = [0,10,20,30,60];
const MINE_MAX = 200, MINE_TITLE = 40, MINE_MEMO = 500;
let mineAll = false, mineDelArmed = false;

const isMineKey = k => typeof k === 'string' && k.startsWith('my|');
const timeLabel = m => m === 60 ? '1시간' : m + '분';
const mineMeta = a => '직접 만든 놀이 · ' + CATS[a.cat].name + (a.min ? ' · 약 ' + timeLabel(a.min) : '');
const validPast = d => /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= '2000-01-01' && d <= ymd();

/* 저장소·백업에서 읽은 내 놀이 거르기 */
function cleanMine(list){
  const out = [], ids = new Set();
  if (!Array.isArray(list)) return out;
  for (const m of list) {
    if (out.length >= MINE_MAX) break;
    if (!m || typeof m.id !== 'string' || !/^[a-z0-9]{1,24}$/.test(m.id) || ids.has(m.id)) continue;
    const title = typeof m.title === 'string' ? m.title.trim().slice(0, MINE_TITLE) : '';
    if (!title || !Object.prototype.hasOwnProperty.call(CATS, m.cat)) continue;
    ids.add(m.id);
    out.push({id:m.id, title, cat:m.cat, min:MINE_TIMES.includes(m.min) ? m.min : 0,
      memo:typeof m.memo === 'string' ? m.memo.slice(0, MINE_MEMO) : ''});
  }
  return out;
}

/* state.mine → 놀이 찾기 표(BYKEY). state.mine 이 바뀌면 불러요. */
function syncMine(){
  for (const k of [...BYKEY.keys()]) if (isMineKey(k)) BYKEY.delete(k);
  /* 놀이 목록·추천에서 앱의 놀이와 함께 쓸 수 있게 빈 칸을 채워 둬요 (장소는 어디서든, 분위기·준비물은 정보 없음) */
  for (const m of state.mine) BYKEY.set('my|' + m.id, Object.assign({key:'my|' + m.id, mine:true, band:null, place:'b', energy:0, mat:'', steps:[], good:'', safe:''}, m));
}
/* 내 놀이 전부 (최근에 만든 것부터) — 모든 연령대에서 보이고, 고른 분야(몸놀이 등)에 들어가요 */
const minePlays = () => state.mine.map(m => BYKEY.get('my|' + m.id)).filter(Boolean).reverse();
const playsForBand = () => minePlays().concat(ALL.filter(a => a.band === state.band));

function addLog(k, d){
  if (state.log.some(e => e.k === k && e.d === d)) return false;
  state.log.push({k, d});
  if (state.log.length > 500) state.log = state.log.slice(-500);
  return true;
}

/* ───────── 화면 ───────── */
function mineSection(){
  const list = [...state.mine].reverse(), shown = mineAll ? list : list.slice(0, 5);
  return `<section id="mine"><div class="row-title"><h2>내가 만든 놀이</h2><button type="button" class="btn" data-act="m-new">✏️ 새로 기록</button></div>` +
    (list.length
      ? shown.map(m => card(BYKEY.get('my|' + m.id))).join('') +
        (list.length > 5 ? `<button type="button" class="btn ghost block" data-act="m-more">${mineAll ? '접기' : '모두 보기 (' + list.length + '개)'}</button>` : '')
      : '<div class="empty">앱에 없는 우리만의 놀이를 하셨나요?<br>이름만 적어도 놀이 일기에 남아요.</div>') + '</section>';
}

function drawMineForm(){
  const a = sheetMode === 'edit' ? BYKEY.get(sheetKey) : null;
  const pick = (act, current, options) => '<div class="chips">' + options.map(([v,label]) =>
    `<button type="button" class="chip" data-act="${act}" data-val="${v}" aria-pressed="${String(current) === String(v)}">${label}</button>`).join('') + '</div>';
  $('sheet').innerHTML = `<div class="sheet-head"><h2 id="sheetTitle">${a ? '내 놀이 수정' : '내가 만든 놀이 기록'}</h2><button type="button" class="close" data-act="close" aria-label="닫기">✕</button></div>
    <div class="panel">
      <label class="flabel" for="mtitle" style="display:block;margin-top:0">놀이 이름 (필수)</label>
      <input type="text" id="mtitle" maxlength="${MINE_TITLE}" placeholder="예: 이불 터널 탐험" autocomplete="off" enterkeyhint="done" value="${esc(a ? a.title : '')}">
      <div class="flabel">분야</div>${pick('m-cat', a ? a.cat : 'body', Object.entries(CATS).map(([k,c]) => [k, c.icon + ' ' + c.name]))}
      <div class="flabel">놀이 시간</div>${pick('m-min', a ? a.min : 0, MINE_TIMES.map(m => [m, m ? timeLabel(m) : '안 정함']))}
      <label class="flabel" for="mmemo" style="display:block">어떻게 놀았나요? (선택)</label>
      <textarea id="mmemo" rows="4" maxlength="${MINE_MEMO}" placeholder="놀이 방법, 준비물, 아이 반응 등">${esc(a ? a.memo : '')}</textarea>
      ${a ? '' : `<label class="flabel" for="mday" style="display:block">논 날짜</label><input type="date" id="mday" max="${ymd()}" value="${ymd()}">`}
      <p class="warn" id="merr" role="alert" hidden style="margin-top:10px"></p>
    </div>
    <div class="actions"><button type="button" class="btn" data-act="m-save">${a ? '수정 저장' : '저장하고 기록'}</button></div>`;
}

function drawMineDetail(){
  const a = BYKEY.get(sheetKey), c = CATS[a.cat];
  const fav = state.fav.includes(a.key);
  const dates = state.log.filter(e => e.k === a.key).map(e => e.d).sort();
  const done = dates.includes(ymd());
  $('sheet').innerHTML = `<div class="sheet-head" style="--c:${c.color}"><span class="icon" aria-hidden="true">${c.icon}</span>
      <h2 id="sheetTitle">${esc(a.title)}</h2><button type="button" class="close" data-act="close" aria-label="닫기">✕</button></div>
    <p class="small" style="margin-top:6px">${mineMeta(a)}</p>
    <div class="panel"><h3>이렇게 놀았어요</h3><p class="pre">${a.memo ? esc(a.memo) : '적어 둔 내용이 없어요.'}</p></div>
    <div class="panel"><h3>놀이 기록</h3><p>${dates.length ? `지금까지 ${dates.length}번 · 마지막 ${shortDate(dates[dates.length-1])}` : '아직 기록이 없어요.'}</p>
      <label class="flabel" for="mdate" style="display:block">다른 날 논 것도 기록할 수 있어요</label>
      <div class="frow"><input type="date" id="mdate" max="${ymd()}" value="${daysAgo(1)}"><button type="button" class="btn ghost" data-act="m-add">이 날 기록</button></div></div>
    <div class="actions"><button type="button" class="btn ghost" data-act="fav" data-key="${esc(a.key)}" aria-pressed="${fav}">${fav ? '★ 찜 해제' : '☆ 찜하기'}</button>
    <button type="button" class="btn${done ? ' ghost' : ''}" data-act="done">${done ? '✅ 오늘 기록 취소' : '오늘 했어요!'}</button></div>
    <div class="actions" style="margin-top:8px"><button type="button" class="btn ghost" data-act="m-edit">✏️ 수정</button>
    <button type="button" class="btn ghost" data-act="m-del">${mineDelArmed ? `한 번 더 누르면 삭제 (기록 ${dates.length}개 포함)` : '🗑️ 이 놀이 삭제'}</button></div>`;
}

/* ───────── 동작 ───────── */
function saveMine(){
  const editing = sheetMode === 'edit', id = editing ? sheetKey.slice(3) : '';
  const err = $('merr');
  const fail = text => { err.textContent = text; err.hidden = false; err.scrollIntoView({block:'nearest'}); };
  const title = $('mtitle').value.replace(/\s+/g, ' ').trim().slice(0, MINE_TITLE);
  if (!title) return fail('놀이 이름을 적어 주세요.');
  if (state.mine.some(m => m.id !== id && m.title.toLowerCase() === title.toLowerCase()))
    return fail('같은 이름의 내 놀이가 있어요. 이름을 바꾸거나, “찜·기록”에서 그 놀이를 열어 기록해 주세요.');
  const picked = name => $('sheet').querySelector(`[data-act="m-${name}"][aria-pressed="true"]`).dataset.val;
  const data = {title, cat:picked('cat'), min:Number(picked('min')), memo:$('mmemo').value.trim().slice(0, MINE_MEMO)};
  if (editing) {
    Object.assign(state.mine.find(m => m.id === id), data);
    syncMine(); save(); closeSheet(); toast('수정했어요'); return;
  }
  const day = $('mday').value;
  if (!validPast(day)) return fail('오늘까지의 날짜를 골라 주세요.');
  if (state.mine.length >= MINE_MAX) return fail(`내 놀이는 ${MINE_MAX}개까지 만들 수 있어요.`);
  const newId = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  state.mine.push(Object.assign({id:newId}, data));
  syncMine(); addLog('my|' + newId, day); save(); closeSheet();
  toast('우리 놀이를 기록했어요!');
}

function mineAction(act, el){
  if (act === 'new') go('#/' + tab + '/new');
  else if (act === 'more') { mineAll = !mineAll; render(); }
  else if (act === 'cat' || act === 'min') el.parentElement.querySelectorAll('.chip').forEach(b => b.setAttribute('aria-pressed', String(b === el)));
  else if (act === 'save') saveMine();
  else if (act === 'edit') go('#/' + tab + '/edit/' + sheetKey.slice(3));
  else if (act === 'add') {
    const day = $('mdate').value;
    if (!validPast(day)) { toast('오늘까지의 날짜를 골라 주세요'); return; }
    if (addLog(sheetKey, day)) { save(); toast(shortDate(day) + ' 놀이로 기록했어요'); } else toast('그날은 이미 기록돼 있어요');
    drawActivity(); $('sheet').focus();
  }
  else if (act === 'del') {
    if (!mineDelArmed) { mineDelArmed = true; drawActivity(); $('sheet').focus(); return; }
    const key = sheetKey;
    mineDelArmed = false;
    state.mine = state.mine.filter(m => 'my|' + m.id !== key);
    state.fav = state.fav.filter(k => k !== key);
    state.log = state.log.filter(e => e.k !== key);
    syncMine(); save(); closeSheet(); toast('삭제했어요');
  }
}

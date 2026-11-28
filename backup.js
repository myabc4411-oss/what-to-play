'use strict';
/* 오늘 뭐 놀지 — 구글 드라이브 백업 (선택 기능)
 * - 사용자 구글 드라이브의 "앱 전용 숨김 폴더(appDataFolder)"에 파일 1개를 저장해요.
 * - 클라이언트 ID는 이 앱 전용 Google Cloud 프로젝트(what-to-play)의 것이에요(공개돼도 되는 값).
 * - 로그아웃은 이 기기의 연결만 해제해요. 권한 취소(revoke)는 다른 기기까지 끊어서 하지 않아요.
 * - 접속 토큰은 이 탭을 닫으면 사라지는 sessionStorage 에만 잠깐 둬요.
 * - 다른 기기에서 바뀐 백업이 있으면 말없이 덮어쓰지 않고 사용자에게 물어봐요. */
const GOOGLE_CLIENT_ID = '813705665291-2g1p3ra10jjrfr8tii33f66484lq9fvr.apps.googleusercontent.com';
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const BACKUP_NAME = 'what-to-play-backup.json';
const SYNC_KEY = 'nori_sync';
const TOKEN_KEY = 'nori_gtoken2';
const DRIVE_API = 'https://www.googleapis.com/drive/v3/files';
const UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3/files';

const SYNC_BASE = {on:false, rev:'', sig:'', at:'', cid:GOOGLE_CLIENT_ID};
let relink = false;                           // 로그인 설정(클라이언트 ID)이 바뀌어 다시 연결해야 하는 경우
let sync = (() => {
  try {
    const saved = JSON.parse(localStorage.getItem(SYNC_KEY) || 'null');
    if (saved && saved.cid !== GOOGLE_CLIENT_ID) { relink = !!saved.on; localStorage.removeItem(SYNC_KEY); }
    else if (saved) return Object.assign({}, SYNC_BASE, saved);
  } catch(e) { /* 저장이 막힌 환경 */ }
  return Object.assign({}, SYNC_BASE);
})();
const drive = {lib:'idle', token:'', exp:0, busy:false, again:false, msg:'', conflict:null, delArmed:false, timer:0, gen:0};
if (relink) drive.msg = '구글 로그인 설정이 바뀌었어요. 한 번 더 로그인해서 백업해 주세요.';
try {
  const t = JSON.parse(sessionStorage.getItem(TOKEN_KEY) || 'null');
  if (t && t.t && t.exp > Date.now()) { drive.token = t.t; drive.exp = t.exp; }
} catch(e) { /* 저장이 막힌 환경 */ }

const tokenOk = () => !!drive.token && Date.now() < drive.exp - 60000;
function saveSync(){ try { localStorage.setItem(SYNC_KEY, JSON.stringify(sync)); } catch(e) {} }
function clearToken(){ drive.token = ''; drive.exp = 0; try { sessionStorage.removeItem(TOKEN_KEY); } catch(e) {} }
function driveForget(){                       // 이 기기에서 연결만 해제 (드라이브의 백업은 그대로)
  drive.gen++; clearTimeout(drive.timer); clearToken();
  sync = Object.assign({}, SYNC_BASE); saveSync();
  drive.conflict = null; drive.msg = ''; drive.again = false; drive.delArmed = false;
}

/* ───────── 백업할 내용 ───────── */
const snapshot = () => JSON.parse(JSON.stringify({birth:state.birth, band:state.band, fav:state.fav, log:state.log, plan:state.plan, mine:state.mine}));
const isEmptyData = d => !d.birth && !d.fav.length && !d.log.length && !d.mine.length;
function signature(d){                        // 내용이 같은지 비교 (보고 있는 연령대는 제외)
  const plan = Object.keys(d.plan).sort().map(w => [w, d.plan[w].band, d.plan[w].max, Object.entries(d.plan[w].days).sort()]);
  const mine = d.mine.map(m => [m.id, m.title, m.cat, m.min, m.memo]).sort();
  const text = JSON.stringify([d.birth, [...d.fav].sort(), d.log.map(e => e.d + e.k).sort(), plan, mine]);
  let h = 5381; for (let i = 0; i < text.length; i++) h = (h*33 ^ text.charCodeAt(i)) >>> 0;
  return text.length + ':' + h;
}
function mergeData(mine, theirs){             // 합치기: 찜·기록은 모두 모으고, 겹치면 이 기기 것 우선
  const logs = new Map();
  [...theirs.log, ...mine.log].forEach(e => logs.set(e.d + '|' + e.k, {k:e.k, d:e.d}));
  return cleanData({                          // 한도를 넘어 빠진 내 놀이의 기록까지 함께 정리
    mine: [...new Map([...theirs.mine, ...mine.mine].map(m => [m.id, m])).values()],
    birth: mine.birth || theirs.birth,
    band: mine.band,
    fav: [...new Set([...mine.fav, ...theirs.fav])],
    log: [...logs.values()].sort((a,b) => a.d.localeCompare(b.d)).slice(-500),
    plan: Object.assign({}, theirs.plan, mine.plan)
  });
}
function applyData(d){
  Object.assign(state, d); syncMine();
  const m = state.birth ? monthsFrom(state.birth) : null;
  if (m !== null && m <= 155) state.band = bandForMonths(m).id;
  home.picks = null; save(); render(); scrollRuler();
}
function markSynced(rev, data){
  sync.on = true; sync.rev = rev; sync.sig = signature(data); sync.at = new Date().toISOString(); saveSync();
}

/* ───────── 구글 로그인 ───────── */
const gisReady = () => !!(window.google && google.accounts && google.accounts.oauth2);
function driveEnsureLib(){                    // 백업 화면을 볼 때만 구글 스크립트를 불러와요
  if (gisReady()) { drive.lib = 'ready'; return; }
  if (drive.lib === 'loading') return;
  drive.lib = 'loading';
  const s = document.createElement('script');
  s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
  s.onload = () => { drive.lib = gisReady() ? 'ready' : 'error'; paintBackup(); };
  s.onerror = () => { drive.lib = 'error'; s.remove(); paintBackup(); };
  document.head.appendChild(s);
}
function requestToken(){                      // 반드시 버튼을 누른 직후에 호출 (팝업 차단 방지)
  return new Promise((resolve, reject) => {
    if (!gisReady()) return reject(new Error('lib'));
    const client = google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: DRIVE_SCOPE,
      include_granted_scopes: false,          // 백업 권한 하나만 담긴 토큰
      callback: r => {
        if (!r || r.error) return reject(new Error('denied'));
        if (google.accounts.oauth2.hasGrantedAllScopes && !google.accounts.oauth2.hasGrantedAllScopes(r, DRIVE_SCOPE)) return reject(new Error('scope'));
        drive.token = r.access_token; drive.exp = Date.now() + (Number(r.expires_in) || 3600)*1000;
        try { sessionStorage.setItem(TOKEN_KEY, JSON.stringify({t:drive.token, exp:drive.exp})); } catch(e) {}
        resolve();
      },
      error_callback: e => reject(new Error((e && e.type) || 'popup'))
    });
    client.requestAccessToken({prompt:''});
  });
}

/* ───────── 드라이브 API ───────── */
async function api(url, opt = {}){
  const res = await fetch(url, Object.assign({cache:'no-store'}, opt, {headers: Object.assign({Authorization:'Bearer ' + drive.token}, opt.headers)}));
  if (res.status === 401) { clearToken(); throw new Error('auth'); }
  if (!res.ok) throw new Error('http ' + res.status);
  return res;
}
async function listFiles(){
  const q = encodeURIComponent(`name='${BACKUP_NAME}' and trashed=false`);
  const res = await api(`${DRIVE_API}?spaces=appDataFolder&q=${q}&orderBy=modifiedTime%20desc&fields=files(id,modifiedTime)`);
  return (await res.json()).files || [];
}
async function download(id){                  // 읽을 수 없는 파일이면 null
  const text = await (await api(`${DRIVE_API}/${id}?alt=media`)).text();
  try {
    const j = JSON.parse(text);
    return j && j.app === 'what-to-play' && j.data ? cleanData(j.data) : null;
  } catch(e) { return null; }
}
async function upload(id, data){
  const gen = drive.gen;
  const body = JSON.stringify({app:'what-to-play', version:1, updatedAt:new Date().toISOString(), data});
  let res;
  if (id) {
    res = await api(`${UPLOAD_API}/${id}?uploadType=media&fields=id,modifiedTime`, {method:'PATCH', headers:{'Content-Type':'application/json'}, body});
  } else {
    const b = 'nori' + Date.now();
    const meta = JSON.stringify({name:BACKUP_NAME, parents:['appDataFolder']});
    res = await api(`${UPLOAD_API}?uploadType=multipart&fields=id,modifiedTime`, {method:'POST', headers:{'Content-Type':'multipart/related; boundary=' + b},
      body: `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${body}\r\n--${b}--`});
  }
  const saved = await res.json(); stale(gen);
  markSynced(saved.modifiedTime, data);
}

/* ───────── 동기화 ───────── */
const stale = gen => { if (gen !== drive.gen) throw new Error('cancel'); };   // 도중에 로그아웃·삭제한 경우
function ask(file, data){
  drive.conflict = {rev: file.modifiedTime, data};
  if (tab !== 'record') toast('백업과 이 기기 내용이 달라요', '확인', () => goTab('record'), 8000);
}
/* mode: 'backup'(올리기) · 'restore'(불러오기) */
async function syncNow(mode){
  const gen = drive.gen, file = (await listFiles())[0]; stale(gen);
  if (!file) {
    if (mode === 'restore') { drive.msg = '아직 저장된 백업이 없어요.'; sync.on = true; saveSync(); return; }
    await upload('', snapshot()); drive.msg = '백업했어요.'; return;
  }
  if (mode === 'backup' && file.modifiedTime === sync.rev) {      // 마지막으로 맞춘 뒤 다른 곳에서 안 바뀜
    const mine = snapshot();
    if (signature(mine) !== sync.sig) await upload(file.id, mine);
    drive.msg = '백업했어요.'; return;
  }
  const theirs = await download(file.id); stale(gen);
  const mine = snapshot();
  sync.on = true; saveSync();
  if (!theirs) { drive.conflict = {rev:file.modifiedTime, data:null}; drive.msg = '저장된 백업 파일을 읽을 수 없어요.'; return; }
  if (signature(theirs) === signature(mine)) { markSynced(file.modifiedTime, mine); drive.msg = '백업과 같은 상태예요.'; return; }
  const untouched = sync.sig && signature(mine) === sync.sig;     // 이 기기는 그대로이고 백업만 새로워짐
  if (isEmptyData(mine) || untouched) {
    markSynced(file.modifiedTime, theirs); applyData(theirs); drive.msg = '백업을 불러왔어요.'; toast('구글 백업을 불러왔어요'); return;
  }
  ask(file, theirs);
}
async function resolveConflict(choice){
  const c = drive.conflict, gen = drive.gen;
  if (!c) return;
  const file = (await listFiles())[0]; stale(gen);
  if (file && file.modifiedTime !== c.rev) {                      // 고르는 사이에 백업이 또 바뀜
    drive.conflict = null; await syncNow('restore'); return;
  }
  if (choice === 'remote' && c.data) {
    markSynced(c.rev, c.data); drive.conflict = null; applyData(c.data); drive.msg = '백업 내용으로 바꿨어요.';
  } else if (choice === 'merge' && c.data) {
    const merged = mergeData(snapshot(), c.data);
    await upload(file ? file.id : '', merged); drive.conflict = null; applyData(merged); drive.msg = '두 내용을 합쳐서 저장했어요.';
  } else if (choice === 'local') {
    await upload(file ? file.id : '', snapshot()); drive.conflict = null; drive.msg = '이 기기 내용으로 백업했어요.';
  }
}
async function deleteBackup(){
  const files = await listFiles();
  for (const f of files) await api(`${DRIVE_API}/${f.id}`, {method:'DELETE'});
  driveForget();
  drive.msg = files.length ? '드라이브의 백업을 삭제하고 연결을 해제했어요.' : '삭제할 백업이 없어요. 연결을 해제했어요.';
}

function errorText(e){
  const m = (e && e.message) || '';
  if (m === 'popup_closed') return '로그인 창이 닫혔어요. 다시 눌러 주세요.';
  if (m === 'popup_failed_to_open' || m === 'popup') return '로그인 창을 열지 못했어요. 팝업 차단을 확인해 주세요.';
  if (m === 'scope') return '드라이브 앱 데이터 권한에 체크해야 백업할 수 있어요.';
  if (m === 'denied') return '로그인이 취소됐어요.';
  if (m === 'auth') return '로그인이 만료됐어요. 다시 눌러 주세요.';
  if (m === 'lib') return '구글에 연결할 준비가 안 됐어요. 잠시 후 다시 눌러 주세요.';
  if (!navigator.onLine) return '인터넷 연결을 확인해 주세요.';
  return '처리하지 못했어요. 잠시 후 다시 시도해 주세요.' + (m.startsWith('http ') ? ' (오류 ' + m.slice(5) + ')' : '');
}
async function run(job){
  if (drive.busy) { drive.again = true; return; }
  drive.busy = true; drive.msg = ''; paintBackup();
  try { await job(); }
  catch(e) { if (e.message !== 'cancel') drive.msg = errorText(e); }
  finally {
    drive.busy = false; paintBackup();
    if (drive.again) { drive.again = false; driveChanged(); }
  }
}

/* 자동 백업: 로그인이 살아 있을 때만, 팝업 없이 */
const canAuto = () => sync.on && !drive.conflict && tokenOk() && navigator.onLine;
function driveChanged(){
  if (!sync.on) return;
  clearTimeout(drive.timer);
  drive.timer = setTimeout(() => {
    paintBackup();
    if (canAuto() && signature(snapshot()) !== sync.sig) run(() => syncNow('backup'));
  }, 1500);
}
function driveCheck(){ if (canAuto()) run(() => syncNow('backup')); }

function driveAction(act){
  if (act === 'retry') { drive.lib = 'idle'; driveEnsureLib(); paintBackup(); return; }
  if (act === 'logout') { driveForget(); drive.msg = '이 기기에서 로그아웃했어요. 드라이브의 백업은 남아 있어요.'; paintBackup(); return; }
  if (act === 'cancel') { drive.conflict = null; drive.msg = ''; paintBackup(); return; }
  if (act === 'delete' && !drive.delArmed) { drive.delArmed = true; paintBackup(); return; }
  drive.delArmed = false;
  if (drive.busy) return;
  const job = act === 'connect' || act === 'backup' ? () => syncNow('backup')
    : act === 'restore' ? () => { drive.conflict = null; return syncNow('restore'); }
    : act === 'delete' ? deleteBackup
    : () => resolveConflict(act);
  if (tokenOk()) run(job);
  else requestToken().then(() => run(job), e => { drive.msg = errorText(e); paintBackup(); });
}

/* ───────── 화면 ───────── */
function whenText(iso){
  const d = new Date(iso);
  return isNaN(d) ? '' : `${d.getMonth()+1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
const summary = d => `찜 ${d.fav.length}개 · 기록 ${d.log.length}개 · 내 놀이 ${d.mine.length}개 · 계획 ${Object.keys(d.plan).length}주`;
function backupHtml(){
  const off = drive.busy || drive.lib !== 'ready' && !tokenOk() ? ' disabled' : '';
  const btn = (act, label, ghost) => `<button type="button" class="btn${ghost ? ' ghost' : ''} block" data-act="g-${act}"${off}>${label}</button>`;
  let body = '';
  if (drive.conflict) {
    const d = drive.conflict.data;
    body = d ? `<p class="warn">구글 백업과 이 기기의 내용이 달라요. 어떻게 할까요?<br>백업: ${summary(d)}<br>이 기기: ${summary(state)}</p>` +
        btn('merge','두 내용 합치기 (추천)') + btn('remote','백업 내용으로 이 기기 바꾸기', true) + btn('local','이 기기 내용으로 백업 덮어쓰기', true)
      : btn('local','이 기기 내용으로 백업 새로 만들기');
    body += '<button type="button" class="btn ghost block" data-act="g-cancel">나중에 정하기</button>';
  } else if (!sync.on) {
    body = '<p class="small">로그인하면 아이 생일, 찜, 놀이 기록, 내가 만든 놀이, 주간 계획을 내 구글 드라이브의 앱 전용 폴더에 저장해요. 휴대폰을 바꿔도 같은 계정으로 불러올 수 있어요.</p>' +
      btn('connect', 'Google로 로그인하고 백업');
  } else {
    const dirty = signature(snapshot()) !== sync.sig;
    body = `<p class="small">${tokenOk() ? '🟢 연결됨 · 바뀐 내용은 자동으로 백업해요.' : '🟡 로그인 시간이 지났어요. “지금 백업”을 누르면 다시 연결돼요.'}<br>` +
      `${sync.at ? '마지막 동기화: ' + whenText(sync.at) : '아직 백업한 적이 없어요.'}${dirty && sync.at ? ' · <b>백업 안 된 변경이 있어요</b>' : ''}</p>` +
      btn('backup','⬆ 지금 백업') + btn('restore','⬇ 백업 불러오기', true) +
      btn('delete', drive.delArmed ? '한 번 더 누르면 드라이브 백업이 삭제돼요' : '드라이브 백업 삭제', true) +
      '<button type="button" class="btn ghost block" data-act="g-logout">로그아웃</button>';
  }
  if (drive.lib === 'error' && !tokenOk()) body += '<p class="small">구글 로그인 화면을 불러오지 못했어요.</p><button type="button" class="btn ghost block" data-act="g-retry">다시 시도</button>';
  const status = drive.busy ? '처리 중이에요…' : drive.msg;
  return `<section class="panel backup" id="backup"><h2>☁️ 구글 드라이브 백업</h2>${body}<p class="small" id="driveMsg" role="status">${esc(status)}</p></section>`;
}
function paintBackup(){
  const el = document.getElementById('backup');
  if (el) el.outerHTML = backupHtml();
}

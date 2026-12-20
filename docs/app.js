import * as C from './core.js';
import * as G from './growth.js';
import * as F from './fetusart.js';
import * as K from './content.js';
import * as PH from './photos.js';
import { createLocalStore, createCloudStore } from './store.js';
import { firebaseConfig } from './firebase-config.js';

const APP_VERSION = '1.8.1';
const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v) => (v === '' || v == null ? '' : Number(v));

const APP_URL = location.origin + location.pathname;
const INV_KEY = 'songthai.inviteEmail';
// Link mời dạng ...?moi=email → nhớ lại email được mời để hướng dẫn đúng
(() => { const m = new URLSearchParams(location.search).get('moi'); if (m) { localStorage.setItem(INV_KEY, m.trim().toLowerCase()); history.replaceState(null, '', APP_URL); } })();
const pendingInvite = () => localStorage.getItem(INV_KEY) || '';
function inviteMessage(email) {
  return `Mời bạn cùng theo dõi thai kỳ song thai.\nMở link: ${APP_URL}?moi=${encodeURIComponent(email)}\n1) Bấm "Tạo tài khoản mới" bằng đúng email ${email}\n2) Mở hộp thư, bấm link xác minh (xem cả mục Spam/Quảng cáo)\n3) Quay lại app, bấm "Tôi đã xác minh" rồi "Tham gia".`;
}

const S = {
  store: null, user: null, fid: null, family: null, entries: [],
  phase: 'loading', // loading | auth | invited | setup | main | error
  invite: null, tab: 'today', modal: null, msg: '', busy: false, unsub: null,
  open: {}, // mục đang mở rộng trong lịch khám
  tool: null, q: '', cat: 'all', foodQ: '', foodG: -1, guideSec: null, article: null, hcg: null,
};

// ======================= Khởi động =======================
async function boot() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
  try {
    S.store = firebaseConfig && firebaseConfig.apiKey ? await createCloudStore(firebaseConfig) : createLocalStore();
  } catch (e) {
    S.phase = 'error'; S.msg = 'Không tải được Firebase: ' + e.message; render(); return;
  }
  S.store.onAuth(async (u) => {
    S.user = u;
    if (S.unsub) { S.unsub(); S.unsub = null; }
    if (!u) { S.phase = 'auth'; render(); return; }
    await locateFamily();
  });
}

const ACTIVE_KEY = 'songthai.activeFid';
async function locateFamily() {
  S.phase = 'loading'; render();
  try {
    if (S.store.mode === 'cloud' && S.user && !S.user.emailVerified) { try { S.user = await S.store.reloadUser(); } catch {} }
    const r = await S.store.findFamily();
    S.memberOf = r.memberOf;
    if (r.invite) { S.invite = r.invite; S.phase = 'invited'; return render(); }
    if (r.memberOf.length) {
      localStorage.removeItem(INV_KEY);
      const pref = localStorage.getItem(ACTIVE_KEY);
      const pick = r.memberOf.find((m) => m.fid === pref) || r.memberOf.find((m) => !m.owner) || r.memberOf[0];
      return openFamily(pick.fid);
    }
    S.phase = S.store.mode === 'cloud' && pendingInvite() && !S.skipInvite ? 'verify' : 'setup'; render();
  } catch (e) { S.phase = 'error'; S.msg = errText(e); render(); }
}

function switchFamily(fid) {
  if (S.unsub) { S.unsub(); S.unsub = null; }
  localStorage.setItem(ACTIVE_KEY, fid);
  S.family = null; S.entries = []; S.phase = 'loading'; render();
  openFamily(fid);
}

function openFamily(fid) {
  S.fid = fid;
  S.unsub = S.store.open(fid,
    (fam) => { S.family = fam; if (S.phase !== 'main') S.phase = fam ? 'main' : 'setup'; render(); },
    (ents) => { S.entries = ents; render(); },
    (e) => { S.phase = 'error'; S.msg = errText(e); render(); });
}

function errText(e) {
  const code = e && e.code ? String(e.code) : '';
  const map = {
    'auth/invalid-credential': 'Email hoặc mật khẩu không đúng.',
    'auth/wrong-password': 'Mật khẩu không đúng.',
    'auth/user-not-found': 'Chưa có tài khoản với email này.',
    'auth/email-already-in-use': 'Email này đã có tài khoản. Hãy đăng nhập.',
    'auth/weak-password': 'Mật khẩu cần ít nhất 6 ký tự.',
    'auth/invalid-email': 'Email không hợp lệ.',
    'auth/network-request-failed': 'Không có mạng. Thử lại khi có kết nối.',
    'auth/too-many-requests': 'Thử quá nhiều lần. Đợi một lúc rồi thử lại.',
    'permission-denied': 'Không có quyền truy cập dữ liệu này.',
  };
  return map[code] || (e && e.message) || String(e);
}

// ======================= Tiện ích dữ liệu =======================
const P = () => (S.family && S.family.profile) || {};
const today = () => C.todayISO();
const edd = () => P().edd || null;
const ga = (iso = today()) => (edd() ? C.gaDays(edd(), iso) : null);
const nameA = () => P().babyA || 'Bé A';
const nameB = () => P().babyB || 'Bé B';
const byType = (t) => S.entries.filter((e) => e.type === t).sort((a, b) => (a.date + (a.time || '') < b.date + (b.time || '') ? 1 : -1));
const schedule = () => C.buildSchedule(edd(), (S.family && S.family.appts) || {}, today());
const meds = () => Object.entries((S.family && S.family.meds) || {}).map(([id, m]) => ({ id, ...m })).filter((m) => m.active !== false);
const gaOf = (iso) => (edd() && iso ? C.gaShort(C.gaDays(edd(), iso)) : '');

async function act(fn, okMsg) {
  try { S.busy = true; await fn(); if (okMsg) toast(okMsg); }
  catch (e) { toast(errText(e), true); }
  finally { S.busy = false; render(); }
}
let toastTimer;
function toast(t, bad) {
  const el = $('#toast'); if (!el) return;
  el.textContent = t; el.className = 'toast show' + (bad ? ' bad' : '');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => (el.className = 'toast'), 3000);
}

// ======================= Render =======================
let lastKey = '', lastModal = null;
function render() {
  const root = $('#app');
  let html = '';
  if (S.phase === 'loading') html = `<div class="center"><div class="spinner"></div><p>Đang tải...</p></div>`;
  else if (S.phase === 'error') html = viewError();
  else if (S.phase === 'auth') html = viewAuth();
  else if (S.phase === 'invited') html = viewInvited();
  else if (S.phase === 'verify') html = viewVerify();
  else if (S.phase === 'setup') html = viewSetup();
  else html = viewMain();
  const scroll = window.scrollY;
  // Giữ nội dung đang gõ khi dữ liệu đồng bộ làm vẽ lại màn hình
  const key = S.phase + '|' + S.tab + '|' + (S.tool || '');
  const keep = [];
  const sameModal = S.modal && S.modal === lastModal;
  root.querySelectorAll('[data-form] input, [data-form] textarea, [data-form] select').forEach((el) => {
    if (!el.name || el.type === 'checkbox' || el.type === 'radio' || el.type === 'file' || el.readOnly) return;
    const f = el.closest('[data-form]').dataset.form;
    if (f === 'modal' ? !sameModal : lastKey !== key) return;
    const focus = el === document.activeElement;
    let sel = null; try { sel = focus ? [el.selectionStart, el.selectionEnd] : null; } catch {}
    keep.push([f, el.name, el.value, focus, sel]);
  });
  root.innerHTML = html + (S.modal ? viewModal() : '');
  for (const [f, n, v, focus, sel] of keep) {
    const el = root.querySelector(`[data-form="${f}"] [name="${n}"]`);
    if (el) { el.value = v; if (focus) { el.focus(); try { if (sel && sel[0] != null) el.setSelectionRange(sel[0], sel[1]); } catch {} } }
  }
  lastKey = key; lastModal = S.modal;
  if (S.phase === 'main' && !S.modal) window.scrollTo(0, scroll);
  document.body.classList.toggle('noscroll', !!S.modal);
  PH.hydrate(root).catch(() => {});
}

function viewError() {
  return `<div class="page narrow"><h1>Có lỗi</h1><p class="warn">${esc(S.msg)}</p>
  <button class="btn" data-act="reload">Tải lại</button>
  ${S.store && S.store.mode === 'cloud' && S.user ? `<button class="btn ghost" data-act="signout">Đăng xuất</button>` : ''}</div>`;
}

// ---------- Đăng nhập ----------
function viewAuth() {
  return `<div class="page narrow">
  <div class="hero"><div class="logo">👶👶</div><h1>Theo dõi song thai</h1><p class="muted">Dữ liệu dùng chung cho cả gia đình, mở trên máy nào cũng thấy.</p></div>
  ${pendingInvite() ? `<div class="card info small">Bạn được mời cùng theo dõi. Bấm <b>Tạo tài khoản mới</b> bằng email <b>${esc(pendingInvite())}</b> (đã có tài khoản thì bấm Đăng nhập).</div>` : ''}
  <form class="card" data-form="signin">
    <label>Email<input name="email" type="email" autocomplete="username" value="${esc(pendingInvite())}" required></label>
    <label>Mật khẩu<span class="pwbox"><input name="pw" type="password" autocomplete="current-password" minlength="6" required><button type="button" class="eye" data-act="togglePw" aria-label="Hiện mật khẩu">👁</button></span></label>
    <button class="btn" type="submit">Đăng nhập</button>
    <div class="row gap"><button class="btn ghost sm" type="button" data-act="signup">Tạo tài khoản mới</button>
    <button class="btn ghost sm" type="button" data-act="forgot">Quên mật khẩu</button></div>
  </form>
  <p class="muted small">Chồng hoặc người nhà: tạo tài khoản bằng đúng email đã được mời, xác minh email, rồi đăng nhập.</p>
  </div>`;
}

function viewVerify() {
  const u = S.user; const inv = pendingInvite();
  const verified = u.emailVerified;
  return `<div class="page narrow"><h1>Tham gia sổ theo dõi</h1>
  ${inv && inv !== u.email ? `<div class="card alert small">Lời mời gửi cho <b>${esc(inv)}</b>, nhưng bạn đang đăng nhập bằng <b>${esc(u.email)}</b>. Hãy đăng xuất và tạo tài khoản bằng đúng email được mời.</div>` : ''}
  <div class="card">
    ${verified ? `<p>Email <b>${esc(u.email)}</b> đã xác minh, nhưng chưa tìm thấy lời mời. Nhờ người mời kiểm tra lại đúng email này trong mục <b>Thêm → Gia đình cùng xem</b>.</p>`
      : `<p><b>Bước 1.</b> Mở hộp thư <b>${esc(u.email)}</b>, tìm thư xác minh của Firebase (người gửi dạng noreply@...firebaseapp.com). Nếu không thấy, xem mục <b>Spam</b> hoặc <b>Quảng cáo</b>.</p>
      <p><b>Bước 2.</b> Bấm link trong thư để xác minh email.</p>
      <p><b>Bước 3.</b> Quay lại đây, bấm nút bên dưới.</p>`}
    <button class="btn full" data-act="recheck">${verified ? 'Kiểm tra lại lời mời' : 'Tôi đã xác minh, kiểm tra lời mời'}</button>
    ${verified ? '' : `<button class="btn ghost full" data-act="verify">Gửi lại email xác minh</button>`}
  </div>
  <p class="small muted center-text"><button class="link" data-act="notInvited">Tôi không được mời, tạo sổ mới</button> · <button class="link" data-act="signout">Đăng xuất</button></p></div>`;
}

function viewInvited() {
  const u = S.user;
  const own = (S.memberOf || []).find((m) => m.owner);
  return `<div class="page narrow"><h1>Bạn được mời</h1>
  <div class="card"><p>Tài khoản <b>${esc(u.email)}</b> được mời vào sổ theo dõi thai kỳ${S.invite.ownerEmail ? ` của <b>${esc(S.invite.ownerEmail)}</b>` : ''}.</p>
  ${own ? `<p class="small">Bạn đang có <b>một sổ riêng</b> đã tạo trước đó. Hai sổ tách biệt, dữ liệu không bị trộn lẫn. Chọn cách xử lý sổ riêng:</p>
    <button class="btn full" data-act="joinDelete">Tham gia và xoá sổ riêng của tôi</button>
    <button class="btn ghost full" data-act="join">Tham gia, giữ sổ riêng (chuyển qua lại được ở tab Thêm)</button>`
    : `<button class="btn full" data-act="join">Tham gia</button>`}
  </div>
  ${own ? `<p class="small muted center-text"><button class="link" data-act="declineInvite">Để sau, mở sổ riêng của tôi</button></p>` : ''}
  <button class="btn ghost" data-act="signout">Đăng xuất</button></div>`;
}

// ---------- Thiết lập lần đầu ----------
function viewSetup() {
  const notVerified = S.store.mode === 'cloud' && S.user && !S.user.emailVerified;
  return `<div class="page narrow"><h1>Thiết lập thai kỳ</h1>
  ${notVerified ? `<div class="card info small"><b>Bạn là người được mời?</b> Đừng điền phần dưới. Mở hộp thư, bấm link xác minh email (xem cả Spam), rồi bấm <button class="link" data-act="recheck">Tôi đã xác minh, kiểm tra lời mời</button>. <button class="link" data-act="verify">Gửi lại email xác minh</button>.<br>Nếu bạn là mẹ, cứ điền tiếp bên dưới.</div>` : ''}
  <form class="card" data-form="setup">
    <p class="muted small">Song thai 2 bánh nhau, 2 túi ối (DCDA). Có thể sửa mọi thông tin sau.</p>
    <label>Tên gọi mẹ<input name="motherName" placeholder="Ví dụ: Mẹ Giang"></label>
    <div class="grid2"><label>Tên gọi Bé A<input name="babyA" placeholder="Bé A"></label><label>Tên gọi Bé B<input name="babyB" placeholder="Bé B"></label></div>
    <label>Tính tuổi thai theo
      <select name="method" data-change="method">
        <option value="scan">Siêu âm (khuyên dùng)</option>
        <option value="lmp">Ngày đầu kỳ kinh cuối</option>
        <option value="edd">Ngày dự sinh bác sĩ đã ghi</option>
      </select></label>
    <div data-show="scan"><div class="grid3">
      <label>Ngày siêu âm<input name="scanDate" type="date"></label>
      <label>Tuần<input name="scanW" type="number" min="4" max="42" inputmode="numeric"></label>
      <label>Ngày<input name="scanD" type="number" min="0" max="6" inputmode="numeric" value="0"></label></div>
      <p class="muted small">Tuổi thai bác sĩ ghi trên phiếu siêu âm, ví dụ 12 tuần 3 ngày.</p></div>
    <div data-show="lmp" hidden><label>Ngày đầu kỳ kinh cuối<input name="lmp" type="date"></label></div>
    <div data-show="edd" hidden><label>Ngày dự sinh (40 tuần)<input name="edd" type="date"></label></div>
    <button class="btn" type="submit">Bắt đầu theo dõi</button>
  </form>
  ${S.store.mode === 'cloud' ? `<button class="btn ghost" data-act="signout">Đăng xuất</button>` : localBanner()}
  </div>`;
}
function localBanner() {
  return `<p class="muted small center-text">Đang chạy chế độ <b>chỉ trên máy này</b> (chưa nối Firebase).</p>`;
}

// ---------- Khung chính ----------
const TABS = [
  ['today', '🏠', 'Hôm nay'], ['sched', '📅', 'Lịch khám'], ['twins', '👶', 'Hai bé'], ['mom', '🤰', 'Mẹ'], ['tools', '🧰', 'Tiện ích'], ['more', '☰', 'Thêm'],
];
function viewMain() {
  const v = { today: tabToday, sched: tabSched, twins: tabTwins, mom: tabMom, tools: tabTools, more: tabMore }[S.tab]();
  return `<main class="page">${v}</main>
  <nav class="tabbar">${TABS.map(([id, ic, t]) => `<button class="${S.tab === id ? 'on' : ''}" data-act="tab" data-id="${id}"><span>${ic}</span>${t}</button>`).join('')}</nav>`;
}

// ---------- Tab: Hôm nay ----------
function tabToday() {
  if (!edd()) return `<h1>Hôm nay</h1><div class="card">Chưa có ngày dự sinh. <button class="link" data-act="profile">Nhập ngay</button></div>`;
  const g = ga(), t = today();
  const pb = C.plannedBirthDate(edd());
  const toPlanned = C.diffDays(pb, t);
  const pct = Math.max(0, Math.min(100, (g / C.PLANNED_BIRTH_DAYS) * 100));
  const sched = schedule();
  const next = C.nextAppointment(sched, t);
  const ms = meds();
  const log = S.entries.find((e) => e.id === 'med_' + t) || { taken: {} };
  const lastBp = byType('bp')[0];
  const bpWarn = lastBp && C.diffDays(t, lastBp.date) <= 3 ? C.bpFlag(lastBp.sys, lastBp.dia) : null;
  const symToday = byType('sym').find((e) => e.date === t && (e.warnings || []).length);
  const name = P().motherName ? `${esc(P().motherName)} ơi, ` : '';

  return `<div class="row between"><h1 class="greet">${name}hôm nay ${esc(C.fmtVNLong(t))}</h1>${S.store.mode === 'cloud' ? `<button class="iconbtn" data-act="account" aria-label="Tài khoản">👤</button>` : ''}</div>
  ${bpWarn || symToday ? `<div class="card alert" data-act="tab" data-id="more">⚠️ ${bpWarn ? esc(bpWarn.text) : 'Hôm nay có ghi dấu hiệu cần liên hệ bác sĩ.'} <u>Xem số khẩn cấp</u></div>` : ''}
  <div class="card big">
    ${g >= 0 ? `<div class="gaart">${F.twinsArt(g, {}, {}, { size: 64 })}</div>` : ''}
    <div class="ga">${g >= 0 ? `${C.gaParts(g).weeks}<small> tuần </small>${C.gaParts(g).days}<small> ngày</small>` : 'Chưa bắt đầu'}</div>
    <div class="muted">Tam cá nguyệt ${C.trimester(Math.max(g, 0))} · ${esc(nameA())} & ${esc(nameB())}</div>
    <div class="bar"><i style="width:${pct}%"></i></div>
    <div class="row between small"><span>Sinh chủ động 37 tuần: <b>${C.fmtVN(pb)}</b></span><span>${left(toPlanned)}</span></div>
    <div class="row between small"><span>Ngày dự sinh 40 tuần: <b>${C.fmtVN(edd())}</b></span><span>${left(C.diffDays(edd(), t))}</span></div>
    <div class="muted small">Kế hoạch sinh: <b>${esc(C.BIRTH_PLANS[P().birthPlan || 'undecided'])}</b>. Thời điểm và cách sinh do bác sĩ quyết định.</div>
  </div>

  ${todayExtras(g)}
  <h2>Lịch sắp tới</h2>
  ${next ? apptCard(next, true) : `<div class="card muted">Không còn lịch khám nào.</div>`}
  ${questionsHint()}

  <h2>Việc hôm nay</h2>
  <div class="card">
    ${ms.length ? ms.map((m) => `<label class="check"><input type="checkbox" data-change="medtick" data-id="${m.id}" ${log.taken && log.taken[m.id] ? 'checked' : ''}><span>${esc(m.name)}${m.dose ? ` <small class="muted">${esc(m.dose)}</small>` : ''}</span></label>`).join('')
      : `<p class="muted small">Chưa có thuốc/vitamin nào. <button class="link" data-act="medEdit">Thêm thuốc theo đơn bác sĩ</button></p>`}
  </div>
  <div class="quick">
    <button data-act="weightAdd">⚖️<span>Cân nặng</span></button>
    <button data-act="bpAdd">❤️<span>Huyết áp</span></button>
    <button data-act="symAdd">📝<span>Triệu chứng</span></button>
    <button data-act="scanAdd">🩻<span>Siêu âm</span></button>
  </div>
  ${g >= 16 * 7 && g < 24 * 7 ? `<p class="muted small">Đa số mẹ bắt đầu cảm nhận cử động thai trong khoảng tuần 16–24. Nếu đến tuần 24 vẫn chưa thấy, hãy báo bác sĩ (NHS).</p>` : ''}
  ${disclaimer()}`;
}

const left = (n) => (n > 0 ? `còn ${n} ngày` : n === 0 ? 'hôm nay' : 'đã qua');
function disclaimer() {
  return `<p class="disclaimer">App giúp ghi chép và nhắc lịch, không thay thế bác sĩ. Lịch mặc định theo NICE NG137 (Anh) và hướng dẫn của Bộ Y tế; hãy sửa theo lịch bác sĩ của bạn.</p>`;
}

function windowText(it) {
  if (it.date) return `${C.fmtVNLong(it.date)}${it.time ? ' lúc ' + esc(it.time) : ''}`;
  if (it.fromDay == null || !it.winFrom) return 'Chưa đặt ngày';
  if (it.toDay == null) return `Từ tuần ${C.gaParts(it.fromDay).weeks} · từ ${C.fmtVN(it.winFrom)}`;
  const wf = C.gaParts(it.fromDay), wt = C.gaParts(it.toDay);
  const wk = wf.weeks === wt.weeks ? `Tuần ${wf.weeks}` : `Tuần ${C.gaShort(it.fromDay)} – ${C.gaShort(it.toDay)}`;
  return `${wk} · dự kiến ${C.fmtVN(it.winFrom)}${it.winTo !== it.winFrom ? ' – ' + C.fmtVN(it.winTo) : ''}`;
}
const STATUS = { done: ['Đã xong', 'ok'], missed: ['Quá hẹn', 'bad'], past: ['Đã qua', 'muted'], now: ['Đến lúc', 'hot'], upcoming: ['Sắp tới', 'muted'], skipped: ['Bỏ qua', 'muted'], open: ['Có thể làm', 'muted'] };

function apptCard(it, compact) {
  const [st, cls] = STATUS[it.status];
  const open = compact || S.open[it.id];
  return `<div class="card appt ${it.status}">
    <div class="row between" data-act="toggle" data-id="${it.id}">
      <div><span class="badge t-${it.type}">${C.TYPE_LABEL[it.type] || 'Khác'}</span>${it.optional ? ' <span class="badge opt">Tùy chọn</span>' : ''} <b>${esc(it.title)}</b>
      <div class="small muted">${windowText(it)}${it.place ? ' · ' + esc(it.place) : ''}</div></div>
      <span class="chip ${cls}">${st}</span></div>
    ${open ? `
      ${it.detail ? `<p class="small">${esc(it.detail)}</p>` : ''}
      ${it.note ? `<p class="small note">📝 ${esc(it.note)}</p>` : ''}
      ${!it.done && !it.skipped && C.skipHint(it.id, S.family.appts) ? `<p class="small info-box">💡 ${esc(C.skipHint(it.id, S.family.appts))} <a href="${C.SOURCES.acog226.url}" target="_blank" rel="noopener">Nguồn</a></p>` : ''}
      ${(it.src || []).length ? `<p class="small muted">Nguồn: ${it.src.map((k) => `<a href="${C.SOURCES[k].url}" target="_blank" rel="noopener">${esc(C.SOURCES[k].name)}</a>`).join(', ')}</p>` : ''}
      ${it.type === 'med' ? '' : `<div class="row gap wrap">
        <button class="btn sm" data-act="apptEdit" data-id="${it.id}">${it.date ? 'Sửa lịch hẹn' : 'Đặt ngày giờ'}</button>
        ${it.date ? `<button class="btn sm ghost" data-act="ics" data-id="${it.id}">Thêm vào Lịch iPhone</button>` : ''}
        ${it.skipped ? '' : `<button class="btn sm ghost" data-act="apptDone" data-id="${it.id}">${it.done ? 'Bỏ đánh dấu' : it.type === 'test' ? '✓ Đã làm' : '✓ Đã khám'}</button>`}
        ${it.optional && !it.done ? `<button class="btn sm ghost" data-act="apptSkip" data-id="${it.id}">${it.skipped ? 'Không bỏ qua nữa' : 'Bỏ qua'}</button>` : ''}
      </div>`}` : ''}
  </div>`;
}

// ---------- Tab: Lịch khám ----------
function tabSched() {
  if (!edd()) return `<h1>Lịch khám</h1><div class="card">Chưa có ngày dự sinh.</div>`;
  const list = schedule();
  const groups = [[1, 'Tam cá nguyệt 1 (đến hết tuần 13)'], [2, 'Tam cá nguyệt 2 (tuần 14–27)'], [3, 'Tam cá nguyệt 3 (từ tuần 28)']];
  const tri = (it) => C.trimester(edd() ? C.gaDays(edd(), it.sortDate === '9999-12-31' ? today() : it.sortDate) : 0);
  const hasDated = list.some((x) => x.date && !x.done && x.date >= today());
  return `<h1>Lịch khám</h1>
  <div class="row gap wrap"><button class="btn sm" data-act="apptNew">+ Thêm lịch hẹn</button>
  ${hasDated ? `<button class="btn sm ghost" data-act="icsAll">Thêm tất cả lịch đã hẹn vào Lịch iPhone</button>` : ''}</div>
  <p class="muted small">Mỗi lần khám: đo huyết áp và thử đạm trong nước tiểu (NICE NG137 1.6.1). Bấm vào một mục để xem chi tiết.</p>
  ${groups.map(([n, label]) => {
    const items = list.filter((it) => tri(it) === n);
    return items.length ? `<h2>${label}</h2>${items.map((it) => apptCard(it, false)).join('')}` : '';
  }).join('')}
  ${hiddenBuiltins()}
  ${disclaimer()}`;
}
function hiddenBuiltins() {
  const a = (S.family && S.family.appts) || {};
  const hid = C.DCDA_SCHEDULE.filter((t) => a[t.id] && a[t.id].hidden);
  return hid.length ? `<p class="small muted">Đã ẩn: ${hid.map((t) => `<button class="link" data-act="apptUnhide" data-id="${t.id}">${esc(t.title)}</button>`).join(', ')}</p>` : '';
}

// ---------- Tab: Hai bé ----------
const LEVEL_CHIP = { ok: ['Bình thường', 'ok'], low: ['Nhỏ hơn chuẩn', 'bad'], high: ['Lớn hơn chuẩn', 'hot'], na: ['Ngoài bảng', 'muted'] };
const fmtN = (v) => (v == null ? '–' : Math.abs(v) >= 100 ? Math.round(v).toLocaleString('vi-VN') : String(v).replace('.', ','));

// Cờ nhắc theo chuẩn song thai (bổ sung cho C.scanFlags)
function growthFlags(scan) {
  const out = [];
  if (!edd()) return out;
  const g = C.gaDays(edd(), scan.date);
  for (const k of ['a', 'b']) {
    const r = G.assess('efw', scan[k]?.efw, g);
    if (r && r.level === 'low') out.push(`${k === 'a' ? nameA() : nameB()} có cân nặng ước tính dưới bách phân vị 10 theo chuẩn song thai. Nên hỏi bác sĩ.`);
  }
  return out;
}
function allFlags(scan) { const f = C.scanFlags(scan); return { discordance: f.discordance, flags: [...f.flags, ...growthFlags(scan)] }; }

function compareTable(scan) {
  const g = edd() ? C.gaDays(edd(), scan.date) : null;
  const rows = Object.keys(G.METRICS).filter((m) => num(scan.a?.[m]) || num(scan.b?.[m]));
  if (!rows.length || g == null) return '';
  const cell = (m, k) => {
    const v = scan[k]?.[m]; if (!num(v)) return '<td class="muted">–</td>';
    const r = G.assess(m, v, g); const [lab, cls] = LEVEL_CHIP[r.level];
    return `<td><b>${fmtN(num(v))}</b>${r.pct ? `<div class="tiny muted">${r.pct}% chuẩn</div>` : ''}<span class="chip ${cls}" title="${esc(r.text)}">${lab}</span></td>`;
  };
  return `<table class="cmp"><thead><tr><th>Chỉ số</th><th>Chuẩn tuần ${C.gaShort(g)}<div class="tiny">BPV 10 · 50 · 90</div></th><th class="ca">${esc(nameA())}</th><th class="cb">${esc(nameB())}</th></tr></thead><tbody>
  ${rows.map((m) => { const r = G.refAt(m, g); const M = G.METRICS[m];
    return `<tr><td>${M.short}<div class="tiny muted">${M.unit}</div></td><td class="ref">${r ? `${fmtN(r.p10)} · <b>${fmtN(r.p50)}</b> · ${fmtN(r.p90)}` : '<span class="muted">không có</span>'}</td>${cell(m, 'a')}${cell(m, 'b')}</tr>`; }).join('')}
  </tbody></table>
  <p class="tiny muted">"% chuẩn" = số đo thực tế so với giá trị giữa (BPV 50) của song thai cùng tuần. Bình thường là nằm giữa BPV 10 và 90.</p>`;
}

function journey(scans) {
  const items = [...scans].reverse().filter((s) => edd());
  const g = ga();
  const nowRef = g != null && g >= 15 * 7 && g <= 38 * 7 ? G.refAt('efw', g) : null;
  const cards = items.map((s) => { const gd = C.gaDays(edd(), s.date); return `<div class="jcard tap" data-act="scanEdit" data-id="${s.id}">${F.twinsArt(gd, s.a, s.b, { size: 56 })}
    <div class="small"><b>Tuần ${C.gaShort(gd)}</b></div><div class="tiny"><span class="ca">${esc(s.a?.efw || '–')}</span> · <span class="cb">${esc(s.b?.efw || '–')}</span> g</div></div>`; });
  if (g != null && g > 0) cards.push(`<div class="jcard now">${F.twinsArt(g, {}, {}, { size: 56 })}<div class="small"><b>Hôm nay ${C.gaShort(g)}</b></div><div class="tiny muted">${nowRef ? `chuẩn ~${fmtN(nowRef.p50)} g/bé` : 'minh hoạ'}</div></div>`);
  return cards.length ? `<h2>Hành trình lớn lên</h2><div class="journey">${cards.join('')}</div><p class="tiny muted">Hình minh hoạ tự vẽ, không đúng tỉ lệ thật. Mỗi bé một túi ối (viền hồng: bé A, viền xanh: bé B). Hình bé thay đổi theo tuổi thai và chiếm túi ối nhiều dần; tư thế theo ngôi thai đã nhập.</p>` : '';
}

function tabTwins() {
  const scans = byType('scan');
  const last = scans[0];
  const sum = last ? allFlags(last) : null;
  const ptsA = [], ptsB = [];
  if (edd()) for (const s of scans) {
    const x = C.gaDays(edd(), s.date) / 7;
    if (num(s.a?.efw)) ptsA.push({ x, y: num(s.a.efw) });
    if (num(s.b?.efw)) ptsB.push({ x, y: num(s.b.efw) });
  }
  const xs = [...ptsA, ...ptsB].map((p) => p.x);
  const refBand = xs.length ? refBandFor(Math.min(...xs), Math.max(...xs)) : null;
  return `<h1>Hai bé</h1>
  <button class="btn" data-act="scanAdd">+ Thêm kết quả siêu âm</button>
  ${journey(scans)}
  ${last ? `<h2>Lần siêu âm gần nhất</h2><div class="card">
    <div class="small muted">${C.fmtVN(last.date)}${edd() ? ` · tuần ${gaOf(last.date)}` : ''}</div>
    <div class="twins">
      ${['a', 'b'].map((k) => `<div class="baby ${k}"><div class="bn">${esc(k === 'a' ? nameA() : nameB())}</div>
        <div class="efw">${last[k]?.efw ? fmtN(num(last[k].efw)) + '<small> g</small>' : '–'}</div>
        <div class="small muted">${[last[k]?.centile !== '' && last[k]?.centile != null ? `BPV ${esc(last[k].centile)}` : '', last[k]?.pres ? esc(last[k].pres) : '', last[k]?.fhr ? `tim ${esc(last[k].fhr)}` : ''].filter(Boolean).join(' · ')}</div></div>`).join('')}
    </div>
    ${sum.discordance != null ? `<div class="center-text">Chênh lệch cân nặng hai bé: <b>${sum.discordance}%</b> ${sum.discordance < 20 ? '<span class="chip ok">dưới 20%</span>' : ''}</div>` : ''}
    ${sum.flags.map((f) => `<div class="alert small">⚠️ ${esc(f)}</div>`).join('')}
    <h3>So với chuẩn song thai</h3>
    ${compareTable(last) || `<p class="small muted">Nhập thêm cân nặng ước tính và các chỉ số BPD, HC, AC, FL (có trên phiếu siêu âm) để so với chuẩn. Chuẩn có từ tuần 15 đến 38.</p>`}
  </div>` : `<div class="card muted">Chưa có kết quả siêu âm. Sau mỗi lần siêu âm, nhập cân nặng ước tính (EFW) và các chỉ số trên phiếu của từng bé để so với chuẩn song thai.</div>`}
  ${ptsA.length + ptsB.length >= 1 ? `<h2>Cân nặng ước tính so với chuẩn</h2><div class="card">${lineChart([
    { name: nameA(), cls: 'sa', pts: ptsA }, { name: nameB(), cls: 'sb', pts: ptsB }], { unit: 'g', refBand })}
    <p class="tiny muted">Vùng xanh: khoảng bình thường (BPV 10–90) của song thai 2 bánh nhau. Nét đứt: giá trị giữa (BPV 50).</p></div>` : ''}
  ${scans.length ? `<h2>Các lần siêu âm</h2>${scans.map((s) => {
    const f = allFlags(s);
    return `<div class="card row between tap" data-act="scanEdit" data-id="${s.id}">
      <div><b>${C.fmtVN(s.date)}</b> <span class="muted small">${edd() ? 'tuần ' + gaOf(s.date) : ''}</span>
      <div class="small">${esc(nameA())}: ${esc(s.a?.efw || '–')} g · ${esc(nameB())}: ${esc(s.b?.efw || '–')} g${f.discordance != null ? ` · lệch ${f.discordance}%` : ''}</div></div>
      ${f.flags.length ? '<span class="chip bad">Hỏi BS</span>' : '<span class="muted">›</span>'}</div>`;
  }).join('')}` : ''}
  <div class="card small muted">
    <p><b>Chuẩn so sánh:</b> <a href="${G.GROWTH_SOURCE.url}" target="_blank" rel="noopener">${esc(G.GROWTH_SOURCE.name)}</a>. Đây là chuẩn đo trên song thai 2 bánh nhau ở Hoa Kỳ; song thai thường nhỏ hơn thai đơn từ khoảng tuần 32. Máy siêu âm ở Việt Nam có thể dùng chuẩn khác (thường là chuẩn thai đơn), nên bách phân vị trên phiếu có thể khác số trong app.</p>
    <p>Chênh lệch = (bé lớn − bé nhỏ) ÷ bé lớn × 100. App nhắc hỏi bác sĩ khi chênh từ 20% trở lên hoặc có bé dưới bách phân vị 10 (NICE NG137, 1.4.20–1.4.22). Kết quả chỉ để tham khảo, bác sĩ là người đánh giá.</p>
  </div>`;
}

function refBandFor(x0, x1) {
  const lo = Math.max(G.MIN_WEEK, Math.floor(x0) - 1), hi = Math.min(G.MAX_WEEK, Math.ceil(x1) + 1);
  if (lo >= hi) return null;
  const pts = [];
  for (let w = lo; w <= hi; w += 0.5) { const r = G.refAt('efw', w * 7); if (r) pts.push({ x: w, p10: r.p10, p50: r.p50, p90: r.p90 }); }
  return pts;
}

// ---------- Tab: Mẹ ----------
function tabMom() {
  const ws = byType('weight');
  const pre = num(P().prePregWeight), h = num(P().heightCm);
  const ref = C.weightGainRef(pre, h);
  const lastW = ws[0];
  const pts = edd() ? ws.map((w) => ({ x: C.gaDays(edd(), w.date) / 7, y: num(w.kg) })).filter((p) => p.y) : [];
  const bps = byType('bp').slice(0, 6);
  const syms = byType('sym').slice(0, 5);
  const labs = byType('lab').slice(0, 8);
  const ms = meds();
  const last7 = Array.from({ length: 7 }, (_, i) => C.addDays(today(), -i));
  const takenCount = (mid) => last7.filter((d) => (S.entries.find((e) => e.id === 'med_' + d)?.taken || {})[mid]).length;
  const symLabel = (id) => (C.SYMPTOMS.find((x) => x.id === id) || C.WARNINGS.find((x) => x.id === id) || { label: id }).label;

  return `<h1>Mẹ</h1>
  <h2>Cân nặng <button class="btn sm right" data-act="weightAdd">+ Ghi</button></h2>
  <div class="card">
    ${lastW ? `<div class="stat">${esc(lastW.kg)}<small> kg</small></div><div class="small muted">${C.fmtVN(lastW.date)}${pre ? ` · đã tăng <b>${(num(lastW.kg) - pre).toFixed(1)} kg</b> so với trước mang thai (${pre} kg)` : ''}</div>` : '<p class="muted">Chưa ghi cân nặng.</p>'}
    ${ref ? `<p class="small">${esc(ref.text)}</p>` : `<p class="small muted">Nhập chiều cao và cân nặng trước mang thai trong <button class="link" data-act="profile">Hồ sơ</button> để xem mốc tham khảo.</p>`}
    ${pts.length >= 2 ? lineChart([{ name: 'Cân nặng', cls: 'sm', pts }], { unit: 'kg' }) : ''}
    ${ws.length ? `<details><summary class="small">Tất cả (${ws.length})</summary>${ws.map((w) => `<div class="row between small li"><span>${C.fmtVN(w.date)}</span><span>${esc(w.kg)} kg <button class="link" data-act="del" data-id="${w.id}">xoá</button></span></div>`).join('')}</details>` : ''}
  </div>

  <h2>Huyết áp <button class="btn sm right" data-act="bpAdd">+ Ghi</button></h2>
  <div class="card">${bps.length ? bps.map((b) => {
    const f = C.bpFlag(b.sys, b.dia);
    return `<div class="row between li"><span class="small">${C.fmtVN(b.date)} ${esc(b.time || '')}</span><span><b>${esc(b.sys)}/${esc(b.dia)}</b> ${f ? `<span class="chip ${f.level === 'severe' ? 'bad' : 'hot'}">${f.level === 'severe' ? 'Rất cao' : 'Cao'}</span>` : ''} <button class="link small" data-act="del" data-id="${b.id}">xoá</button></span></div>`;
  }).join('') : '<p class="muted">Chưa ghi huyết áp.</p>'}
  <p class="small muted">Ngưỡng NICE NG133: từ 140/90 là tăng huyết áp, trên 160/110 là rất cao.</p></div>

  <h2>Triệu chứng & tâm trạng <button class="btn sm right" data-act="symAdd">+ Ghi</button></h2>
  <div class="card">${syms.length ? syms.map((s) => `<div class="li tap" data-act="symEdit" data-id="${s.id}"><div class="row between"><b class="small">${C.fmtVN(s.date)}</b><span>${['', '😢', '😟', '😐', '🙂', '😄'][s.mood || 0] || ''}${s.sleep ? ` · ngủ ${esc(s.sleep)}h` : ''}</span></div>
    <div class="small">${(s.warnings || []).map((w) => `<span class="chip bad">${esc(symLabel(w))}</span>`).join(' ')} ${(s.items || []).map((i) => esc(symLabel(i))).join(', ')}</div>
    ${s.note ? `<div class="small muted">${esc(s.note)}</div>` : ''}</div>`).join('') : '<p class="muted">Chưa ghi.</p>'}</div>

  <h2>Thuốc & vitamin <button class="btn sm right" data-act="medEdit">+ Thêm</button></h2>
  <div class="card">${ms.length ? ms.map((m) => `<div class="row between li tap" data-act="medEdit" data-id="${m.id}"><span>${esc(m.name)} <small class="muted">${esc(m.dose || '')}</small></span><span class="small muted">${takenCount(m.id)}/7 ngày</span></div>`).join('')
    : '<p class="muted small">Chỉ thêm thuốc bác sĩ kê. Tick hằng ngày ở tab Hôm nay.</p>'}</div>

  <h2>Xét nghiệm & chỉ số khác <button class="btn sm right" data-act="labAdd">+ Ghi</button></h2>
  <div class="card">${labs.length ? labs.map((l) => `<div class="li tap" data-act="labAdd" data-id="${l.id}"><div class="row between"><b class="small">${esc(l.name)}</b><span class="small muted">${C.fmtVN(l.date)}</span></div><div class="small">${esc(l.value)}${l.note ? ` · <span class="muted">${esc(l.note)}</span>` : ''}</div></div>`).join('')
    : '<p class="muted small">Ví dụ: công thức máu, đường huyết, nước tiểu... theo phiếu kết quả.</p>'}</div>
  ${disclaimer()}`;
}

// ---------- Tab: Thêm ----------
function tabMore() {
  const p = P();
  const fam = S.family || {};
  const cl = fam.checklist || {};
  const tel = (n, label) => (n ? `<a class="btn call" href="tel:${esc(String(n).replace(/[^\d+]/g, ''))}">📞 ${label}<small>${esc(n)}</small></a>` : '');
  return `<h1>Thêm</h1>
  <h2>🚨 Khẩn cấp</h2>
  <div class="card">
    ${tel(p.doctorPhone, 'Gọi bác sĩ' + (p.doctorName ? ' ' + esc(p.doctorName) : '')) + tel(p.hospitalPhone, 'Gọi bệnh viện' + (p.hospital ? ' ' + esc(p.hospital) : ''))
      || `<p class="small">Chưa có số điện thoại. <button class="link" data-act="profile">Nhập số bác sĩ, bệnh viện</button></p>`}
    <p class="small"><b>Liên hệ bác sĩ hoặc bệnh viện ngay</b> nếu có một trong các dấu hiệu sau:</p>
    <ul class="small">${C.WARNINGS.map((w) => `<li>${esc(w.label)}</li>`).join('')}</ul>
    <p class="small muted">Nguồn: <a href="${C.SOURCES.nhsPre.url}" target="_blank" rel="noopener">NHS tiền sản giật</a>, <a href="${C.SOURCES.nhsPrem.url}" target="_blank" rel="noopener">NHS sinh non</a>, <a href="${C.SOURCES.nhsMove.url}" target="_blank" rel="noopener">NHS cử động thai</a>.</p>
  </div>

  <h2>Kế hoạch sinh</h2>
  <div class="card">
    <div class="seg">${Object.entries(C.BIRTH_PLANS).map(([k, v]) => `<button class="${(p.birthPlan || 'undecided') === k ? 'on' : ''}" data-act="birthPlan" data-id="${k}">${v}</button>`).join('')}</div>
    <ul class="small">${C.BIRTH_FACTS.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
    <p class="small muted">Nguồn: <a href="${C.SOURCES.ng137.url}" target="_blank" rel="noopener">NICE NG137</a> mục 1.10. Checklist bên dưới giữ cả hai cách sinh.</p>
  </div>

  <h2>Chuẩn bị cho 2 bé</h2>
  ${C.CHECKLIST.map((g) => {
    const done = g.items.filter((i) => cl[C.checklistId(g.group, i)]).length;
    const mine = g.plan && g.plan === p.birthPlan;
    return `<details class="card"><summary><b>${esc(g.group)}${mine ? ' ⭐' : ''}</b> <span class="muted small">${done}/${g.items.length}</span></summary>
    ${g.items.map((i) => { const id = C.checklistId(g.group, i); return `<label class="check"><input type="checkbox" data-change="cl" data-id="${id}" ${cl[id] ? 'checked' : ''}><span>${esc(i)}</span></label>`; }).join('')}</details>`;
  }).join('')}

  <h2>Hồ sơ</h2>
  <div class="card tap row between" data-act="profile"><div><b>${esc(p.motherName || 'Mẹ')}</b> · ${esc(nameA())} & ${esc(nameB())}<div class="small muted">Dự sinh ${edd() ? C.fmtVN(edd()) : '–'} · Song thai 2 bánh nhau (DCDA)</div></div><span>›</span></div>

  ${S.store.mode === 'cloud' ? accountSection() + familySection() : `<div class="card small">Chế độ <b>chỉ trên máy này</b>. Dữ liệu chưa đồng bộ giữa các máy.</div>`}

  <h2>Sao lưu</h2>
  <div class="card"><div class="row gap wrap"><button class="btn sm" data-act="export">Tải file sao lưu</button>
  <label class="btn sm ghost filebtn">Khôi phục từ file<input type="file" accept="application/json,.json" data-change="import" hidden></label></div>
  <p class="small muted">Nên tải file sao lưu định kỳ và cất vào iCloud Drive.</p></div>

  <h2>Nguồn tham khảo</h2>
  <div class="card small"><ul>${[...Object.values(C.SOURCES), ...Object.values(K.REFS), G.GROWTH_SOURCE].map((s) => `<li><a href="${s.url}" target="_blank" rel="noopener">${esc(s.name)}</a></li>`).join('')}</ul></div>
  <p class="disclaimer">Phiên bản ${APP_VERSION}. ${S.store.mode === 'cloud' && S.user ? `Đăng nhập: ${esc(S.user.email)}` : ''}</p>`;
}

function familySection() {
  const fam = S.family || {};
  const isOwner = S.user && fam.ownerUid === S.user.uid;
  return `<h2>Gia đình cùng xem</h2>
  <div class="card">
    <div class="small">Thành viên:</div>
    ${(fam.memberEmails || []).map((e) => `<div class="li small">👤 ${esc(e)}${e === S.user.email ? ' (bạn)' : ''}</div>`).join('')}
    ${(fam.invites || []).length ? `<div class="small" style="margin-top:8px">Đang mời:</div>${fam.invites.map((e) => `<div class="li small row between"><span>✉️ ${esc(e)}</span><span><button class="link" data-act="shareInvite" data-id="${esc(e)}">gửi tin mời</button> · <button class="link" data-act="uninvite" data-id="${esc(e)}">huỷ</button></span></div>`).join('')}` : ''}
    <form class="row gap" data-form="invite" style="margin-top:8px"><input name="email" type="email" placeholder="Email người muốn mời" required><button class="btn sm" type="submit">Mời</button></form>
    <p class="small muted">App không tự gửi email mời. Sau khi bấm Mời, hãy gửi tin mời (Zalo, Messenger, tin nhắn) cho người đó. Họ mở link trong tin, tạo tài khoản bằng đúng email được mời, xác minh email, rồi bấm Tham gia.</p>
    ${S.user && !S.user.emailVerified ? `<p class="small warn">Email của bạn chưa xác minh. <button class="link" data-act="verify">Gửi lại email xác minh</button></p>` : ''}
  </div>`;
}
function accountSection() {
  const many = (S.memberOf || []).length > 1;
  return `<h2>Tài khoản</h2>
  <div class="card"><div class="small">Đang đăng nhập: <b>${esc(S.user.email)}</b></div>
  ${many ? `<div class="small" style="margin-top:8px">Bạn có ${S.memberOf.length} sổ theo dõi:</div>${S.memberOf.map((m) => `<div class="li small row between"><span>${m.owner ? 'Sổ riêng của bạn' : 'Sổ được mời' + (m.ownerEmail ? ' (' + esc(m.ownerEmail) + ')' : '')}</span>${m.fid === S.fid ? '<b>đang mở</b>' : `<button class="link" data-act="switchFam" data-id="${m.fid}">mở sổ này</button>`}</div>`).join('')}` : ''}
  <button class="btn ghost bad full" data-act="signout">Đăng xuất</button></div>`;
}

// ======================= Tiện ích =======================
const srcLinks = (keys) => (keys || []).map((k) => C.SOURCES[k] || K.REFS[k]).filter(Boolean)
  .map((s) => `<a href="${s.url}" target="_blank" rel="noopener">${esc(s.name)}</a>`).join(', ');
const srcLine = (keys) => `<p class="tiny muted">Nguồn: ${srcLinks(keys)}</p>`;
const moodOf = (id) => K.MOODS.find((m) => m.id === id);

// Danh sách tiện ích: [id, biểu tượng, tên, mô tả, nhóm, từ khoá tìm kiếm]
const TOOL_CATS = [['all', 'Tất cả'], ['track', 'Theo dõi'], ['calc', 'Tra cứu & tính'], ['food', 'Dinh dưỡng'], ['prep', 'Chuẩn bị sinh'], ['memory', 'Kỷ niệm'], ['read', 'Cẩm nang']];
const TOOLS = [
  ['size', '🍊', 'Bé lớn bằng gì', 'Cân nặng chuẩn song thai tuần này, so với đồ vật quen thuộc', 'track', 'kich thuoc qua tuan'],
  ['growth', '📈', 'Cân nặng hai bé so với chuẩn', 'Biểu đồ bách phân vị song thai 2 bánh nhau', 'track', 'bach phan vi efw bieu do', { tab: 'twins' }],
  ['visits', '🗂️', 'Sổ khám', 'Câu hỏi cho bác sĩ, khoảnh khắc, các lần đã khám', 'track', 'cau hoi bac si kham'],
  ['sched', '📅', 'Lịch khám thai', 'Mốc khám nào sắp tới, mốc nào không nên bỏ lỡ', 'track', 'lich hen', { tab: 'sched' }],
  ['scan', '🔍', 'Đọc phiếu siêu âm', 'BPD, HC, AC, FL, EFW… nghĩa là gì', 'calc', 'phieu sieu am viet tat bpd hc ac fl efw ga edd fhr afi'],
  ['preterm', '⏱️', 'Nguy cơ sinh non', 'Các yếu tố nguy cơ, dấu hiệu cần gọi ngay', 'calc', 'sinh non co tu cung'],
  ['hcg', '🧪', 'Beta hCG', 'Bảng tham khảo theo tuần, tính thời gian tăng gấp đôi', 'calc', 'hcg beta thu thai'],
  ['blood', '🩸', 'Xét nghiệm máu thường gặp', 'Mỗi xét nghiệm để làm gì, làm khi nào', 'calc', 'xet nghiem mau duong huyet ogtt viem gan nipt double triple'],
  ['foods', '🥗', 'Tra cứu thực phẩm', 'Món nào ăn được, món nào nên tránh', 'food', 'an duoc khong thuc pham an toan ca phe'],
  ['diet', '🍚', 'Ăn uống mỗi ngày', 'Nguyên tắc ăn uống, gợi ý 5 bữa, tự kiểm tra hằng ngày', 'food', 'thuc don dinh duong bua an'],
  ['checklist', '🎒', 'Chuẩn bị cho 2 bé', 'Túi đi sinh, đồ ở nhà, giấy tờ', 'prep', 'tui di sinh do so sinh', { tab: 'more' }],
  ['birthplan', '🏥', 'Kế hoạch sinh', 'Sinh thường hay sinh mổ với song thai', 'prep', 'sinh thuong sinh mo', { tab: 'more' }],
  ['diary', '📔', 'Nhật ký cho con', 'Tâm trạng mỗi ngày, viết cho con, thêm ảnh', 'memory', 'nhat ky tam trang anh'],
  ['guide', '📚', 'Cẩm nang', 'Bài ngắn theo từng quý và riêng cho song thai', 'read', 'bai viet cam nang'],
];

function tabTools() {
  if (S.tool) return toolView(S.tool);
  const q = K.norm(S.q);
  const list = TOOLS.filter((t) => (S.cat === 'all' || t[4] === S.cat) && (!q || K.norm(t[2] + ' ' + t[3] + ' ' + t[5]).includes(q)));
  return `<h1>Tiện ích cho mẹ</h1>
  <form data-form="toolsearch" onsubmit="return false"><input name="q" type="search" placeholder="Tìm công cụ, tiện ích…" value="${esc(S.q)}" data-input="q" autocomplete="off"></form>
  <div class="chips">${TOOL_CATS.map(([id, t]) => `<button class="fchip ${S.cat === id ? 'on' : ''}" data-act="toolCat" data-id="${id}">${t}</button>`).join('')}</div>
  ${list.length ? list.map((t, i) => `<div class="card tool tap" data-act="tool" data-id="${t[0]}"><span class="tico">${t[1]}</span><div><b>${esc(t[2])}</b><div class="small muted">${esc(t[3])}</div></div><span class="muted">›</span></div>`).join('')
    : `<div class="card muted">Không tìm thấy tiện ích phù hợp.</div>`}
  ${disclaimer()}`;
}

function toolHead(title) {
  return `<button class="link back" data-act="toolBack">‹ ${S.article ? 'Cẩm nang' : 'Tiện ích'}</button><h1>${esc(title)}</h1>`;
}
function toolView(id) {
  const t = TOOLS.find((x) => x[0] === id);
  const fn = { size: toolSize, visits: toolVisits, scan: toolScan, preterm: toolPreterm, hcg: toolHcg, blood: toolBlood, foods: toolFoods, diet: toolDiet, diary: toolDiary, guide: toolGuide }[id];
  return fn ? fn(t) : '';
}

// ---------- Hôm nay: các thẻ bổ sung ----------
function todayExtras(g) {
  const out = [];
  const w = g / 7;
  // Nhật ký: chọn tâm trạng nhanh
  const td = byType('diary').find((e) => e.date === today() && e.kind !== 'moment');
  out.push(`<div class="card"><div class="row between"><b>Nhật ký cho con</b><button class="link small" data-act="tool" data-id="diary">Xem nhật ký</button></div>
    <div class="small muted">Tâm trạng hôm nay${td && moodOf(td.mood) ? `: <b style="color:${moodOf(td.mood).color}">${esc(moodOf(td.mood).label)}</b>` : ''}</div>
    <div class="chips">${K.MOODS.map((m) => `<button class="mood ${td && td.mood === m.id ? 'on' : ''}" data-act="moodQuick" data-id="${m.id}"><i style="background:${m.color}"></i>${m.label}</button>`).join('')}</div>
    <button class="btn ghost sm full" data-act="diaryAdd">${td ? 'Viết tiếp cho con, thêm ảnh' : 'Viết cho con, thêm ảnh'}</button></div>`);
  // Con ở đây + bé lớn bằng gì
  if (w >= G.MIN_WEEK && w <= G.MAX_WEEK + 1) {
    const ref = G.refAt('efw', Math.min(g, G.MAX_WEEK * 7));
    const sz = ref && K.sizeFor(ref.p50);
    out.push(`<div class="card tap" data-act="tool" data-id="growth"><div class="row between"><b>Các con đang ở đâu?</b><span class="muted">›</span></div>${centileChart(g)}</div>`);
    if (sz) out.push(`<div class="card row gap tap" data-act="tool" data-id="size"><span class="tico big">${sz.icon}</span><div><div class="small muted">Tuần ${C.gaParts(g).weeks}, chuẩn song thai</div><b>Mỗi bé khoảng ${fmtN(ref.p50)} g, cỡ ${esc(sz.name)}</b></div></div>`);
  } else if (g >= 0 && w < G.MIN_WEEK) {
    out.push(`<div class="card small muted tap" data-act="tool" data-id="size">Chuẩn cân nặng song thai bắt đầu từ tuần ${G.MIN_WEEK}. Sau mốc đó, app so sánh từng bé với chuẩn và chấm vị trí của các con trên biểu đồ.</div>`);
  }
  return out.join('');
}
function questionsHint() {
  const open = byType('question').filter((x) => !x.asked).length;
  return `<div class="card row between tap small" data-act="tool" data-id="visits"><span>📝 ${open ? `<b>${open}</b> câu hỏi cho bác sĩ ở buổi khám tới` : 'Ghi sẵn câu hỏi cho bác sĩ ở buổi khám tới'}</span><span class="muted">›</span></div>`;
}

// Biểu đồ "Con ở đây": dải BPV 10–90 cân nặng song thai, chấm từng bé ở lần siêu âm gần nhất
function centileChart(g) {
  const W = 340, H = 170, L = 40, R = 12, T = 14, B = 24;
  const x0 = G.MIN_WEEK, x1 = G.MAX_WEEK, y0 = 0, y1 = 3800;
  const sx = (x) => L + ((x - x0) / (x1 - x0)) * (W - L - R);
  const sy = (y) => T + (1 - (y - y0) / (y1 - y0)) * (H - T - B);
  const band = G.TABLE.map((r) => ({ x: r.week, p10: r.efw.p10, p50: r.efw.p50, p90: r.efw.p90 }));
  const poly = [...band.map((p) => `${sx(p.x)},${sy(p.p90)}`), ...[...band].reverse().map((p) => `${sx(p.x)},${sy(p.p10)}`)].join(' ');
  const last = byType('scan').find((s) => num(s.a?.efw) || num(s.b?.efw));
  let dots = '', note = 'Chưa có số đo. Nhập kết quả siêu âm để thấy vị trí của các con.';
  if (last && edd()) {
    const lx = C.gaDays(edd(), last.date) / 7;
    if (lx >= x0 && lx <= x1) {
      const dot = (k, cls, name) => { const v = num(last[k]?.efw); if (!v) return ''; const cy = sy(Math.min(v, y1));
        return `<circle class="${cls}" cx="${sx(lx)}" cy="${cy}" r="5"/><text x="${sx(lx) + (k === 'a' ? -8 : 8)}" y="${k === 'a' ? cy - 7 : cy + 15}" text-anchor="${k === 'a' ? 'end' : 'start'}" class="lbl ${cls}">${esc(name)}</text>`; };
      dots = dot('a', 'sa', nameA()) + dot('b', 'sb', nameB());
      const r = (k) => { const a = G.assess('efw', last[k]?.efw, C.gaDays(edd(), last.date)); return a ? `${k === 'a' ? nameA() : nameB()}: ${a.text[0].toLowerCase() + a.text.slice(1)}` : ''; };
      note = `Siêu âm ${C.fmtVN(last.date)} (tuần ${gaOf(last.date)}). ${[r('a'), r('b')].filter(Boolean).join('; ')}.`;
    } else note = 'Lần siêu âm gần nhất nằm ngoài khoảng có chuẩn (tuần 15–38).';
  }
  const tx = Math.min(x1, Math.max(x0, g / 7));
  return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Vị trí cân nặng của hai bé so với chuẩn song thai">
    ${[0, 1000, 2000, 3000].map((v) => `<line x1="${L}" x2="${W - R}" y1="${sy(v)}" y2="${sy(v)}" class="grid"/><text x="${L - 5}" y="${sy(v) + 4}" text-anchor="end">${v ? v / 1000 + 'kg' : '0'}</text>`).join('')}
    <polygon class="refband" points="${poly}"/><polyline class="refmid" points="${band.map((p) => `${sx(p.x)},${sy(p.p50)}`).join(' ')}"/>
    <text x="${W - R}" y="${sy(band[band.length - 1].p90) - 3}" text-anchor="end" class="tiny-t">BPV 90</text>
    <text x="${W - R}" y="${sy(band[band.length - 1].p10) + 11}" text-anchor="end" class="tiny-t">BPV 10</text>
    <line x1="${sx(tx)}" x2="${sx(tx)}" y1="${T}" y2="${H - B}" class="today"/><text x="${sx(tx)}" y="${T - 3}" text-anchor="middle" class="tiny-t">hôm nay</text>
    ${[15, 20, 25, 30, 35, 38].map((v) => `<text x="${sx(v)}" y="${H - 6}" text-anchor="middle">t${v}</text>`).join('')}
    ${dots}
  </svg><p class="tiny muted">${esc(note)} Vùng xanh: khoảng bình thường của song thai 2 bánh nhau (Grantz 2016).</p>`;
}

// ---------- Bé lớn bằng gì ----------
function toolSize(t) {
  const g = ga();
  const rows = G.TABLE.map((r) => { const s = K.sizeFor(r.efw.p50); const cur = g != null && C.gaParts(g).weeks === r.week;
    return `<tr class="${cur ? 'cur' : ''}"><td>${r.week}</td><td>${fmtN(r.efw.p10)} – ${fmtN(r.efw.p90)}</td><td><b>${fmtN(r.efw.p50)}</b></td><td>${s.icon} ${esc(s.name)}</td></tr>`; }).join('');
  const ref = g != null ? G.refAt('efw', g) : null; const sz = ref && K.sizeFor(ref.p50);
  return `${toolHead(t[2])}
  ${sz ? `<div class="card big center-text"><div class="huge">${sz.icon}</div><div class="small muted">Hôm nay ${C.gaLabel(g)}</div><b>Mỗi bé khoảng ${fmtN(ref.p50)} g, cỡ ${esc(sz.name)}</b>
    <div class="small muted">Khoảng bình thường: ${fmtN(ref.p10)} – ${fmtN(ref.p90)} g</div></div>`
    : `<div class="card small muted">Bảng chuẩn song thai có từ tuần ${G.MIN_WEEK} đến ${G.MAX_WEEK}.</div>`}
  <div class="card"><table class="cmp"><thead><tr><th>Tuần</th><th>BPV 10–90 (g)</th><th>Giữa (g)</th><th>Cỡ khoảng</th></tr></thead><tbody>${rows}</tbody></table></div>
  <p class="tiny muted">Cân nặng theo chuẩn song thai 2 bánh nhau: <a href="${G.GROWTH_SOURCE.url}" target="_blank" rel="noopener">${esc(G.GROWTH_SOURCE.name)}</a>. Phần "cỡ khoảng" chỉ là so sánh minh hoạ theo cân nặng, cân nặng đồ vật là ước lượng.</p>`;
}

// ---------- Sổ khám ----------
function toolVisits(t) {
  const qs = byType('question');
  const moments = byType('diary').filter((e) => e.kind === 'moment');
  const done = schedule().filter((x) => x.done && x.type !== 'med');
  return `${toolHead(t[2])}
  <div class="stats"><div><b>${done.length}</b><span>lượt đã khám</span></div><div><b>${moments.length}</b><span>khoảnh khắc</span></div><div><b>${qs.filter((q) => !q.asked).length}</b><span>câu hỏi chưa hỏi</span></div></div>
  <h2>Câu hỏi cho bác sĩ <button class="btn sm right" data-act="questionAdd">+ Thêm</button></h2>
  <div class="card">${qs.length ? qs.map((q) => `<div class="li"><label class="check"><input type="checkbox" data-change="asked" data-id="${q.id}" ${q.asked ? 'checked' : ''}><span class="${q.asked ? 'muted strike' : ''}">${esc(q.text)}</span></label>
    ${q.answer ? `<div class="small note">Bác sĩ trả lời: ${esc(q.answer)}</div>` : ''}<button class="link small" data-act="questionEdit" data-id="${q.id}">sửa, ghi câu trả lời</button></div>`).join('')
    : '<p class="small muted">Nghĩ ra câu hỏi lúc nào thì ghi lúc đó, đến buổi khám mở ra hỏi. Ví dụ: "Hai bé chênh nhau bao nhiêu là cần lo?"</p>'}</div>
  <h2>Khoảnh khắc đáng nhớ <button class="btn sm right" data-act="momentAdd">+ Ghi</button></h2>
  ${moments.length ? moments.map(diaryCard).join('') : '<div class="card small muted">Lần đầu nghe tim thai, lần đầu thấy hai bé trên màn hình, lần đầu con máy…</div>'}
  <h2>Các lần đã khám</h2>
  <div class="card">${done.length ? done.map((x) => `<div class="li small"><b>${esc(x.title)}</b> <span class="muted">${x.date ? C.fmtVN(x.date) : ''}</span>${x.note ? `<div class="muted">${esc(x.note)}</div>` : ''}</div>`).join('')
    : '<p class="small muted">Chưa đánh dấu lần khám nào. Ở tab Lịch khám, bấm "Đã khám" sau mỗi lần đi khám.</p>'}</div>
  <p class="tiny muted">Ảnh chỉ lưu trên máy này, không tải lên mạng và không có trong file sao lưu.</p>`;
}

// ---------- Nhật ký ----------
function diaryCard(e) {
  const m = moodOf(e.mood);
  return `<div class="card tap" data-act="diaryEdit" data-id="${e.id}"><div class="row between"><b class="small">${C.fmtVN(e.date)}${edd() ? ` · tuần ${gaOf(e.date)}` : ''}</b>
    ${m ? `<span class="chip" style="color:${m.color}">● ${esc(m.label)}</span>` : e.kind === 'moment' ? '<span class="chip hot">Khoảnh khắc</span>' : ''}</div>
    ${e.title ? `<div><b>${esc(e.title)}</b></div>` : ''}${e.text ? `<div class="small pre">${esc(e.text)}</div>` : ''}
    ${(e.photos || []).length ? `<div class="thumbs">${e.photos.map((p) => `<span class="ph"><img data-photo="${esc(p)}" alt=""></span>`).join('')}</div>` : ''}</div>`;
}
function toolDiary(t) {
  const ds = byType('diary');
  return `${toolHead(t[2])}
  <div class="card"><div class="small muted">Hôm nay mẹ thấy thế nào?</div>
  <div class="chips">${K.MOODS.map((m) => `<button class="mood" data-act="moodQuick" data-id="${m.id}"><i style="background:${m.color}"></i>${m.label}</button>`).join('')}</div>
  <div class="row gap"><button class="btn sm" data-act="diaryAdd">Viết cho con, thêm ảnh</button><button class="btn sm ghost" data-act="momentAdd">Ghi khoảnh khắc</button></div></div>
  ${ds.length ? ds.map(diaryCard).join('') : '<div class="card small muted">Chưa có trang nhật ký nào.</div>'}
  <p class="tiny muted">Chữ được lưu như dữ liệu khác của app (cả gia đình cùng xem nếu dùng chung). Ảnh chỉ lưu trên máy này, không tải lên mạng và không có trong file sao lưu. Ghi triệu chứng sức khỏe ở tab Mẹ.</p>`;
}

// ---------- Đọc phiếu siêu âm ----------
function toolScan(t) {
  const g = ga();
  const ref = (m) => { const r = m && g != null ? G.refAt(m, g) : null; return r ? `<div class="tiny muted">Chuẩn song thai tuần ${C.gaShort(g)}: ${fmtN(r.p10)} – ${fmtN(r.p90)} ${G.METRICS[m].unit}</div>` : ''; };
  return `${toolHead(t[2])}
  <div class="card"><b>Chép số trên phiếu vào app</b><p class="small muted">App so từng bé với chuẩn song thai và tính chênh lệch hai bé.</p><button class="btn full" data-act="scanAdd">Nhập số trên phiếu</button></div>
  <h2>Phiếu mẫu</h2>
  <div class="card sheetbox"><div class="tiny muted center-text">PHIẾU SIÊU ÂM THAI (minh hoạ)</div>${K.SAMPLE_SHEET.map(([k, v]) => `<div class="row between li ${k === 'EFW' ? 'hl' : ''}"><span>${k}</span><span>${v}</span></div>`).join('')}
  <p class="tiny muted">Số trên phiếu mẫu chỉ để minh hoạ. Mỗi nơi in phiếu một kiểu, nhưng tên viết tắt thường giống nhau. Với song thai, phiếu thường ghi riêng cho từng bé (thai 1, thai 2 hoặc A, B).</p></div>
  <h2>Các chữ viết tắt</h2>
  ${K.SCAN_TERMS.map((x) => `<div class="card"><div class="row between"><b>${esc(x.k)}</b><span class="small muted">${esc(x.unit)}</span></div><div class="small"><b>${esc(x.name)}.</b> ${esc(x.what)}</div>${ref(x.metric)}</div>`).join('')}
  ${srcLine(['ng137', 'nhsPrem', 'byt1807'])}`;
}

// ---------- Nguy cơ sinh non ----------
function toolPreterm(t) {
  const ans = (S.family && S.family.preterm) || {};
  const sum = K.pretermSummary(ans);
  return `${toolHead(t[2])}
  <div class="card"><p class="small">Đánh dấu những điều đúng với mẹ:</p>
  ${K.PRETERM_FACTORS.map((f) => `<label class="check"><input type="checkbox" ${f.fixed ? 'checked disabled' : `data-change="preterm" data-id="${f.id}" ${ans[f.id] ? 'checked' : ''}`}><span>${esc(f.label)}</span></label>`).join('')}
  <div class="${sum.extra.length ? 'alert' : 'info-box'} small">${esc(sum.text)}</div></div>
  <div class="card"><ul class="small">${K.PRETERM_FACTS.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
  <p class="tiny muted">App không tính điểm nguy cơ; chỉ liệt kê các yếu tố NHS nêu để mẹ trao đổi với bác sĩ.</p>
  ${srcLine(['nhsPrem', 'nhsTwins', 'ng137'])}`;
}

// ---------- Beta hCG ----------
function toolHcg(t) {
  const r = S.hcg;
  return `${toolHead(t[2])}
  <div class="card"><ul class="small">${K.HCG_FACTS.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
  <h2>Tính mức tăng giữa 2 lần thử</h2>
  <form class="card" data-form="hcg">
    <div class="grid2">${inp('d1', 'Ngày thử lần 1', '', 'date', 'required')}${inp('v1', 'hCG lần 1 (mIU/mL)', '', 'number', 'min="0" step="any" inputmode="decimal" required')}</div>
    <div class="grid2">${inp('d2', 'Ngày thử lần 2', '', 'date', 'required')}${inp('v2', 'hCG lần 2 (mIU/mL)', '', 'number', 'min="0" step="any" inputmode="decimal" required')}</div>
    <button class="btn" type="submit">Tính</button>
    ${r === false ? '<p class="small warn">Kiểm tra lại: ngày lần 2 phải sau lần 1, và giá trị phải lớn hơn 0.</p>' : ''}
    ${r ? `<div class="info-box small">Sau ${r.hours} giờ (${Math.round(r.hours / 24 * 10) / 10} ngày), hCG ${r.pct >= 0 ? 'tăng' : 'giảm'} <b>${Math.abs(r.pct)}%</b> (gấp ${String(r.ratio).replace('.', ',')} lần).
      ${r.doublingHours ? `Thời gian tăng gấp đôi ước tính: <b>${r.doublingHours} giờ</b> (khoảng ${Math.round(r.doublingHours / 24 * 10) / 10} ngày).` : ''}
      <br>Đây chỉ là phép tính. Bác sĩ đánh giá kết quả cùng với siêu âm và triệu chứng.</div>` : ''}
  </form>
  <h2>Bảng tham khảo theo tuần</h2>
  <div class="card"><table class="cmp"><thead><tr><th>Tuần tính từ kỳ kinh cuối</th><th>hCG (mIU/mL)</th></tr></thead><tbody>${K.HCG_TABLE.map(([w, v]) => `<tr><td>${w}</td><td>${v}</td></tr>`).join('')}</tbody></table>
  <p class="tiny muted">Khoảng rất rộng và chỉ để tham khảo; với song thai hCG có thể cao hơn.</p></div>
  ${srcLine(['ccHcg'])}`;
}

// ---------- Xét nghiệm máu ----------
function toolBlood(t) {
  return `${toolHead(t[2])}
  <p class="small muted">Ghi kết quả của mẹ ở tab Mẹ → Xét nghiệm & chỉ số khác. Ngưỡng bình thường in trên phiếu của nơi xét nghiệm.</p>
  ${K.BLOOD_TESTS.map((x) => `<div class="card"><b>${esc(x.name)}</b><div class="small muted">${esc(x.when)}</div><div class="small">${esc(x.what)}</div>${srcLine(x.src)}</div>`).join('')}
  <button class="btn ghost full" data-act="labAdd">+ Ghi một kết quả xét nghiệm</button>`;
}

// ---------- Tra cứu thực phẩm ----------
function toolFoods(t) {
  const list = K.searchFoods(S.foodQ, S.foodG);
  return `${toolHead(t[2])}
  <form data-form="foodsearch" onsubmit="return false"><input name="foodQ" type="search" placeholder="Gõ tên món: cá hồi, phở tái, trứng…" value="${esc(S.foodQ)}" data-input="foodQ" autocomplete="off"></form>
  <div class="chips"><button class="fchip ${S.foodG < 0 ? 'on' : ''}" data-act="foodG" data-id="-1">Tất cả</button>${K.FOOD_GROUPS.map((g, i) => `<button class="fchip ${S.foodG === i ? 'on' : ''}" data-act="foodG" data-id="${i}">${g}</button>`).join('')}</div>
  ${list.length ? list.map((f) => { const [lab, cls] = K.FOOD_LEVEL[f.level]; return `<div class="card food ${f.level}"><div class="row between gap"><b class="small">${esc(f.name)}</b><span class="chip ${cls}">${lab}</span></div><div class="small muted">${esc(f.why)}</div></div>`; }).join('')
    : '<div class="card small muted">Không có trong danh sách. Hỏi bác sĩ hoặc chọn món nấu chín kỹ.</div>'}
  <div class="card small info-box">${esc(K.FOOD_AFTER)}</div>
  ${srcLine(['nhsFood'])}`;
}

// ---------- Ăn uống mỗi ngày ----------
function toolDiet(t) {
  const log = S.entries.find((e) => e.id === 'diet_' + today()) || { done: {} };
  const n = K.DIET_CHECK.filter((c) => (log.done || {})[c.id]).length;
  return `${toolHead(t[2])}
  <h2>Hôm nay <span class="small muted">${n}/${K.DIET_CHECK.length}</span></h2>
  <div class="card">${K.DIET_CHECK.map((c) => `<label class="check"><input type="checkbox" data-change="diet" data-id="${c.id}" ${(log.done || {})[c.id] ? 'checked' : ''}><span>${esc(c.label)}</span></label>`).join('')}</div>
  <h2>Nguyên tắc</h2>
  <div class="card"><ul class="small">${K.DIET_TIPS.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
  <h2>Gợi ý một ngày 5 bữa</h2>
  <div class="card">${K.SAMPLE_MENU.map((m) => `<div class="li small"><b>${esc(m.meal)}</b><div>${esc(m.items)}</div></div>`).join('')}
  <p class="tiny muted">Chỉ là ví dụ theo nguyên tắc ăn uống ở trên, không phải chỉ định. Mẹ bị tiểu đường thai kỳ, thiếu máu hay bệnh khác thì ăn theo hướng dẫn của bác sĩ.</p></div>
  <h2>Ăn vặt lành mạnh</h2>
  <div class="card"><ul class="small">${K.SNACKS.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
  <h2>Vệ sinh thực phẩm</h2>
  <div class="card"><ul class="small">${K.DIET_SAFETY.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
  <button class="btn ghost full" data-act="tool" data-id="foods">Tra cứu món ăn được, nên tránh</button>
  ${srcLine(['nhsDiet', 'nhsFood', 'nhsVit'])}`;
}

// ---------- Cẩm nang ----------
function toolGuide(t) {
  if (S.article) {
    const a = K.ARTICLES.find((x) => x.id === S.article);
    return `${toolHead(a.title)}<div class="card article">${a.body.map((p) => `<p>${esc(p)}</p>`).join('')}</div>${srcLine(a.src)}
    <p class="tiny muted">Bài tóm tắt từ nguồn trên, không thay thế tư vấn của bác sĩ.</p>`;
  }
  const g = ga();
  const cur = g == null ? null : g < 14 * 7 ? 'q1' : g < 28 * 7 ? 'q2' : 'q3';
  return `${toolHead(t[2])}
  ${K.GUIDE_SECTIONS.map((sec) => { const arts = K.ARTICLES.filter((a) => a.sec === sec.id); const open = S.guideSec === sec.id;
    return `<div class="card"><div class="row between tap" data-act="guideSec" data-id="${sec.id}"><div><b>${esc(sec.title)}</b>${sec.id === cur ? ' <span class="chip ok">Mẹ đang ở đây</span>' : ''}<div class="small muted">${esc(sec.desc)}</div></div><span class="muted small">${arts.length} bài ${open ? '▴' : '▾'}</span></div>
    ${open ? arts.map((a) => `<div class="li tap small" data-act="article" data-id="${a.id}">📄 ${esc(a.title)}</div>`).join('') : ''}</div>`; }).join('')}`;
}

// ---------- Biểu đồ SVG ----------
function lineChart(series, { unit = '', band = null, refBand = null } = {}) {
  const W = 340, H = 200, L = 46, R = 10, T = 12, B = 28;
  const all = series.flatMap((s) => s.pts);
  if (!all.length && !refBand) return '';
  const xsAll = [...all.map((p) => p.x), ...(refBand || []).map((p) => p.x)];
  const ysAll = [...all.map((p) => p.y), ...(refBand || []).flatMap((p) => [p.p10, p.p90])];
  let x0 = Math.min(...xsAll), x1 = Math.max(...xsAll);
  let y0 = Math.min(...ysAll), y1 = Math.max(...ysAll);
  if (band) { y0 = Math.min(y0, band[0]); y1 = Math.max(y1, band[1]); }
  if (x1 - x0 < 2) { x0 -= 1; x1 += 1; }
  const pad = (y1 - y0) * 0.08 || 1; y0 = Math.max(0, y0 - pad); y1 += pad;
  const sx = (x) => L + ((x - x0) / (x1 - x0)) * (W - L - R);
  const sy = (y) => T + (1 - (y - y0) / (y1 - y0)) * (H - T - B);
  const ticksY = [0, 0.5, 1].map((f) => y0 + f * (y1 - y0));
  const ticksX = [x0, (x0 + x1) / 2, x1];
  const fmt = (v) => (Math.abs(v) >= 100 ? Math.round(v) : Math.round(v * 10) / 10);
  const rb = refBand && refBand.length > 1 ? `<polygon class="refband" points="${[...refBand.map((p) => `${sx(p.x)},${sy(p.p90)}`), ...[...refBand].reverse().map((p) => `${sx(p.x)},${sy(p.p10)}`)].join(' ')}"/>
    <polyline class="refmid" points="${refBand.map((p) => `${sx(p.x)},${sy(p.p50)}`).join(' ')}"/>` : '';
  return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img">
    ${band ? `<rect x="${L}" y="${sy(band[1])}" width="${W - L - R}" height="${sy(band[0]) - sy(band[1])}" class="band"/>` : ''}
    ${ticksY.map((v) => `<line x1="${L}" x2="${W - R}" y1="${sy(v)}" y2="${sy(v)}" class="grid"/><text x="${L - 6}" y="${sy(v) + 4}" text-anchor="end">${fmt(v)}</text>`).join('')}
    ${rb}
    ${ticksX.map((v) => `<text x="${sx(v)}" y="${H - 8}" text-anchor="middle">t${Math.round(v)}</text>`).join('')}
    ${series.map((s) => {
      const pts = [...s.pts].sort((a, b) => a.x - b.x);
      return `<polyline class="${s.cls}" points="${pts.map((p) => `${sx(p.x)},${sy(p.y)}`).join(' ')}"/>${pts.map((p) => `<circle class="${s.cls}" cx="${sx(p.x)}" cy="${sy(p.y)}" r="3.5"/>`).join('')}`;
    }).join('')}
  </svg>
  ${series.length > 1 ? `<div class="legend">${series.map((s) => `<span class="${s.cls}">● ${esc(s.name)}</span>`).join('')}${refBand ? '<span class="refl">▬ chuẩn</span>' : ''}</div>` : ''}
  <div class="small muted center-text">Trục ngang: tuần thai · đơn vị ${unit}</div>`;
}

// ======================= Modal (biểu mẫu) =======================
function viewModal() {
  const m = S.modal;
  return `<div class="overlay" data-act="closeModal"><form class="sheet" data-form="modal">
    <div class="row between"><h2>${esc(m.title)}</h2><button type="button" class="link" data-act="closeModal">Đóng</button></div>
    ${m.html}
    <div class="row gap wrap"><button class="btn" type="submit">${esc(m.ok || 'Lưu')}</button>
    ${m.onDelete ? `<button class="btn ghost bad" type="button" data-act="modalDelete">${esc(m.delLabel || 'Xoá')}</button>` : ''}</div>
  </form></div>`;
}
function openModal(m) { S.modal = m; render(); const f = document.querySelector('.sheet input:not([type=hidden]):not([type=checkbox])'); if (f && !f.value) f.focus(); }
const inp = (name, label, val = '', type = 'text', extra = '') => `<label>${label}<input name="${name}" type="${type}" value="${esc(val)}" ${extra}></label>`;

const MODALS = {
  weightAdd() {
    openModal({ title: 'Ghi cân nặng', html: inp('date', 'Ngày', today(), 'date', 'required') + inp('kg', 'Cân nặng (kg)', '', 'number', 'step="0.1" min="30" max="200" inputmode="decimal" required'),
      onSubmit: (d) => S.store.saveEntry('w_' + d.date, { type: 'weight', date: d.date, kg: Number(d.kg), by: S.user?.email || '' }) });
  },
  bpAdd() {
    const now = new Date(); const hh = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    openModal({ title: 'Ghi huyết áp', html: `<div class="grid2">${inp('date', 'Ngày', today(), 'date', 'required')}${inp('time', 'Giờ', hh, 'time')}</div>
      <div class="grid2">${inp('sys', 'Tâm thu (số trên)', '', 'number', 'min="50" max="250" inputmode="numeric" required')}${inp('dia', 'Tâm trương (số dưới)', '', 'number', 'min="30" max="160" inputmode="numeric" required')}</div>`,
      onSubmit: async (d) => {
        await S.store.saveEntry('bp_' + C.uid(), { type: 'bp', date: d.date, time: d.time, sys: Number(d.sys), dia: Number(d.dia), by: S.user?.email || '' });
        const f = C.bpFlag(d.sys, d.dia); if (f) setTimeout(() => urgent(f.text), 50);
      } });
  },
  symAdd(id) {
    const e = id ? S.entries.find((x) => x.id === id) : null;
    const v = e || { date: today(), items: [], warnings: [], mood: 0, sleep: '', note: '' };
    openModal({ title: 'Triệu chứng & tâm trạng', delLabel: 'Xoá', onDelete: e ? () => S.store.deleteEntry(e.id) : null,
      html: inp('date', 'Ngày', v.date, 'date', 'required') +
      `<div class="small">Thường gặp</div><div class="chips">${C.SYMPTOMS.map((s) => `<label class="pill"><input type="checkbox" name="items" value="${s.id}" ${v.items.includes(s.id) ? 'checked' : ''}><span>${esc(s.label)}</span></label>`).join('')}</div>
      <div class="small warn">Cần liên hệ bác sĩ ngay nếu có</div><div class="chips">${C.WARNINGS.map((s) => `<label class="pill red"><input type="checkbox" name="warnings" value="${s.id}" ${v.warnings.includes(s.id) ? 'checked' : ''}><span>${esc(s.label)}</span></label>`).join('')}</div>
      <div class="small">Tâm trạng</div><div class="chips">${['😢', '😟', '😐', '🙂', '😄'].map((m, i) => `<label class="pill emo"><input type="radio" name="mood" value="${i + 1}" ${v.mood === i + 1 ? 'checked' : ''}><span>${m}</span></label>`).join('')}</div>
      ${inp('sleep', 'Ngủ được (giờ)', v.sleep, 'number', 'step="0.5" min="0" max="24" inputmode="decimal"')}
      <label>Ghi chú<textarea name="note" rows="2">${esc(v.note)}</textarea></label>`,
      onSubmit: async (d, fd) => {
        const warnings = fd.getAll('warnings');
        await S.store.saveEntry(e ? e.id : 'sym_' + C.uid(), { type: 'sym', date: d.date, items: fd.getAll('items'), warnings, mood: Number(d.mood || 0), sleep: d.sleep ? Number(d.sleep) : '', note: d.note || '', by: S.user?.email || '' });
        if (warnings.length) setTimeout(() => urgent('Bạn vừa ghi dấu hiệu cần liên hệ bác sĩ hoặc bệnh viện ngay.'), 50);
      } });
  },
  scanAdd(id) {
    const e = id ? S.entries.find((x) => x.id === id) : null;
    const v = e || { date: today(), a: {}, b: {}, note: '' };
    const baby = (k, n) => `<fieldset class="baby-${k}"><legend>${esc(n)}</legend>
      <div class="grid2">${inp(k + '_efw', 'Cân nặng ước tính (g)', v[k]?.efw ?? '', 'number', 'min="1" max="6000" inputmode="numeric"')}${inp(k + '_centile', 'Bách phân vị (nếu có)', v[k]?.centile ?? '', 'number', 'min="0" max="100" inputmode="decimal"')}</div>
      <div class="grid2"><label>Ngôi thai<select name="${k}_pres">${['', 'Ngôi đầu', 'Ngôi mông', 'Ngôi ngang', 'Chưa rõ'].map((o) => `<option ${v[k]?.pres === o ? 'selected' : ''}>${o}</option>`).join('')}</select></label>
      ${inp(k + '_fhr', 'Tim thai (lần/phút)', v[k]?.fhr ?? '', 'number', 'min="50" max="250" inputmode="numeric"')}</div>
      <div class="grid2">${inp(k + '_bpd', 'BPD – lưỡng đỉnh (mm)', v[k]?.bpd ?? '', 'number', 'step="0.1" min="1" max="120" inputmode="decimal"')}${inp(k + '_hc', 'HC – chu vi đầu (mm)', v[k]?.hc ?? '', 'number', 'step="0.1" min="1" max="400" inputmode="decimal"')}</div>
      <div class="grid2">${inp(k + '_ac', 'AC – chu vi bụng (mm)', v[k]?.ac ?? '', 'number', 'step="0.1" min="1" max="450" inputmode="decimal"')}${inp(k + '_fl', 'FL – xương đùi (mm)', v[k]?.fl ?? '', 'number', 'step="0.1" min="1" max="100" inputmode="decimal"')}</div>
      ${inp(k + '_note', 'Ghi chú (ối, Doppler...)', v[k]?.note ?? '')}</fieldset>`;
    openModal({ title: e ? 'Sửa kết quả siêu âm' : 'Kết quả siêu âm', onDelete: e ? () => S.store.deleteEntry(e.id) : null,
      html: inp('date', 'Ngày siêu âm', v.date, 'date', 'required') + `<p class="small muted">Chép số trên phiếu siêu âm. Ô nào không có thì để trống. Nếu phiếu ghi cm, nhân 10 để ra mm.</p>` + baby('a', nameA()) + baby('b', nameB()) + `<label>Ghi chú chung, lời dặn bác sĩ<textarea name="note" rows="2">${esc(v.note || '')}</textarea></label>`,
      onSubmit: async (d) => {
        const n = (x) => (x ? Number(x) : '');
        const pick = (k) => ({ efw: n(d[k + '_efw']), centile: d[k + '_centile'] === '' ? '' : Number(d[k + '_centile']), pres: d[k + '_pres'] || '', fhr: n(d[k + '_fhr']),
          bpd: n(d[k + '_bpd']), hc: n(d[k + '_hc']), ac: n(d[k + '_ac']), fl: n(d[k + '_fl']), note: d[k + '_note'] || '' });
        const rec = { type: 'scan', date: d.date, a: pick('a'), b: pick('b'), note: d.note || '', by: S.user?.email || '' };
        await S.store.saveEntry(e ? e.id : 'scan_' + C.uid(), rec);
        const f = allFlags(rec); if (f.flags.length) setTimeout(() => toast(f.flags[0], true), 50);
      } });
  },
  labAdd(id) {
    const e = id ? S.entries.find((x) => x.id === id) : null;
    const v = e || { date: today(), name: '', value: '', note: '' };
    openModal({ title: 'Xét nghiệm / chỉ số', onDelete: e ? () => S.store.deleteEntry(e.id) : null,
      html: inp('date', 'Ngày', v.date, 'date', 'required') + inp('name', 'Tên xét nghiệm', v.name, 'text', 'required placeholder="Ví dụ: Hemoglobin"') + inp('value', 'Kết quả', v.value, 'text', 'placeholder="Ví dụ: 115 g/L"') + inp('note', 'Ghi chú', v.note),
      onSubmit: (d) => S.store.saveEntry(e ? e.id : 'lab_' + C.uid(), { type: 'lab', date: d.date, name: d.name, value: d.value || '', note: d.note || '', by: S.user?.email || '' }) });
  },
  medEdit(id) {
    const m = id ? (S.family.meds || {})[id] : null;
    const v = m || { name: '', dose: '' };
    openModal({ title: m ? 'Sửa thuốc' : 'Thêm thuốc / vitamin', onDelete: m ? () => S.store.updateFamily({ ['meds.' + id]: undefined }) : null,
      html: `<p class="small muted">Chỉ nhập thuốc bác sĩ kê. App không gợi ý liều.</p>` + inp('name', 'Tên', v.name, 'text', 'required placeholder="Ví dụ: Sắt"') + inp('dose', 'Liều, thời điểm uống', v.dose, 'text', 'placeholder="Ví dụ: 1 viên sau ăn sáng"'),
      onSubmit: (d) => S.store.updateFamily({ ['meds.' + (id || 'm' + C.uid())]: { name: d.name, dose: d.dose || '', active: true } }) });
  },
  apptEdit(id) {
    const list = schedule();
    const it = list.find((x) => x.id === id) || {};
    openModal({ title: it.title || 'Lịch hẹn', delLabel: it.builtin ? 'Ẩn mục này' : 'Xoá',
      onDelete: () => (it.builtin ? S.store.updateFamily({ ['appts.' + id + '.hidden']: true }) : S.store.updateFamily({ ['appts.' + id]: undefined })),
      html: (it.builtin ? '' : inp('title', 'Tên lịch', it.title, 'text', 'required') + `<label>Loại<select name="type">${['visit', 'scan', 'test', 'other'].map((t) => `<option value="${t}" ${it.type === t ? 'selected' : ''}>${C.TYPE_LABEL[t]}</option>`).join('')}</select></label>`) +
        (it.winFrom && it.builtin ? `<p class="small muted">Khoảng nên khám: ${C.fmtVN(it.winFrom)}${it.winTo ? ' – ' + C.fmtVN(it.winTo) : ' trở đi'}</p>` : '') +
        `<div class="grid2">${inp('date', 'Ngày hẹn', it.date || '', 'date', it.builtin ? '' : 'required')}${inp('time', 'Giờ', it.time || '', 'time')}</div>` +
        inp('place', 'Nơi khám', it.place || P().hospital || '') + `<label>Ghi chú, câu hỏi cho bác sĩ<textarea name="note" rows="3">${esc(it.note || '')}</textarea></label>`,
      onSubmit: (d) => {
        const base = it.builtin ? {} : { custom: true, title: d.title, type: d.type };
        const cur = (S.family.appts || {})[id] || {};
        return S.store.updateFamily({ ['appts.' + id]: { ...cur, ...base, date: d.date || '', time: d.time || '', place: d.place || '', note: d.note || '' } });
      } });
  },
  apptNew() {
    const id = 'x' + C.uid();
    openModal({ title: 'Thêm lịch hẹn',
      html: inp('title', 'Tên lịch', '', 'text', 'required placeholder="Ví dụ: Nghiệm pháp đường huyết"') + `<label>Loại<select name="type">${['visit', 'scan', 'test', 'other'].map((t) => `<option value="${t}">${C.TYPE_LABEL[t]}</option>`).join('')}</select></label>` +
        `<div class="grid2">${inp('date', 'Ngày hẹn', '', 'date', 'required')}${inp('time', 'Giờ', '', 'time')}</div>` + inp('place', 'Nơi khám', P().hospital || '') + `<label>Ghi chú<textarea name="note" rows="2"></textarea></label>`,
      onSubmit: (d) => S.store.updateFamily({ ['appts.' + id]: { custom: true, title: d.title, type: d.type, date: d.date, time: d.time || '', place: d.place || '', note: d.note || '' } }) });
  },
  diaryAdd(id, opts = {}) {
    const e = id ? S.entries.find((x) => x.id === id) : null;
    const kind = e ? e.kind || 'diary' : opts.kind || 'diary';
    const v = e || { date: today(), mood: opts.mood || '', title: '', text: '', photos: [] };
    const moment = kind === 'moment';
    openModal({ title: moment ? (e ? 'Sửa khoảnh khắc' : 'Khoảnh khắc đáng nhớ') : (e ? 'Sửa nhật ký' : 'Nhật ký cho con'),
      onDelete: e ? async () => { for (const p of e.photos || []) { await PH.delPhoto(p).catch(() => {}); PH.forget(p); } await S.store.deleteEntry(e.id); } : null,
      html: inp('date', 'Ngày', v.date, 'date', 'required') +
        (moment ? inp('title', 'Khoảnh khắc', v.title || '', 'text', 'required placeholder="Ví dụ: Lần đầu nghe tim hai bé"') :
          `<div class="small">Tâm trạng</div><div class="chips">${K.MOODS.map((m) => `<label class="pill"><input type="radio" name="mood" value="${m.id}" ${v.mood === m.id ? 'checked' : ''}><span><i class="dot" style="background:${m.color}"></i>${m.label}</span></label>`).join('')}</div>`) +
        `<label>${moment ? 'Ghi lại' : 'Viết cho con'}<textarea name="text" rows="4" placeholder="${moment ? 'Hôm đó thế nào, ai đi cùng mẹ…' : 'Hôm nay mẹ muốn kể cho hai con…'}">${esc(v.text || '')}</textarea></label>` +
        ((v.photos || []).length ? `<div class="small">Ảnh đã có (tick để xoá)</div><div class="thumbs">${v.photos.map((p) => `<label class="ph sel"><img data-photo="${esc(p)}" alt=""><input type="checkbox" name="rmphoto" value="${esc(p)}"></label>`).join('')}</div>` : '') +
        `<label>Thêm ảnh<input type="file" name="photos" accept="image/*" multiple></label><p class="tiny muted">Ảnh chỉ lưu trên máy này.</p>`,
      onSubmit: async (d, fd) => {
        const rm = fd.getAll('rmphoto');
        for (const p of rm) { await PH.delPhoto(p).catch(() => {}); PH.forget(p); }
        const photos = (v.photos || []).filter((p) => !rm.includes(p));
        for (const f of fd.getAll('photos')) {
          if (!f || !f.size) continue;
          const pid = 'p' + C.uid();
          await PH.putPhoto(pid, await PH.shrink(f));
          photos.push(pid);
        }
        const rec = { type: 'diary', kind, date: d.date, text: d.text || '', photos, by: S.user?.email || '' };
        if (moment) rec.title = d.title || ''; else rec.mood = d.mood || '';
        await S.store.saveEntry(e ? e.id : 'dia_' + C.uid(), rec);
      } });
  },
  questionAdd(id) {
    const e = id ? S.entries.find((x) => x.id === id) : null;
    const v = e || { text: '', answer: '', asked: false };
    openModal({ title: e ? 'Câu hỏi cho bác sĩ' : 'Thêm câu hỏi cho bác sĩ', onDelete: e ? () => S.store.deleteEntry(e.id) : null,
      html: `<label>Câu hỏi<textarea name="text" rows="3" required placeholder="Ví dụ: Hai bé chênh nhau bao nhiêu là cần theo dõi thêm?">${esc(v.text)}</textarea></label>` +
        (e ? `<label>Bác sĩ trả lời<textarea name="answer" rows="3">${esc(v.answer || '')}</textarea></label><label class="check"><input type="checkbox" name="asked" ${v.asked ? 'checked' : ''}><span>Đã hỏi</span></label>` : ''),
      onSubmit: (d) => S.store.saveEntry(e ? e.id : 'q_' + C.uid(), { type: 'question', date: e ? e.date : today(), text: d.text, answer: d.answer || '', asked: !!d.asked, by: S.user?.email || '' }) });
  },
  profile() {
    const p = P();
    openModal({ title: 'Hồ sơ',
      html: inp('motherName', 'Tên gọi mẹ', p.motherName || '') +
        `<div class="grid2">${inp('babyA', 'Tên gọi Bé A', p.babyA || '')}${inp('babyB', 'Tên gọi Bé B', p.babyB || '')}</div>` +
        inp('edd', 'Ngày dự sinh (40 tuần)', p.edd || '', 'date', 'required') +
        `<p class="small muted">Muốn tính lại từ siêu âm: ngày dự sinh = ngày siêu âm + (280 − tuổi thai theo ngày).</p>` +
        `<div class="grid2">${inp('heightCm', 'Chiều cao (cm)', p.heightCm || '', 'number', 'min="120" max="210" inputmode="decimal"')}${inp('prePregWeight', 'Cân nặng trước mang thai (kg)', p.prePregWeight || '', 'number', 'step="0.1" min="30" max="200" inputmode="decimal"')}</div>` +
        `<div class="grid2">${inp('doctorName', 'Bác sĩ theo dõi', p.doctorName || '')}${inp('doctorPhone', 'SĐT bác sĩ', p.doctorPhone || '', 'tel')}</div>` +
        `<div class="grid2">${inp('hospital', 'Bệnh viện', p.hospital || '')}${inp('hospitalPhone', 'SĐT bệnh viện / cấp cứu sản', p.hospitalPhone || '', 'tel')}</div>`,
      onSubmit: (d) => S.store.updateFamily(Object.fromEntries(Object.entries(d).map(([k, v]) => ['profile.' + k, v]))) });
  },
};

function openShareInvite(email) {
  const msg = inviteMessage(email);
  S.modal = { title: 'Gửi lời mời', ok: 'Xong', html: `<p class="small">Đã thêm <b>${esc(email)}</b> vào danh sách mời. App không tự gửi email, hãy gửi tin dưới đây cho người đó:</p>
    <textarea readonly rows="7" class="msgbox">${esc(msg)}</textarea>
    <div class="row gap wrap">${navigator.share ? `<button type="button" class="btn sm" data-act="doShare" data-id="${esc(email)}">Chia sẻ (Zalo, tin nhắn...)</button>` : ''}
    <button type="button" class="btn sm ghost" data-act="doCopy" data-id="${esc(email)}">Sao chép</button></div>`, onSubmit: () => {} };
  render();
}

function urgent(text) {
  const p = P();
  const tel = (n, l) => (n ? `<a class="btn call" href="tel:${esc(String(n).replace(/[^\d+]/g, ''))}">📞 ${l}<small>${esc(n)}</small></a>` : '');
  S.modal = { title: '⚠️ Cần liên hệ ngay', ok: 'Đã hiểu', html: `<p>${esc(text)}</p>${tel(p.doctorPhone, 'Gọi bác sĩ') + tel(p.hospitalPhone, 'Gọi bệnh viện') || '<p class="small">Chưa lưu số bác sĩ/bệnh viện. Hãy gọi cơ sở y tế gần nhất hoặc 115.</p>'}`, onSubmit: () => {} };
  render();
}

// ======================= Sự kiện =======================
function downloadFile(name, text, type) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
function icsFor(items) {
  const p = P();
  const ev = items.filter((i) => i.date).map((i) => ({ uid: i.id, date: i.date, time: i.time || '', title: `${i.title} (song thai)`, location: i.place || '',
    description: [i.detail, i.note, p.doctorName ? 'Bác sĩ: ' + p.doctorName : ''].filter(Boolean).join('\n') }));
  const now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  downloadFile(items.length === 1 ? 'lich-kham.ics' : 'lich-kham-tat-ca.ics', C.buildICS(ev, now), 'text/calendar');
  toast('Đã tạo file lịch. Mở file để thêm vào Lịch iPhone.');
}

function doJoin(deleteOwn) {
  return act(async () => {
    await S.store.reloadUser();
    if (!S.store.user.emailVerified) throw new Error('Email chưa xác minh. Mở email và bấm vào link xác minh trước.');
    const id = await S.store.joinFamily(S.invite.fid);
    const own = (S.memberOf || []).find((m) => m.owner);
    if (deleteOwn && own) await S.store.deleteFamily(own.fid);
    localStorage.removeItem(INV_KEY);
    S.invite = null;
    S.memberOf = deleteOwn ? [{ fid: id, owner: false }] : [...(S.memberOf || []), { fid: id, owner: false }];
    switchFamily(id);
  }, 'Đã tham gia');
}

const ACTIONS = {
  reload: () => location.reload(),
  tab: (el) => { S.tab = el.dataset.id; if (S.tab === 'tools') { S.tool = null; S.article = null; S.guideSec = null; } render(); window.scrollTo(0, 0); },
  toggle: (el) => { S.open[el.dataset.id] = !S.open[el.dataset.id]; render(); },
  closeModal: () => { S.modal = null; render(); },
  modalDelete: () => { const m = S.modal; if (!confirm('Chắc chắn?')) return; S.modal = null; act(m.onDelete, 'Đã xoá'); },
  signout: () => { if (confirm('Đăng xuất khỏi tài khoản này?')) act(() => S.store.signOut()); },
  togglePw: (el) => { const i = el.parentElement.querySelector('input'); const show = i.type === 'password'; i.type = show ? 'text' : 'password'; el.textContent = show ? '🙈' : '👁'; el.setAttribute('aria-label', show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'); },
  account: () => { S.tab = 'more'; render(); const h = [...document.querySelectorAll('h2')].find((x) => x.textContent === 'Tài khoản'); if (h) h.scrollIntoView({ behavior: 'smooth' }); },
  signup: () => {
    const f = document.querySelector('[data-form=signin]'); const d = Object.fromEntries(new FormData(f));
    if (!d.email || (d.pw || '').length < 6) return toast('Nhập email và mật khẩu (ít nhất 6 ký tự) rồi bấm Tạo tài khoản.', true);
    act(() => S.store.signUp(d.email, d.pw), 'Đã tạo tài khoản. Kiểm tra email để xác minh.');
  },
  forgot: () => {
    const email = document.querySelector('[data-form=signin] [name=email]').value;
    if (!email) return toast('Nhập email trước.', true);
    act(() => S.store.resetPw(email), 'Đã gửi email đặt lại mật khẩu.');
  },
  verify: () => act(() => S.store.resendVerify(), 'Đã gửi email xác minh.'),
  recheck: () => act(async () => { S.user = await S.store.reloadUser(); if (!S.user.emailVerified) throw new Error('Email chưa được xác minh. Hãy bấm link trong thư xác minh trước (xem cả mục Spam).'); await locateFamily(); }),
  join: () => doJoin(false),
  joinDelete: () => { if (confirm('Xoá hẳn sổ riêng và toàn bộ dữ liệu trong đó? Không khôi phục được (trừ khi bạn đã tải file sao lưu).')) doJoin(true); },
  declineInvite: () => { const own = (S.memberOf || []).find((m) => m.owner); S.invite = null; if (own) switchFamily(own.fid); },
  switchFam: (el) => switchFamily(el.dataset.id),
  shareInvite: (el) => openShareInvite(el.dataset.id),
  doShare: (el) => { navigator.share({ title: 'Theo dõi song thai', text: inviteMessage(el.dataset.id) }).catch(() => {}); },
  doCopy: async (el) => { try { await navigator.clipboard.writeText(inviteMessage(el.dataset.id)); toast('Đã sao chép tin mời'); } catch { toast('Không sao chép được, hãy chọn và sao chép thủ công.', true); } },
  notInvited: () => { S.skipInvite = true; localStorage.removeItem(INV_KEY); S.phase = 'setup'; render(); },
  uninvite: (el) => act(() => S.store.removeInvite(el.dataset.id)),
  apptDone: (el) => {
    const id = el.dataset.id; const cur = (S.family.appts || {})[id] || {};
    act(() => S.store.updateFamily({ ['appts.' + id]: { ...cur, done: !cur.done } }), id === 'nipt' && !cur.done ? 'Đã làm NIPT: double test và triple test có thể bỏ qua, hãy hỏi bác sĩ.' : null);
  },
  apptSkip: (el) => { const cur = (S.family.appts || {})[el.dataset.id] || {}; act(() => S.store.updateFamily({ ['appts.' + el.dataset.id]: { ...cur, skipped: !cur.skipped } })); },
  birthPlan: (el) => act(() => S.store.updateFamily({ 'profile.birthPlan': el.dataset.id }), 'Đã lưu kế hoạch sinh'),
  apptUnhide: (el) => act(() => S.store.updateFamily({ ['appts.' + el.dataset.id + '.hidden']: undefined })),
  ics: (el) => { const it = schedule().find((x) => x.id === el.dataset.id); if (it) icsFor([it]); },
  icsAll: () => icsFor(schedule().filter((x) => x.date && !x.done && x.date >= today())),
  del: (el) => { if (confirm('Xoá mục này?')) act(() => S.store.deleteEntry(el.dataset.id), 'Đã xoá'); },
  export: () => act(async () => { const j = await S.store.exportAll(); downloadFile(`song-thai-sao-luu-${today()}.json`, JSON.stringify(j, null, 1), 'application/json'); }),
  scanEdit: (el) => MODALS.scanAdd(el.dataset.id),
  symEdit: (el) => MODALS.symAdd(el.dataset.id),
  labAdd: (el) => MODALS.labAdd(el.dataset.id),
  medEdit: (el) => MODALS.medEdit(el.dataset.id),
  apptEdit: (el) => MODALS.apptEdit(el.dataset.id),
  // Tiện ích
  tool: (el) => {
    const t = TOOLS.find((x) => x[0] === el.dataset.id);
    if (t && t[6]) { S.tab = t[6].tab; S.tool = null; }
    else { S.tab = 'tools'; S.tool = el.dataset.id; S.article = null; S.guideSec = null; }
    render(); window.scrollTo(0, 0);
  },
  toolBack: () => { if (S.article) S.article = null; else S.tool = null; render(); window.scrollTo(0, 0); },
  toolCat: (el) => { S.cat = el.dataset.id; render(); },
  foodG: (el) => { S.foodG = Number(el.dataset.id); render(); },
  guideSec: (el) => { S.guideSec = S.guideSec === el.dataset.id ? null : el.dataset.id; render(); },
  article: (el) => { S.article = el.dataset.id; render(); window.scrollTo(0, 0); },
  moodQuick: (el) => {
    const td = byType('diary').find((e) => e.date === today() && e.kind !== 'moment');
    if (td) act(() => S.store.saveEntry(td.id, { ...withoutId(td), mood: el.dataset.id }), 'Đã lưu tâm trạng');
    else act(() => S.store.saveEntry('dia_' + C.uid(), { type: 'diary', kind: 'diary', date: today(), mood: el.dataset.id, text: '', photos: [], by: S.user?.email || '' }), 'Đã lưu tâm trạng');
  },
  diaryAdd: () => { const td = byType('diary').find((e) => e.date === today() && e.kind !== 'moment'); MODALS.diaryAdd(td ? td.id : null); },
  diaryEdit: (el) => MODALS.diaryAdd(el.dataset.id),
  momentAdd: () => MODALS.diaryAdd(null, { kind: 'moment' }),
  questionAdd: () => MODALS.questionAdd(),
  questionEdit: (el) => MODALS.questionAdd(el.dataset.id),
};
const withoutId = (e) => { const { id, ...rest } = e; return rest; };
for (const k of ['weightAdd', 'bpAdd', 'symAdd', 'scanAdd', 'apptNew', 'profile']) ACTIONS[k] = ACTIONS[k] || (() => MODALS[k]());

document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-act]');
  if (!el || S.busy) return;
  if (el.classList.contains('overlay') && ev.target !== el) return;
  const fn = ACTIONS[el.dataset.act];
  if (fn) { ev.preventDefault(); fn(el); }
});

document.addEventListener('change', async (ev) => {
  const el = ev.target; const k = el.dataset.change; if (!k) return;
  if (k === 'method') {
    document.querySelectorAll('[data-show]').forEach((d) => (d.hidden = d.dataset.show !== el.value));
  } else if (k === 'medtick') {
    const id = 'med_' + today(); const cur = S.entries.find((e) => e.id === id) || { type: 'medlog', date: today(), taken: {} };
    act(() => S.store.saveEntry(id, { type: 'medlog', date: today(), taken: { ...(cur.taken || {}), [el.dataset.id]: el.checked } }));
  } else if (k === 'asked') {
    const q = S.entries.find((e) => e.id === el.dataset.id);
    if (q) act(() => S.store.saveEntry(q.id, { ...withoutId(q), asked: el.checked }));
  } else if (k === 'preterm') {
    act(() => S.store.updateFamily({ ['preterm.' + el.dataset.id]: el.checked ? true : undefined }));
  } else if (k === 'diet') {
    const id = 'diet_' + today(); const cur = S.entries.find((e) => e.id === id) || { done: {} };
    act(() => S.store.saveEntry(id, { type: 'diet', date: today(), done: { ...(cur.done || {}), [el.dataset.id]: el.checked } }));
  } else if (k === 'cl') {
    act(() => S.store.updateFamily({ ['checklist.' + el.dataset.id]: el.checked ? true : undefined }));
  } else if (k === 'import') {
    const file = el.files[0]; if (!file) return;
    if (!confirm('Khôi phục sẽ ghi đè hồ sơ, lịch hẹn, thuốc bằng nội dung trong file. Tiếp tục?')) return;
    act(async () => { const j = JSON.parse(await file.text()); if (!j.family) throw new Error('File không đúng định dạng sao lưu.'); await S.store.importAll(j); }, 'Đã khôi phục');
  }
});

document.addEventListener('submit', async (ev) => {
  const f = ev.target; const kind = f.dataset.form; if (!kind) return;
  ev.preventDefault();
  if (S.busy) return;
  const fd = new FormData(f); const d = Object.fromEntries(fd);
  if (kind === 'signin') return act(() => S.store.signIn(d.email, d.pw));
  if (kind === 'invite') {
    if (d.email.trim().toLowerCase() === S.user.email) return toast('Đây là email của bạn.', true);
    return act(async () => { await S.store.addInvite(d.email); openShareInvite(d.email.trim().toLowerCase()); });
  }
  if (kind === 'setup') {
    let e = null;
    if (d.method === 'scan' && d.scanDate && d.scanW) e = C.eddFromScan(d.scanDate, d.scanW, d.scanD || 0);
    if (d.method === 'lmp' && d.lmp) e = C.eddFromLmp(d.lmp);
    if (d.method === 'edd' && d.edd) e = d.edd;
    if (!e) return toast('Hãy nhập đủ thông tin để tính tuổi thai.', true);
    const g = C.gaDays(e, today());
    if (g < 0 || g > 44 * 7) return toast(`Tuổi thai tính ra là ${C.gaLabel(g)}, có vẻ chưa đúng. Kiểm tra lại ngày.`, true);
    return act(async () => {
      const fid = await S.store.createFamily({ motherName: d.motherName || '', babyA: d.babyA || '', babyB: d.babyB || '', edd: e, chorionicity: 'DCDA' });
      openFamily(fid);
    });
  }
  if (kind === 'hcg') { S.hcg = K.hcgDoubling(d.v1, d.d1, d.v2, d.d2) || false; return render(); }
  if (kind === 'toolsearch' || kind === 'foodsearch') return;
  if (kind === 'modal') {
    const m = S.modal; S.modal = null;
    await act(() => m.onSubmit(d, fd), m.ok ? null : 'Đã lưu');
  }
});

// Ô tìm kiếm: lọc ngay khi gõ
document.addEventListener('input', (ev) => {
  const k = ev.target.dataset.input; if (!k) return;
  S[k] = ev.target.value; render();
});

boot();

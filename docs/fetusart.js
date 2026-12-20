// Hình minh hoạ thai nhi trong túi ối (SVG tự vẽ, không đúng tỉ lệ thật).
// Hình thay đổi theo tuổi thai: phôi (< 11 tuần), thai đầu to chân tay mảnh (11–23 tuần), thai bụ bẫm (≥ 24 tuần).
let uidN = 0;

function skinDefs(id, dark) {
  return `<radialGradient id="sk${id}" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="#ffd9c4"/><stop offset=".6" stop-color="#f2a98a"/><stop offset="1" stop-color="${dark}"/></radialGradient>
  <radialGradient id="sac${id}" cx="45%" cy="40%" r="65%"><stop offset="0" stop-color="#fff4ee"/><stop offset=".75" stop-color="#fbd6c8"/><stop offset="1" stop-color="#f1ad9b"/></radialGradient>`;
}

// Thai ở tư thế "đầu lên" (sẽ xoay theo ngôi thai). Hệ toạ độ quanh (0,0), cao ~110 đơn vị.
function lateFetus(f, line) {
  return `
  <path d="M-4 52 C-30 46 -34 14 -22 0" stroke="#d9796a" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>
  <ellipse cx="8" cy="18" rx="25" ry="31" transform="rotate(-18 8 18)" fill="${f}" stroke="${line}" stroke-width="1.2"/>
  <ellipse cx="2" cy="40" rx="22" ry="12" transform="rotate(-28 2 40)" fill="${f}" stroke="${line}" stroke-width="1.2"/>
  <ellipse cx="-17" cy="27" rx="7" ry="17" transform="rotate(22 -17 27)" fill="${f}" stroke="${line}" stroke-width="1.2"/>
  <ellipse cx="-24" cy="12" rx="8" ry="5" transform="rotate(-20 -24 12)" fill="${f}" stroke="${line}" stroke-width="1.2"/>
  <circle cx="-6" cy="-26" r="23" fill="${f}" stroke="${line}" stroke-width="1.2"/>
  <ellipse cx="3" cy="-24" rx="4" ry="5.5" fill="none" stroke="${line}" stroke-width="1.6"/>
  <path d="M-21 -29 q4 3 8 0" stroke="#9c4f45" stroke-width="1.8" fill="none" stroke-linecap="round"/>
  <path d="M-28 -21 q-3 3 0 6" stroke="${line}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
  <path d="M-25 -11 q3 1.5 6 0" stroke="#9c4f45" stroke-width="1.6" fill="none" stroke-linecap="round"/>
  <ellipse cx="-14" cy="-16" rx="4" ry="2.5" fill="#f08f8f" opacity=".45"/>
  <ellipse cx="-8" cy="4" rx="6" ry="15" transform="rotate(38 -8 4)" fill="${f}" stroke="${line}" stroke-width="1.2"/>
  <circle cx="-19" cy="-6" r="6" fill="${f}" stroke="${line}" stroke-width="1.2"/>`;
}
function midFetus(f, line) {
  return `
  <path d="M-6 44 C-30 40 -32 12 -20 2" stroke="#d9796a" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/>
  <ellipse cx="7" cy="18" rx="17" ry="27" transform="rotate(-18 7 18)" fill="${f}" stroke="${line}" stroke-width="1.2"/>
  <path d="M8 40 C0 52 -18 46 -20 30" stroke="${f}" stroke-width="9" fill="none" stroke-linecap="round"/>
  <path d="M8 40 C0 52 -18 46 -20 30" stroke="${line}" stroke-width="1" fill="none" opacity=".35"/>
  <ellipse cx="-21" cy="27" rx="5" ry="3.5" fill="${f}" stroke="${line}" stroke-width="1"/>
  <circle cx="-5" cy="-26" r="27" fill="${f}" stroke="${line}" stroke-width="1.2"/>
  <ellipse cx="6" cy="-24" rx="4" ry="5.5" fill="none" stroke="${line}" stroke-width="1.5"/>
  <ellipse cx="-18" cy="-28" rx="4.5" ry="3.5" fill="#c2685c" opacity=".55"/>
  <path d="M-30 -18 q-2.5 3 0 5" stroke="${line}" stroke-width="1.5" fill="none" stroke-linecap="round"/>
  <path d="M-27 -8 q3 1.5 5 0" stroke="#9c4f45" stroke-width="1.5" fill="none" stroke-linecap="round"/>
  <path d="M-2 2 C-10 8 -16 2 -18 -4" stroke="${f}" stroke-width="7" fill="none" stroke-linecap="round"/>
  <circle cx="-19" cy="-5" r="4.5" fill="${f}" stroke="${line}" stroke-width="1"/>`;
}
function embryo(f, line) {
  return `
  <path d="M10 -30 C40 -20 40 30 10 40 C0 44 -8 36 -2 28 C14 18 14 -6 -2 -10 Z" fill="${f}" stroke="${line}" stroke-width="1.2"/>
  <circle cx="-4" cy="-24" r="22" fill="${f}" stroke="${line}" stroke-width="1.2"/>
  <circle cx="-12" cy="-26" r="5" fill="#b95a50" opacity=".55"/>
  <ellipse cx="22" cy="8" rx="4" ry="7" fill="${f}" stroke="${line}" stroke-width="1"/>
  <ellipse cx="16" cy="30" rx="4" ry="6" fill="${f}" stroke="${line}" stroke-width="1"/>
  <path d="M-2 28 C-20 30 -26 10 -18 0" stroke="#d9796a" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/>`;
}

// Một bé trong túi ối. ring: màu viền nhận diện bé (A hồng, B xanh)
export function babyBubble(gaDays, { efw = 0, pres = '', ring = '#e07a98', size = 64, label = '' } = {}) {
  const id = 'f' + (++uidN);
  const w = gaDays / 7;
  const stage = w < 11 ? 'embryo' : w < 24 ? 'mid' : 'late';
  // Bé chiếm túi ối nhiều hơn khi lớn: 0.42 → 0.95
  const fill = Math.max(0.4, Math.min(0.95, 0.38 + 0.57 * Math.min(1, Math.max(0, (w - 7) / 29))));
  const k = (fill * 46) / 58; // hình gốc cao ~116 đơn vị, bán kính túi 46
  const rot = pres === 'Ngôi mông' ? 0 : pres === 'Ngôi ngang' ? 90 : 180; // mặc định ngôi đầu
  const body = stage === 'embryo' ? embryo(`url(#sk${id})`, '#c97563') : stage === 'mid' ? midFetus(`url(#sk${id})`, '#c97563') : lateFetus(`url(#sk${id})`, '#c97563');
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" class="bubble" role="img" aria-label="${label}">
    <defs>${skinDefs(id, '#e08a6d')}</defs>
    <circle cx="50" cy="50" r="48" fill="${ring}" opacity=".9"/>
    <circle cx="50" cy="50" r="45" fill="url(#sac${id})"/>
    <path d="M22 18 C34 8 66 8 78 18" stroke="#d98270" stroke-width="5" fill="none" stroke-linecap="round" opacity=".55"/>
    <g transform="translate(50 52) rotate(${rot}) scale(${k})">${body}</g>
    <ellipse cx="35" cy="28" rx="10" ry="5" fill="#fff" opacity=".35" transform="rotate(-30 35 28)"/>
  </svg>`;
}

// Hai bé cạnh nhau (song thai 2 bánh nhau: mỗi bé một túi ối)
export function twinsArt(gaDays, a = {}, b = {}, { size = 58 } = {}) {
  return `<div class="twinart">${babyBubble(gaDays, { ...a, ring: '#e07a98', size, label: 'Bé A' })}${babyBubble(gaDays, { ...b, ring: '#4f8fcf', size, label: 'Bé B' })}</div>`;
}

// Chuẩn tăng trưởng thai cho song thai 2 bánh nhau (DCDA)
// Nguồn: Grantz KL và cộng sự. Dichorionic twin trajectories: the NICHD Fetal Growth Studies.
// Am J Obstet Gynecol 2016. doi:10.1016/j.ajog.2016.04.044 — Bảng 2 (171 thai phụ song thai DCDA, Hoa Kỳ 2012–2013).
// EFW tính bằng công thức Hadlock (HC, AC, FL). Đơn vị: mm, riêng EFW là gam.
export const GROWTH_SOURCE = {
  name: 'Grantz và cs. (2016), NICHD Fetal Growth Studies – chuẩn song thai 2 bánh nhau, Am J Obstet Gynecol',
  url: 'https://escholarship.org/uc/item/5mf7q1w8',
  doi: 'https://doi.org/10.1016/j.ajog.2016.04.044',
};

// week, BPD p10/p50/p90, HC p10/p50/p90, AC p10/p50/p90, FL p10/p50/p90, EFW p10/p25/p50/p75/p90
const RAW = `
15,28.0,30.4,32.9,103.9,111.6,119.9,81.0,90.2,100.6,14.3,16.1,18.2,97.0,103.7,111.7,120.3,128.6
16,31.4,33.9,36.6,116.1,124.4,133.3,92.0,102.3,113.7,17.4,19.4,21.7,122.6,131.1,141.2,152.1,162.6
17,34.6,37.3,40.2,128.0,136.8,146.2,103.0,114.2,126.7,20.3,22.6,25.1,153.7,164.4,177.1,190.7,204.0
18,37.8,40.6,43.7,139.9,149.1,158.9,114.0,126.2,139.6,23.3,25.7,28.4,190.6,203.9,219.7,236.7,253.2
19,40.9,43.9,47.1,151.6,161.0,171.4,125.0,138.0,152.4,26.2,28.8,31.6,233.8,250.2,269.7,290.7,311.0
20,43.9,47.1,50.5,163.1,173.0,183.6,135.9,149.8,165.0,29.0,31.8,34.8,283.9,303.8,327.6,353.2,378.0
21,46.9,50.2,53.8,174.4,184.7,195.5,146.5,161.2,177.4,31.7,34.6,37.8,341.2,365.4,394.1,425.2,455.2
22,49.8,53.3,57.0,185.5,196.0,207.2,157.0,172.5,189.5,34.2,37.3,40.6,406.4,435.4,469.9,507.3,543.4
23,52.7,56.3,60.1,196.3,207.2,218.7,167.2,183.5,201.4,36.6,39.8,43.4,479.8,514.3,555.6,600.1,643.3
24,55.5,59.3,63.3,207.1,218.2,230.0,177.2,194.3,213.1,38.9,42.3,46.1,561.9,602.8,651.7,704.5,755.8
25,58.3,62.2,66.4,217.7,229.1,241.2,187.2,205.1,224.7,41.1,44.7,48.7,653.0,701.1,758.7,821.1,881.6
26,61.0,65.1,69.4,228.0,239.8,252.2,197.0,215.7,236.2,43.2,47.1,51.3,753.0,809.3,876.9,950.1,1021.2
27,63.7,67.9,72.4,238.1,250.2,263.0,206.6,226.1,247.5,45.3,49.4,53.9,861.8,927.5,1006.2,1091.7,1174.8
28,66.2,70.6,75.3,247.7,260.3,273.4,216.0,236.4,258.7,47.3,51.6,56.3,979.1,1055.1,1146.6,1245.9,1342.7
29,68.6,73.1,78.0,256.9,269.8,283.4,225.2,246.5,269.7,49.2,53.7,58.7,1104.2,1191.9,1297.5,1412.4,1524.6
30,70.8,75.5,80.6,265.4,278.8,292.9,234.3,256.4,280.6,51.1,55.8,61.0,1236.4,1337.0,1458.4,1590.8,1720.2
31,72.8,77.7,82.9,273.3,287.1,301.6,243.1,266.1,291.3,52.9,57.8,63.2,1374.7,1489.6,1628.5,1780.4,1929.2
32,74.7,79.7,85.1,280.4,294.7,309.8,251.8,275.7,301.9,54.7,59.8,65.3,1517.8,1648.4,1806.7,1980.2,2150.6
33,76.4,81.5,87.1,286.9,301.7,317.3,260.4,285.2,312.3,56.5,61.6,67.3,1664.2,1812.0,1991.6,2189.1,2383.5
34,77.9,83.2,88.9,292.7,308.1,324.2,268.7,294.4,322.6,58.2,63.5,69.3,1812.3,1978.8,2181.8,2405.7,2626.7
35,79.3,84.8,90.6,298.0,313.8,330.5,276.9,303.6,332.8,59.8,65.2,71.1,1960.3,2147.1,2375.5,2628.3,2878.6
36,80.7,86.3,92.3,302.8,319.1,336.4,284.9,312.5,342.9,61.3,66.9,73.0,2106.4,2314.9,2570.9,2855.1,3137.8
37,82.0,87.8,93.9,307.0,324.0,341.9,292.7,321.4,352.9,62.8,68.5,74.8,2248.1,2480.0,2765.9,3084.7,3402.9
38,83.3,89.3,95.7,310.9,328.5,347.2,300.2,330.1,363.0,64.0,70.1,76.7,2382.5,2639.8,2958.4,3315.5,3673.5`;

export const METRICS = {
  efw: { label: 'Cân nặng ước tính (EFW)', short: 'EFW', unit: 'g' },
  bpd: { label: 'Đường kính lưỡng đỉnh (BPD)', short: 'BPD', unit: 'mm' },
  hc: { label: 'Chu vi đầu (HC)', short: 'HC', unit: 'mm' },
  ac: { label: 'Chu vi bụng (AC)', short: 'AC', unit: 'mm' },
  fl: { label: 'Chiều dài xương đùi (FL)', short: 'FL', unit: 'mm' },
};

export const TABLE = RAW.trim().split('\n').map((line) => {
  const v = line.split(',').map(Number);
  return {
    week: v[0],
    bpd: { p10: v[1], p50: v[2], p90: v[3] },
    hc: { p10: v[4], p50: v[5], p90: v[6] },
    ac: { p10: v[7], p50: v[8], p90: v[9] },
    fl: { p10: v[10], p50: v[11], p90: v[12] },
    efw: { p10: v[13], p25: v[14], p50: v[15], p75: v[16], p90: v[17] },
  };
});
export const MIN_WEEK = TABLE[0].week, MAX_WEEK = TABLE[TABLE.length - 1].week;

// Giá trị chuẩn tại tuổi thai (ngày), nội suy tuyến tính giữa các tuần
export function refAt(metric, gaDays) {
  const w = gaDays / 7;
  if (!(w >= MIN_WEEK && w <= MAX_WEEK)) return null;
  const i = Math.min(Math.floor(w) - MIN_WEEK, TABLE.length - 2);
  const a = TABLE[i][metric], b = TABLE[i + 1][metric];
  const t = w - TABLE[i].week;
  const out = {};
  for (const k of Object.keys(a)) out[k] = Math.round((a[k] + (b[k] - a[k]) * t) * 10) / 10;
  return out;
}

// Đánh giá một số đo so với chuẩn song thai
export function assess(metric, value, gaDays) {
  const v = Number(value);
  if (!(v > 0)) return null;
  const r = refAt(metric, gaDays);
  if (!r) return { ref: null, level: 'na', text: `Chỉ có chuẩn từ tuần ${MIN_WEEK} đến ${MAX_WEEK}` };
  const pct = Math.round((v / r.p50) * 100);
  let level, text;
  if (v < r.p10) { level = 'low'; text = 'Nhỏ hơn bách phân vị 10. Nên hỏi bác sĩ.'; }
  else if (v > r.p90) { level = 'high'; text = 'Lớn hơn bách phân vị 90. Hỏi bác sĩ khi khám.'; }
  else {
    level = 'ok';
    if (r.p25 != null) text = v < r.p25 ? 'Trong khoảng bình thường (BPV 10–25)' : v < r.p50 ? 'Trong khoảng bình thường (BPV 25–50)' : v < r.p75 ? 'Trong khoảng bình thường (BPV 50–75)' : 'Trong khoảng bình thường (BPV 75–90)';
    else text = v < r.p50 ? 'Trong khoảng bình thường (BPV 10–50)' : 'Trong khoảng bình thường (BPV 50–90)';
  }
  return { ref: r, level, text, pct };
}

// ---------- Hình minh hoạ bé trong bụng mẹ (SVG đơn giản, không đúng tỉ lệ thật) ----------
function fetus(cx, cy, s, color, pres, flip) {
  // Bé cuộn tròn, mặc định ngôi đầu (đầu hướng xuống). Ngôi mông: xoay 180°, ngôi ngang: 90°.
  const rot = pres === 'Ngôi mông' ? 180 : pres === 'Ngôi ngang' ? 90 : 0;
  const f = flip ? -1 : 1;
  return `<g transform="translate(${cx} ${cy}) rotate(${rot}) scale(${f * s} ${s})">
    <path d="M6 -34 C26 -30 30 -8 22 8 C16 20 8 22 0 18 C-14 12 -18 -6 -14 -20 C-11 -30 -4 -35 6 -34 Z" fill="${color}"/>
    <path d="M18 -22 C30 -16 30 2 18 4 C10 5 4 -2 6 -8" stroke="${color}" stroke-width="9" fill="none" stroke-linecap="round" opacity=".85"/>
    <circle cx="-2" cy="30" r="17" fill="${color}"/>
    <path d="M-10 8 C-16 16 -14 22 -8 24" stroke="#fff" stroke-width="4.5" fill="none" stroke-linecap="round" opacity=".55"/>
    <path d="M-12 32 q3 3 6 0" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>
    <circle cx="6" cy="24" r="3.5" fill="#fff" opacity=".35"/>
  </g>`;
}
// gaDays: tuổi thai; a/b: {efw, pres}; trả về chuỗi SVG
export function bellySVG(gaDays, a = {}, b = {}, opts = {}) {
  const w = Math.max(8, Math.min(40, gaDays / 7));
  const grow = 0.5 + 0.5 * Math.min(1, Math.max(0, (w - 10) / 27)); // bụng to dần
  const termW = 2766; // EFW trung vị 37 tuần (Grantz 2016) làm mốc tỉ lệ
  const efwA = Number(a.efw) || (refAt('efw', gaDays) || {}).p50 || 60;
  const efwB = Number(b.efw) || (refAt('efw', gaDays) || {}).p50 || 60;
  const sz = (e) => Math.max(0.42, Math.min(1, Math.cbrt(e / termW))) * grow * 0.95;
  const W = opts.width || 160, H = opts.height || 160;
  const rx = 70 * grow, ry = 76 * grow, cx = 80, cy = 84;
  const sac = (x, col) => `<ellipse cx="${x}" cy="${cy + 4 * grow}" rx="${rx * 0.46}" ry="${ry * 0.8}" fill="${col}" opacity=".18"/>
    <path d="M${x - rx * 0.3} ${cy - ry * 0.72} q${rx * 0.3} ${-ry * 0.2} ${rx * 0.6} 0" stroke="#d98ba0" stroke-width="${5 * grow}" fill="none" stroke-linecap="round"/>`;
  return `<svg viewBox="0 0 160 160" width="${W}" height="${H}" class="belly" role="img" aria-label="Minh hoạ tuần ${Math.floor(w)}">
    <ellipse cx="${cx}" cy="${cy}" rx="${rx + 6}" ry="${ry + 6}" fill="#f6d9df"/>
    <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff6f3"/>
    ${sac(cx - rx * 0.48, '#e07a98')}${sac(cx + rx * 0.48, '#4f8fcf')}
    ${fetus(cx - rx * 0.48, cy + 2 * grow, sz(efwA), '#e07a98', a.pres, false)}
    ${fetus(cx + rx * 0.48, cy + 2 * grow, sz(efwB), '#4f8fcf', b.pres, true)}
  </svg>`;
}

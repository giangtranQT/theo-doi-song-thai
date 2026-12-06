// Lõi tính toán: không phụ thuộc trình duyệt, test được bằng node.
// Mọi mốc y khoa đều ghi nguồn trong trường `src`.

export const DAY = 86400000;
export const TERM_DAYS = 280;          // 40 tuần, quy ước tính ngày dự sinh
export const PLANNED_BIRTH_DAYS = 37 * 7; // DCDA: sinh chủ động 37+0 (NICE NG137 1.9.9)

export const SOURCES = {
  ng137: { name: 'NICE NG137 – Twin and triplet pregnancy', url: 'https://www.nice.org.uk/guidance/ng137' },
  ng133: { name: 'NICE NG133 – Hypertension in pregnancy', url: 'https://www.nice.org.uk/guidance/ng133/chapter/Recommendations' },
  nhsTwins: { name: 'NHS – Antenatal care with twins', url: 'https://www.nhs.uk/pregnancy/your-pregnancy-care/antenatal-care-with-twins/' },
  nhsAppts: { name: 'NHS – Your antenatal appointments', url: 'https://www.nhs.uk/pregnancy/your-pregnancy-care/your-antenatal-appointments/' },
  nhsVit: { name: 'NHS – Vitamins, supplements and nutrition', url: 'https://www.nhs.uk/pregnancy/keeping-well/vitamins-supplements-and-nutrition/' },
  nhsPre: { name: 'NHS – Pre-eclampsia', url: 'https://www.nhs.uk/conditions/pre-eclampsia/' },
  nhsPrem: { name: 'NHS – Premature labour and birth', url: 'https://www.nhs.uk/pregnancy/labour-and-birth/signs-of-labour/premature-labour-and-birth/' },
  nhsMove: { name: "NHS – Your baby's movements", url: 'https://www.nhs.uk/pregnancy/keeping-well/your-babys-movements/' },
  byt1470: { name: 'Bộ Y tế – QĐ 1470/QĐ-BYT (2024): Hướng dẫn quốc gia sàng lọc và quản lý đái tháo đường thai kỳ', url: 'https://tamanhhospital.vn/wp-content/uploads/2026/09/huong-dan-quoc-gia-ve-sang-loc-va-quan-ly-dai-thao-duong-thai-ky.pdf' },
  byt1807: { name: 'Bộ Y tế – QĐ 1807/QĐ-BYT (2020): Sàng lọc, chẩn đoán trước sinh và sơ sinh', url: 'https://phongdanso.dongnai.gov.vn/wp-content/uploads/2024/04/QD-1807_BYT_Huong-dan-chuyen-mon-ky-thuat-trong-sang-loc-chan-doan-dieu-tri-truoc-sinh-va-so-sinh.pdf' },
  acog226: { name: 'ACOG Practice Bulletin 226 (2020) – Screening for fetal chromosomal abnormalities', url: 'https://pubmed.ncbi.nlm.nih.gov/32804883/' },
  mayo: { name: 'Mayo Clinic – Twin pregnancy', url: 'https://www.mayoclinic.org/healthy-lifestyle/pregnancy-week-by-week/in-depth/twins/art-20048161' },
};

// ---------- Ngày tháng (dùng chuỗi YYYY-MM-DD, tính theo giờ địa phương) ----------
export function parseDate(s) {
  if (!s) return null;
  const [y, m, d] = s.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d, 12, 0, 0);
}
export function fmtISO(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function todayISO(now = new Date()) { return fmtISO(now); }
export function addDays(iso, n) { const d = parseDate(iso); d.setDate(d.getDate() + n); return fmtISO(d); }
export function diffDays(aISO, bISO) { return Math.round((parseDate(aISO) - parseDate(bISO)) / DAY); }
export function fmtVN(iso) {
  const d = parseDate(iso); if (!d) return '';
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
}
const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
export function fmtVNLong(iso) { const d = parseDate(iso); return d ? `${WD[d.getDay()]}, ${fmtVN(iso)}` : ''; }

// ---------- Tuổi thai ----------
export function eddFromLmp(lmpISO) { return addDays(lmpISO, TERM_DAYS); }
export function eddFromScan(scanISO, weeks, days) { return addDays(scanISO, TERM_DAYS - (Number(weeks) * 7 + Number(days || 0))); }
export function gaDays(eddISO, onISO) { return TERM_DAYS - diffDays(eddISO, onISO); }
export function gaParts(totalDays) { return { weeks: Math.floor(totalDays / 7), days: ((totalDays % 7) + 7) % 7 }; }
export function gaLabel(totalDays) { const { weeks, days } = gaParts(totalDays); return `${weeks} tuần ${days} ngày`; }
export function gaShort(totalDays) { const { weeks, days } = gaParts(totalDays); return `${weeks}+${days}`; }
export function dateForGa(eddISO, totalDays) { return addDays(eddISO, totalDays - TERM_DAYS); }
export function plannedBirthDate(eddISO) { return dateForGa(eddISO, PLANNED_BIRTH_DAYS); }
export function trimester(totalDays) { return totalDays < 14 * 7 ? 1 : totalDays < 28 * 7 ? 2 : 3; }

// ---------- Lịch khám mặc định cho song thai 2 bánh nhau (DCDA) ----------
// fromDay/toDay: tuổi thai tính bằng ngày. type: scan | visit | test | med | birth
export const DCDA_SCHEDULE = [
  { id: 'folic', type: 'med', fromDay: 0, toDay: 12 * 7, title: 'Uống axit folic',
    detail: '400 microgam mỗi ngày, từ trước khi có thai đến hết tuần 12. Người có nguy cơ cao được bác sĩ cho liều 5 mg.', src: ['nhsVit'] },
  { id: 'booking', type: 'visit', fromDay: 8 * 7, toDay: 12 * 7, title: 'Khám thai lần đầu',
    detail: 'Đo huyết áp, thử nước tiểu, xét nghiệm máu (nhóm máu...), tư vấn các xét nghiệm sàng lọc. Bác sĩ đánh giá nguy cơ tiểu đường thai kỳ; mẹ thuộc nhóm nguy cơ cao được xét nghiệm đường huyết lúc đói ngay.', src: ['nhsAppts', 'byt1470'] },
  { id: 'nipt', type: 'test', optional: true, fromDay: 10 * 7, toDay: null, title: 'NIPT (xét nghiệm ADN thai trong máu mẹ)',
    detail: 'Tùy chọn, theo tư vấn của bác sĩ. Bộ Y tế hướng dẫn làm khi thai trên 10 tuần. Văn bản không nói riêng về song thai, hãy hỏi bác sĩ về độ chính xác khi mang 2 bé.', src: ['byt1807'] },
  { id: 'screen1', type: 'test', optional: true, fromDay: 11 * 7, toDay: 13 * 7 + 6, title: 'Sàng lọc quý 1 (double test + độ mờ da gáy)',
    detail: 'Xét nghiệm máu PAPP-A, free β-hCG kết hợp đo khoảng sáng sau gáy, từ tuần 11 đến 13 tuần 6 ngày. Thường làm cùng buổi siêu âm 11–14 tuần.', src: ['byt1807', 'ng137'] },
  { id: 'scan11', type: 'scan', fromDay: 11 * 7 + 2, toDay: 14 * 7 + 1, title: 'Siêu âm 11–14 tuần',
    detail: 'Tính tuổi thai, xác định loại bánh nhau (2 bánh nhau, 2 túi ối). Có thể sàng lọc Down, Edwards, Patau (độ mờ da gáy), tùy mẹ chọn.', src: ['ng137', 'nhsTwins'] },
  { id: 'visit16', type: 'visit', fromDay: 16 * 7, toDay: 16 * 7 + 6, title: 'Khám thai tuần 16',
    detail: 'Lần khám không siêu âm theo lịch NICE cho song thai 2 bánh nhau.', src: ['ng137'] },
  { id: 'cervix', type: 'scan', fromDay: 16 * 7, toDay: 20 * 7 + 6, title: 'Đo chiều dài cổ tử cung',
    detail: 'Một lần trong khoảng tuần 16–20. Nếu cổ tử cung ≤ 25 mm, bác sĩ có thể cho progesterone đến tuần 34.', src: ['ng137', 'nhsTwins'] },
  { id: 'triple', type: 'test', optional: true, fromDay: 15 * 7, toDay: 22 * 7, title: 'Triple test (sàng lọc quý 2)',
    detail: 'Theo chỉ định của bác sĩ. Bộ Y tế hướng dẫn làm từ tuần 15 đến 22, tốt nhất tuần 16–18.', src: ['byt1807'] },
  { id: 'scan20', type: 'scan', fromDay: 20 * 7, toDay: 20 * 7 + 6, title: 'Siêu âm hình thái tuần 20',
    detail: 'Kiểm tra cấu trúc, dị tật của từng bé.', src: ['ng137', 'nhsTwins'] },
  { id: 'scan24', type: 'scan', fromDay: 24 * 7, toDay: 24 * 7 + 6, title: 'Siêu âm tuần 24',
    detail: 'Bắt đầu đo tăng trưởng từng bé ở mỗi lần siêu âm, các lần cách nhau không quá 4 tuần.', src: ['ng137'] },
  { id: 'ogtt', type: 'test', fromDay: 24 * 7, toDay: 28 * 7, title: 'Xét nghiệm tiểu đường thai kỳ (nghiệm pháp 75 g glucose)',
    detail: 'Bộ Y tế: tầm soát cho mọi thai phụ từ tuần 24 đến 28. Nhịn ăn, lấy máu lúc đói, uống 75 g glucose, lấy máu sau 1 giờ và 2 giờ. Chẩn đoán tiểu đường thai kỳ khi có từ 1 giá trị đạt ngưỡng: lúc đói ≥ 5,1 mmol/L (92 mg/dL), 1 giờ ≥ 10,0 mmol/L (180 mg/dL), 2 giờ ≥ 8,5 mmol/L (153 mg/dL). Lịch NICE NG137 cho song thai không ghi mốc này; app theo hướng dẫn Bộ Y tế.', src: ['byt1470'] },
  { id: 'scan28', type: 'scan', fromDay: 28 * 7, toDay: 28 * 7 + 6, title: 'Siêu âm + xét nghiệm máu tuần 28',
    detail: 'Siêu âm tăng trưởng. Xét nghiệm máu kiểm tra sắt và nhóm máu.', src: ['ng137', 'nhsAppts'] },
  { id: 'scan32', type: 'scan', fromDay: 32 * 7, toDay: 32 * 7 + 6, title: 'Siêu âm tuần 32',
    detail: 'Siêu âm tăng trưởng từng bé.', src: ['ng137'] },
  { id: 'visit34', type: 'visit', fromDay: 34 * 7, toDay: 34 * 7 + 6, title: 'Khám tuần 34, bàn kế hoạch sinh',
    detail: 'Lần khám không siêu âm. Bàn thời điểm và cách sinh (sinh thường hay sinh mổ) với bác sĩ. Xem mục Kế hoạch sinh ở tab Thêm.', src: ['ng137'] },
  { id: 'scan36', type: 'scan', fromDay: 36 * 7, toDay: 36 * 7 + 6, title: 'Siêu âm tuần 36',
    detail: 'Siêu âm tăng trưởng từng bé.', src: ['ng137'] },
  { id: 'birth37', type: 'birth', fromDay: 37 * 7, toDay: 37 * 7, title: 'Sinh chủ động (37 tuần)',
    detail: 'NICE khuyến nghị sinh chủ động ở tuần 37+0 với song thai 2 bánh nhau không biến chứng; sau 37+6 nguy cơ thai chết lưu tăng. Sinh chủ động có thể là khởi phát chuyển dạ để sinh thường hoặc mổ lấy thai, do bác sĩ quyết định.', src: ['ng137', 'nhsTwins'] },
  { id: 'edd40', type: 'birth', fromDay: 40 * 7, toDay: 40 * 7, title: 'Ngày dự sinh (40 tuần)',
    detail: 'Mốc tham khảo theo cách tính 40 tuần. Với song thai 2 bánh nhau, NICE khuyến nghị sinh chủ động ở 37 tuần và lưu ý để thai quá 37+6 làm tăng nguy cơ thai chết lưu, nên thường không chờ đến mốc này. Khoảng 6/10 ca song thai sinh trước 37 tuần.', src: ['ng137', 'nhsTwins'] },
];

// Kế hoạch sinh (NICE NG137 mục 1.10)
export const BIRTH_PLANS = { undecided: 'Chưa quyết định', vaginal: 'Sinh thường', cesarean: 'Sinh mổ' };
export const BIRTH_FACTS = [
  'Với song thai không biến chứng, sinh thường và mổ lấy thai đều an toàn cho mẹ và bé nếu: thai đã qua 32 tuần, không có chống chỉ định chuyển dạ, bé thứ nhất nằm ngôi đầu, và hai bé không chênh lệch cân nặng nhiều (NICE 1.10.1).',
  'Hơn 1/3 mẹ dự định sinh thường cuối cùng phải mổ. Một số ít mẹ sinh thường bé thứ nhất rồi phải mổ cấp cứu để sinh bé thứ hai (NICE 1.10.2).',
  'Nếu bé thứ nhất không nằm ngôi đầu lúc sinh, bác sĩ sẽ đề nghị mổ lấy thai (NICE 1.10.3).',
  'Cách sinh cuối cùng do bác sĩ quyết định theo tình trạng thực tế, nên app giữ sẵn chuẩn bị cho cả hai cách.',
];
export const TYPE_LABEL = { scan: 'Siêu âm', visit: 'Khám', test: 'Xét nghiệm', med: 'Thuốc', birth: 'Sinh', other: 'Khác' };

// Gộp lịch mặc định với phần người dùng sửa/thêm (appts map), trả danh sách đã sắp xếp
export function buildSchedule(eddISO, appts = {}, today = todayISO()) {
  const list = [];
  for (const t of DCDA_SCHEDULE) {
    const o = appts[t.id] || {};
    if (o.hidden) continue;
    list.push(mkItem({ ...t, ...o, id: t.id, builtin: true }, eddISO, today));
  }
  for (const [id, o] of Object.entries(appts)) {
    if (!o || !o.custom || o.hidden) continue;
    list.push(mkItem({ type: 'other', ...o, id, builtin: false }, eddISO, today));
  }
  list.sort((a, b) => (a.sortDate < b.sortDate ? -1 : a.sortDate > b.sortDate ? 1 : 0));
  return list;
}
function mkItem(it, eddISO, today) {
  const winFrom = eddISO && it.fromDay != null ? dateForGa(eddISO, it.fromDay) : null;
  const winTo = eddISO && it.toDay != null ? dateForGa(eddISO, it.toDay) : null; // null = không có hạn cuối
  const sortDate = it.date || winFrom || '9999-12-31';
  let status = 'upcoming';
  if (it.done) status = 'done';
  else if (it.skipped) status = 'skipped';
  else if (it.date && it.date < today) status = 'missed';
  else if (!it.date && winTo && winTo < today) status = 'past';
  else if (!it.date && winFrom && winFrom <= today) status = winTo ? 'now' : 'open';
  return { ...it, winFrom, winTo, sortDate, status };
}
// Gợi ý bỏ qua: đã làm NIPT thì double/triple test (cùng mục đích sàng lọc lệch bội) có thể bỏ qua — hỏi bác sĩ
export const SKIP_IF_NIPT = {
  screen1: 'Đã làm NIPT. Mỗi mẹ nên chọn một cách sàng lọc, không cần làm thêm xét nghiệm máu sàng lọc khác (ACOG 226). Có thể bỏ qua double test, nhưng hãy hỏi bác sĩ. Vẫn giữ buổi siêu âm 11–14 tuần.',
  triple: 'Đã làm NIPT. Mỗi mẹ nên chọn một cách sàng lọc (ACOG 226). Có thể bỏ qua triple test, nhưng hãy hỏi bác sĩ. Dị tật ống thần kinh vẫn được kiểm tra bằng siêu âm hình thái tuần 20.',
};
export function skipHint(id, appts = {}) {
  return appts.nipt && appts.nipt.done && SKIP_IF_NIPT[id] ? SKIP_IF_NIPT[id] : null;
}
export function nextAppointment(list, today = todayISO()) {
  return list.find((x) => x.type !== 'med' && !x.done && !x.skipped && !(x.optional && !x.date) && (x.date ? x.date >= today : x.winTo && x.winTo >= today)) || null;
}

// ---------- Siêu âm hai bé ----------
// Chênh lệch cân nặng ước tính (NICE NG137 1.4.20): (lớn − nhỏ) ÷ lớn × 100
export function discordance(a, b) {
  a = Number(a); b = Number(b);
  if (!(a > 0) || !(b > 0)) return null;
  const big = Math.max(a, b), small = Math.min(a, b);
  return Math.round(((big - small) / big) * 1000) / 10;
}
// Gắn cờ nhắc "nên hỏi bác sĩ" — không chẩn đoán. Ngưỡng NICE NG137 1.4.22 (≥20% hoặc < bách phân vị 10)
export function scanFlags(scan) {
  const flags = [];
  const d = discordance(scan?.a?.efw, scan?.b?.efw);
  if (d != null && d >= 20) flags.push(`Chênh lệch cân nặng hai bé ${d}% (từ 20% trở lên). Nên hỏi bác sĩ.`);
  for (const k of ['a', 'b']) {
    const p = Number(scan?.[k]?.centile);
    if (scan?.[k]?.centile !== '' && scan?.[k]?.centile != null && !Number.isNaN(p) && p < 10)
      flags.push(`Bé ${k.toUpperCase()} dưới bách phân vị 10. Nên hỏi bác sĩ.`);
  }
  return { discordance: d, flags };
}

// ---------- Mẹ ----------
// Ngưỡng NICE NG133: tăng huyết áp ≥140/90, nặng >160/110
export function bpFlag(sys, dia) {
  sys = Number(sys); dia = Number(dia);
  if (!(sys > 0) || !(dia > 0)) return null;
  if (sys > 160 || dia > 110) return { level: 'severe', text: 'Huyết áp rất cao (trên 160/110). Liên hệ bác sĩ hoặc bệnh viện ngay.' };
  if (sys >= 140 || dia >= 90) return { level: 'high', text: 'Huyết áp từ 140/90 trở lên. Đo lại sau khi nghỉ và báo bác sĩ.' };
  return null;
}
export function bmi(weightKg, heightCm) {
  const w = Number(weightKg), h = Number(heightCm) / 100;
  if (!(w > 0) || !(h > 0)) return null;
  return Math.round((w / (h * h)) * 10) / 10;
}
// Mayo Clinic: song thai, cân nặng trước mang thai khỏe mạnh → tăng 17–25 kg. BMI khác: hỏi bác sĩ.
export function weightGainRef(prePregKg, heightCm) {
  const b = bmi(prePregKg, heightCm);
  if (b == null) return null;
  if (b >= 18.5 && b < 25) return { bmi: b, min: 17, max: 25, text: 'Tham khảo: tăng khoảng 17–25 kg cả thai kỳ (Mayo Clinic, BMI trước mang thai bình thường).' };
  return { bmi: b, min: null, max: null, text: `BMI trước mang thai ${b}: hỏi bác sĩ mức tăng cân phù hợp.` };
}

// ---------- Dấu hiệu cần liên hệ bác sĩ (nguồn NHS) ----------
export const SYMPTOMS = [
  { id: 'nausea', label: 'Buồn nôn' }, { id: 'tired', label: 'Mệt mỏi' }, { id: 'heartburn', label: 'Ợ nóng' },
  { id: 'cramp', label: 'Chuột rút' }, { id: 'swellLegs', label: 'Phù chân nhẹ' }, { id: 'backache', label: 'Đau lưng' },
  { id: 'insomnia', label: 'Mất ngủ' }, { id: 'constipation', label: 'Táo bón' }, { id: 'tighten', label: 'Gò bụng thỉnh thoảng' },
  { id: 'headache', label: 'Đau đầu nhẹ' }, { id: 'breath', label: 'Hụt hơi' },
];
export const WARNINGS = [
  { id: 'w_head', label: 'Đau đầu dữ dội, uống thuốc giảm đau không đỡ', src: 'nhsPre' },
  { id: 'w_vision', label: 'Nhìn mờ hoặc thấy chớp sáng', src: 'nhsPre' },
  { id: 'w_rib', label: 'Đau ngay dưới xương sườn', src: 'nhsPre' },
  { id: 'w_swell', label: 'Phù đột ngột ở mặt, tay hoặc chân', src: 'nhsPre' },
  { id: 'w_unwell', label: 'Cảm thấy rất mệt, rất không khỏe', src: 'nhsPre' },
  { id: 'w_heartburn', label: 'Ợ nóng uống thuốc không đỡ', src: 'nhsPre' },
  { id: 'w_vomit', label: 'Nôn', src: 'nhsPre' },
  { id: 'w_contract', label: 'Gò hoặc co thắt đều đặn (trước 37 tuần)', src: 'nhsPrem' },
  { id: 'w_period', label: 'Đau như đau bụng kinh (trước 37 tuần)', src: 'nhsPrem' },
  { id: 'w_fluid', label: 'Ra nước ở âm đạo (rỉ hoặc ồ ạt)', src: 'nhsPrem' },
  { id: 'w_back', label: 'Đau lưng khác thường (trước 37 tuần)', src: 'nhsPrem' },
  { id: 'w_move', label: 'Bé cử động ít hơn, khác thường lệ hoặc không thấy cử động', src: 'nhsMove' },
];

// ---------- Checklist chuẩn bị (gợi ý, không phải khuyến nghị y khoa) ----------
export const CHECKLIST = [
  { group: 'Túi đi sinh của mẹ', items: ['Giấy tờ: CCCD, thẻ BHYT, sổ khám thai, kết quả xét nghiệm', 'Quần áo sau sinh, áo cho con bú', 'Băng vệ sinh sau sinh, quần lót giấy', 'Đồ vệ sinh cá nhân', 'Sạc điện thoại, dây sạc dài'] },
  { group: 'Túi đi sinh cho 2 bé', items: ['Quần áo sơ sinh (mỗi bé vài bộ)', 'Mũ, bao tay, bao chân x2', 'Khăn quấn x2 trở lên', 'Tã sơ sinh', 'Khăn sữa, khăn ướt'] },
  { group: 'Ở nhà', items: ['2 nôi hoặc 1 nôi đủ rộng theo hướng dẫn nhà sản xuất', 'Ghế ô tô cho 2 bé (nếu đi ô tô)', 'Xe đẩy đôi', 'Bình sữa, máy hút sữa (nếu cần)', 'Gối cho con bú đôi'] },
  { group: 'Nếu sinh thường', plan: 'vaginal', items: ['Hỏi bác sĩ dấu hiệu chuyển dạ nào cần vào viện ngay', 'Hỏi về các cách giảm đau khi sinh', 'Lên kế hoạch ai đưa mẹ đi viện, đi đường nào, kể cả ban đêm', 'Hỏi bác sĩ trường hợp phải mổ cấp cứu khi đang sinh'] },
  { group: 'Nếu sinh mổ', plan: 'cesarean', items: ['Hỏi bác sĩ cần nhịn ăn uống bao lâu trước mổ', 'Hỏi về cách giảm đau sau mổ', 'Quần lót cạp cao, quần áo rộng không cọ vết mổ', 'Có người hỗ trợ bế và chăm 2 bé mấy ngày đầu'] },
  { group: 'Giấy tờ, kế hoạch', items: ['Chọn bệnh viện có khoa sơ sinh', 'Lưu số điện thoại bác sĩ, bệnh viện vào app', 'Kế hoạch ai đưa mẹ đi viện', 'Thủ tục chế độ thai sản'] },
];
export function checklistId(group, item) {
  let h = 0; const s = group + '|' + item;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return 'c' + (h >>> 0).toString(36);
}

// ---------- File lịch .ics ----------
function icsEscape(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;'); }
function icsDate(iso) { return iso.replace(/-/g, ''); }
function icsDateTime(iso, hhmm) { return icsDate(iso) + 'T' + hhmm.replace(':', '') + '00'; }
export function buildICS(events, nowStamp = '20260101T000000Z') {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//theo-doi-song-thai//VI', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const e of events) {
    lines.push('BEGIN:VEVENT', `UID:${e.uid}@theo-doi-song-thai`, `DTSTAMP:${nowStamp}`);
    if (e.time) {
      lines.push(`DTSTART:${icsDateTime(e.date, e.time)}`);
      const [h, m] = e.time.split(':').map(Number);
      const end = `${String(Math.min(h + 1, 23)).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      lines.push(`DTEND:${icsDateTime(e.date, end)}`);
    } else {
      lines.push(`DTSTART;VALUE=DATE:${icsDate(e.date)}`, `DTEND;VALUE=DATE:${icsDate(addDays(e.date, 1))}`);
    }
    lines.push(`SUMMARY:${icsEscape(e.title)}`);
    if (e.location) lines.push(`LOCATION:${icsEscape(e.location)}`);
    if (e.description) lines.push(`DESCRIPTION:${icsEscape(e.description)}`);
    // Nhắc trước 1 ngày, và trước 2 giờ nếu có giờ hẹn (với cả ngày: 8h sáng hôm đó = +8h từ 0h)
    lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEscape(e.title)}`, 'TRIGGER:-P1D', 'END:VALARM');
    lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEscape(e.title)}`, e.time ? 'TRIGGER:-PT2H' : 'TRIGGER:PT8H', 'END:VALARM');
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

// ---------- Tiện ích ----------
export function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
// Áp đường dẫn kiểu "a.b.c" vào object (chế độ lưu trên máy). value === undefined nghĩa là xoá.
export function applyPaths(obj, patch) {
  for (const [path, value] of Object.entries(patch)) {
    const keys = path.split('.');
    let o = obj;
    for (let i = 0; i < keys.length - 1; i++) {
      if (typeof o[keys[i]] !== 'object' || o[keys[i]] === null) o[keys[i]] = {};
      o = o[keys[i]];
    }
    const last = keys[keys.length - 1];
    if (value === undefined) delete o[last]; else o[last] = value;
  }
  return obj;
}

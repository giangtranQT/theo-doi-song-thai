// Nội dung tra cứu (nhóm tiện ích): thực phẩm, xét nghiệm, sinh non, cẩm nang, phiếu siêu âm.
// Không phụ thuộc trình duyệt. Mỗi mục có `src` trỏ vào SOURCES (core.js) hoặc REFS (bên dưới).
// Nội dung là diễn giải tiếng Việt của nguồn; chưa thay cho tư vấn của bác sĩ.

export const REFS = {
  nhsFood: { name: 'NHS – Foods to avoid in pregnancy', url: 'https://www.nhs.uk/pregnancy/keeping-well/foods-to-avoid/' },
  nhsDiet: { name: 'NHS – Have a healthy diet in pregnancy', url: 'https://www.nhs.uk/pregnancy/keeping-well/have-a-healthy-diet/' },
  nhsScreen: { name: 'NHS – Screening tests in pregnancy', url: 'https://www.nhs.uk/pregnancy/your-pregnancy-care/screening-tests/' },
  nhsHbv: { name: 'NHS – Screening for hepatitis B, HIV and syphilis', url: 'https://www.nhs.uk/pregnancy/your-pregnancy-care/screening-for-hepatitis-b-hiv-and-syphilis/' },
  ccHcg: { name: 'Cleveland Clinic – Human Chorionic Gonadotropin (hCG)', url: 'https://my.clevelandclinic.org/health/diagnostics/22489-human-chorionic-gonadotropin' },
};

// ===================== Tra cứu thực phẩm =====================
// level: ok = ăn được · care = cẩn thận (ăn được nếu làm đúng cách) · limit = hạn chế lượng · avoid = tránh
export const FOOD_LEVEL = {
  ok: ['Ăn được', 'ok'], care: ['Cẩn thận', 'hot'], limit: ['Hạn chế', 'hot'], avoid: ['Nên tránh', 'bad'],
};
export const FOOD_GROUPS = ['Sữa, phô mai', 'Thịt', 'Trứng', 'Cá, hải sản', 'Đồ uống', 'Rau, quả, hạt'];
export const FOODS = [
  // Sữa, phô mai
  { g: 0, name: 'Sữa tươi tiệt trùng / thanh trùng, sữa chua, kem, bơ (đã tiệt trùng)', level: 'ok', why: 'Sữa và chế phẩm đã thanh trùng hoặc tiệt trùng đều ăn được.' },
  { g: 0, name: 'Sữa tươi chưa tiệt trùng (sữa bò, dê, cừu vắt trực tiếp) và kem, sữa chua làm từ sữa này', level: 'avoid', why: 'Có thể chứa vi khuẩn Listeria, gây nhiễm khuẩn có thể dẫn đến sảy thai hoặc thai chết lưu.' },
  { g: 0, name: 'Phô mai cứng: cheddar, parmesan, gruyère', level: 'ok', why: 'Ăn được, kể cả loại làm từ sữa chưa tiệt trùng.' },
  { g: 0, name: 'Phô mai mềm đã tiệt trùng: mozzarella, feta, cottage, ricotta, mascarpone, paneer, phô mai kem, phô mai que, halloumi', level: 'ok', why: 'Ăn được nếu làm từ sữa đã tiệt trùng.' },
  { g: 0, name: 'Phô mai mềm có vỏ mốc trắng (brie, camembert) và phô mai xanh (gorgonzola, roquefort)', level: 'care', why: 'Có nguy cơ Listeria. Chỉ ăn khi đã nấu nóng bốc hơi (ví dụ nướng trên bánh).' },
  { g: 0, name: 'Bánh mì kẹp, salad đóng gói sẵn có phô mai, sữa', level: 'care', why: 'Có nguy cơ Listeria. Giữ lạnh và ăn trước hạn sử dụng.' },
  // Thịt
  { g: 1, name: 'Thịt gà, lợn, bò, vịt nấu chín kỹ (không còn hồng, không còn máu)', level: 'ok', why: 'Ăn được. Thịt xay, xúc xích, chả phải chín đều cả bên trong.' },
  { g: 1, name: 'Thịt sống hoặc tái: phở tái, bò tái chanh, bò bít tết lòng đào, thịt chưa chín', level: 'avoid', why: 'Thịt sống hoặc chưa chín có nguy cơ nhiễm Toxoplasma, có thể gây sảy thai. Chọn món nấu chín kỹ.' },
  { g: 1, name: 'Nem chua, nem chạo sống và các món thịt sống lên men', level: 'avoid', why: 'Theo nguyên tắc tránh thịt sống hoặc chưa nấu chín (Toxoplasma, Listeria).' },
  { g: 1, name: 'Tiết canh và món máu động vật sống', level: 'avoid', why: 'Là món sống từ động vật; áp dụng nguyên tắc tránh thịt sống hoặc chưa nấu chín.' },
  { g: 1, name: 'Gan và món từ gan (gan xào, pate gan, xúc xích gan)', level: 'avoid', why: 'Gan rất nhiều vitamin A, quá nhiều vitamin A có thể gây hại cho thai.' },
  { g: 1, name: 'Thịt nguội ăn liền: giăm bông, gà nguội, chả lụa đóng gói', level: 'care', why: 'Có nguy cơ Listeria. Giữ lạnh, ăn trước hạn sử dụng.' },
  { g: 1, name: 'Thịt muối, xông khói ăn nguội: salami, chorizo, prosciutto, lạp xưởng', level: 'care', why: 'Có nguy cơ Listeria và Toxoplasma. Nấu đến khi nóng bốc hơi rồi mới ăn.' },
  { g: 1, name: 'Pate thịt (không phải gan)', level: 'care', why: 'Giữ lạnh, ăn trước hạn sử dụng. Pate gan thì nên tránh.' },
  { g: 1, name: 'Thịt thú rừng săn bắn (chim trĩ, gà gô, hươu nai…)', level: 'avoid', why: 'Có thể lẫn chì từ đạn săn.' },
  { g: 1, name: 'Thịt đóng hộp', level: 'ok', why: 'Ăn được.' },
  // Trứng
  { g: 2, name: 'Trứng gà luộc chín kỹ (lòng trắng và lòng đỏ đều đặc)', level: 'ok', why: 'Ăn được. Trứng nấu chín kỹ an toàn.' },
  { g: 2, name: 'Trứng lòng đào, trứng sống, món có trứng sống (mayonnaise tự làm, tiramisu, trứng gà ốp la lòng đỏ chảy)', level: 'avoid', why: 'Nguy cơ Salmonella gây ngộ độc thức ăn. NHS chỉ cho phép ăn trứng sống với loại trứng có chứng nhận an toàn của Anh (British Lion), không áp dụng cho trứng bán ở Việt Nam, nên hãy nấu chín kỹ.' },
  { g: 2, name: 'Trứng vịt, trứng ngỗng, trứng cút sống hoặc chưa chín; hột vịt lộn chưa chín kỹ', level: 'avoid', why: 'Trứng vịt, ngỗng, cút phải nấu chín kỹ.' },
  // Cá, hải sản
  { g: 3, name: 'Cá và hải sản nấu chín: tôm, cua, mực, nghêu, sò, hến, ghẹ', level: 'ok', why: 'Ăn được khi nấu chín. Nên ăn 2 phần cá mỗi tuần.' },
  { g: 3, name: 'Cá béo: cá hồi, cá thu, cá mòi, cá trích, cá hồi vân', level: 'limit', why: 'Tốt cho thai nhưng không quá 2 phần mỗi tuần vì có thể chứa chất ô nhiễm.' },
  { g: 3, name: 'Cá ngừ', level: 'limit', why: 'Không quá 4 hộp cá ngừ hoặc 2 miếng cá ngừ tươi mỗi tuần (thủy ngân).' },
  { g: 3, name: 'Cá kiếm, cá mập, cá cờ (cá marlin)', level: 'avoid', why: 'NHS khuyên tránh hẳn các loại cá này.' },
  { g: 3, name: 'Cá sống, gỏi cá, sashimi, sushi cá sống (kể cả cá đã cấp đông)', level: 'avoid', why: 'Nguy cơ Listeria và ký sinh trùng. Sushi làm từ cá hoặc hải sản đã nấu chín thì ăn được.' },
  { g: 3, name: 'Hải sản sống: hàu sống, sò sống, tôm sống', level: 'avoid', why: 'Có thể chứa vi khuẩn, virus hoặc độc tố gây ngộ độc thức ăn.' },
  { g: 3, name: 'Cá hồi xông khói, cá muối ăn nguội; tôm luộc sẵn ăn lạnh', level: 'care', why: 'Nguy cơ Listeria. Nấu đến khi nóng bốc hơi rồi mới ăn.' },
  // Đồ uống
  { g: 4, name: 'Cà phê, trà, nước ngọt có ga, nước tăng lực, sô-cô-la', level: 'limit', why: 'Tổng caffeine không quá 200 mg mỗi ngày. Ước tính: 1 cốc cà phê hòa tan ~100 mg, 1 cốc trà (đen hoặc xanh) ~75 mg, 1 lon cola ~40 mg, 1 lon nước tăng lực 250 ml ~80 mg, 50 g sô-cô-la đen dưới 25 mg. Cà phê pha phin, cà phê quán có thể nhiều hơn. Caffeine nhiều liên quan đến tăng nguy cơ sảy thai và thai chết lưu.', caffeine: true },
  { g: 4, name: 'Rượu, bia (kể cả lượng ít)', level: 'avoid', why: 'An toàn nhất là không uống. Rượu có thể gây hại lâu dài cho bé.' },
  { g: 4, name: 'Trà thảo mộc (bạc hà, hoa cúc…)', level: 'limit', why: 'Không quá 4 cốc mỗi ngày vì chưa có nhiều nghiên cứu ở bà bầu.' },
  { g: 4, name: 'Trà có cam thảo (rễ cam thảo)', level: 'avoid', why: 'Có thể ảnh hưởng đến sự phát triển của bé.' },
  // Rau, quả, hạt
  { g: 5, name: 'Rau, củ, quả các loại (rửa sạch)', level: 'ok', why: 'Ăn được. Rửa thật sạch vì đất có thể chứa Toxoplasma.' },
  { g: 5, name: 'Rau sống, salad, rau thơm ăn kèm', level: 'care', why: 'Rửa thật kỹ trước khi ăn.' },
  { g: 5, name: 'Nấm kim châm', level: 'care', why: 'Phải nấu chín kỹ (nguy cơ Listeria). Không ăn kiểu nhúng sơ.' },
  { g: 5, name: 'Hoa quả cắt sẵn, đóng hộp nhựa (dưa lưới, dưa hấu cắt sẵn…)', level: 'care', why: 'Giữ lạnh, ăn trước hạn sử dụng.' },
  { g: 5, name: 'Lạc (đậu phộng) và các loại hạt', level: 'ok', why: 'Ăn được, trừ khi bị dị ứng hoặc bác sĩ dặn khác.' },
];
export const FOOD_AFTER = 'Lỡ ăn món nên tránh: một lượng nhỏ thường không ảnh hưởng đến bé nếu mẹ không bị ốm. Đi khám ngay nếu thấy mệt sau khi ăn, nôn hoặc tiêu chảy quá 48 giờ.';
export function searchFoods(q, group = -1) {
  const s = norm(q);
  return FOODS.filter((f) => (group < 0 || f.g === group) && (!s || norm(f.name + ' ' + f.why).includes(s)));
}
// Bỏ dấu tiếng Việt để tìm kiếm không phân biệt dấu
export function norm(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').trim();
}

// ===================== Ăn uống mỗi ngày (NHS) =====================
export const DIET_TIPS = [
  'Không cần "ăn cho hai người", kể cả khi mang song thai. Mẹ có thể thấy đói hơn bình thường.',
  'Ăn sáng mỗi ngày để tránh ăn vặt nhiều đường, nhiều mỡ.',
  'Ít nhất 5 phần rau quả mỗi ngày, đa dạng loại (tươi, đông lạnh, đóng hộp, sấy khô đều được).',
  'Tinh bột chiếm hơn 1/3 lượng thức ăn; ưu tiên loại nguyên cám: gạo lứt, bánh mì nguyên cám, khoai còn vỏ.',
  'Ăn chất đạm mỗi ngày: đậu, cá, trứng, thịt nạc (không ăn gan), gia cầm bỏ da, các loại hạt.',
  '2 phần cá mỗi tuần, trong đó 1 phần là cá béo (cá hồi, cá thu, cá mòi).',
  'Sữa, sữa chua, phô mai cung cấp canxi; nên chọn loại ít béo, ít đường. Sữa đậu nành không đường có bổ sung canxi cũng được.',
  'Hạn chế đồ nhiều mỡ, nhiều đường: bánh ngọt, kem, bim bim, nước ngọt có ga.',
  'Uống axit folic theo hướng dẫn (xem lịch khám).',
];
export const DIET_SAFETY = [
  'Rửa tay, dao thớt sau khi chạm vào đồ sống.',
  'Để riêng đồ sống và đồ ăn liền; dùng dao, thớt riêng cho thịt sống.',
  'Hâm đồ ăn sẵn đến khi nóng bốc hơi đều bên trong.',
  'Không ăn đồ quá hạn sử dụng.',
];
export const SNACKS = [
  'Bánh mì kẹp nhỏ với phô mai, thịt nạc, cá ngừ hoặc cá hồi nghiền và rau',
  'Cà rốt, dưa chuột thái que',
  'Sữa chua ít đường, sữa chua không đường ăn với trái cây',
  'Mơ, sung, mận sấy',
  'Súp rau, súp đậu',
  'Một bát nhỏ ngũ cốc không đường hoặc cháo yến mạch với sữa',
  'Một cốc sữa',
  'Trái cây tươi',
  'Đậu sốt cà chua với bánh mì nướng, hoặc một củ khoai lang, khoai tây nhỏ',
];
// Gợi ý 5 bữa theo nguyên tắc NHS (ví dụ minh hoạ, không phải chỉ định ăn uống)
export const SAMPLE_MENU = [
  { meal: 'Bữa sáng', items: 'Phở gà hoặc bún bò chín (không tái) + 1 quả chuối' },
  { meal: 'Bữa phụ sáng', items: 'Sữa chua ít đường + một nắm hạt' },
  { meal: 'Bữa trưa', items: 'Cơm (có thể trộn gạo lứt) + cá thu sốt cà chua + rau muống luộc + canh bí' },
  { meal: 'Bữa phụ chiều', items: 'Một cốc sữa + vài lát dưa chuột, cà rốt' },
  { meal: 'Bữa tối', items: 'Cơm + thịt gà rang gừng chín kỹ + đậu phụ sốt cà + cải xanh xào + trái cây tráng miệng' },
];
export const DIET_CHECK = [
  { id: 'veg', label: 'Đủ 5 phần rau quả' },
  { id: 'starch', label: 'Có tinh bột (ưu tiên nguyên cám)' },
  { id: 'protein', label: 'Có chất đạm (thịt nạc, cá, trứng chín, đậu)' },
  { id: 'dairy', label: 'Có sữa hoặc chế phẩm từ sữa' },
  { id: 'caffeine', label: 'Caffeine dưới 200 mg' },
  { id: 'folic', label: 'Đã uống thuốc/vitamin theo đơn' },
];

// ===================== Đọc phiếu siêu âm =====================
export const SCAN_TERMS = [
  { k: 'CRL', name: 'Chiều dài đầu mông', unit: 'mm', what: 'Đo từ đỉnh đầu đến mông, dùng ở 3 tháng đầu để tính tuổi thai.' },
  { k: 'NT', name: 'Độ mờ da gáy (khoảng sáng sau gáy)', unit: 'mm', what: 'Đo ở tuần 11–13 tuần 6 ngày, là một phần của sàng lọc Down, Edwards, Patau.' },
  { k: 'BPD', name: 'Đường kính lưỡng đỉnh', unit: 'mm', what: 'Bề ngang đầu bé, từ xương đỉnh bên này sang bên kia.', metric: 'bpd' },
  { k: 'HC', name: 'Chu vi đầu', unit: 'mm', what: 'Vòng đầu của bé.', metric: 'hc' },
  { k: 'AC', name: 'Chu vi bụng', unit: 'mm', what: 'Vòng bụng của bé.', metric: 'ac' },
  { k: 'FL', name: 'Chiều dài xương đùi', unit: 'mm', what: 'Chiều dài xương đùi của bé.', metric: 'fl' },
  { k: 'EFW', name: 'Cân nặng ước tính', unit: 'g', what: 'Máy tính từ BPD, HC, AC, FL theo một công thức (thường là Hadlock), nên luôn có sai số so với cân nặng thật.', metric: 'efw' },
  { k: 'GA', name: 'Tuổi thai', unit: 'tuần + ngày', what: 'Tuổi thai máy tính theo số đo. Tuổi thai dùng để theo dõi là tuổi đã tính từ lần siêu âm đầu (11–14 tuần), không đổi theo từng lần đo.' },
  { k: 'EDD', name: 'Ngày dự sinh', unit: 'ngày', what: 'Mốc 40 tuần. Song thai 2 bánh nhau thường được đề nghị sinh chủ động ở tuần 37.' },
  { k: 'FHR', name: 'Nhịp tim thai', unit: 'nhịp/phút', what: 'Số nhịp tim của từng bé trong một phút.' },
  { k: 'AFI / SDP', name: 'Chỉ số nước ối / khoang ối lớn nhất', unit: 'mm', what: 'Lượng nước ối. Song thai 2 túi ối thì mỗi túi được đánh giá riêng.' },
  { k: 'Ngôi thai', name: 'Tư thế bé', unit: '', what: 'Ngôi đầu (đầu quay xuống), ngôi mông, ngôi ngang. Ngôi của bé thứ nhất (gần cổ tử cung) ảnh hưởng đến cách sinh.' },
  { k: 'Bánh nhau', name: 'Vị trí và số bánh nhau', unit: '', what: 'DCDA: 2 bánh nhau, 2 túi ối. Thường xác định ở lần siêu âm 11–14 tuần.' },
  { k: 'CL', name: 'Chiều dài cổ tử cung', unit: 'mm', what: 'Đo qua siêu âm đầu dò âm đạo, thường trong tuần 16–24. Cổ tử cung ngắn dưới 25 mm liên quan đến tăng nguy cơ sinh non.' },
];
// Phiếu mẫu (số minh hoạ, không phải của bé nào)
export const SAMPLE_SHEET = [['BPD', '74 mm'], ['HC', '268 mm'], ['AC', '240 mm'], ['FL', '54 mm'], ['EFW', '1.290 g'], ['GA', '29 tuần 2 ngày'], ['FHR', '145 nhịp/phút'], ['SDP', '52 mm']];

// ===================== Beta hCG (Cleveland Clinic) =====================
export const HCG_TABLE = [
  ['3', '5 – 50'], ['4', '5 – 426'], ['5', '18 – 7.340'], ['6', '1.080 – 56.500'], ['7 – 8', '7.650 – 229.000'],
  ['9 – 12', '25.700 – 288.000'], ['13 – 16', '13.300 – 254.000'], ['17 – 24', '4.060 – 165.400'], ['25 – 40', '3.640 – 117.000'],
];
export const HCG_FACTS = [
  'hCG là hormone do bánh nhau tiết ra; que thử thai và xét nghiệm máu đều đo hormone này. Đơn vị: mIU/mL.',
  'Mức trên 25 mIU/mL thường nghĩa là có thai, nhưng không chắc chắn hoàn toàn.',
  'Trong 8–10 tuần đầu, hCG tăng nhanh, gần gấp đôi sau mỗi khoảng 3 ngày. hCG cao nhất khoảng tuần 10, sau đó giảm dần đến khi sinh.',
  'Mang song thai có thể làm hCG cao hơn.',
  'Khoảng tham khảo rất rộng. Điều quan trọng là hCG thay đổi thế nào qua các lần thử, không phải một con số đơn lẻ. Thai khỏe vẫn có thể có hCG thấp hơn trung bình.',
  'Tuổi thai và số thai được xác định bằng siêu âm, không dựa vào hCG.',
];
// Thời gian tăng gấp đôi (giờ) giữa 2 lần thử: Δt × ln2 / ln(v2/v1). Chỉ là phép tính, không phải đánh giá.
export function hcgDoubling(v1, d1, v2, d2) {
  v1 = Number(v1); v2 = Number(v2);
  if (!(v1 > 0) || !(v2 > 0) || !d1 || !d2) return null;
  const hours = (new Date(d2 + 'T12:00') - new Date(d1 + 'T12:00')) / 3600000;
  if (!(hours > 0)) return null;
  const ratio = v2 / v1;
  const pct = Math.round((ratio - 1) * 100);
  const dbl = ratio > 1 ? Math.round((hours * Math.LN2) / Math.log(ratio)) : null;
  return { hours: Math.round(hours), ratio: Math.round(ratio * 100) / 100, pct, doublingHours: dbl };
}

// ===================== Xét nghiệm máu thường gặp =====================
export const BLOOD_TESTS = [
  { name: 'Nhóm máu, yếu tố Rh', when: 'Lần khám đầu; kiểm tra lại khoảng tuần 28', what: 'Biết nhóm máu của mẹ để chuẩn bị khi cần truyền máu, và biết mẹ Rh âm để bác sĩ có hướng xử trí.', src: ['nhsAppts'] },
  { name: 'Công thức máu (Hemoglobin, sắt)', when: 'Lần khám đầu và khoảng tuần 28', what: 'Kiểm tra thiếu máu. Ngưỡng thiếu máu và cách bổ sung sắt do bác sĩ đánh giá theo phiếu kết quả.', src: ['nhsAppts'] },
  { name: 'Viêm gan B, HIV, giang mai', when: 'Thường trong tuần 8–12, tốt nhất trước tuần 10', what: 'Phát hiện sớm để điều trị và giảm nguy cơ lây sang con. Có kết quả dương tính thì được chuyển bác sĩ chuyên khoa.', src: ['nhsHbv', 'nhsScreen'] },
  { name: 'Bệnh hồng cầu hình liềm, thalassemia (tan máu bẩm sinh)', when: 'Thường trước tuần 10', what: 'Sàng lọc bệnh máu di truyền.', src: ['nhsScreen'] },
  { name: 'Double test (PAPP-A, free β-hCG) + độ mờ da gáy', when: 'Tuần 11 – 13 tuần 6 ngày', what: 'Sàng lọc nguy cơ Down, Edwards, Patau. Kết quả là "nguy cơ cao/thấp", không phải chẩn đoán.', src: ['byt1807', 'nhsScreen'] },
  { name: 'NIPT', when: 'Từ tuần 10', what: 'Xét nghiệm ADN thai trong máu mẹ để sàng lọc lệch bội; hỏi bác sĩ về độ chính xác với song thai.', src: ['byt1807'] },
  { name: 'Triple test / quadruple test', when: 'Tuần 15–22 (tốt nhất 16–18)', what: 'Sàng lọc quý 2 khi chưa làm sàng lọc quý 1 hoặc theo chỉ định.', src: ['byt1807', 'nhsScreen'] },
  { name: 'Nghiệm pháp dung nạp 75 g glucose (OGTT)', when: 'Tuần 24–28', what: 'Chẩn đoán tiểu đường thai kỳ khi có từ 1 giá trị đạt ngưỡng: lúc đói ≥ 5,1 mmol/L (92 mg/dL), sau 1 giờ ≥ 10,0 mmol/L (180 mg/dL), sau 2 giờ ≥ 8,5 mmol/L (153 mg/dL).', src: ['byt1470'] },
  { name: 'Tổng phân tích nước tiểu (đạm niệu)', when: 'Mỗi lần khám', what: 'Cùng với đo huyết áp để phát hiện sớm tiền sản giật.', src: ['ng137'] },
];

// ===================== Nguy cơ sinh non (NHS) =====================
export const PRETERM_FACTORS = [
  { id: 'twins', label: 'Mang song thai hoặc đa thai', fixed: true },
  { id: 'prev34', label: 'Từng sinh con trước 34 tuần' },
  { id: 'miscarriage16', label: 'Từng sảy thai từ tuần 16 trở đi' },
  { id: 'waters', label: 'Lần mang thai trước bị vỡ ối trước 37 tuần' },
  { id: 'cervixInjury', label: 'Từng bị tổn thương hoặc phẫu thuật cổ tử cung' },
  { id: 'shortCervix', label: 'Siêu âm cho thấy cổ tử cung ngắn dưới 25 mm' },
];
export const PRETERM_FACTS = [
  'Sinh non là sinh trước 37 tuần. Song thai thường sinh sớm hơn thai đơn; khoảng 6/10 ca song thai sinh trước 37 tuần.',
  'Chiều dài cổ tử cung được đo qua siêu âm đầu dò âm đạo, thường trong khoảng tuần 16–24 (lịch của app: 16–20 tuần).',
  'Nếu có nguy cơ cao, bác sĩ có thể đề nghị thuốc progesterone đặt âm đạo hoặc khâu cổ tử cung; các biện pháp này thường bắt đầu trước tuần 24.',
  'Gọi bác sĩ hoặc bệnh viện ngay nếu trước 37 tuần có: gò hoặc co thắt đều đặn, đau như đau bụng kinh, ra nước ở âm đạo (rỉ hoặc ồ ạt), đau lưng khác thường. Không chắc thì cứ gọi.',
];
export function pretermSummary(answers = {}) {
  const extra = PRETERM_FACTORS.filter((f) => !f.fixed && answers[f.id]);
  return {
    extra,
    text: extra.length
      ? `Ngoài song thai, mẹ có thêm ${extra.length} yếu tố nguy cơ. Hãy báo bác sĩ ở lần khám tới để bác sĩ cân nhắc đo cổ tử cung và biện pháp dự phòng.`
      : 'Song thai đã là một yếu tố nguy cơ sinh non. Hãy giữ đúng lịch đo cổ tử cung và nắm rõ các dấu hiệu sinh non bên dưới.',
  };
}

// ===================== Bé lớn bằng gì =====================
// So sánh minh hoạ theo cân nặng ước tính trung vị song thai (Grantz 2016). Cân nặng đồ vật là ước lượng thông thường.
export const SIZE_ITEMS = [
  [130, 'quả chuối tiêu', '🍌'], [200, 'quả cam', '🍊'], [300, 'quả xoài', '🥭'], [450, 'bắp ngô to', '🌽'],
  [650, 'quả đu đủ nhỏ', '🥭'], [900, 'quả dứa', '🍍'], [1300, 'bắp cải', '🥬'], [1800, 'quả bưởi to', '🍈'],
  [2400, 'quả dưa hấu nhỏ', '🍉'], [3200, 'quả bí đỏ', '🎃'],
];
export function sizeFor(efw) {
  const v = Number(efw);
  if (!(v > 0)) return null;
  let best = SIZE_ITEMS[0];
  for (const it of SIZE_ITEMS) if (Math.abs(Math.log(it[0] / v)) < Math.abs(Math.log(best[0] / v))) best = it;
  return { grams: best[0], name: best[1], icon: best[2] };
}

// ===================== Nhật ký =====================
export const MOODS = [
  { id: 'happy', label: 'Vui', color: '#d9b43a' }, { id: 'calm', label: 'Bình yên', color: '#3cc2b4' },
  { id: 'tired', label: 'Mệt', color: '#d98a4a' }, { id: 'worried', label: 'Lo lắng', color: '#8a5cd0' },
  { id: 'sad', label: 'Buồn', color: '#4a86d9' },
];

// ===================== Cẩm nang =====================
// Mỗi bài: tóm tắt từ nguồn ghi ở `src` (khoá trong SOURCES của core.js hoặc REFS ở trên).
export const GUIDE_SECTIONS = [
  { id: 'q1', title: 'Quý 1 · tuần 1–13', desc: 'Khám đầu, sàng lọc, axit folic' },
  { id: 'q2', title: 'Quý 2 · tuần 14–27', desc: 'Hình thái, cổ tử cung, tiểu đường thai kỳ, cử động thai' },
  { id: 'q3', title: 'Quý 3 · tuần 28–sinh', desc: 'Tiền sản giật, sinh non, kế hoạch sinh' },
  { id: 'twins', title: 'Song thai 2 bánh nhau', desc: 'DCDA là gì, theo dõi tăng trưởng, vì sao sinh sớm' },
  { id: 'all', title: 'Mọi giai đoạn', desc: 'Ăn uống an toàn, caffeine, rượu, máy nghe tim thai' },
];
export const ARTICLES = [
  { id: 'a-booking', sec: 'q1', title: 'Lần khám đầu và các xét nghiệm sàng lọc', src: ['nhsAppts', 'nhsScreen', 'nhsHbv', 'byt1807'], body: [
    'Lần khám đầu thường trong tuần 8–12: đo huyết áp, thử nước tiểu, xét nghiệm máu (nhóm máu, thiếu máu…), tư vấn các xét nghiệm sàng lọc.',
    'Xét nghiệm viêm gan B, HIV, giang mai nên làm càng sớm càng tốt, lý tưởng trước tuần 10. Sàng lọc bệnh máu di truyền (thalassemia) thường trước tuần 10.',
    'Sàng lọc Down, Edwards, Patau: double test kết hợp đo độ mờ da gáy ở tuần 11 – 13 tuần 6 ngày, hoặc NIPT từ tuần 10. Kết quả sàng lọc cho biết nguy cơ, không phải chẩn đoán.',
  ] },
  { id: 'a-folic', sec: 'q1', title: 'Axit folic', src: ['nhsVit'], body: [
    'Uống 400 microgam axit folic mỗi ngày từ trước khi có thai đến hết tuần 12 để giảm nguy cơ dị tật ống thần kinh.',
    'Người có nguy cơ cao có thể được bác sĩ cho liều 5 mg. Chỉ dùng liều theo đơn của bác sĩ.',
  ] },
  { id: 'a-scan12', sec: 'q1', title: 'Siêu âm 11–14 tuần với song thai', src: ['ng137', 'nhsTwins'], body: [
    'Lần siêu âm này dùng để tính tuổi thai và xác định loại bánh nhau: 2 bánh nhau, 2 túi ối (DCDA) hay chung bánh nhau.',
    'Biết loại bánh nhau rất quan trọng vì quyết định lịch theo dõi. Song thai 2 bánh nhau được siêu âm theo lịch ở tuần 20, 24, 28, 32, 36.',
  ] },
  { id: 'a-move', sec: 'q2', title: 'Cử động thai: khi nào cảm nhận, khi nào cần gọi', src: ['nhsMove'], body: [
    'Đa số mẹ bắt đầu cảm nhận bé cử động trong khoảng tuần 16–24; con đầu có thể sau tuần 20. Nếu đến tuần 24 vẫn chưa thấy, hãy báo bác sĩ.',
    'Không có số lần cử động "chuẩn" mỗi ngày, cũng không cần đếm cú đạp. Hãy làm quen với nhịp cử động thường ngày của các bé.',
    'Gọi bệnh viện ngay nếu bé cử động ít hơn thường lệ, không thấy bé cử động, hoặc kiểu cử động thay đổi. Đừng đợi đến hôm sau, kể cả lúc nửa đêm.',
    'Bé vẫn cử động cho đến khi chuyển dạ và cả trong lúc chuyển dạ.',
  ] },
  { id: 'a-cervix', sec: 'q2', title: 'Đo chiều dài cổ tử cung', src: ['ng137', 'nhsPrem'], body: [
    'Với song thai 2 bánh nhau, cổ tử cung được đo một lần trong khoảng tuần 16–20 qua siêu âm đầu dò âm đạo.',
    'Cổ tử cung ngắn dưới 25 mm liên quan đến tăng nguy cơ sinh non. Khi đó bác sĩ có thể cho progesterone; các biện pháp dự phòng thường bắt đầu trước tuần 24.',
  ] },
  { id: 'a-gdm', sec: 'q2', title: 'Tiểu đường thai kỳ', src: ['byt1470'], body: [
    'Bộ Y tế hướng dẫn tầm soát cho mọi thai phụ từ tuần 24 đến 28 bằng nghiệm pháp 75 g glucose: nhịn ăn, lấy máu lúc đói, uống 75 g glucose, lấy máu sau 1 giờ và 2 giờ.',
    'Chẩn đoán khi có từ 1 giá trị đạt ngưỡng: lúc đói ≥ 5,1 mmol/L, sau 1 giờ ≥ 10,0 mmol/L, sau 2 giờ ≥ 8,5 mmol/L.',
    'Mẹ có nguy cơ cao được xét nghiệm đường huyết sớm hơn, ngay từ lần khám đầu.',
  ] },
  { id: 'a-pre', sec: 'q3', title: 'Dấu hiệu tiền sản giật', src: ['nhsPre', 'ng133'], body: [
    'Mỗi lần khám đều đo huyết áp và thử đạm nước tiểu để phát hiện sớm tiền sản giật.',
    'Huyết áp từ 140/90 trở lên là tăng huyết áp; trên 160/110 là rất cao, cần liên hệ bệnh viện ngay.',
    'Đi khám ngay nếu có: đau đầu dữ dội không đỡ khi uống thuốc giảm đau, nhìn mờ hoặc thấy chớp sáng, đau ngay dưới xương sườn, phù đột ngột ở mặt, tay, chân, nôn, cảm thấy rất không khỏe.',
  ] },
  { id: 'a-preterm', sec: 'q3', title: 'Dấu hiệu sinh non', src: ['nhsPrem'], body: [
    'Sinh non là sinh trước 37 tuần. Song thai thường sinh sớm hơn thai đơn.',
    'Gọi ngay nếu trước 37 tuần có: gò hoặc co thắt đều đặn, đau như đau bụng kinh, ra nước ở âm đạo (rỉ hoặc ồ ạt), đau lưng khác thường.',
    'Nếu sinh non, mẹ có thể được tiêm steroid để hỗ trợ phổi của bé, và bé cần được chăm sóc ở khoa sơ sinh.',
  ] },
  { id: 'a-birth', sec: 'q3', title: 'Kế hoạch sinh với song thai 2 bánh nhau', src: ['ng137', 'nhsTwins'], body: [
    'Song thai 2 bánh nhau không biến chứng thường được đề nghị sinh chủ động ở tuần 37+0; để quá 37+6 làm tăng nguy cơ thai chết lưu.',
    'Sinh thường và mổ lấy thai đều an toàn nếu: thai qua 32 tuần, bé thứ nhất ngôi đầu, hai bé không chênh lệch nhiều và không có chống chỉ định chuyển dạ.',
    'Bàn kế hoạch sinh với bác sĩ ở lần khám tuần 34. Cách sinh cuối cùng do bác sĩ quyết định.',
  ] },
  { id: 'a-dcda', sec: 'twins', title: 'Song thai 2 bánh nhau (DCDA) là gì', src: ['ng137', 'nhsTwins'], body: [
    'DCDA nghĩa là mỗi bé có bánh nhau và túi ối riêng.',
    'Hội chứng truyền máu song thai (TTTS) chỉ xảy ra khi hai bé chung bánh nhau, nên không áp dụng cho DCDA.',
    'Từ tuần 24, mỗi lần siêu âm đo tăng trưởng từng bé, các lần cách nhau không quá 4 tuần.',
  ] },
  { id: 'a-disc', sec: 'twins', title: 'Chênh lệch cân nặng hai bé', src: ['ng137'], body: [
    'Chênh lệch = (bé lớn − bé nhỏ) ÷ bé lớn × 100.',
    'Từ 20% trở lên, hoặc có bé dưới bách phân vị 10, bác sĩ sẽ theo dõi sát hơn. App sẽ nhắc mẹ hỏi bác sĩ khi gặp hai trường hợp này.',
    'Kết quả chỉ để tham khảo; bác sĩ là người đánh giá.',
  ] },
  { id: 'a-early', sec: 'twins', title: 'Vì sao song thai thường sinh sớm', src: ['nhsTwins', 'nhsPrem'], body: [
    'Khoảng 6/10 ca song thai sinh trước 37 tuần. Song thai và đa thai là một yếu tố nguy cơ sinh non.',
    'Chuẩn bị sớm: túi đi sinh, đồ cho 2 bé, chọn bệnh viện có khoa sơ sinh. Xem mục Chuẩn bị cho 2 bé ở tab Thêm.',
  ] },
  { id: 'a-food', sec: 'all', title: 'Ăn uống an toàn khi mang thai', src: ['nhsFood', 'nhsDiet'], body: [
    'Tránh: sữa chưa tiệt trùng, thịt và hải sản sống hoặc tái, gan, cá kiếm, cá mập, cá cờ, rượu bia.',
    'Nấu chín kỹ: trứng (lòng đỏ đặc), thịt nguội, nấm kim châm, cá xông khói.',
    'Không cần "ăn cho hai người", kể cả song thai. Xem chi tiết ở tiện ích Tra cứu thực phẩm.',
  ] },
  { id: 'a-caffeine', sec: 'all', title: 'Caffeine và rượu', src: ['nhsFood'], body: [
    'Caffeine không quá 200 mg mỗi ngày: khoảng 2 cốc cà phê hòa tan, hoặc 2–3 cốc trà. Cà phê phin, cà phê quán có thể nhiều caffeine hơn.',
    'An toàn nhất là không uống rượu bia trong thai kỳ.',
  ] },
  { id: 'a-doppler', sec: 'all', title: 'Không dùng máy nghe tim thai tại nhà', src: ['nhsMove'], body: [
    'Máy nghe tim thai tại nhà (doppler) không phải cách đáng tin để kiểm tra sức khỏe bé. Nghe thấy tim thai không có nghĩa là bé khỏe.',
    'Khi bé cử động khác thường, hãy gọi bệnh viện thay vì tự nghe tim thai.',
  ] },
];

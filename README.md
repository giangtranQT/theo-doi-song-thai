# Theo dõi song thai (web)

Web theo dõi thai kỳ cho song thai 2 bánh nhau (DCDA). Giao diện tĩnh trên GitHub Pages, dữ liệu dùng chung qua Firebase (Firestore + Authentication email).

- `docs/` — toàn bộ trang web (đưa lên GitHub Pages)
  - `core.js` lõi tính toán (tuổi thai, lịch khám, chênh lệch cân nặng, huyết áp, file .ics)
  - `content.js` nội dung tra cứu có nguồn: thực phẩm, xét nghiệm máu, beta hCG, sinh non, phiếu siêu âm, cẩm nang
  - `photos.js` ảnh nhật ký, chỉ lưu trên máy (IndexedDB), không lên Firebase, không có trong file sao lưu
  - `store.js` lưu trữ: chế độ trên máy (localStorage) hoặc Firebase
  - `firebase-config.js` dán cấu hình web Firebase vào đây; để `null` là chế độ trên máy
  - `firestore.rules` quy tắc bảo mật, dán vào Firebase Console → Firestore → Rules
  - `vendor/firebase.js` Firebase JS SDK 13.4.0 đóng gói sẵn (esbuild)
  - `moi/` giao diện mới (v2, nền xanh, thanh bên trên máy tính, 6 mục: Hôm nay, Chỉ số các con, Ăn uống, Lịch khám, Hay dùng, Tiện ích). Dùng chung `store.js`, `core.js`, `growth.js`, `content.js`, `photos.js` và Firebase với app cũ nên thấy cùng dữ liệu. Mở tại `/moi/`. Điều hướng bằng `#` (ví dụ `#chi-so`, `#cong-cu/hcg`).
- `build/` — test (`node build/test-core.mjs`), test giao diện (`node build/e2e.mjs`), tạo icon, đóng gói Firebase

Nguồn y khoa ghi trong `core.js` (SOURCES). App không thay thế bác sĩ.

// Ảnh nhật ký: chỉ lưu trên máy này (IndexedDB), không tải lên Firebase, không nằm trong file sao lưu.
const DB = 'songthai-photos', STORE = 'photos';
let dbp = null;
function db() {
  if (!dbp) dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}
function tx(mode, fn) {
  return db().then((d) => new Promise((res, rej) => {
    const t = d.transaction(STORE, mode); const req = fn(t.objectStore(STORE));
    t.oncomplete = () => res(req && req.result); t.onerror = () => rej(t.error);
  }));
}
export const putPhoto = (id, blob) => tx('readwrite', (s) => s.put(blob, id));
export const getPhoto = (id) => tx('readonly', (s) => s.get(id));
export const delPhoto = (id) => tx('readwrite', (s) => s.delete(id));

// Thu nhỏ ảnh về cạnh dài tối đa `max` px, nén JPEG để tiết kiệm bộ nhớ máy
export async function shrink(file, max = 1280, q = 0.8) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res) => c.toBlob(res, 'image/jpeg', q));
}

// Gắn ảnh vào các <img data-photo="id"> sau mỗi lần vẽ lại màn hình
const urls = new Map();
export async function hydrate(root) {
  for (const img of root.querySelectorAll('img[data-photo]')) {
    const id = img.dataset.photo;
    if (!urls.has(id)) {
      const b = await getPhoto(id).catch(() => null);
      urls.set(id, b ? URL.createObjectURL(b) : '');
    }
    const u = urls.get(id);
    if (u) img.src = u; else img.closest('.ph')?.classList.add('missing');
  }
}
export function forget(id) { const u = urls.get(id); if (u) URL.revokeObjectURL(u); urls.delete(id); }

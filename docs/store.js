// Lớp lưu trữ: cùng một giao diện cho chế độ "trên máy" (localStorage) và "đám mây" (Firebase).
import { applyPaths } from './core.js';

const LOCAL_KEY = 'songthai.v1';

function emptyFamily() {
  return { profile: {}, appts: {}, meds: {}, checklist: {}, invites: [], members: [], memberEmails: [] };
}

// ================= Chế độ trên máy =================
export function createLocalStore() {
  let data = load();
  let famCb = null, entCb = null;
  function load() {
    try { return JSON.parse(localStorage.getItem(LOCAL_KEY)) || { family: null, entries: {} }; }
    catch { return { family: null, entries: {} }; }
  }
  function save() { localStorage.setItem(LOCAL_KEY, JSON.stringify(data)); }
  function emit() { famCb && famCb(data.family); entCb && entCb(entriesList()); }
  function entriesList() { return Object.entries(data.entries || {}).map(([id, e]) => ({ id, ...e })); }
  return {
    mode: 'local',
    user: { uid: 'local', email: '', emailVerified: true },
    onAuth(cb) { cb(this.user); return () => {}; },
    async findFamily() { return { memberOf: data.family ? [{ fid: 'local', owner: true }] : [], invite: null }; },
    async createFamily(profile) { data.family = { ...emptyFamily(), profile }; save(); return 'local'; },
    open(fid, onFamily, onEntries) { famCb = onFamily; entCb = onEntries; emit(); return () => { famCb = entCb = null; }; },
    async updateFamily(patch) { applyPaths(data.family, patch); save(); emit(); },
    async saveEntry(id, e) { data.entries[id] = e; save(); emit(); },
    async deleteEntry(id) { delete data.entries[id]; save(); emit(); },
    async exportAll() { return { version: 1, family: data.family, entries: data.entries }; },
    async importAll(json) {
      const fam = json.family || emptyFamily();
      data = { family: { ...emptyFamily(), ...fam, members: [], memberEmails: [], invites: [] }, entries: json.entries || {} };
      save(); emit();
    },
    async resetAll() { data = { family: null, entries: {} }; save(); },
  };
}

// ================= Chế độ đám mây (Firebase) =================
export async function createCloudStore(config) {
  const fb = await import('./vendor/firebase.js');
  const app = fb.initializeApp(config);
  const auth = fb.initializeAuth(app, { persistence: [fb.indexedDBLocalPersistence, fb.browserLocalPersistence] });
  let db;
  try { db = fb.initializeFirestore(app, { localCache: fb.persistentLocalCache({ tabManager: fb.persistentSingleTabManager() }) }); }
  catch { db = fb.initializeFirestore(app, {}); }

  let fid = null;
  const famRef = () => fb.doc(db, 'families', fid);
  const entCol = () => fb.collection(db, 'families', fid, 'entries');
  const lc = (s) => String(s || '').trim().toLowerCase();
  // Link trong email xác minh đưa người dùng quay lại app (cần tên miền nằm trong Authorized domains)
  async function sendVerify(user) {
    try { await fb.sendEmailVerification(user, { url: location.origin + location.pathname }); }
    catch (e) { if (String(e.code || '').includes('unauthorized-continue-uri') || String(e.code || '').includes('invalid-continue-uri')) await fb.sendEmailVerification(user); else throw e; }
  }

  const store = {
    mode: 'cloud',
    user: null,
    onAuth(cb) {
      return fb.onAuthStateChanged(auth, (u) => {
        store.user = u ? { uid: u.uid, email: lc(u.email), emailVerified: u.emailVerified } : null;
        cb(store.user);
      });
    },
    async signIn(email, pw) { await fb.signInWithEmailAndPassword(auth, lc(email), pw); },
    async signUp(email, pw) {
      const cred = await fb.createUserWithEmailAndPassword(auth, lc(email), pw);
      try { await sendVerify(cred.user); } catch {}
    },
    async resendVerify() { if (auth.currentUser) await sendVerify(auth.currentUser); },
    async reloadUser() {
      if (!auth.currentUser) return null;
      await auth.currentUser.reload();
      // Lấy token mới để quy tắc bảo mật thấy email_verified = true
      await auth.currentUser.getIdToken(true);
      const u = auth.currentUser;
      store.user = { uid: u.uid, email: lc(u.email), emailVerified: u.emailVerified };
      return store.user;
    },
    async resetPw(email) { await fb.sendPasswordResetEmail(auth, lc(email)); },
    async signOut() { await fb.signOut(auth); fid = null; },

    async findFamily() {
      const u = store.user;
      const mine = await fb.getDocs(fb.query(fb.collection(db, 'families'), fb.where('members', 'array-contains', u.uid)));
      const memberOf = mine.docs.map((d) => ({ fid: d.id, owner: d.data().ownerUid === u.uid, ownerEmail: (d.data().memberEmails || [])[0] || '', name: (d.data().profile || {}).motherName || '' }));
      let invite = null;
      if (u.email && u.emailVerified) {
        try {
          const inv = await fb.getDocs(fb.query(fb.collection(db, 'families'), fb.where('invites', 'array-contains', u.email), fb.limit(1)));
          if (!inv.empty && !memberOf.some((m) => m.fid === inv.docs[0].id)) {
            const d = inv.docs[0].data();
            invite = { fid: inv.docs[0].id, ownerEmail: (d.memberEmails || [])[0] || '' };
          }
        } catch (e) { /* quy tắc chặn khi chưa xác minh */ }
      }
      return { memberOf, invite };
    },
    async deleteFamily(id) {
      const qs = await fb.getDocs(fb.collection(db, 'families', id, 'entries'));
      const docs = qs.docs;
      for (let i = 0; i < docs.length; i += 400) {
        const b = fb.writeBatch(db);
        docs.slice(i, i + 400).forEach((d) => b.delete(d.ref));
        await b.commit();
      }
      await fb.deleteDoc(fb.doc(db, 'families', id));
    },
    async createFamily(profile) {
      const u = store.user;
      fid = u.uid;
      await fb.setDoc(famRef(), { ...emptyFamily(), profile, members: [u.uid], memberEmails: [u.email], ownerUid: u.uid, createdAt: fb.serverTimestamp() });
      return fid;
    },
    async joinFamily(id) {
      const u = store.user;
      const ref = fb.doc(db, 'families', id);
      const snap = await fb.getDoc(ref);
      const d = snap.data();
      await fb.updateDoc(ref, {
        members: [...d.members, u.uid],
        memberEmails: [...(d.memberEmails || []), u.email],
        invites: (d.invites || []).filter((x) => x !== u.email),
      });
      return id;
    },
    open(id, onFamily, onEntries, onError) {
      fid = id;
      const u1 = fb.onSnapshot(famRef(), (s) => onFamily(s.exists() ? s.data() : null), (e) => onError && onError(e));
      const u2 = fb.onSnapshot(entCol(), (qs) => onEntries(qs.docs.map((d) => ({ id: d.id, ...d.data() }))), (e) => onError && onError(e));
      return () => { u1(); u2(); };
    },
    async updateFamily(patch) {
      const p = {};
      for (const [k, v] of Object.entries(patch)) p[k] = v === undefined ? fb.deleteField() : v;
      await fb.updateDoc(famRef(), p);
    },
    async saveEntry(id, e) { await fb.setDoc(fb.doc(db, 'families', fid, 'entries', id), e); },
    async deleteEntry(id) { await fb.deleteDoc(fb.doc(db, 'families', fid, 'entries', id)); },
    async exportAll() {
      const s = await fb.getDoc(famRef());
      const qs = await fb.getDocs(entCol());
      const fam = s.data() || {};
      delete fam.createdAt;
      const entries = {};
      qs.forEach((d) => { entries[d.id] = d.data(); });
      return { version: 1, family: fam, entries };
    },
    async importAll(json) {
      const fam = json.family || {};
      await fb.updateDoc(famRef(), {
        profile: fam.profile || {}, appts: fam.appts || {}, meds: fam.meds || {}, checklist: fam.checklist || {}, preterm: fam.preterm || {},
      });
      const ids = Object.entries(json.entries || {});
      for (let i = 0; i < ids.length; i += 400) {
        const b = fb.writeBatch(db);
        for (const [id, e] of ids.slice(i, i + 400)) b.set(fb.doc(db, 'families', fid, 'entries', id), e);
        await b.commit();
      }
    },
    async addInvite(email) { await fb.updateDoc(famRef(), { invites: fb.arrayUnion(lc(email)) }); },
    async removeInvite(email) { await fb.updateDoc(famRef(), { invites: fb.arrayRemove(lc(email)) }); },
  };
  return store;
}

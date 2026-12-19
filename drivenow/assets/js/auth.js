// ระบบสมัคร/เข้าสู่ระบบ/ออกจากระบบ (รหัสผ่านถูกจัดการโดย Firebase Auth ไม่เก็บเป็นข้อความธรรมดา)
import { auth, db } from './firebase-config.js';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged, updateProfile }
  from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';
import { demoMode } from './firebase-config.js';

const DEMO_USER_KEY = 'drivenow_demo_user';
const DEMO_ACCOUNTS_KEY = 'drivenow_demo_accounts';

function readJson(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
function writeJson(key, value) { localStorage.setItem(key, JSON.stringify(value)); }

function demoRegister({ name, email, phone, password }) {
  const accounts = readJson(DEMO_ACCOUNTS_KEY, []);
  if (accounts.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
    const err = new Error('อีเมลนี้ถูกใช้งานแล้ว'); err.code = 'auth/email-already-in-use'; throw err;
  }
  if (password.length < 6) { const err = new Error('รหัสผ่านสั้นเกินไป'); err.code = 'auth/weak-password'; throw err; }
  const user = { uid: 'demo-' + Date.now(), name, email, phone, role: 'user', status: 'active',
    password, demo: true };
  accounts.push(user); writeJson(DEMO_ACCOUNTS_KEY, accounts);
  const session = { uid:user.uid, name:user.name, email:user.email, phone:user.phone, role:user.role, demo:true };
  writeJson(DEMO_USER_KEY, session);
  return Promise.resolve(session);
}

function demoLogin(email, password) {
  const accounts = readJson(DEMO_ACCOUNTS_KEY, []);
  const defaults = [{ uid:'demo-admin', name:'ผู้ดูแลระบบ', email:'admin@drivenow.test', phone:'0800000000',
    role:'admin', password:'123456', demo:true }];
  const account = [...defaults, ...accounts].find((u) =>
    u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password);
  if (!account) { const err = new Error('ไม่ถูกต้อง'); err.code='auth/invalid-credential'; throw err; }
  const session = { uid:account.uid, name:account.name, email:account.email, phone:account.phone,
    role:account.role, demo:true };
  writeJson(DEMO_USER_KEY, session); return Promise.resolve({ user: session });
}

export async function register({ name, email, phone, password }) {
  if (demoMode) return demoRegister({ name, email, phone, password });
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(cred.user, { displayName: name });
  // role ถูกบังคับเป็น 'user' โดย Security Rules
  await setDoc(doc(db, 'users', cred.user.uid),
    { uid: cred.user.uid, name, email, phone, role: 'user', status: 'active', createdAt: serverTimestamp() });
  return cred.user;
}
export function login(email, password) {
  if (demoMode) return demoLogin(email, password);
  return signInWithEmailAndPassword(auth, email, password);
}
export const logout = () => {
  if (demoMode) { localStorage.removeItem(DEMO_USER_KEY); return Promise.resolve(); }
  return signOut(auth);
};

// ตรวจ Admin จาก Custom Claim ที่เซิร์ฟเวอร์ตั้งไว้ (ไม่ใช้ localStorage)
export async function isAdmin(user) {
  if (!user) return false;
  if (demoMode) return user.role === 'admin' || readJson(DEMO_USER_KEY, null)?.role === 'admin';
  return (await user.getIdTokenResult(true)).claims.admin === true;
}
export function watchAuth(cb) {
  if (demoMode) { cb(readJson(DEMO_USER_KEY, null)); return () => {}; }
  return onAuthStateChanged(auth, cb);
}

export async function getUserProfile(user) {
  if (demoMode) return readJson(DEMO_USER_KEY, null);
  const snapshot = await getDoc(doc(db, 'users', user.uid));
  return { name: user.displayName || '', email: user.email || '', phone: '', ...(snapshot.exists() ? snapshot.data() : {}) };
}

export async function updateUserProfile(user, { name, phone }) {
  if (demoMode) {
    const profile = readJson(DEMO_USER_KEY, null);
    if (!profile) throw new Error('ไม่พบข้อมูลผู้ใช้');
    profile.name = name;
    profile.phone = phone;
    writeJson(DEMO_USER_KEY, profile);
    return;
  }
  await updateProfile(user, { displayName: name });
  await updateDoc(doc(db, 'users', user.uid), { name, phone });
}

export function thaiAuthError(code) {
  const m = { 'auth/email-already-in-use': 'อีเมลนี้ถูกใช้งานแล้ว', 'auth/invalid-credential': 'อีเมลหรือรหัสผ่านไม่ถูกต้อง',
    'auth/weak-password': 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร', 'auth/invalid-email': 'รูปแบบอีเมลไม่ถูกต้อง' };
  return m[code] || 'เกิดข้อผิดพลาด กรุณาลองใหม่';
}

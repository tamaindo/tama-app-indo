const $ = (s, e = document) => e.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const star = n => '★'.repeat(Math.round(n || 0)) + '☆'.repeat(5 - Math.round(n || 0));
const OK = !!window.supabase && !!window.firebase && /^https:\/\/[\w-]+\.supabase\.co/.test(TAMA.url) && !/^ISI/.test(TAMA.key) && !/^ISI/.test(TAMA.fb?.apiKey || 'ISI');
const FB = OK ? (firebase.initializeApp(TAMA.fb), firebase) : null;
// login = Firebase; Supabase hanya memverifikasi token Firebase yang kita kirim di setiap permintaan
const ready = FB ? new Promise(r => { const off = FB.auth().onAuthStateChanged(u => { off(); r(u); }); }) : Promise.resolve(null);
async function sbFetch(url, o = {}) {
  await ready;
  const t = await FB.auth().currentUser?.getIdToken();
  if (t) { const h = new Headers(o.headers); h.set('Authorization', 'Bearer ' + t); o = { ...o, headers: h }; }
  return fetch(url, o);
}
const sb = OK ? supabase.createClient(TAMA.url, TAMA.key, { global: { fetch: sbFetch }, auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }) : null;
let ME = null, IP = null;
function toast(m) { const t = $('#toast'); t.textContent = m; t.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => t.style.display = 'none', 3500); }
async function me() {
  const u = await ready; if (!u) return ME = null;
  const get = () => sb.from('tama_profiles').select('*').eq('id', u.uid).maybeSingle();
  let { data } = await get();
  if (!data) {
    await sb.from('tama_profiles').insert({ id: u.uid, name: u.displayName || (u.email || '').split('@')[0] || 'Pengguna', avatar: u.photoURL });
    ({ data } = await get());
  }
  ME = data;
  if (data) sb.from('tama_profiles').update({ last_seen: new Date().toISOString() }).eq('id', data.id).then(() => {});
  return ME;
}
async function login(p) {
  try { await FB.auth().signInWithPopup(p === 'github' ? new FB.auth.GithubAuthProvider() : new FB.auth.GoogleAuthProvider()); location.reload(); }
  catch (e) { toast(e.code === 'auth/account-exists-with-different-credential' ? 'Email ini sudah terdaftar lewat penyedia lain, masuk dengan penyedia itu.' : 'Login gagal: ' + (e.message || e)); }
}
const logout = async () => { await FB.auth().signOut(); location.reload(); };
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
addEventListener('beforeinstallprompt', e => { e.preventDefault(); IP = e; if (typeof nav === 'function') nav(); });

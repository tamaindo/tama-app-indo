const CATS = ['game', 'aplikasi', 'tools', 'musik', 'student', 'manajemen', 'sport', 'produktivitas'];
let APPS = [], ST = {}, SET = {}, CAT = '', Q = '', WL = new Set(), SORT = '', NOTES = [], RM = new Set(), RMC = {}, INST = {};
const root = $('#app');
const ic = a => `<img class="ic" src="${esc(a.icon_url || '/icon-192.png')}" alt="">`;
const pre = t => `<p style="white-space:pre-wrap">${esc(t)}</p>`;
const go = p => { history.pushState(null, '', p); route(); };

const seen = () => { try { return +localStorage.notesSeen || 0; } catch (e) { return 0; } };
const unread = () => NOTES.filter(n => Date.parse(n.created_at) > seen()).length;
const bell = () => `<button class="g" data-a="bell" style="position:relative">🔔${unread() ? `<span class="pill" style="position:absolute;top:-8px;right:-6px;padding:0 6px;background:#e5484d;color:#fff">${unread()}</span>` : ''}</button>`;
const SORTS = { new: (a, b) => b.created_at.localeCompare(a.created_at), pop: (a, b) => b.downloads - a.downloads, rate: (a, b) => (ST[b.id]?.avg_stars || 0) - (ST[a.id]?.avg_stars || 0) };
const card = a => `<div class="card" data-a="open" data-s="${esc(a.slug)}">${ic(a)}<b class="nm">${esc(a.name)}</b><div class="mut">${esc(a.category)} · v${esc(a.version)}</div><div class="st">${star(ST[a.id]?.avg_stars)} <span class="mut">${ST[a.id]?.total || 0}</span></div><div class="row"><span class="pill">⬇ ${a.downloads}</span>${a.featured ? '<span class="pill hot">★ Unggulan</span>' : ''}${Date.now() - Date.parse(a.created_at) < 12096e5 ? '<span class="pill hot">✨ Baru</span>' : ''}${hasUpd(a) ? '<span class="pill hot">🔄 Update</span>' : ''}</div></div>`;
const sim = a => { const l = APPS.filter(x => x.category === a.category && x.id !== a.id && !x.coming_soon).slice(0, 4); return l.length ? `<b>Aplikasi serupa</b><div class="grid" style="margin:8px 0 14px">${l.map(card).join('')}</div>` : ''; };
function zoom(u) {
  const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.9);z-index:99;display:flex;align-items:center;justify-content:center';
  d.innerHTML = `<img src="${esc(u)}" alt="" style="max-width:96%;max-height:94%;border-radius:12px">`; d.onclick = () => d.remove(); document.body.append(d);
}
function notifs() {
  document.title = 'Notifikasi · Tama App';
  try { localStorage.notesSeen = Math.max(seen(), NOTES[0] ? Date.parse(NOTES[0].created_at) : 0); } catch (e) {}
  nav();
  const ask = 'Notification' in window && Notification.permission === 'default';
  root.innerHTML = `<h2 style="margin:8px 0">Notifikasi</h2>${ask ? '<p><button data-a="notif">🔔 Aktifkan notifikasi sistem</button></p>' : ''}` + (NOTES.map(n => `<div class="box"${n.slug ? ` data-a="open" data-s="${esc(n.slug)}" style="cursor:pointer"` : ''}><b>${esc(n.title)}</b>${n.body ? pre(n.body) : ''}<div class="mut">${new Date(n.created_at).toLocaleString('id-ID')}</div></div>`).join('') || '<p class="mut">Belum ada notifikasi.</p>');
}
const fmtD = d => new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const soonCard = a => `<div class="card" data-a="open" data-s="${esc(a.slug)}">${ic(a)}<b class="nm">${esc(a.name)}</b><div class="mut">${esc(a.category)}${a.release_date ? ' · ' + fmtD(a.release_date) : ''}</div><div class="row"><span class="pill hot">⏳ Segera hadir</span></div><div class="mut">🔔 ${RMC[a.id] || 0} menunggu</div></div>`;
const soonRail = () => { const l = APPS.filter(a => a.coming_soon); return l.length ? `<h3 style="margin:14px 2px 6px">⏳ Segera hadir</h3><div class="rail">${l.map(soonCard).join('')}</div>` : ''; };
const remBtn = a => `<button data-a="rem" data-id="${a.id}">${RM.has(a.id) ? '✓ Kamu akan diingatkan' : '🔔 Ingatkan saya'}</button>`;
async function rem(id) {
  if (!ME) return toast('Masuk dulu supaya bisa diingatkan');
  const q = sb.from('tama_remind');
  const { error } = RM.has(id) ? await q.delete().eq('user_id', ME.id).eq('app_id', id) : await q.insert({ user_id: ME.id, app_id: id });
  if (error) return toast(error.message);
  if (RM.has(id)) { RM.delete(id); RMC[id] = Math.max(0, (RMC[id] || 1) - 1); }
  else { RM.add(id); RMC[id] = (RMC[id] || 0) + 1; toast('Siap! Kamu diberi tahu saat sudah hadir'); if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); }
  route();
}
function releasedNotes() {
  try {
    const done = JSON.parse(localStorage.rmDone || '[]'), mine = JSON.parse(localStorage.rmNotes || '[]');
    APPS.filter(a => RM.has(a.id) && !a.coming_soon && !done.includes(a.id)).forEach(a => {
      done.push(a.id);
      mine.unshift({ id: 'rm' + a.id, title: '✨ ' + a.name + ' sudah hadir!', body: 'Aplikasi yang kamu tunggu sekarang bisa diunduh.', slug: a.slug, created_at: new Date().toISOString() });
      if ('Notification' in window && Notification.permission === 'granted') ping(a.name + ' sudah hadir! Sekarang bisa diunduh.');
    });
    localStorage.rmDone = JSON.stringify(done); localStorage.rmNotes = JSON.stringify(mine.slice(0, 10));
    NOTES = [...mine, ...NOTES].sort((x, y) => Date.parse(y.created_at) - Date.parse(x.created_at));
  } catch (e) {}
}
const vcmp = (a, b) => { const x = String(a).split(/[.\-]/).map(n => parseInt(n) || 0), y = String(b).split(/[.\-]/).map(n => parseInt(n) || 0); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; };
const hasUpd = a => !a.coming_soon && !!INST[a.id] && vcmp(a.version, INST[a.id]) > 0;
const updRail = () => { const l = APPS.filter(hasUpd); return l.length ? `<h3 style="margin:14px 2px 6px">🔄 Pembaruan tersedia</h3><div class="rail">${l.map(card).join('')}</div>` : ''; };
async function setInst(a) {
  INST[a.id] = a.version;
  try { const l = JSON.parse(localStorage.inst || '{}'); l[a.id] = a.version; localStorage.inst = JSON.stringify(l); } catch (e) {}
  if (ME) await sb.from('tama_installed').upsert({ user_id: ME.id, app_id: a.id, version: a.version }, { onConflict: 'user_id,app_id' });
}
function updateNotes() {
  try {
    const done = JSON.parse(localStorage.updDone || '[]'), mine = JSON.parse(localStorage.updNotes || '[]');
    APPS.filter(hasUpd).forEach(a => {
      const k = a.id + '@' + a.version; if (done.includes(k)) return; done.push(k);
      mine.unshift({ id: 'up' + k, title: '🔄 Pembaruan ' + a.name + ' v' + a.version, body: a.whats_new || 'Versi terbaru sudah hadir. Buka halaman aplikasinya untuk mengunduh pembaruan.', slug: a.slug, created_at: new Date().toISOString() });
      if ('Notification' in window && Notification.permission === 'granted') ping('Pembaruan ' + a.name + ' v' + a.version + ' tersedia');
    });
    localStorage.updDone = JSON.stringify(done.slice(-50)); localStorage.updNotes = JSON.stringify(mine.slice(0, 10));
    NOTES = [...mine, ...NOTES].sort((x, y) => Date.parse(y.created_at) - Date.parse(x.created_at));
  } catch (e) {}
}
function nav() {
  $('#nav').innerHTML = bell() + (ME?.is_admin ? '<a href="admin.html">Admin</a>' : '') + (IP ? '<button data-a="pasang">Pasang</button>' : '') +
    (ME ? `<img class="ic" style="width:34px;height:34px;border-radius:50%" src="${esc(ME.avatar || '/icon-192.png')}" alt=""><button class="g" data-a="out">Keluar</button>`
      : '<button data-a="in" data-p="google">Masuk Google</button><button class="g" data-a="in" data-p="github">Masuk GitHub</button>');
}
async function loadStats() {
  const { data } = await sb.from('tama_app_stats').select('*'); ST = {};
  (data || []).forEach(r => ST[r.app_id] = r);
}
function ping(t) { try { navigator.serviceWorker.ready.then(r => r.showNotification('Tama App', { body: t, icon: '/icon-192.png' })); } catch (e) {} }
function ann() {
  const t = SET.announcement, el = $('#ann'); if (!t || !el) return;
  const ask = 'Notification' in window && Notification.permission === 'default';
  el.innerHTML = `<div class="ann">📢 ${esc(t)}${ask ? ' <button data-a="notif">🔔 Aktifkan notifikasi</button>' : ''}</div>`;
  try { if (localStorage.seen !== t) { localStorage.seen = t; if ('Notification' in window && Notification.permission === 'granted') ping(t); } } catch (e) {}
}
function home() {
  document.title = 'Tama App';
  root.innerHTML = `<section class="hero"><h1>Aplikasi &amp; game buatan Tama Indo</h1><p class="mut">${APPS.filter(a => !a.coming_soon).length} aplikasi &amp; game · ${APPS.reduce((n, a) => n + a.downloads, 0)} unduhan · gratis, langsung dari sumbernya.</p><input id="q" placeholder="🔍 Cari aplikasi atau game…" value="${esc(Q)}"></section><div id="ann"></div>${updRail()}${soonRail()}
  <div class="tabs">${['', ...(ME ? ['♥'] : []), ...CATS].map(c => `<span class="chip${c === CAT ? ' on' : ''}" data-a="cat" data-c="${c}">${c || 'semua'}</span>`).join('')}</div><select id="so" style="width:auto"><option value="">Pilihan Tama</option><option value="new">Terbaru</option><option value="pop">Terpopuler</option><option value="rate">Rating tertinggi</option></select><div id="grid" class="grid"></div>`;
  $('#q').oninput = e => { Q = e.target.value; grid(); };
  $('#so').value = SORT; $('#so').onchange = e => { SORT = e.target.value; grid(); };
  ann(); grid();
}
function grid() {
  const l = [...APPS].sort(SORTS[SORT] || (() => 0)).filter(a => !a.coming_soon && (!CAT || (CAT === '♥' ? WL.has(a.id) : a.category === CAT)) && a.name.toLowerCase().includes(Q.toLowerCase()));
  $('#grid').innerHTML = l.map(card).join('') || '<p class="mut">Belum ada aplikasi.</p>';
}
function rform(id, m) {
  if (!ME) return '<p class="mut">Masuk dulu untuk memberi bintang dan komentar.</p>';
  if (ME.banned) return '<p class="mut">Akunmu diblokir dari menulis ulasan.</p>';
  return `<select id="st">${[5, 4, 3, 2, 1].map(n => `<option value="${n}"${m?.stars === n ? ' selected' : ''}>${'★'.repeat(n)}</option>`).join('')}</select>
  <textarea id="cm" rows="3" placeholder="Tulis komentar…">${esc(m?.comment || '')}</textarea><button data-a="rev" data-id="${id}">${m ? 'Ubah' : 'Kirim'} ulasan</button>`;
}
function nf() { root.innerHTML = '<div class="box"><b>Halaman tidak ditemukan</b><p><a href="/" data-a="home">← Ke beranda</a></p></div>'; }
async function detail(slug) {
  const a = APPS.find(x => x.slug === slug); if (!a) return nf();
  const id = a.id; document.title = a.name + ' · Tama App';
  const { data } = await sb.from('tama_reviews').select('*, tama_profiles(name)').eq('app_id', id).order('created_at', { ascending: false });
  const rv = data || [], mine = rv.find(r => r.user_id === ME?.id), s = ST[id];
  const fav = ME ? `<button class="g" data-a="wl" data-id="${id}">${WL.has(id) ? '♥ Di favorit' : '♡ Favorit'}</button>` : '';
  root.innerHTML = `<p><a href="/" data-a="home">← Semua aplikasi</a></p>
  <div class="box"><div class="row">${ic(a)}<div style="flex:1;min-width:180px"><h1 class="h1">${esc(a.name)}</h1><div class="mut">${a.coming_soon ? '⏳ Segera hadir' + (a.release_date ? ' · ' + fmtD(a.release_date) : '') + ' · 🔔 ' + (RMC[id] || 0) + ' menunggu' : `${esc(a.category)} · v${esc(a.version)} · ${a.downloads} unduhan`}</div><div class="st">${star(s?.avg_stars)} ${s?.avg_stars ?? '-'}</div></div></div>
  <p class="row">${a.coming_soon ? remBtn(a) : `<button data-a="dl" data-id="${id}">${hasUpd(a) ? '🔄 Unduh pembaruan v' + esc(a.version) : '⬇ Unduh APK'}</button>`}${fav}<button class="g" data-a="copy" data-s="${esc(a.slug)}">🔗 Bagikan</button></p>${hasUpd(a) ? `<p class="st">🔄 Pembaruan tersedia: v${esc(INST[id])} → v${esc(a.version)}${a.whats_new ? ' — ' + esc(a.whats_new.slice(0, 140)) : ''}</p>` : ''}<p class="mut">${esc(location.host)}/${esc(a.slug)}</p></div>
  ${a.screenshots?.length ? `<div class="shots">${a.screenshots.map(u => `<img src="${esc(u)}" alt="" data-a="zoom" data-u="${esc(u)}" style="cursor:zoom-in">`).join('')}</div>` : ''}
  <div class="box">${pre(a.description)}${a.whats_new ? `<b>Yang baru</b>${pre(a.whats_new)}` : ''}</div>
  ${sim(a)}${a.coming_soon ? '' : `<div class="box"><b>Ulasan</b>${rform(id, mine)}</div>`}
  ${rv.map(r => `<div class="box"><b>${esc(r.tama_profiles?.name || 'Pengguna')}</b> <span class="st">${star(r.stars)}</span>${pre(r.comment)}${r.reply ? `<p class="mut">↳ Tama Indo: ${esc(r.reply)}</p>` : ''}${r.user_id === ME?.id ? `<button class="g" data-a="delrev" data-id="${r.id}">Hapus</button>` : ''}</div>`).join('')}`;
}
async function review(id) {
  const o = { stars: +$('#st').value, comment: $('#cm').value.trim() };
  const { data: m } = await sb.from('tama_reviews').select('id').eq('app_id', id).eq('user_id', ME.id).maybeSingle();
  const { error } = m ? await sb.from('tama_reviews').update(o).eq('id', m.id) : await sb.from('tama_reviews').insert({ ...o, app_id: id });
  if (error) return toast(error.message);
  await loadStats(); toast('Ulasan tersimpan'); route();
}
async function dl(id) {
  const a = APPS.find(x => x.id === id), { data, error } = await sb.rpc(hasUpd(a) ? 'tama_update_dl' : 'tama_download', { aid: id });
  if (error || !data) return toast('Unduhan belum tersedia');
  await setInst(a);
  setTimeout(route, 400);
  location.href = data.includes('/object/public/') ? `${data}?download=${encodeURIComponent(a.name + '.apk')}` : data;
}
async function wish(id) {
  const q = sb.from('tama_wishlist');
  const { error } = WL.has(id) ? await q.delete().eq('user_id', ME.id).eq('app_id', id) : await q.insert({ user_id: ME.id, app_id: id });
  if (error) return toast(error.message);
  WL.has(id) ? WL.delete(id) : WL.add(id); route();
}
async function cons() {
  const { error } = await sb.rpc('tama_set_consent', { em: $('#c-em').checked, dv: $('#c-dv').checked ? navigator.userAgent : null });
  toast(error ? error.message : 'Izin tersimpan');
}
async function copy(s) {
  const u = location.origin + '/' + s;
  if (navigator.share) { try { await navigator.share({ title: 'Tama App', url: u }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(u); toast('Link disalin: ' + u); } catch (e) { prompt('Salin link ini:', u); }
}
async function info() {
  document.title = 'Info · Tama App';
  const { data: cs } = ME ? await sb.from('tama_consent').select('*').eq('user_id', ME.id).maybeSingle() : {};
  root.innerHTML = `<div class="box"><b>Tentang</b>${pre(SET.about)}<div class="row"><a href="https://instagram.com/tamaindo_ai">Instagram @tamaindo_ai</a><a href="https://youtube.com/@tamaindo_ai">YouTube @tamaindo_ai</a><a href="https://github.com/tamaindo">GitHub tamaindo</a></div></div>
  <div class="box"><b>Solusi masalah</b><ul><li>APK tidak bisa dipasang: izinkan "Pasang dari sumber ini" untuk browser di Pengaturan Android.</li><li>Unduhan gagal: periksa koneksi lalu coba lagi.</li><li>Tidak bisa masuk: pilih akun Google/GitHub yang benar, lalu muat ulang halaman.</li><li>Tidak bisa mengulas: akunmu mungkin diblokir admin.</li></ul></div>
  <div class="box"><b>FAQ</b><p><b>Apakah gratis?</b><br>Ya, semua unduhan gratis. Dukungan lewat QRIS bersifat sukarela.</p><p><b>Apakah aman?</b><br>Semua APK dibuat dan diunggah langsung oleh Tama Indo.</p><p><b>Bagaimana cara mendukung?</b><br>Buka menu Dukungan dan scan QRIS.</p></div>
  <div class="box"><b>Kebijakan privasi</b>${pre(SET.privacy)}</div>
  ${ME ? `<div class="box"><b>Izin berbagi info ke admin</b><label><input id="c-em" type="checkbox" style="width:auto"${cs?.email ? ' checked' : ''}> Email-ku</label><label><input id="c-dv" type="checkbox" style="width:auto"${cs?.device ? ' checked' : ''}> Jenis perangkat/browser-ku</label><button data-a="cons">Simpan izin</button></div>` : ''}`;
}
function support() {
  document.title = 'Dukungan · Tama App';
  root.innerHTML = `<div class="box" style="text-align:center"><b>Dukung Tama Indo</b><p class="mut">Scan QRIS di bawah ini. Terima kasih!</p>${SET.qris ? `<img src="${esc(SET.qris)}" alt="QRIS" style="max-width:100%;width:300px;background:#fff;border-radius:16px">` : '<p class="mut">QRIS belum tersedia.</p>'}</div>`;
}
function route() {
  scrollTo(0, 0);
  const h = location.hash, p = decodeURIComponent(location.pathname.replace(/^\/+|\/+$/g, ''));
  if (h === '#/notif') return notifs();
  if (h === '#/info') return info();
  if (h === '#/support') return support();
  if (p && p !== 'index.html') return detail(p);
  home();
}
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-a]'); if (!t) return; const a = t.dataset.a, d = t.dataset;
  if (t.tagName === 'A' && a === 'home') { e.preventDefault(); go('/'); }
  if (a === 'in') login(d.p);
  if (a === 'out') logout();
  if (a === 'pasang') { IP.prompt(); IP = null; nav(); }
  if (a === 'cat') { CAT = d.c; home(); }
  if (a === 'open') go('/' + d.s);
  if (a === 'copy') copy(d.s);
  if (a === 'dl') dl(d.id);
  if (a === 'wl') wish(d.id);
  if (a === 'rem') rem(d.id);
  if (a === 'cons') cons();
  if (a === 'bell') go('/#/notif');
  if (a === 'zoom') zoom(d.u);
  if (a === 'notif') { await Notification.requestPermission(); ann(); }
  if (a === 'rev') review(d.id);
  if (a === 'delrev') { await sb.from('tama_reviews').delete().eq('id', d.id); await loadStats(); route(); }
});
async function init() {
  if (!OK) return void (root.textContent = 'Isi config.js (Supabase dan Firebase) atau periksa koneksi internet.');
  await me(); nav();
  if (ME) { const w = await sb.from('tama_wishlist').select('app_id'); (w.data || []).forEach(r => WL.add(r.app_id)); }
  const [a, s] = await Promise.all([
    sb.from('tama_apps').select('*').eq('published', true).order('featured', { ascending: false }).order('created_at', { ascending: false }),
    sb.from('tama_settings').select('*'), loadStats()]);
  if (a.error) toast(a.error.message);
  APPS = a.data || []; (s.data || []).forEach(r => SET[r.key] = r.value);
  { const nt = await sb.from('tama_notes').select('*').order('created_at', { ascending: false }).limit(30); NOTES = nt.data || []; }
  { const [c, r] = await Promise.all([sb.from('tama_remind_count').select('*'), ME ? sb.from('tama_remind').select('app_id') : { data: [] }]); (c.data || []).forEach(x => RMC[x.app_id] = x.total); (r.data || []).forEach(x => RM.add(x.app_id)); }
  releasedNotes();
  { let l = {}; try { l = JSON.parse(localStorage.inst || '{}'); } catch (e) {} INST = l; if (ME) { const r = await sb.from('tama_installed').select('app_id,version'); (r.data || []).forEach(x => INST[x.app_id] = x.version); } }
  updateNotes();
  nav();
  try { const n0 = NOTES[0]; if (n0 && Date.parse(n0.created_at) > (+localStorage.notesPing || 0)) { localStorage.notesPing = Date.parse(n0.created_at); if ('Notification' in window && Notification.permission === 'granted') ping(n0.title + (n0.body ? ': ' + n0.body : '')); } } catch (e) {}
  route(); onhashchange = route; onpopstate = route;
}
init();

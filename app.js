const CATS = ['game', 'aplikasi', 'tools', 'musik', 'student', 'manajemen', 'sport', 'produktivitas'];
let APPS = [], ST = {}, SET = {}, CAT = '', Q = '', WL = new Set();
const root = $('#app');
const ic = a => `<img class="ic" src="${esc(a.icon_url || '/icon-192.png')}" alt="">`;
const pre = t => `<p style="white-space:pre-wrap">${esc(t)}</p>`;
const go = p => { history.pushState(null, '', p); route(); };

function nav() {
  $('#nav').innerHTML = (ME?.is_admin ? '<a href="admin.html">Admin</a>' : '') + (IP ? '<button data-a="pasang">Pasang</button>' : '') +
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
  root.innerHTML = `<section class="hero"><h1>Aplikasi &amp; game buatan Tama Indo</h1><p class="mut">Unduh gratis, langsung dari sumbernya.</p><input id="q" placeholder="🔍 Cari aplikasi atau game…" value="${esc(Q)}"></section><div id="ann"></div>
  <div class="tabs">${['', ...(ME ? ['♥'] : []), ...CATS].map(c => `<span class="chip${c === CAT ? ' on' : ''}" data-a="cat" data-c="${c}">${c || 'semua'}</span>`).join('')}</div><div id="grid" class="grid"></div>`;
  $('#q').oninput = e => { Q = e.target.value; grid(); };
  ann(); grid();
}
function grid() {
  const l = APPS.filter(a => (!CAT || (CAT === '♥' ? WL.has(a.id) : a.category === CAT)) && a.name.toLowerCase().includes(Q.toLowerCase()));
  $('#grid').innerHTML = l.map(a => `<div class="card" data-a="open" data-s="${esc(a.slug)}">${ic(a)}<b class="nm">${esc(a.name)}</b><div class="mut">${esc(a.category)} · v${esc(a.version)}</div><div class="st">${star(ST[a.id]?.avg_stars)} <span class="mut">${ST[a.id]?.total || 0}</span></div><div class="row"><span class="pill">⬇ ${a.downloads}</span>${a.featured ? '<span class="pill hot">★ Unggulan</span>' : ''}</div></div>`).join('') || '<p class="mut">Belum ada aplikasi.</p>';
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
  <div class="box"><div class="row">${ic(a)}<div style="flex:1;min-width:180px"><h1 class="h1">${esc(a.name)}</h1><div class="mut">${esc(a.category)} · v${esc(a.version)} · ${a.downloads} unduhan</div><div class="st">${star(s?.avg_stars)} ${s?.avg_stars ?? '-'}</div></div></div>
  <p class="row"><button data-a="dl" data-id="${id}">⬇ Unduh APK</button>${fav}<button class="g" data-a="copy" data-s="${esc(a.slug)}">🔗 Salin link</button></p><p class="mut">${esc(location.host)}/${esc(a.slug)}</p></div>
  ${a.screenshots?.length ? `<div class="shots">${a.screenshots.map(u => `<img src="${esc(u)}" alt="">`).join('')}</div>` : ''}
  <div class="box">${pre(a.description)}${a.whats_new ? `<b>Yang baru</b>${pre(a.whats_new)}` : ''}</div>
  <div class="box"><b>Ulasan</b>${rform(id, mine)}</div>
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
  const a = APPS.find(x => x.id === id), { data, error } = await sb.rpc('tama_download', { aid: id });
  if (error || !data) return toast('Unduhan belum tersedia');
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
  if (a === 'cons') cons();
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
  route(); onhashchange = route; onpopstate = route;
}
init();

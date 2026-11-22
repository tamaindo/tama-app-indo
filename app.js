const CATS = ['game', 'aplikasi', 'tools', 'musik', 'student', 'manajemen', 'sport', 'produktivitas'];
let APPS = [], ST = {}, SET = {}, CAT = '', Q = '', WL = new Set();
const root = $('#app');
const ic = a => `<img class="ic" src="${esc(a.icon_url || 'icon-192.png')}" alt="">`;
const pre = t => `<p style="white-space:pre-wrap">${esc(t)}</p>`;

function nav() {
  $('#nav').innerHTML = (ME?.is_admin ? '<a href="admin.html">Admin</a>' : '') + (IP ? '<button data-a="pasang">Pasang</button>' : '') +
    (ME ? `<img class="ic" style="width:32px;height:32px;border-radius:50%" src="${esc(ME.avatar || 'icon-192.png')}" alt=""><button class="g" data-a="out">Keluar</button>`
      : '<button data-a="in" data-p="google">Masuk Google</button><button class="g" data-a="in" data-p="github">Masuk GitHub</button>');
}
async function loadStats() {
  const { data } = await sb.from('tama_app_stats').select('*'); ST = {};
  (data || []).forEach(r => ST[r.app_id] = r);
}
function ping(t) { try { navigator.serviceWorker.ready.then(r => r.showNotification('Tama App', { body: t, icon: 'icon-192.png' })); } catch (e) {} }
function ann() {
  const t = SET.announcement, el = $('#ann'); if (!t || !el) return;
  const ask = 'Notification' in window && Notification.permission === 'default';
  el.innerHTML = `<div class="ann">📢 ${esc(t)}${ask ? ' <button data-a="notif">🔔 Aktifkan notifikasi</button>' : ''}</div>`;
  try { if (localStorage.seen !== t) { localStorage.seen = t; if ('Notification' in window && Notification.permission === 'granted') ping(t); } } catch (e) {}
}
function home() {
  root.innerHTML = `<div id="ann"></div><input id="q" placeholder="Cari aplikasi atau game…" value="${esc(Q)}">
  <div class="tabs">${['', ...(ME ? ['♥'] : []), ...CATS].map(c => `<span class="chip${c === CAT ? ' on' : ''}" data-a="cat" data-c="${c}">${c || 'semua'}</span>`).join('')}</div><div id="grid" class="grid"></div>`;
  $('#q').oninput = e => { Q = e.target.value; grid(); };
  ann(); grid();
}
function grid() {
  const l = APPS.filter(a => (!CAT || (CAT === '♥' ? WL.has(a.id) : a.category === CAT)) && a.name.toLowerCase().includes(Q.toLowerCase()));
  $('#grid').innerHTML = l.map(a => `<div class="card" data-a="open" data-id="${a.id}">${ic(a)}<div><b>${esc(a.name)}</b></div><div class="mut">${esc(a.category)} · v${esc(a.version)}</div><div class="st">${star(ST[a.id]?.avg_stars)} <span class="mut">${ST[a.id]?.total || 0}</span></div></div>`).join('') || '<p class="mut">Belum ada aplikasi.</p>';
}
function rform(id, m) {
  if (!ME) return '<p class="mut">Masuk dulu untuk memberi bintang dan komentar.</p>';
  if (ME.banned) return '<p class="mut">Akunmu diblokir dari menulis ulasan.</p>';
  return `<select id="st">${[5, 4, 3, 2, 1].map(n => `<option value="${n}"${m?.stars === n ? ' selected' : ''}>${'★'.repeat(n)}</option>`).join('')}</select>
  <textarea id="cm" rows="3" placeholder="Tulis komentar…">${esc(m?.comment || '')}</textarea><button data-a="rev" data-id="${id}">${m ? 'Ubah' : 'Kirim'} ulasan</button>`;
}
async function detail(id) {
  const a = APPS.find(x => x.id === id); if (!a) return home();
  const { data } = await sb.from('tama_reviews').select('*, tama_profiles(name)').eq('app_id', id).order('created_at', { ascending: false });
  const rv = data || [], mine = rv.find(r => r.user_id === ME?.id), s = ST[id];
  root.innerHTML = `<p><a href="#/">← Kembali</a></p>
  <div class="box"><div class="row">${ic(a)}<div><h2 style="margin:0">${esc(a.name)}</h2><div class="mut">${esc(a.category)} · v${esc(a.version)} · ${a.downloads} unduhan</div><div class="st">${star(s?.avg_stars)} ${s?.avg_stars ?? '-'}</div></div></div>
  <p><button data-a="dl" data-id="${a.id}">⬇ Unduh APK</button> ${ME ? `<button class="g" data-a="wl" data-id="${a.id}">${WL.has(a.id) ? '♥ Di favorit' : '♡ Favorit'}</button>` : ''}</p></div>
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
  await loadStats(); toast('Ulasan tersimpan'); detail(id);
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
  WL.has(id) ? WL.delete(id) : WL.add(id); detail(id);
}
async function cons() {
  const { error } = await sb.rpc('tama_set_consent', { em: $('#c-em').checked, dv: $('#c-dv').checked ? navigator.userAgent : null });
  toast(error ? error.message : 'Izin tersimpan');
}
async function info() {
  const { data: cs } = ME ? await sb.from('tama_consent').select('*').eq('user_id', ME.id).maybeSingle() : {};
  root.innerHTML = `<div class="box"><b>Tentang</b>${pre(SET.about)}<div class="row"><a href="https://instagram.com/tamaindo_ai">Instagram @tamaindo_ai</a><a href="https://youtube.com/@tamaindo_ai">YouTube @tamaindo_ai</a><a href="https://github.com/tamaindo">GitHub tamaindo</a></div></div>
  <div class="box"><b>Solusi masalah</b><ul><li>APK tidak bisa dipasang: izinkan "Pasang dari sumber ini" untuk browser di Pengaturan Android.</li><li>Unduhan gagal: periksa koneksi lalu coba lagi.</li><li>Tidak bisa masuk: pilih akun Google/GitHub yang benar, lalu muat ulang halaman.</li><li>Tidak bisa mengulas: akunmu mungkin diblokir admin.</li></ul></div>
  <div class="box"><b>FAQ</b><p><b>Apakah gratis?</b><br>Ya, semua unduhan gratis. Dukungan lewat QRIS bersifat sukarela.</p><p><b>Apakah aman?</b><br>Semua APK dibuat dan diunggah langsung oleh Tama Indo.</p><p><b>Bagaimana cara mendukung?</b><br>Buka menu Dukungan dan scan QRIS.</p></div>
  <div class="box"><b>Kebijakan privasi</b>${pre(SET.privacy)}</div>
  ${ME ? `<div class="box"><b>Izin berbagi info ke admin</b><label><input id="c-em" type="checkbox" style="width:auto"${cs?.email ? ' checked' : ''}> Email-ku</label><label><input id="c-dv" type="checkbox" style="width:auto"${cs?.device ? ' checked' : ''}> Jenis perangkat/browser-ku</label><button data-a="cons">Simpan izin</button></div>` : ''}`;
}
function support() {
  root.innerHTML = `<div class="box" style="text-align:center"><b>Dukung Tama Indo</b><p class="mut">Scan QRIS di bawah ini. Terima kasih!</p>${SET.qris ? `<img src="${esc(SET.qris)}" alt="QRIS" style="max-width:100%;width:300px;background:#fff;border-radius:12px">` : '<p class="mut">QRIS belum tersedia.</p>'}</div>`;
}
function route() {
  const h = location.hash; scrollTo(0, 0);
  if (h.startsWith('#/app/')) return detail(h.slice(6));
  if (h === '#/info') return info();
  if (h === '#/support') return support();
  home();
}
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-a]'); if (!t) return; const a = t.dataset.a, d = t.dataset;
  if (a === 'in') login(d.p);
  if (a === 'out') logout();
  if (a === 'pasang') { IP.prompt(); IP = null; nav(); }
  if (a === 'cat') { CAT = d.c; home(); }
  if (a === 'open') location.hash = '#/app/' + d.id;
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
  route(); onhashchange = route;
}
init();

const CATS = ['game', 'aplikasi', 'tools', 'musik', 'student', 'manajemen', 'sport', 'produktivitas'];
const TABS = ['Ringkasan', 'Aplikasi', 'Ulasan', 'Pengguna', 'Pengaturan', 'Notifikasi', 'Cadangan'];
let TAB = 'Ringkasan', APPS = [];
const root = $('#app');
const av = u => `<img class="ic" style="width:36px;height:36px;border-radius:50%" src="${esc(u || 'icon-192.png')}" alt="">`;

async function up(file, dir) {
  if (file.size > 50 * 1048576) throw new Error('File melebihi batas 50 MB');
  const p = `${dir}/${Date.now()}-${file.name.replace(/[^\w.-]/g, '_')}`;
  const { error } = await sb.storage.from('tama-files').upload(p, file, { contentType: /\.apk$/i.test(file.name) ? 'application/vnd.android.package-archive' : (file.type || 'application/octet-stream') });
  if (error) throw error;
  return sb.storage.from('tama-files').getPublicUrl(p).data.publicUrl;
}
async function init() {
  if (!OK) return void (root.textContent = 'Isi config.js (Supabase dan Firebase) atau periksa koneksi internet.');
  await me();
  if (!ME) return void (root.innerHTML = '<div class="box"><p>Masuk sebagai admin.</p><div class="row"><button data-a="in" data-p="google">Masuk Google</button><button class="g" data-a="in" data-p="github">Masuk GitHub</button></div></div>');
  if (!ME.is_admin) return void (root.innerHTML = '<div class="box"><p>Akun ini bukan admin.</p><div class="row"><a href="index.html">Ke toko</a><button class="g" data-a="out">Keluar</button></div></div>');
  show();
}
async function show() {
  const { data } = await sb.from('tama_apps').select('*').order('created_at', { ascending: false }); APPS = data || [];
  root.innerHTML = `<div class="tabs">${TABS.map(t => `<span class="chip${t === TAB ? ' on' : ''}" data-a="tab" data-t="${t}">${t}</span>`).join('')}</div><div id="v"></div>`;
  await ({ Ringkasan: stats, Aplikasi: apps, Ulasan: reviews, Pengguna: users, Pengaturan: settings, Notifikasi: notes, Cadangan: backup })[TAB]();
}
async function stats() {
  const d7 = new Date(Date.now() - 7 * 864e5).toISOString(), m5 = new Date(Date.now() - 3e5).toISOString();
  const [on, lg, us] = await Promise.all([
    sb.from('tama_profiles').select('name').gte('last_seen', m5),
    sb.from('tama_dl_log').select('app_id,created_at').eq('kind', 'download').gte('created_at', d7),
    sb.from('tama_profiles').select('id', { count: 'exact', head: true })]);
  const L = lg.data || [], per = {}, day = {};
  L.forEach(x => { per[x.app_id] = (per[x.app_id] || 0) + 1; const k = x.created_at.slice(0, 10); day[k] = (day[k] || 0) + 1; });
  $('#v').innerHTML = `<div class="grid"><div class="box"><h2>${(on.data || []).length}</h2>online (5 menit)</div><div class="box"><h2>${L.filter(x => Date.parse(x.created_at) > Date.now() - 3e5).length}</h2>unduhan 5 menit</div><div class="box"><h2>${L.length}</h2>unduhan 7 hari</div><div class="box"><h2>${us.count ?? 0}</h2>pengguna</div></div>
  <div class="box"><b>Sedang online</b><p>${(on.data || []).map(u => esc(u.name)).join(', ') || '-'}</p></div>
  <div class="box"><b>Unduhan per hari</b>${Object.keys(day).sort().map(k => `<div>${k} ${'█'.repeat(Math.min(day[k], 30))} ${day[k]}</div>`).join('') || '<p class="mut">Belum ada.</p>'}</div>
  <div class="box"><b>Per aplikasi</b>${APPS.map(a => `<div>${esc(a.name)}: ${per[a.id] || 0} (7 hari) · ${a.downloads} total</div>`).join('') || '-'}</div>`;
}
function apps() {
  $('#v').innerHTML = '<button data-a="new">+ Tambah aplikasi/game</button><div id="f"></div>' + APPS.map(a => `<div class="box row"><img class="ic" src="${esc(a.icon_url || 'icon-192.png')}" alt=""><div style="flex:1"><b>${esc(a.name)}</b><div class="mut">${esc(a.category)} · v${esc(a.version)} · ${a.downloads} unduhan${a.published ? '' : ' · draf'}${a.coming_soon ? ' · ⏳ segera hadir' : ''}</div><div class="mut"><a href="/${esc(a.slug)}" target="_blank">/${esc(a.slug)}</a></div></div><button class="g" data-a="edit" data-id="${a.id}">Ubah</button><button class="r" data-a="del" data-id="${a.id}">Hapus</button></div>`).join('');
}
function form(a = {}) {
  $('#f').innerHTML = `<div class="box"><input id="n" placeholder="Nama" value="${esc(a.name)}"><input id="sl" placeholder="Link, misal project1 (huruf kecil/angka/strip; kosong = otomatis dari nama)" value="${esc(a.slug)}"><select id="c">${CATS.map(c => `<option${c === a.category ? ' selected' : ''}>${c}</option>`).join('')}</select>
  <input id="ver" placeholder="Versi (naikkan, mis. 1.0 → 1.1, agar pengguna dapat pembaruan)" value="${esc(a.version || '1.0')}"><textarea id="d" rows="4" placeholder="Deskripsi">${esc(a.description)}</textarea><textarea id="w" rows="2" placeholder="Yang baru di versi ini">${esc(a.whats_new)}</textarea>
  <label>Ikon (wajib untuk baru) <input id="ico" type="file" accept="image/*"></label><label>APK/game (upload maks 50 MB) <input id="apk" type="file" accept=".apk"></label><input id="apkurl" placeholder="atau tempel link APK/game (misal GitHub Releases)" value="${esc(a.apk_url)}"><label>Screenshot (tambah sebanyak mau; boleh berkali-kali)<input id="shot" type="file" accept="image/*" multiple></label><div id="shots" class="shots"></div>
  <p><label><input id="pub" type="checkbox" style="width:auto"${a.published !== false ? ' checked' : ''}> Terbitkan</label> <label><input id="feat" type="checkbox" style="width:auto"${a.featured ? ' checked' : ''}> Unggulan</label> <label><input id="soon" type="checkbox" style="width:auto"${a.coming_soon ? ' checked' : ''}> Segera hadir (bocoran, APK belum wajib)</label><label>Perkiraan rilis <input id="rd" type="date" value="${esc(a.release_date)}"></label></p>
  <p><label><input id="ann2" type="checkbox" style="width:auto"> Kirim notifikasi ke pengguna</label></p><button data-a="save" data-id="${a.id || ''}">Simpan</button></div>`;
  SHOTS = [...(a.screenshots || [])]; drawShots(); $('#shot').onchange = addShots;
}
async function save(id) {
  try {
    const old = APPS.find(x => x.id === id) || {}, fl = k => $(k).files;
    const o = { name: $('#n').value.trim(), category: $('#c').value, version: $('#ver').value.trim(), description: $('#d').value.trim(), whats_new: $('#w').value.trim(), published: $('#pub').checked, featured: $('#feat').checked, coming_soon: $('#soon').checked, release_date: $('#rd').value || null, updated_at: new Date().toISOString() };
    if (!o.name || !o.description) return toast('Nama dan deskripsi wajib diisi');
    const sl = ($('#sl').value.trim() || old.slug || o.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
    if (!sl || ['admin', 'info', 'support', 'index', 'api'].includes(sl)) return toast('Link tidak valid atau dipakai sistem');
    o.slug = sl;
    if (!id && !fl('#ico')[0]) return toast('Ikon wajib diunggah');
    toast('Menyimpan… unggah APK bisa lama');
    if (fl('#ico')[0]) o.icon_url = await up(fl('#ico')[0], 'icons');
    const au = $('#apkurl').value.trim(); if (au) o.apk_url = au;
    if (fl('#apk')[0]) o.apk_url = await up(fl('#apk')[0], 'apk');
    o.screenshots = SHOTS;
    if (o.published && !o.coming_soon && !o.apk_url && !old.apk_url) return toast('Unggah APK dulu, atau hapus centang Terbitkan');
    const { error } = id ? await sb.from('tama_apps').update(o).eq('id', id) : await sb.from('tama_apps').insert(o);
    if (error) throw error;
    const rel = old.coming_soon && !o.coming_soon;
    if ($('#ann2').checked || rel) await sb.from('tama_notes').insert({ title: (rel ? 'Sudah hadir: ' : o.coming_soon ? 'Segera hadir: ' : id ? 'Update: ' : 'Baru: ') + o.name, body: rel || o.coming_soon || !id ? o.description.slice(0, 120) : 'Versi ' + o.version + (o.whats_new ? ' — ' + o.whats_new : ''), slug: o.slug });
    toast('Tersimpan'); show();
  } catch (e) { toast(e.code === '23505' ? 'Link itu sudah dipakai aplikasi lain' : e.message || 'Gagal menyimpan'); }
}
async function reviews() {
  const { data } = await sb.from('tama_reviews').select('*, tama_profiles(name), tama_apps(name)').order('created_at', { ascending: false }).limit(100);
  $('#v').innerHTML = (data || []).map(r => `<div class="box"><b>${esc(r.tama_apps?.name)}</b> · ${esc(r.tama_profiles?.name)} <span class="st">${star(r.stars)}</span><p>${esc(r.comment)}</p><input id="r${r.id}" placeholder="Balasan…" value="${esc(r.reply)}"><div class="row"><button data-a="reply" data-id="${r.id}">Balas</button><button class="r" data-a="delrev" data-id="${r.id}">Hapus</button></div></div>`).join('') || '<p class="mut">Belum ada ulasan.</p>';
}
async function users() {
  const { data } = await sb.from('tama_profiles').select('*').order('last_seen', { ascending: false });
  const { data: cs } = await sb.from('tama_consent').select('*'), C = {}; (cs || []).forEach(c => C[c.user_id] = c);
  $('#v').innerHTML = (data || []).map(u => `<div class="box row">${av(u.avatar)}<div style="flex:1"><b>${esc(u.name)}</b><div class="mut">${u.is_admin ? 'admin' : 'user'}${u.banned ? ' · diblokir' : ''} · ${u.last_seen ? new Date(u.last_seen).toLocaleString('id-ID') : '-'}${C[u.id]?.email ? ' · ' + esc(C[u.id].email) : ''}${C[u.id]?.device ? ' · ' + esc(C[u.id].device.slice(0, 60)) : ''}</div></div>${u.id === ME.id ? '' : `<button class="g" data-a="role" data-id="${u.id}" data-adm="${!u.is_admin}" data-ban="${u.banned}">${u.is_admin ? 'Cabut admin' : 'Jadikan admin'}</button><button class="${u.banned ? 'g' : 'r'}" data-a="role" data-id="${u.id}" data-adm="${u.is_admin}" data-ban="${!u.banned}">${u.banned ? 'Buka blokir' : 'Blokir'}</button>`}</div>`).join('');
}
async function settings() {
  const { data } = await sb.from('tama_settings').select('*'), S = {}; (data || []).forEach(r => S[r.key] = r.value);
  $('#v').innerHTML = `<div class="box"><b>Pengumuman / notifikasi untuk semua pengguna</b><textarea id="s-announcement" rows="2" placeholder="Contoh: Game baru rilis! / Update v2.0 tersedia">${esc(S.announcement)}</textarea></div>
  <div class="box"><b>Tentang</b><textarea id="s-about" rows="4">${esc(S.about)}</textarea></div><div class="box"><b>Kebijakan privasi</b><textarea id="s-privacy" rows="4">${esc(S.privacy)}</textarea></div>
  <div class="box"><b>QRIS dukungan</b><br>${S.qris ? `<img src="${esc(S.qris)}" alt="QRIS" style="width:160px;background:#fff"><br>` : ''}<input id="qr" type="file" accept="image/*"></div><button data-a="sset">Simpan pengaturan</button>`;
}
async function sset() {
  try {
    const rows = ['announcement', 'about', 'privacy'].map(k => ({ key: k, value: $('#s-' + k).value }));
    const q = $('#qr').files[0]; if (q) rows.push({ key: 'qris', value: await up(q, 'qris') });
    const { error } = await sb.from('tama_settings').upsert(rows); if (error) throw error;
    toast('Tersimpan'); settings();
  } catch (e) { toast(e.message || 'Gagal'); }
}
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-a]'); if (!t) return; const a = t.dataset.a, d = t.dataset;
  if (a === 'in') login(d.p);
  if (a === 'out') logout();
  if (a === 'tab') { TAB = d.t; show(); }
  if (a === 'new') form();
  if (a === 'edit') form(APPS.find(x => x.id === d.id));
  if (a === 'save') save(d.id);
  if (a === 'sset') sset();
  if (a === 'sh-x') { SHOTS.splice(+d.i, 1); drawShots(); }
  if (a === 'sh-l' && +d.i > 0) { const i = +d.i; [SHOTS[i - 1], SHOTS[i]] = [SHOTS[i], SHOTS[i - 1]]; drawShots(); }
  if (a === 'sh-r' && +d.i < SHOTS.length - 1) { const i = +d.i; [SHOTS[i + 1], SHOTS[i]] = [SHOTS[i], SHOTS[i + 1]]; drawShots(); }
  if (a === 'note-send') sendNote();
  if (a === 'note-del' && confirm('Hapus notifikasi ini?')) { await sb.from('tama_notes').delete().eq('id', d.id); notes(); }
  if (a === 'bk-file') bkFile();
  if (a === 'bk-fb') bkFb();
  if (a === 'bk-restore') bkRestore();
  if (a === 'del' && confirm('Hapus aplikasi ini beserta ulasannya?')) { const { error } = await sb.from('tama_apps').delete().eq('id', d.id); toast(error ? error.message : 'Dihapus'); show(); }
  if (a === 'reply') { const { error } = await sb.rpc('tama_reply', { rid: d.id, txt: $('#r' + d.id).value }); toast(error ? error.message : 'Balasan tersimpan'); }
  if (a === 'delrev' && confirm('Hapus ulasan ini?')) { await sb.from('tama_reviews').delete().eq('id', d.id); reviews(); }
  if (a === 'role') { const { error } = await sb.rpc('tama_set_user', { uid: d.id, adm: d.adm === 'true', ban: d.ban === 'true' }); toast(error ? error.message : 'Diubah'); users(); }
});
init();

async function dump() {
  const g = async (t, c = '*') => (await sb.from(t).select(c)).data || [];
  return { app: 'tama-app', at: new Date().toISOString(), apps: await g('tama_apps'), settings: await g('tama_settings'), reviews: await g('tama_reviews'), profiles: await g('tama_profiles', 'id,name,is_admin,banned') };
}
function backup() {
  $('#v').innerHTML = `<div class="box"><b>Cadangan data</b><p class="mut">Berisi aplikasi/game, pengaturan, ulasan, dan daftar pengguna. File APK dan gambar tetap tersimpan di Supabase Storage.</p><div class="row"><button data-a="bk-file">⬇ Unduh .json</button><button data-a="bk-fb">☁ Simpan ke Firebase</button></div></div>
  <div class="box"><b>Pulihkan</b><p class="mut">Memulihkan aplikasi/game dan pengaturan dari file cadangan. Ulasan dan pengguna tidak ikut dipulihkan.</p><input id="rf" type="file" accept=".json"><button class="r" data-a="bk-restore">Pulihkan</button></div>`;
}
async function bkFile() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(await dump(), null, 1)], { type: 'application/json' }));
  a.download = `tama-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click(); toast('Cadangan diunduh');
}
async function bkFb() {
  try {
    if (!FB) return toast('Isi bagian fb di config.js dulu');
    if (!FB.auth().currentUser) await FB.auth().signInWithPopup(new FB.auth.GoogleAuthProvider());
    const j = JSON.stringify(await dump());
    if (j.length > 9e5) return toast('Data terlalu besar untuk satu dokumen, pakai Unduh .json');
    await FB.firestore().collection('tama_backups').doc(new Date().toISOString().replace(/[:.]/g, '-')).set({ at: new Date().toISOString(), json: j });
    toast('Cadangan tersimpan di Firebase');
  } catch (e) { toast(e.message || 'Gagal menyimpan'); }
}
async function bkRestore() {
  try {
    const f = $('#rf').files[0]; if (!f || !confirm('Timpa aplikasi/game dan pengaturan dengan isi file ini?')) return;
    const d = JSON.parse(await f.text());
    const a = await sb.from('tama_apps').upsert(d.apps || []), s = await sb.from('tama_settings').upsert(d.settings || []);
    toast(a.error?.message || s.error?.message || 'Dipulihkan');
  } catch (e) { toast('File cadangan tidak valid'); }
}

let SHOTS = [];
function drawShots() {
  $('#shots').innerHTML = SHOTS.map((u, i) => `<div style="flex:none;text-align:center"><img src="${esc(u)}" alt="" style="height:120px"><div class="row" style="justify-content:center"><button class="g" data-a="sh-l" data-i="${i}">◀</button><button class="r" data-a="sh-x" data-i="${i}">✕</button><button class="g" data-a="sh-r" data-i="${i}">▶</button></div></div>`).join('') || '<p class="mut">Belum ada screenshot.</p>';
}
async function addShots(e) {
  const fs = [...e.target.files]; let n = 0;
  for (const f of fs) { try { toast(`Mengunggah ${++n}/${fs.length}…`); SHOTS.push(await up(f, 'shots')); drawShots(); } catch (x) { toast(x.message || 'Gagal mengunggah'); } }
  e.target.value = ''; toast('Selesai. Klik Simpan untuk menyimpan.');
}
async function notes() {
  const { data } = await sb.from('tama_notes').select('*').order('created_at', { ascending: false }).limit(50);
  $('#v').innerHTML = `<div class="box"><b>Kirim notifikasi</b><input id="nt" placeholder="Judul, misal: Game baru rilis!"><textarea id="nb" rows="2" placeholder="Isi (opsional)"></textarea><select id="ns"><option value="">Tanpa tautan aplikasi</option>${APPS.map(a => `<option value="${esc(a.slug)}">${esc(a.name)}</option>`).join('')}</select><button data-a="note-send">Kirim</button></div>` +
    (data || []).map(n => `<div class="box row"><div style="flex:1"><b>${esc(n.title)}</b><div class="mut">${esc(n.body)} · ${new Date(n.created_at).toLocaleString('id-ID')}</div></div><button class="r" data-a="note-del" data-id="${n.id}">Hapus</button></div>`).join('');
}
async function sendNote() {
  const title = $('#nt').value.trim(); if (!title) return toast('Judul wajib diisi');
  const { error } = await sb.from('tama_notes').insert({ title, body: $('#nb').value.trim() || null, slug: $('#ns').value || null });
  toast(error ? error.message : 'Terkirim'); notes();
}

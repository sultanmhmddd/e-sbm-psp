'use strict';

const SHORT = [
  'Hotel',
  'Tiket Pesawat',
  'Sewa Kendaraan',
  'Uang Harian',
  'Rapat Luar Kantor',
  'Konsumsi Rapat',
  'Transport Darat',
  'Ke Terminal/Bandara'
];

// Singkatan dan ejaan lain -> nama yang dipakai di PDF (tulis huruf kecil)
const ALIAS = Object.fromEntries(
  'jogja=yogyakarta;jogjakarta=yogyakarta;yogya=yogyakarta;diy=di yogyakarta;babel=bangka belitung;kepri=kepulauan riau;ntt=nusa tenggara timur;ntb=nusa tenggara barat;sumut=sumatera utara;sumbar=sumatera barat;sumsel=sumatera selatan;kalbar=kalimantan barat;kalteng=kalimantan tengah;kalsel=kalimantan selatan;kaltim=kalimantan timur;kaltara=kalimantan utara;sulut=sulawesi utara;sulteng=sulawesi tengah;sulsel=sulawesi selatan;sultra=sulawesi tenggara;sulbar=sulawesi barat;malut=maluku utara;jabar=jawa barat;jateng=jawa tengah;jatim=jawa timur;nad=aceh;nanggroe aceh darussalam=aceh;surakarta=solo;palangka raya=palangkaraya;pangkalpinang=pangkal pinang;ujung pandang=makassar;tolitoli=toli-toli;toli toli=toli-toli;jakarta selatan=dki jakarta;jakarta utara=dki jakarta;jakarta barat=dki jakarta;jakarta timur=dki jakarta;jakarta pusat=dki jakarta;kepulauan seribu=dki jakarta'
    .split(';')
    .map(s => s.split('='))
);

const $ = id => document.getElementById(id);
const N = s =>
  String(s || '')
    .toLowerCase()
    .replace(/\./g, '')
    .replace(/sumatra/g, 'sumatera')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const E = s =>
  String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const rp = n => 'Rp' + Number(n).toLocaleString('id-ID');
const pg = o => parseInt(o.halaman, 10) || 1;

const ICO =
  '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 2h7l4 4v12H5z"/><path d="M12 2v4h4M8 11h5M8 14h5"/></svg>';
const CH =
  '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 8l5 5 5-5"/></svg>';

// ---- State Dokumen Aktif ----
const DEFAULT_DOC_ID = 'default-kmk-296-2026';
const DEFAULT_DOC = {
  id: DEFAULT_DOC_ID,
  isDefault: true,
  label: 'KMK Nomor 296 Tahun 2026',
  pdfUrl: 'KMK_296.pdf',
  ket: { 1: 62, 2: 120, 3: 65, 4: 62, 5: 63, 6: 66, 7: 119, 8: 120 },
  meta: {
    nomor: '296',
    tahun: '2026',
    label: 'KMK Nomor 296 Tahun 2026',
    totalPages: 126,
    totalProvinces: Object.keys(DATA.prov || {}).length,
    totalRows: (DATA.poin || []).reduce((a, o) => a + o.tabel.reduce((b, t) => b + t.baris.length, 0), 0)
  },
  data: DATA
};

let docsList = [DEFAULT_DOC];
let activeDoc = DEFAULT_DOC;
let activeObjectUrl = null;
let D = activeDoc.data;
let PL = [];
let NAMES = [];
let ctx = null;

function rebuildSearchIndex() {
  D = activeDoc.data;
  PL = (D.places || []).map(([l, p]) => [N(l), p]);
  NAMES = [...new Set([...Object.values(D.prov || {}), ...(D.places || []).map(p => p[0])])];
}

function getActivePdfHref() {
  if (activeDoc.pdfBlob) {
    if (!activeObjectUrl) activeObjectUrl = URL.createObjectURL(activeDoc.pdfBlob);
    return activeObjectUrl;
  }
  return activeDoc.pdfUrl || 'KMK_296.pdf';
}

function getDocYear(doc) {
  if (doc && doc.meta && doc.meta.tahun) {
    const y = parseInt(doc.meta.tahun, 10);
    if (!Number.isNaN(y)) return y;
  }
  const m = /(20\d{2})/.exec((doc && doc.label) || '');
  return m ? parseInt(m[1], 10) : 0;
}

function sortDocs(list) {
  return [...list].sort((a, b) => {
    const ya = getDocYear(a);
    const yb = getDocYear(b);
    if (yb !== ya) return yb - ya;
    const ta = a.uploadedAt ? Date.parse(a.uploadedAt) || 0 : 0;
    const tb = b.uploadedAt ? Date.parse(b.uploadedAt) || 0 : 0;
    if (tb !== ta) return tb - ta;
    if (a.isDefault !== b.isDefault) return a.isDefault ? 1 : -1;
    return String(a.label || '').localeCompare(String(b.label || ''));
  });
}

function updateDocumentChrome() {
  const lbl = activeDoc.label || 'KMK Standar Biaya Masukan';
  const provCount = Object.keys(D.prov || {}).length;
  const poinCount = (D.poin || []).length;
  const pdfHref = getActivePdfHref();

  $('docBadge').textContent = lbl;
  $('docMeta').textContent = `${poinCount} Kategori Biaya, ${provCount} Provinsi`;
  $('factPoin').textContent = `${poinCount} Poin Biaya`;
  $('factProv').textContent = `${provCount} Provinsi`;
  $('kopDoc').textContent = `Standar Biaya Masukan (${lbl})`;

  $('pdf').href = pdfHref;
  $('deleteDocBtn').hidden = !!activeDoc.isDefault;
}

function setActiveDoc(doc) {
  if (activeObjectUrl) {
    URL.revokeObjectURL(activeObjectUrl);
    activeObjectUrl = null;
  }
  activeDoc = doc || DEFAULT_DOC;
  rebuildSearchIndex();
  updateDocumentChrome();
  renderDocSelect();
  draw($('q').value);
}

// ---- IndexedDB untuk menyimpan KMK unggahan user ----
const DB_NAME = 'sbm_kmk_db';
const DB_VER = 1;
const STORE_DOCS = 'docs';
const LS_ACTIVE_KEY = 'sbm_active_doc_id';

function openDB() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error('IndexedDB tidak tersedia'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VER);
    req.onupgradeneeded = e => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_DOCS)) {
        db.createObjectStore(STORE_DOCS, { keyPath: 'id' });
      }
    };
    req.onsuccess = e => resolve(e.target.result);
    req.onerror = () => reject(req.error);
  });
}

let useServerStorage = false;

async function fetchServerDocs() {
  if (location.protocol === 'file:') return null;
  try {
    const res = await fetch('api.php?action=list', { cache: 'no-store' });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) return null;
    const payload = await res.json();
    if (!payload || !payload.ok || !Array.isArray(payload.docs)) return null;
    useServerStorage = true;
    return payload.docs;
  } catch {
    return null;
  }
}

async function parseJsonSafe(res) {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function uploadDocToServer(doc) {
  const fd = new FormData();
  fd.append('pdf', doc.pdfBlob, doc.fileName || doc.id + '.pdf');
  const metaDoc = {
    id: doc.id,
    label: doc.label,
    fileName: doc.fileName,
    uploadedAt: doc.uploadedAt,
    meta: doc.meta,
    ket: doc.ket,
    data: doc.data
  };
  fd.append('doc', JSON.stringify(metaDoc));
  const res = await fetch('api.php?action=upload', { method: 'POST', body: fd });
  const payload = await parseJsonSafe(res);
  if (!res.ok || !payload || !payload.ok || !payload.doc) {
    if (res.status === 413) {
      throw new Error(
        (payload && payload.error) ||
          'Ukuran file PDF melebihi batas unggahan server. Hubungi Tim IT untuk menaikkan upload_max_filesize dan post_max_size.'
      );
    }
    throw new Error((payload && payload.error) || `Gagal menyimpan dokumen KMK ke server (HTTP ${res.status}).`);
  }
  return payload.doc;
}

async function deleteDocFromServer(id) {
  const res = await fetch('api.php?action=delete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id })
  });
  const payload = await parseJsonSafe(res);
  if (!res.ok || !payload || !payload.ok) {
    throw new Error((payload && payload.error) || `Gagal menghapus dokumen KMK di server (HTTP ${res.status}).`);
  }
}

async function loadSavedDocs() {
  const serverDocs = await fetchServerDocs();
  if (serverDocs !== null) return serverDocs;
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_DOCS, 'readonly');
      const req = tx.objectStore(STORE_DOCS).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

async function saveDocToDB(doc) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_DOCS, 'readwrite');
    tx.objectStore(STORE_DOCS).put(doc);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function deleteDocFromDB(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_DOCS, 'readwrite');
    tx.objectStore(STORE_DOCS).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function renderDocSelect() {
  const sel = $('docSelect');
  docsList = sortDocs(docsList);
  const labelCounts = {};
  docsList.forEach(d => {
    labelCounts[d.label] = (labelCounts[d.label] || 0) + 1;
  });
  sel.innerHTML = docsList
    .map(d => {
      let suffix = '';
      if (d.isDefault) {
        suffix = ' (Bawaan)';
      } else if (labelCounts[d.label] > 1 && d.fileName) {
        suffix = ` (${d.fileName})`;
      }
      return `<option value="${E(d.id)}"${d.id === activeDoc.id ? ' selected' : ''}>${E(d.label + suffix)}</option>`;
    })
    .join('');
}

// ---- Render Pencarian & Kartu Poin ----
function pdfBtn(o) {
  const href = getActivePdfHref();
  const ketPage = (activeDoc.ket && activeDoc.ket[o.id]) || pg(o);
  return (
    `<div class="src"><span>Sumber: ${E(activeDoc.label)}, halaman ${E(o.halaman)}</span>` +
    `<span class="btns">` +
    `<a class="pdfbtn" href="${href}#page=${pg(o)}" target="_blank" rel="noopener">${ICO}Buka di PDF, halaman ${pg(o)}</a>` +
    `<a class="pdfbtn alt" href="${href}#page=${ketPage}" target="_blank" rel="noopener">Lihat ketentuan, mulai hal. ${ketPage}</a>` +
    `</span></div>`
  );
}

function rowsOf(t) {
  if (!ctx) return t.baris;
  const { q, byName, all, isP } = ctx;
  return t.baris.filter(r =>
    r.lv === 'p'
      ? all.has(r.pv[0])
      : r.lv === 'k'
      ? (isP && r.pv.some(p => byName.has(p))) || r.q.includes(q)
      : false
  );
}

function tabsOf(o) {
  const tabs = o.tabel.map(t => ({ t, rows: rowsOf(t) }));
  const n = tabs.reduce((a, x) => a + x.rows.length, 0);
  if (ctx && n) {
    tabs.forEach(x => {
      x.rows = x.rows.concat(x.t.baris.filter(r => r.lv === 'u'));
    });
  }
  return { tabs, n };
}

function prep(o, x) {
  const two = o.id === 2 || o.id === 7;
  const rows = x.rows;
  const hu = rows.some(r => r.u);
  const kol = x.t.kolom || [];
  const c1 =
    o.id === 2 ? ['Asal', 'Tujuan'] : o.id === 7 ? ['Ibukota provinsi', 'Kabupaten/kota tujuan'] : ['Daerah / uraian'];
  return {
    c1,
    hu,
    kol,
    head: c1.concat(hu ? ['Satuan'] : [], kol),
    cells: rows.map(r => (two ? [r.n, r.n2] : [r.n]).concat(hu ? [r.u || ''] : [], r.v))
  };
}

function notesOf(x) {
  const t = [];
  if (x.rows.length && x.rows.every(r => r.lv === 'u')) t.push('Berlaku untuk semua daerah.');
  const pr = ctx && !ctx.isP ? x.rows.filter(r => r.lv === 'p') : [];
  if (pr.length) {
    t.push(
      'Tarif tingkat provinsi, berlaku untuk “' +
        ctx.raw.trim() +
        '”: ' +
        [...new Set(pr.map(r => r.n))].join(', ') +
        '.'
    );
  }
  return t;
}

function bodyHTML(o) {
  let h = pdfBtn(o);
  tabsOf(o).tabs.forEach(x => {
    if (!x.rows.length) return;
    const p = prep(o, x);
    const st = p.c1.length + (p.hu ? 1 : 0);
    if (x.t.sub) h += '<h3>' + E(x.t.sub) + '</h3>';
    notesOf(x).forEach(s => {
      h += '<p class="u">' + E(s) + '</p>';
    });
    h +=
      '<div class="tw"><table><thead><tr>' +
      p.head.map((t, i) => '<th' + (i >= st ? ' class="v"' : '') + '>' + E(t) + '</th>').join('') +
      '</tr></thead><tbody>';
    p.cells.forEach(c => {
      h +=
        '<tr>' +
        c
          .map((v, i) =>
            i < st
              ? '<td data-l="' + E(p.head[i]) + '">' + E(v) + '</td>'
              : '<td class="v" data-l="' + E(p.head[i]) + '">' + rp(v) + '</td>'
          )
          .join('') +
        '</tr>';
    });
    h += '</tbody></table></div>';
  });
  return h;
}

function card(o, n) {
  const numStr = String(o.id).padStart(2, '0');
  const sub = n ? 'Halaman ' + o.halaman + ' pada dokumen KMK' : 'Tidak ada data untuk daerah ini';
  const countText = n ? n + ' data' : '0 data';
  const body = !ctx
    ? ''
    : n
    ? bodyHTML(o)
    : '<p class="k0">Tidak ada data untuk “' + E(ctx.raw.trim()) + '” pada poin ini.</p>' + pdfBtn(o);
  return (
    '<details class="c' +
    (n ? '' : ' k') +
    '" id="poin-' +
    o.id +
    '" data-id="' +
    o.id +
    '"' +
    (ctx ? ' open data-r="1"' : '') +
    '><summary><span class="no">' +
    numStr +
    '</span><span class="t"><b>' +
    E(o.judul) +
    '</b><small>' +
    sub +
    '</small></span><span class="row-count">' +
    countText +
    '</span>' +
    CH +
    '</summary><div class="b">' +
    body +
    '</div></details>'
  );
}

function lev(a, b) {
  let p = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const c = [i];
    for (let j = 1; j <= b.length; j++) {
      c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    p = c;
  }
  return p[b.length];
}

function suggest(q) {
  if (q.length < 3) return [];
  const m = Math.max(1, Math.floor(q.length / 4));
  return NAMES.map(n => [n, lev(q, N(n))])
    .filter(x => x[1] <= m)
    .sort((a, b) => a[1] - b[1])
    .slice(0, 3)
    .map(x => x[0]);
}

function draw(raw) {
  const typed = N(raw);
  $('x').hidden = !raw;
  const q = typed.length < 2 ? typed : ALIAS[typed] || typed;
  if (q.length < 2) {
    ctx = null;
  } else {
    const byName = new Set(Object.keys(D.prov || {}).filter(k => k.includes(q)));
    const all = new Set(byName);
    PL.forEach(([l, p]) => {
      if (l.includes(q)) all.add(p);
    });
    ctx = { raw, q, byName, all, isP: byName.size > 0, alias: q !== typed };
  }

  const ns = (D.poin || []).map(o => tabsOf(o).n);
  const found = ns.filter(Boolean).length;
  $('st').hidden = !ctx;
  $('guideCard').hidden = !!ctx;
  $('kopq').textContent = ctx ? 'Hasil pencarian untuk: “' + raw.trim() + '”' : 'Standar Biaya Masukan';

  if (ctx) {
    let s =
      'Hasil untuk “' +
      E(raw.trim()) +
      '”' +
      (ctx.alias ? ' (dibaca sebagai “' + E(D.prov[q] || q.replace(/\b\w/g, c => c.toUpperCase())) + '”)' : '') +
      ': data ditemukan di ' +
      found +
      ' dari ' +
      D.poin.length +
      ' poin.';
    if (!found) {
      const sg = suggest(q);
      if (sg.length) {
        s += ' Maksud Anda: ' + sg.map(v => '<button type="button" class="sg">' + E(v) + '</button>').join(' ') + '?';
      }
    }
    $('sum').innerHTML = s;
  }

  $('nav').innerHTML = (D.poin || [])
    .map(
      (o, i) =>
        `<a class="ni${ctx && !ns[i] ? ' off' : ''}" href="#poin-${o.id}"><span class="no">${String(o.id).padStart(
          2,
          '0'
        )}</span><span>${SHORT[i] || o.judul}</span><span class="ct">${ns[i] || '–'}</span></a>`
    )
    .join('');

  $('out').innerHTML = (D.poin || []).map((o, i) => card(o, ns[i])).join('');
  animateCardsOnScroll();
  try {
    history.replaceState(null, '', ctx ? '#cari=' + encodeURIComponent(raw.trim()) : location.pathname + location.search);
  } catch {}
}

// ---- Animasi Scroll GSAP + ScrollTrigger (menghormati prefers-reduced-motion) ----
const prefersReducedMotion =
  typeof window !== 'undefined' &&
  window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let gsapInitialized = false;

function initMotion() {
  if (prefersReducedMotion || !window.gsap || gsapInitialized) return;
  gsapInitialized = true;
  if (window.ScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);
  }
  window.gsap.from('.hero-copy, .active-doc-frame, .side', {
    y: 8,
    opacity: 0,
    duration: 0.3,
    stagger: 0.05,
    ease: 'power2.out',
    clearProps: 'transform,opacity'
  });
}

function animateCardsOnScroll() {
  if (prefersReducedMotion || !window.gsap) return;
  const cards = document.querySelectorAll('#out details.c');
  if (!cards.length) return;
  if (window.ScrollTrigger) {
    window.ScrollTrigger.getAll().forEach(st => st.kill());
    window.ScrollTrigger.batch(cards, {
      start: 'top 92%',
      once: true,
      onEnter: batch => {
        window.gsap.fromTo(
          batch,
          { y: 14, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.35,
            stagger: 0.04,
            ease: 'power2.out',
            clearProps: 'transform,opacity'
          }
        );
      }
    });
    window.ScrollTrigger.refresh();
  }
}

// ---- Ekspor Excel (.xlsx) langsung di browser ----
const XH = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const ST = { title: 1, head: 2, text: 3, num: 4, sub: 5, note: 6, mid: 7, poin: 8 };
const esc = s =>
  String(s)
    .replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
const colL = i => {
  let s = '';
  i++;
  while (i > 0) {
    const m = (i - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    i = Math.floor((i - 1) / 26);
  }
  return s;
};
function crc32(b) {
  let c = -1;
  for (let i = 0; i < b.length; i++) {
    c ^= b[i];
    for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
  }
  return (c ^ -1) >>> 0;
}
function zip(files) {
  const te = new TextEncoder();
  const parts = [];
  const cd = [];
  let off = 0;
  files.forEach(f => {
    const nm = te.encode(f.name);
    const d = te.encode(f.data);
    const crc = crc32(d);
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true);
    lh.setUint16(4, 20, true);
    lh.setUint16(6, 0x0800, true);
    lh.setUint16(12, 0x21, true);
    lh.setUint32(14, crc, true);
    lh.setUint32(18, d.length, true);
    lh.setUint32(22, d.length, true);
    lh.setUint16(26, nm.length, true);
    parts.push(new Uint8Array(lh.buffer), nm, d);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true);
    ch.setUint16(4, 20, true);
    ch.setUint16(6, 20, true);
    ch.setUint16(8, 0x0800, true);
    ch.setUint16(14, 0x21, true);
    ch.setUint32(16, crc, true);
    ch.setUint32(20, d.length, true);
    ch.setUint32(24, d.length, true);
    ch.setUint16(28, nm.length, true);
    ch.setUint32(42, off, true);
    cd.push(new Uint8Array(ch.buffer), nm);
    off += 30 + nm.length + d.length;
  });
  const n = cd.reduce((a, x) => a + x.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, n, true);
  end.setUint32(16, off, true);
  return new Blob([...parts, ...cd, new Uint8Array(end.buffer)], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
}

const STYLES =
  XH +
  '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;Rp&quot;#,##0"/></numFmts>' +
  '<fonts count="6"><font><sz val="11"/><name val="Times New Roman"/></font><font><b/><sz val="11"/><name val="Times New Roman"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Times New Roman"/></font><font><b/><sz val="14"/><color rgb="FF244A1F"/><name val="Times New Roman"/></font><font><i/><sz val="10"/><color rgb="FF4F604B"/><name val="Times New Roman"/></font><font><b/><sz val="12"/><color rgb="FF244A1F"/><name val="Times New Roman"/></font></fonts>' +
  '<fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF244A1F"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE8F0E4"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFD4DFD0"/><bgColor indexed="64"/></patternFill></fill></fills>' +
  '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFBFBFBF"/></left><right style="thin"><color rgb="FFBFBFBF"/></right><top style="thin"><color rgb="FFBFBFBF"/></top><bottom style="thin"><color rgb="FFBFBFBF"/></bottom><diagonal/></border></borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="9">' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
  '<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
  '<xf numFmtId="0" fontId="2" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' +
  '<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="top"/></xf>' +
  '<xf numFmtId="0" fontId="1" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1"/>' +
  '<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>' +
  '<xf numFmtId="0" fontId="5" fillId="4" borderId="0" xfId="0" applyFont="1" applyFill="1"/>' +
  '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

function sheetXML(rows, widths) {
  let sd = '';
  rows.forEach((row, ri) => {
    const r = ri + 1;
    sd += '<row r="' + r + '"' + (row.h ? ' ht="' + row.h + '" customHeight="1"' : '') + '>';
    row.cells.forEach((c, ci) => {
      const ref = colL(ci) + r;
      const v = c[0];
      const s = c[1];
      sd +=
        v === null
          ? '<c r="' + ref + '" s="' + s + '"/>'
          : typeof v === 'number'
          ? '<c r="' + ref + '" s="' + s + '"><v>' + v + '</v></c>'
          : '<c r="' + ref + '" s="' + s + '" t="inlineStr"><is><t xml:space="preserve">' + esc(v) + '</t></is></c>';
    });
    sd += '</row>';
  });
  return (
    XH +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0" showGridLines="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>' +
    widths.map((w, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>').join('') +
    '</cols><sheetData>' +
    sd +
    '</sheetData><pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>'
  );
}

function buildXLSX() {
  const tgl = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const q = ctx.raw.trim();
  const NC = 6;
  const w = [];
  const rows = [
    { cells: [['E-SBM - Portal Standar Biaya Masukan', ST.title]] },
    { cells: [['Sumber: ' + activeDoc.label, ST.note]] },
    { cells: [['Hasil untuk: ' + q, ST.note]] },
    { cells: [['Diunduh pada ' + tgl, ST.note]] },
    { cells: [] }
  ];
  const band = (t, s, n) => ({ cells: [[t, s]].concat(Array(Math.max(n - 1, 0)).fill([null, s])) });
  D.poin.forEach(o => {
    const { tabs, n } = tabsOf(o);
    rows.push(band(o.id + '. ' + o.judul + '   |   KMK hal. ' + o.halaman, ST.poin, NC));
    if (!n) {
      rows.push({ cells: [['Tidak ada data untuk “' + q + '” pada poin ini.', ST.note]] }, { cells: [] });
      return;
    }
    tabs.forEach(x => {
      if (!x.rows.length) return;
      const p = prep(o, x);
      const st = p.c1.length + (p.hu ? 1 : 0);
      if (x.t.sub) rows.push(band(x.t.sub, ST.sub, p.head.length));
      notesOf(x).forEach(s => rows.push({ cells: [[s, ST.note]] }));
      rows.push({ h: 34, cells: p.head.map(t => [t, ST.head]) });
      p.cells.forEach(c => rows.push({ cells: c.map((v, k) => [v, k < st ? ST.text : ST.num]) }));
      rows.push({ cells: [] });
      p.head.forEach((t, k) => {
        const L = k < st ? Math.max(Math.min(t.length, 22), ...p.cells.map(c => String(c[k]).length)) : 18;
        w[k] = Math.max(w[k] || 0, L);
      });
    });
  });
  const sheets = [{ name: 'Hasil SBM', xml: sheetXML(rows, w.map(v => Math.min(Math.max(v + 3, 12), 46))) }];
  const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const N0 = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const files = [
    {
      name: '[Content_Types].xml',
      data:
        XH +
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        sheets
          .map(
            (s, i) =>
              '<Override PartName="/xl/worksheets/sheet' +
              (i + 1) +
              '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
          )
          .join('') +
        '</Types>'
    },
    {
      name: '_rels/.rels',
      data:
        XH +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' +
        R +
        '/officeDocument" Target="xl/workbook.xml"/></Relationships>'
    },
    {
      name: 'xl/workbook.xml',
      data:
        XH +
        '<workbook xmlns="' +
        N0 +
        '" xmlns:r="' +
        R +
        '"><sheets>' +
        sheets.map((s, i) => '<sheet name="' + esc(s.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') +
        '</sheets></workbook>'
    },
    {
      name: 'xl/_rels/workbook.xml.rels',
      data:
        XH +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        sheets
          .map((s, i) => '<Relationship Id="rId' + (i + 1) + '" Type="' + R + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>')
          .join('') +
        '<Relationship Id="rId' +
        (sheets.length + 1) +
        '" Type="' +
        R +
        '/styles" Target="styles.xml"/></Relationships>'
    },
    { name: 'xl/styles.xml', data: STYLES }
  ].concat(sheets.map((s, i) => ({ name: 'xl/worksheets/sheet' + (i + 1) + '.xml', data: s.xml })));
  return zip(files);
}

// ---- Modal Unggah & Validasi KMK ----
let pendingDoc = null;

function resetModalState() {
  pendingDoc = null;
  $('kmkFileInput').value = '';
  $('uploadProgress').hidden = true;
  $('progressFill').style.width = '0%';
  $('uploadError').hidden = true;
  $('uploadSuccess').hidden = true;
}

let lastFocusedBeforeModal = null;

function openModal() {
  lastFocusedBeforeModal = document.activeElement;
  resetModalState();
  $('kmkModal').hidden = false;
  $('closeModal').focus();
}

function closeModal() {
  $('kmkModal').hidden = true;
  if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
    lastFocusedBeforeModal.focus();
  }
  lastFocusedBeforeModal = null;
}

async function handleSelectedFile(file) {
  if (!file) return;
  resetModalState();

  const lower = (file.name || '').toLowerCase();
  if (!lower.endsWith('.pdf') && file.type !== 'application/pdf') {
    $('uploadError').hidden = false;
    $('uploadErrorMsg').textContent =
      'Berkas ditolak: Hanya file berformat PDF (.pdf) yang diperbolehkan. File "' +
      file.name +
      '" bukan file PDF.';
    return;
  }

  $('uploadProgress').hidden = false;
  $('progressFill').style.width = '5%';
  $('progressText').textContent = 'Membaca berkas PDF...';

  try {
    if (!window.pdfjsLib || !window.KMKParser) {
      throw new Error('Komponen pembaca PDF belum termuat. Silakan muat ulang halaman.');
    }
    if (location.protocol !== 'file:' && !window.pdfjsLib.GlobalWorkerOptions.workerSrc) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';
    }

    const buffer = await file.arrayBuffer();
    const parsed = await window.KMKParser.validateAndParseKMK(
      buffer,
      window.pdfjsLib,
      (pct, msg) => {
        $('progressFill').style.width = pct + '%';
        $('progressText').textContent = msg;
      },
      file.name
    );

    const id = 'kmk-' + Date.now();
    const pdfBlob = new Blob([buffer], { type: 'application/pdf' });
    pendingDoc = {
      id,
      isDefault: false,
      label: parsed.meta.label,
      fileName: file.name,
      uploadedAt: new Date().toISOString(),
      meta: parsed.meta,
      ket: parsed.ket,
      data: parsed.data,
      pdfBlob
    };

    $('uploadProgress').hidden = true;
    $('uploadSuccess').hidden = false;
    $('uploadSuccessMsg').textContent =
      `Terdeteksi "${parsed.meta.label}" (${parsed.meta.totalPages} halaman, ${parsed.meta.totalProvinces} provinsi, ${parsed.meta.totalRows} baris tarif). Klik tombol di bawah untuk mulai menggunakan dokumen ini.`;
  } catch (err) {
    $('uploadProgress').hidden = true;
    $('uploadError').hidden = false;
    $('uploadErrorMsg').textContent = err && err.message ? err.message : 'Gagal memproses file PDF.';
  }
}

// ---- Event Listeners ----
$('act').onclick = e => {
  const b = e.target.closest('button');
  if (!b || !ctx) return;
  if (b.dataset.a === 'print') {
    window.print();
  } else {
    const u = URL.createObjectURL(buildXLSX());
    const l = document.createElement('a');
    l.href = u;
    l.download = 'SBM-' + ctx.q.replace(/\s+/g, '-') + '.xlsx';
    document.body.appendChild(l);
    l.click();
    l.remove();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
  }
};

$('sum').onclick = e => {
  if (e.target.classList.contains('sg')) {
    $('q').value = e.target.textContent;
    draw($('q').value);
  }
};

$('out').addEventListener(
  'toggle',
  e => {
    const d = e.target;
    if (d.open && !d.dataset.r) {
      d.dataset.r = 1;
      d.querySelector('.b').innerHTML = bodyHTML(D.poin[d.dataset.id - 1]);
    }
  },
  true
);

$('nav').onclick = e => {
  const a = e.target.closest('a');
  if (!a) return;
  e.preventDefault();
  const d = document.querySelector(a.getAttribute('href'));
  if (d) {
    d.open = true;
    d.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
};

$('oa').onclick = () => document.querySelectorAll('#out details').forEach(d => (d.open = true));
$('ca').onclick = () => document.querySelectorAll('#out details').forEach(d => (d.open = false));

$('ch').innerHTML = ['Aceh', 'Jawa Barat', 'Banda Aceh', 'Papua', 'D.K.I. Jakarta', 'Surabaya']
  .map(v => '<button type="button">' + v + '</button>')
  .join('');
$('ch').onclick = e => {
  if (e.target.tagName === 'BUTTON') {
    $('q').value = e.target.textContent;
    draw($('q').value);
  }
};

$('q').oninput = e => draw(e.target.value);
$('x').onclick = () => {
  $('q').value = '';
  draw('');
  $('q').focus();
};

$('docSelect').onchange = e => {
  const found = docsList.find(d => d.id === e.target.value);
  if (found) {
    try {
      localStorage.setItem(LS_ACTIVE_KEY, found.id);
    } catch {}
    setActiveDoc(found);
  }
};

$('deleteDocBtn').onclick = async () => {
  if (activeDoc.isDefault) return;
  if (!confirm(`Hapus dokumen "${activeDoc.label}" dari daftar tersimpan?`)) return;
  const delId = activeDoc.id;
  try {
    if (useServerStorage) {
      await deleteDocFromServer(delId);
    } else {
      await deleteDocFromDB(delId);
    }
  } catch (err) {
    alert(err && err.message ? err.message : 'Gagal menghapus dokumen.');
    return;
  }
  docsList = docsList.filter(d => d.id !== delId);
  try {
    localStorage.setItem(LS_ACTIVE_KEY, DEFAULT_DOC_ID);
  } catch {}
  setActiveDoc(DEFAULT_DOC);
};

$('openUploadTop').onclick = openModal;
$('closeModal').onclick = closeModal;

const backToTopBtn = $('backToTop');
const footerEl = document.querySelector('footer');
function updateBackToTop() {
  backToTopBtn.hidden = window.scrollY < 360;
  if (backToTopBtn.hidden || !footerEl) return;
  const footerTop = footerEl.getBoundingClientRect().top;
  const overlap = Math.max(0, window.innerHeight - footerTop);
  backToTopBtn.style.bottom = (22 + overlap) + 'px';
}
backToTopBtn.onclick = () => {
  window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
};
addEventListener('scroll', updateBackToTop, { passive: true });
addEventListener('resize', updateBackToTop, { passive: true });
updateBackToTop();

$('kmkModal').onclick = e => {
  if (e.target === $('kmkModal')) closeModal();
};
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('kmkModal').hidden) closeModal();
});

$('kmkFileInput').onchange = e => {
  if (e.target.files && e.target.files[0]) handleSelectedFile(e.target.files[0]);
};

const dz = $('dropZone');
dz.ondragover = e => {
  e.preventDefault();
  dz.classList.add('dragover');
};
dz.ondragleave = () => dz.classList.remove('dragover');
dz.ondrop = e => {
  e.preventDefault();
  dz.classList.remove('dragover');
  if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
    handleSelectedFile(e.dataTransfer.files[0]);
  }
};

$('applyUploadedBtn').onclick = async () => {
  if (!pendingDoc) return;
  const btn = $('applyUploadedBtn');
  btn.disabled = true;
  btn.textContent = useServerStorage ? 'Menyimpan ke server...' : 'Menerapkan...';

  // Ganti entri non-default jika label dan nama file sama persis agar daftar tetap bersih
  const existing = docsList.find(
    d => !d.isDefault && d.label === pendingDoc.label && d.fileName === pendingDoc.fileName
  );
  if (existing) {
    pendingDoc.id = existing.id;
  }

  let savedDoc = pendingDoc;
  try {
    if (useServerStorage) {
      savedDoc = await uploadDocToServer(pendingDoc);
    } else {
      await saveDocToDB(pendingDoc);
    }
  } catch (err) {
    if (useServerStorage) {
      $('uploadSuccess').hidden = true;
      $('uploadError').hidden = false;
      $('uploadErrorMsg').textContent = err && err.message ? err.message : 'Gagal menyimpan ke server.';
      btn.disabled = false;
      btn.textContent = 'Terapkan Dokumen Ini Sekarang';
      return;
    }
  }

  docsList = sortDocs([...docsList.filter(d => d.id !== savedDoc.id), savedDoc]);
  try {
    localStorage.setItem(LS_ACTIVE_KEY, savedDoc.id);
  } catch {}
  btn.disabled = false;
  btn.textContent = 'Terapkan Dokumen Ini Sekarang';
  closeModal();
  setActiveDoc(savedDoc);
};

function fromHash() {
  const m = /^#cari=(.*)$/.exec(location.hash);
  const v = m ? decodeURIComponent(m[1]) : '';
  if ($('q').value !== v) {
    $('q').value = v;
    draw(v);
  }
}

addEventListener('hashchange', fromHash);
addEventListener('beforeprint', () => {
  $('kopd').textContent =
    'Dicetak pada ' + new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
});

// ---- Inisialisasi ----
(async function init() {
  const saved = await loadSavedDocs();
  docsList = sortDocs([DEFAULT_DOC, ...saved]);
  let savedActiveId = DEFAULT_DOC_ID;
  try {
    savedActiveId = localStorage.getItem(LS_ACTIVE_KEY) || DEFAULT_DOC_ID;
  } catch {}
  const initialDoc = docsList.find(d => d.id === savedActiveId) || DEFAULT_DOC;
  setActiveDoc(initialDoc);
  fromHash();
  initMotion();
})();

/* Client-side KMK Standar Biaya Masukan PDF Validator & Extractor
 * Memvalidasi apakah PDF adalah dokumen KMK SBM resmi, menolak PDF lain,
 * lalu mengekstrak 8 poin tarif SBM ke format DATA yang dipakai aplikasi.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.KMKParser = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const H4 = [
    'Pejabat Negara/Wakil Menteri/Eselon I',
    'Pejabat Negara Lainnya/Eselon II',
    'Eselon III/Gol. IV',
    'Eselon IV/Gol. III, II, I'
  ];

  const COLS = {
    '27': H4,
    '6': ['Bisnis', 'Ekonomi'],
    '34.1': ['Roda 4', 'Roda 6/Bus Sedang', 'Roda 6/Bus Besar'],
    '34.2': ['Besaran'],
    '34.3': ['Pick Up', 'Minibus', 'Double Gardan'],
    '25.1': ['Luar Kota', 'Dalam Kota > 8 Jam', 'Diklat'],
    '25.2': ['Luar Kota', 'Dalam Kota > 8 Jam'],
    '29.1': ['Halfday', 'Fullday', 'Fullboard'],
    '29.2': ['Besaran'],
    '36': ['Makan', 'Kudapan (Snack)'],
    '2': ['Besaran'],
    '5': ['Besaran']
  };

  const CITY = {
    'AMBON': 'MALUKU', 'BALIKPAPAN': 'KALIMANTAN TIMUR', 'BANDA ACEH': 'ACEH',
    'BANDAR LAMPUNG': 'LAMPUNG', 'BANDUNG': 'JAWA BARAT', 'BANJARMASIN': 'KALIMANTAN SELATAN',
    'BATAM': 'KEPULAUAN RIAU', 'BENGKULU': 'BENGKULU', 'BIAK': 'PAPUA',
    'DENPASAR': 'BALI', 'JAKARTA': 'D.K.I. JAKARTA', 'JAMBI': 'JAMBI',
    'JAYAPURA': 'PAPUA', 'KENDARI': 'SULAWESI TENGGARA', 'KUPANG': 'NUSA TENGGARA TIMUR',
    'MAKASSAR': 'SULAWESI SELATAN', 'MALANG': 'JAWA TIMUR', 'MANADO': 'SULAWESI UTARA',
    'MATARAM': 'NUSA TENGGARA BARAT', 'MEDAN': 'SUMATERA UTARA', 'PADANG': 'SUMATERA BARAT',
    'PALANGKARAYA': 'KALIMANTAN TENGAH', 'PALEMBANG': 'SUMATERA SELATAN', 'PALU': 'SULAWESI TENGAH',
    'PANGKAL PINANG': 'BANGKA BELITUNG', 'PEKANBARU': 'RIAU', 'PONTIANAK': 'KALIMANTAN BARAT',
    'SEMARANG': 'JAWA TENGAH', 'SOLO': 'JAWA TENGAH', 'SURABAYA': 'JAWA TIMUR',
    'YOGYAKARTA': 'D.I. YOGYAKARTA', 'GORONTALO': 'GORONTALO', 'MAMUJU': 'SULAWESI BARAT',
    'MANOKWARI': 'PAPUA BARAT', 'POSO': 'SULAWESI TENGAH', 'SORONG': 'PAPUA BARAT DAYA',
    'TANJUNG PANDAN': 'BANGKA BELITUNG', 'TANJUNG SELOR': 'KALIMANTAN UTARA',
    'TERNATE': 'MALUKU UTARA', 'TIMIKA': 'PAPUA TENGAH', 'TOLI-TOLI': 'SULAWESI TENGAH'
  };

  const SECTION_DEFS = [
    {
      id: 1,
      judul: 'Penginapan / Hotel',
      start: /^\s*27\.\s+SATUAN\s+BIAYA\s+PENGINAPAN/i,
      stop: /^\s*28\.\s+SATUAN/i,
      altStart: /SATUAN\s+BIAYA\s+PENGINAPAN\s+PERJALANAN\s+DINAS\s+DALAM\s+NEGERI/i
    },
    {
      id: 2,
      judul: 'Tiket Pesawat Dalam Negeri (PP)',
      start: /^\s*6\.\s+SATUAN\s+BIAYA\s+TIKET\s+PESAWAT\s+PERJALANAN\s+DINAS\s+DALAM/i,
      stop: /^\s*7\.\s+SATUAN/i,
      altStart: /SATUAN\s+BIAYA\s+TIKET\s+PESAWAT\s+PERJALANAN\s+DINAS\s+DALAM\s+NEGERI/i
    },
    {
      id: 3,
      judul: 'Sewa Kendaraan',
      start: /^\s*34\.\s+SATUAN\s+BIAYA\s+SEWA\s+KENDARAAN/i,
      stop: /^\s*35\.\s+SATUAN/i,
      altStart: /SATUAN\s+BIAYA\s+SEWA\s+KENDARAAN/i
    },
    {
      id: 4,
      judul: 'Uang Harian dan Uang Representasi',
      start: /^\s*25\.\s+SATUAN\s+BIAYA\s+UANG\s+HARIAN/i,
      stop: /^\s*26\.\s+SATUAN/i,
      altStart: /SATUAN\s+BIAYA\s+UANG\s+HARIAN\s+PERJALANAN\s+DINAS\s+DALAM\s+NEGERI/i
    },
    {
      id: 5,
      judul: 'Rapat/Pertemuan di Luar Kantor',
      start: /^\s*29\.\s+SATUAN\s+BIAYA\s+RAPAT/i,
      stop: /^\s*30\.\s+SATUAN/i,
      altStart: /SATUAN\s+BIAYA\s+RAPAT\/PERTEMUAN\s+DI\s+LUAR\s+KANTOR/i
    },
    {
      id: 6,
      judul: 'Konsumsi Rapat/Pertemuan',
      start: /^\s*36\.\s+SATUAN\s+BIAYA\s+KONSUMSI/i,
      stop: /^\s*37\.\s+SATUAN/i,
      altStart: /SATUAN\s+BIAYA\s+KONSUMSI\s+RAPAT/i
    },
    {
      id: 7,
      judul: 'Transportasi Darat Ibukota Provinsi ke Kabupaten/Kota',
      start: /NO\/IBUKOTA\s+PROVINSI/i,
      stop: /^\s*3\.\s+SATUAN\s+BIAYA\s+TRANSPORTASI\s+DARI\s+DKI/i,
      altStart: /TRANSPORTASI\s+DARAT\s+DARI\s+IBUKOTA\s+PROVINSI/i
    },
    {
      id: 8,
      judul: 'Transportasi dari/ke Terminal, Stasiun, Bandara, Pelabuhan',
      start: /^\s*5\.\s+SATUAN\s+BIAYA\s+TRANSPORTASI\s+DARI\s+DAN/i,
      stop: /^\s*6\.\s+SATUAN/i,
      altStart: /SATUAN\s+BIAYA\s+TRANSPORTASI\s+DARI\s+DAN\/ATAU\s+KE\s+TERMINAL/i
    }
  ];

  function collapseSpacedLetters(s) {
    if (!s) return s;
    return s.replace(/\b(?:[A-Z]\s){2,}[A-Z]\b/g, m => m.replace(/\s+/g, ''));
  }

  function norm(s) {
    return collapseSpacedLetters(String(s || ''))
      .toLowerCase()
      .replace(/sumatra/g, 'sumatera')
      .replace(/[^a-z0-9\s-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function titleCase(s) {
    s = collapseSpacedLetters(s);
    if (!s || s !== s.toUpperCase()) return s;
    const t = s.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
    return t.replace(/\b(Ii|Iii|Iv|Vi|Vii|Viii|Ix)\b/g, m => m.toUpperCase());
  }

  function colsFor(code) {
    const keys = Object.keys(COLS).sort((a, b) => b.length - a.length);
    for (const k of keys) {
      if (code.startsWith(k + '.')) return COLS[k];
    }
    return null;
  }

  function parseRp(t) {
    return parseInt(t.slice(2).replace(/\./g, ''), 10);
  }

  /** Reconstruct layout-preserving lines from PDF.js getTextContent() */
  function extractPageLines(textContent) {
    const items = textContent.items.filter(it => it.str && it.str.trim().length > 0);
    if (!items.length) return [];

    // Group items by Y coordinate (within 2.5pt tolerance)
    const rows = [];
    for (const it of items) {
      const x = it.transform[4];
      const y = it.transform[5];
      const w = it.width || 0;
      let row = rows.find(r => Math.abs(r.y - y) <= 2.5);
      if (!row) {
        row = { y, items: [] };
        rows.push(row);
      }
      row.items.push({ str: it.str, x, w });
    }

    // Sort top-to-bottom (higher Y first in PDF coordinates)
    rows.sort((a, b) => b.y - a.y);

    return rows.map(row => {
      row.items.sort((a, b) => a.x - b.x);
      let line = '';
      let prevEnd = null;
      for (const it of row.items) {
        const txt = it.str;
        if (!txt.trim() && prevEnd === null) continue;
        if (prevEnd !== null) {
          const gap = it.x - prevEnd;
          if (gap > 8) {
            line += '  ';
          } else if (gap > 1.5 && !line.endsWith(' ') && !txt.startsWith(' ')) {
            line += ' ';
          }
        }
        line += txt;
        prevEnd = it.x + it.w;
      }
      return line.trimEnd();
    });
  }

  function isPdfMagic(bytes) {
    if (!bytes || bytes.length < 5) return false;
    return bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46 && bytes[4] === 0x2D;
  }

  function extractKmkMeta(firstPagesText, fileName) {
    const clean = firstPagesText.replace(/\s+/g, ' ');
    let nomor = '';
    let tahun = '';
    const m = /NOMOR\s+([A-Z0-9./-]+)\s+TAHUN\s+(\d{4})/i.exec(clean);
    if (m) {
      nomor = m[1].trim();
      tahun = m[2].trim();
    } else {
      const y = /(20\d{2})/.exec(clean) || /(20\d{2})/.exec(fileName || '');
      if (y) tahun = y[1];
    }
    const label = nomor && tahun
      ? `KMK Nomor ${nomor} Tahun ${tahun}`
      : (tahun ? `KMK Standar Biaya Masukan Tahun ${tahun}` : `KMK Standar Biaya Masukan`);
    return { nomor, tahun, label };
  }

  async function validateAndParseKMK(arrayBuffer, pdfjsLib, onProgress, fileName) {
    const progress = typeof onProgress === 'function' ? onProgress : function () {};
    const bytes = new Uint8Array(arrayBuffer);

    progress(5, 'Memeriksa format berkas PDF...');
    if (!isPdfMagic(bytes)) {
      throw new Error('Berkas ditolak: File yang dipilih bukan berkas PDF yang valid.');
    }

    let pdf;
    try {
      const loadingTask = pdfjsLib.getDocument({ data: bytes, verbosity: 0 });
      pdf = await loadingTask.promise;
    } catch (err) {
      throw new Error('Berkas ditolak: PDF rusak atau tidak dapat dibaca (' + (err && err.message ? err.message : 'format tidak didukung') + ').');
    }

    const totalPages = pdf.numPages;
    if (totalPages < 15) {
      throw new Error(
        `Dokumen ditolak: Jumlah halaman hanya ${totalPages} halaman. Dokumen resmi KMK Standar Biaya Masukan memiliki puluhan hingga ratusan halaman daftar tarif.`
      );
    }

    progress(12, 'Memverifikasi keaslian dokumen KMK Standar Biaya Masukan...');
    const headLines = [];
    for (let p = 1; p <= Math.min(3, totalPages); p++) {
      const page = await pdf.getPage(p);
      const tc = await page.getTextContent();
      headLines.push(extractPageLines(tc).join('\n'));
    }
    const headText = headLines.join('\n').toUpperCase();

    const hasKmkTitle =
      (headText.includes('KEPUTUSAN MENTERI KEUANGAN') || headText.includes('PERATURAN MENTERI KEUANGAN')) &&
      headText.includes('STANDAR BIAYA MASUKAN');

    if (!hasKmkTitle) {
      throw new Error(
        'Dokumen ditolak: File PDF ini bukan merupakan dokumen KMK Standar Biaya Masukan. Tidak ditemukan judul resmi "Keputusan Menteri Keuangan ... Standar Biaya Masukan" pada halaman awal.'
      );
    }

    const meta = extractKmkMeta(headText, fileName);

    // Read all pages to locate sections dynamically and extract data
    const pagesLines = new Array(totalPages);
    for (let p = 1; p <= totalPages; p++) {
      if (p % 10 === 0 || p === totalPages) {
        progress(15 + Math.round((p / totalPages) * 55), `Membaca halaman ${p} dari ${totalPages}...`);
      }
      const page = await pdf.getPage(p);
      const tc = await page.getTextContent();
      pagesLines[p - 1] = extractPageLines(tc);
    }

    progress(72, 'Memeriksa kelengkapan tabel tarif KMK...');
    // Locate start page for each section dynamically
    const foundSections = {};
    for (const def of SECTION_DEFS) {
      let startPage = -1;
      for (let p = 0; p < totalPages; p++) {
        const joined = pagesLines[p].join('\n');
        if (def.start.test(joined) || pagesLines[p].some(l => def.start.test(l))) {
          startPage = p + 1;
          break;
        }
      }
      if (startPage === -1 && def.altStart) {
        for (let p = 0; p < totalPages; p++) {
          if (pagesLines[p].some(l => def.altStart.test(l))) {
            startPage = p + 1;
            break;
          }
        }
      }
      if (startPage !== -1) {
        foundSections[def.id] = startPage;
      }
    }

    const foundCount = Object.keys(foundSections).length;
    if (foundCount < 4) {
      throw new Error(
        `Dokumen ditolak: Hanya ditemukan ${foundCount} dari 8 struktur tabel tarif Standar Biaya Masukan. Pastikan Anda mengunggah lampiran lengkap KMK SBM.`
      );
    }

    progress(80, 'Mengekstrak 8 poin tarif berdasarkan daerah...');
    const CODE_RE = /^\s*(\d+(?:\.\d+)+)\s+(.*\S)\s*$/;
    const RP_RE = /^Rp[\d.]+$/;

    const out = [];
    for (const def of SECTION_DEFS) {
      const startPg = foundSections[def.id];
      if (!startPg) {
        out.push({ id: def.id, judul: def.judul, halaman: '-', tabel: [] });
        continue;
      }

      let on = false;
      let done = false;
      let stack = {};
      let prov = null;
      const tabs = new Map();
      const order = [];
      let lastPg = startPg;

      // Scan up to 18 pages from startPg or until stop marker
      const maxPg = Math.min(totalPages, startPg + 18);
      for (let pg = startPg; pg <= maxPg; pg++) {
        const lines = pagesLines[pg - 1];
        for (const line of lines) {
          if (!line.trim() || /^\s*-\s*\d+\s*-\s*$/.test(line)) continue;
          if (!on) {
            if (def.start.test(line) || (def.altStart && def.altStart.test(line))) {
              on = true;
              if (def.id === 7) continue;
            } else {
              continue;
            }
          } else if (def.stop.test(line)) {
            done = true;
            break;
          }

          lastPg = pg;
          let line2 = line;
          if (def.id === 5 && /^\s+1\s{2,}FULLBOARD/.test(line)) {
            line2 = '29.2.1  ' + line.trim().replace(/^1\s+/, '');
          }
          const m = CODE_RE.exec(line2);
          if (!m) continue;

          const code = m[1];
          const rest = m[2];
          const toks = rest.split(/\s{2,}/);
          const vals = [];
          while (toks.length && RP_RE.test(toks[toks.length - 1])) {
            vals.unshift(parseRp(toks.pop()));
          }

          if (!vals.length) {
            if (def.id === 7) {
              prov = rest.trim();
            } else {
              const d = code.split('.').length;
              const nextStack = {};
              for (const k of Object.keys(stack)) {
                if (Number(k) < d) nextStack[k] = stack[k];
              }
              nextStack[d] = rest.trim();
              stack = nextStack;
            }
            continue;
          }

          const r = { k: code, v: vals };
          if (def.id === 2) {
            r.n = toks[0] || '';
            r.n2 = toks[1] || '';
          } else if (def.id === 7) {
            r.p = prov || '';
            r.n = toks[0] || '';
            r.n2 = toks[1] || '';
            r.u = toks[2] || '';
          } else {
            if (toks.length === 1) {
              r.n = '';
              r.u = toks[0];
            } else {
              r.n = toks[0] || '';
              r.u = toks[1] || '';
            }
          }

          if (code === '25.2.1') r.n = 'PEJABAT NEGARA/WAKIL MENTERI';
          if (r.n.endsWith('/')) r.n += code === '36.1' ? ' SETARA' : '';

          const sub = def.id !== 7
            ? Object.keys(stack).map(Number).sort((a, b) => a - b).filter(d => d >= 2).map(d => stack[d]).join(' › ')
            : '';
          const cArr = colsFor(code);
          const key = sub + '||' + (def.id !== 2 ? JSON.stringify(cArr || []) : 'x');
          if (!tabs.has(key)) {
            tabs.set(key, { sub, kolom: cArr, baris: [] });
            order.push(key);
          }
          tabs.get(key).baris.push(r);
        }
        if (done) break;
      }

      const hal = lastPg > startPg ? `${startPg}-${lastPg}` : `${startPg}`;
      out.push({ id: def.id, judul: def.judul, halaman: hal, tabel: order.map(k => tabs.get(k)) });
    }

    // Build PROV from poin 1 (Penginapan / Hotel)
    const PROV = {};
    if (out[0] && out[0].tabel[0]) {
      for (const r of out[0].tabel[0].baris) {
        if (r.n) PROV[norm(r.n)] = titleCase(r.n);
      }
    }

    if (Object.keys(PROV).length < 20) {
      throw new Error(
        'Dokumen ditolak: Data tarif provinsi tidak lengkap atau tidak dapat diekstrak dari dokumen ini.'
      );
    }

    progress(92, 'Menyusun indeks pencarian daerah...');
    for (const o of out) {
      for (const t of o.tabel) {
        t.sub = t.sub ? t.sub.split(' › ').map(x => titleCase(x)).join(' › ') : '';
        for (const r of t.baris) {
          r.n = titleCase(r.n);
          if (r.n2 !== undefined) r.n2 = titleCase(r.n2);
          if (o.id === 2) {
            const p1 = CITY[r.n.toUpperCase()];
            const p2 = CITY[r.n2.toUpperCase()];
            const pvSet = new Set();
            if (p1) pvSet.add(norm(p1));
            if (p2) pvSet.add(norm(p2));
            r.pv = Array.from(pvSet).sort();
            r.lv = 'k';
            r.q = norm(r.n + ' ' + r.n2);
          } else if (o.id === 7) {
            r.pv = [norm(r.p)];
            delete r.p;
            r.lv = 'k';
            r.q = norm(r.n + ' ' + r.n2);
          } else if (PROV[norm(r.n)]) {
            r.pv = [norm(r.n)];
            r.lv = 'p';
            r.q = norm(r.n);
          } else {
            r.pv = [];
            r.lv = 'u';
            r.q = '';
          }
          delete r.k;
        }
      }
    }

    const placesMap = {};
    for (const o of out) {
      if (o.id === 7) {
        for (const t of o.tabel) {
          for (const r of t.baris) {
            if (r.pv && r.pv[0] && PROV[r.pv[0]]) {
              placesMap[r.n] = r.pv[0];
              placesMap[r.n2] = r.pv[0];
            }
          }
        }
      }
    }
    for (const [c, p] of Object.entries(CITY)) {
      const np = norm(p);
      if (PROV[np] && !placesMap[titleCase(c)]) {
        placesMap[titleCase(c)] = np;
      }
    }

    const places = Object.entries(placesMap).sort((a, b) => a[0].localeCompare(b[0]));

    // Detect explanation (ketentuan) pages dynamically where possible
    const ket = { 1: 62, 2: 120, 3: 65, 4: 62, 5: 63, 6: 66, 7: 119, 8: 120 };
    const ketMarkers = {
      1: { re: /27\.\s+Satuan Biaya Penginapan/i, after: (foundSections[6] || 48) + 2 },
      2: { re: /6\.\s+Satuan Biaya Tiket Pesawat/i, after: (foundSections[2] || 81) + 10 },
      3: { re: /34\.\s+Satuan Biaya Sewa Kendaraan/i, after: (foundSections[6] || 48) + 2 },
      4: { re: /25\.\s+Satuan Biaya Uang Harian/i, after: (foundSections[6] || 48) + 2 },
      5: { re: /29\.\s+Satuan Biaya Rapat/i, after: (foundSections[6] || 48) + 2 },
      6: { re: /36\.\s+Satuan Biaya Konsumsi/i, after: (foundSections[6] || 48) + 2 },
      7: { re: /2\.\s+Satuan Biaya Transportasi Darat/i, after: (foundSections[2] || 81) + 10 },
      8: { re: /5\.\s+Satuan Biaya Transportasi dari dan\/atau ke/i, after: (foundSections[2] || 81) + 10 }
    };
    for (const [pid, cfg] of Object.entries(ketMarkers)) {
      for (let p = Math.min(totalPages, cfg.after); p <= totalPages; p++) {
        if (pagesLines[p - 1].some(l => cfg.re.test(l))) {
          ket[pid] = p;
          break;
        }
      }
    }

    const totalRows = out.reduce((acc, o) => acc + o.tabel.reduce((a, t) => a + t.baris.length, 0), 0);
    progress(100, 'Ekstraksi selesai!');

    return {
      meta: {
        ...meta,
        totalPages,
        totalProvinces: Object.keys(PROV).length,
        totalRows
      },
      ket,
      data: {
        prov: PROV,
        poin: out,
        places
      }
    };
  }

  return {
    validateAndParseKMK
  };
}));

"""Cek silang data.js terhadap PDF memakai alat berbeda (pdfplumber), bukan alat yang dipakai ekstrak_data.py.
Pakai:  pip install pdfplumber
        python cek_data.py KMK_296.pdf
Hasil: tiap angka di data.js harus ada di PDF pada baris dengan nama yang cocok. Kalau ada yang tidak cocok,
skrip berakhir dengan kode 1. Peringatan (baris PDF yang tidak masuk data) perlu dilihat manual: biasanya itu
tabel lain yang kebetulan ada di halaman yang sama."""
import sys, os, re, json
try:
    import pdfplumber
except ImportError:
    sys.exit('Pasang dulu: pip install pdfplumber')
here = os.path.dirname(os.path.abspath(__file__))
pdf = sys.argv[1] if len(sys.argv) > 1 else os.path.join(here, '..', 'KMK_296.pdf')
src = open(os.path.join(here, '..', 'data.js'), encoding='utf8').read()
data = json.loads(src[src.index('=') + 1:].strip().rstrip(';'))
RP = re.compile(r'^Rp\s*([\d.]+)$')
norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower().replace('sumatra', 'sumatera'))
def pages(h):
    a, _, b = h.partition('-'); return range(int(a), int(b or a) + 1)

errors = warnings = 0
print('Cek data.js terhadap', os.path.basename(pdf), '\n')
with pdfplumber.open(pdf) as P:
    for o in data['poin']:
        pdf_rows = []
        for pg in pages(o['halaman']):
            for tb in P.pages[pg - 1].extract_tables():
                for row in tb:
                    cells = [(c or '').replace('\n', ' ').strip() for c in row]
                    vals = tuple(int(m.group(1).replace('.', '')) for c in cells if (m := RP.match(c)))
                    if vals:
                        nm = ''.join(c for c in cells if c and not RP.match(c) and not re.fullmatch(r'[\d.]+', c))
                        pdf_rows.append({'hal': pg, 'nm': norm(nm), 'v': vals, 'teks': ' | '.join(c for c in cells if c), 'pakai': False})
        rows = [(t, r) for t in o['tabel'] for r in t['baris']]
        tak_ada = []
        for t, r in rows:
            nm = norm(r.get('n', '') + r.get('n2', ''))
            hit = next((p for p in pdf_rows if not p['pakai'] and p['v'] == tuple(r['v']) and nm in p['nm']), None)
            if hit: hit['pakai'] = True
            else: tak_ada.append((nm, r['v']))
            if len(r['v']) != len(t['kolom'] or []): tak_ada.append((nm, 'jumlah kolom tidak sama dengan judul kolom'))
        lebih = [p for p in pdf_rows if not p['pakai']]
        prov = {p for t in o['tabel'] for r in t['baris'] for p in r['pv']}
        errors += len(tak_ada); warnings += len(lebih)
        status = 'OK' if not tak_ada else 'ADA YANG TIDAK COCOK'
        print(f"Poin {o['id']} ({o['judul'][:34]}): data {len(rows)} baris, PDF {len(pdf_rows)} baris -> {status}")
        for x in tak_ada[:5]: print('    TIDAK ADA DI PDF:', x)
        for p in lebih[:3]: print(f"    PERINGATAN, baris PDF tidak masuk data (hal. {p['hal']}): {p['teks'][:90]}")
        if o['id'] in (2, 7, 8):
            kurang = [v for k, v in data['prov'].items() if k not in prov]
            print(f"    mencakup {len(prov)} dari {len(data['prov'])} provinsi; belum ada: {', '.join(kurang) or '-'}")
print(f"\nKesimpulan: {errors} baris tidak cocok, {warnings} peringatan.")
print('Data sesuai PDF.' if not errors else 'Periksa baris yang tidak cocok sebelum data dipakai.')
sys.exit(1 if errors else 0)
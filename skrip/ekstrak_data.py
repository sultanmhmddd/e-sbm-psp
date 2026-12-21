"""Ekstrak 8 tabel SBM dari PDF KMK 296 menjadi data.js.
Pakai: python ekstrak_data.py KMK_296.pdf   (butuh poppler: perintah pdftotext)"""
import re, json
import subprocess, sys, os
PDF = sys.argv[1] if len(sys.argv) > 1 else 'KMK_296.pdf'
txt = subprocess.run(['pdftotext', '-layout', PDF, '-'], capture_output=True, text=True, encoding='utf8', check=True).stdout
pages = txt.split('\f')
P = {1:('Penginapan / Hotel',28,29,r'^\s*27\.\s+SATUAN',r'^\s*28\.\s+SATUAN','28'),
 2:('Tiket Pesawat Dalam Negeri (PP)',81,89,r'^\s*6\.\s+SATUAN BIAYA TIKET PESAWAT PERJALANAN DINAS DALAM',r'^\s*7\.\s+SATUAN','81-88'),
 3:('Sewa Kendaraan',44,47,r'^\s*34\.\s+SATUAN',r'^\s*35\.\s+SATUAN','44-46'),
 4:('Uang Harian dan Uang Representasi',23,25,r'^\s*25\.\s+SATUAN',r'^\s*26\.\s+SATUAN','23-24'),
 5:('Rapat/Pertemuan di Luar Kantor',33,36,r'^\s*29\.\s+SATUAN',r'^\s*30\.\s+SATUAN','33-35'),
 6:('Konsumsi Rapat/Pertemuan',48,49,r'^\s*36\.\s+SATUAN',r'^\s*37\.\s+SATUAN','48'),
 7:('Transportasi Darat Ibukota Provinsi ke Kabupaten/Kota',69,79,r'NO/IBUKOTA PROVINSI',r'^\s*3\.\s+SATUAN BIAYA TRANSPORTASI DARI DKI','69-78'),
 8:('Transportasi dari/ke Terminal, Stasiun, Bandara, Pelabuhan',80,81,r'^\s*5\.\s+SATUAN BIAYA TRANSPORTASI DARI DAN',r'^\s*6\.\s+SATUAN','80')}
H4=['Pejabat Negara/Wakil Menteri/Eselon I','Pejabat Negara Lainnya/Eselon II','Eselon III/Gol. IV','Eselon IV/Gol. III, II, I']
COLS={'27':H4,'6':['Bisnis','Ekonomi'],'34.1':['Roda 4','Roda 6/Bus Sedang','Roda 6/Bus Besar'],'34.2':['Besaran'],
 '34.3':['Pick Up','Minibus','Double Gardan'],'25.1':['Luar Kota','Dalam Kota > 8 Jam','Diklat'],'25.2':['Luar Kota','Dalam Kota > 8 Jam'],
 '29.1':['Halfday','Fullday','Fullboard'],'29.2':['Besaran'],'36':['Makan','Kudapan (Snack)'],'2':['Besaran'],'5':['Besaran']}
def cols(code):
    for k in sorted(COLS,key=len,reverse=True):
        if code.startswith(k+'.'): return COLS[k]
CODE=re.compile(r'^\s*(\d+(?:\.\d+)+)\s+(.*\S)\s*$')
def rp(t): return int(t[2:].replace('.',''))
out=[]
for pid,(judul,a,b,start,stop,hal) in P.items():
    on=False; done=False; stack={}; prov=None; tabs={}; order=[]
    for pg in range(a,b+1):
        for line in pages[pg-1].splitlines():
            if not line.strip() or re.match(r'^\s*-\s*\d+\s*-\s*$',line): continue
            if not on:
                if re.search(start,line): on=True
                else: continue
                if pid==7: continue
            elif re.search(stop,line): done=True; break
            line2=line
            if pid==5 and re.match(r'^\s+1\s{2,}FULLBOARD',line): line2='29.2.1  '+re.sub(r'^1\s+','',line.strip())
            m=CODE.match(line2)
            if not m: continue
            code,rest=m.group(1),m.group(2)
            toks=re.split(r'\s{2,}',rest)
            vals=[]
            while toks and re.fullmatch(r'Rp[\d.]+',toks[-1]): vals.insert(0,rp(toks.pop()))
            if not vals:
                if pid==7: prov=rest.strip()
                else:
                    d=len(code.split('.')); stack={k:v for k,v in stack.items() if k<d}; stack[d]=rest.strip()
                continue
            r={'k':code,'v':vals}
            if pid==2: r['n'],r['n2']=toks[0],toks[1]
            elif pid==7: r['p']=prov; r['n'],r['n2'],r['u']=toks[0],toks[1],toks[2]
            else:
                if len(toks)==1: r['n']='';r['u']=toks[0]
                else: r['n'],r['u']=toks[0],toks[1]
            if code=='25.2.1': r['n']='PEJABAT NEGARA/WAKIL MENTERI'
            if r['n'].endswith('/'): r['n']+=' SETARA' if code=='36.1' else ''
            sub=' › '.join(stack[d] for d in sorted(stack) if d>=2) if pid!=7 else ''
            key=(sub,tuple(cols(code) or []) if pid!=2 else ('x',))
            if key not in tabs: tabs[key]={'sub':sub,'kolom':cols(code),'baris':[]}; order.append(key)
            tabs[key]['baris'].append(r)
        if done: break
    out.append({'id':pid,'judul':judul,'halaman':hal,'tabel':[tabs[k] for k in order]})

# ---- bentuk data akhir
d=out
def norm(s):
    s=s.lower().replace('sumatra','sumatera').replace('.',' ' if False else '')
    s=re.sub(r'[^a-z0-9\s-]',' ',s); return re.sub(r'\s+',' ',s).strip()
def title(s):
    if not s.isupper(): return s
    return re.sub(r'\b(Ii|Iii|Iv|Vi|Vii|Viii|Ix)\b', lambda m: m.group(1).upper(), s.title())
PROV={norm(r['n']):title(r['n']) for r in d[0]['tabel'][0]['baris']}   # 38 provinsi dari tabel hotel
assert len(PROV)==38
CITY={'AMBON':'MALUKU','BALIKPAPAN':'KALIMANTAN TIMUR','BANDA ACEH':'ACEH','BANDAR LAMPUNG':'LAMPUNG','BANDUNG':'JAWA BARAT','BANJARMASIN':'KALIMANTAN SELATAN','BATAM':'KEPULAUAN RIAU','BENGKULU':'BENGKULU','BIAK':'PAPUA','DENPASAR':'BALI','JAKARTA':'D.K.I. JAKARTA','JAMBI':'JAMBI','JAYAPURA':'PAPUA','KENDARI':'SULAWESI TENGGARA','KUPANG':'NUSA TENGGARA TIMUR','MAKASSAR':'SULAWESI SELATAN','MALANG':'JAWA TIMUR','MANADO':'SULAWESI UTARA','MATARAM':'NUSA TENGGARA BARAT','MEDAN':'SUMATERA UTARA','PADANG':'SUMATERA BARAT','PALANGKARAYA':'KALIMANTAN TENGAH','PALEMBANG':'SUMATERA SELATAN','PALU':'SULAWESI TENGAH','PANGKAL PINANG':'BANGKA BELITUNG','PEKANBARU':'RIAU','PONTIANAK':'KALIMANTAN BARAT','SEMARANG':'JAWA TENGAH','SOLO':'JAWA TENGAH','SURABAYA':'JAWA TIMUR','YOGYAKARTA':'D.I. YOGYAKARTA','GORONTALO':'GORONTALO','MAMUJU':'SULAWESI BARAT','MANOKWARI':'PAPUA BARAT','POSO':'SULAWESI TENGAH','SORONG':'PAPUA BARAT DAYA','TANJUNG PANDAN':'BANGKA BELITUNG','TANJUNG SELOR':'KALIMANTAN UTARA','TERNATE':'MALUKU UTARA','TIMIKA':'PAPUA TENGAH','TOLI-TOLI':'SULAWESI TENGAH'}
bad=[]
for o in d:
    for t in o['tabel']:
        t['sub']=' › '.join(title(x) for x in t['sub'].split(' › '))
        for r in t['baris']:
            r['n']=title(r['n']); 
            if 'n2' in r: r['n2']=title(r['n2'])
            if o['id']==2:
                r['pv']=sorted({norm(CITY[x]) for x in (r['n'].upper(),r['n2'].upper())}); r['lv']='k'; r['q']=norm(r['n']+' '+r['n2'])
            elif o['id']==7:
                r['pv']=[norm(r.pop('p'))]; r['lv']='k'; r['q']=norm(r['n']+' '+r['n2'])
            elif norm(r['n']) in PROV:
                r['pv']=[norm(r['n'])]; r['lv']='p'; r['q']=norm(r['n'])
            else:
                r['pv']=[]; r['lv']='u'; r['q']=''
            for p in r['pv']:
                if p not in PROV: bad.append((o['id'],p))
            r.pop('k',None)
print('provinsi tak dikenal:',sorted(set(bad)))

data={'prov':PROV,'poin':d}
places={}
for o in d:
    if o['id']==7:
        for t in o['tabel']:
            for r in t['baris']: places[r['n']]=r['pv'][0]; places[r['n2']]=r['pv'][0]
for c,p in CITY.items(): places.setdefault(c.title(),norm(p))
data['places']=sorted(places.items())
assert all(p in PROV for _,p in data['places'])
dst=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data.js')
open(dst,'w',encoding='utf8').write('const DATA='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n')
for o in d:
    for t in o['tabel']: print('poin',o['id'],'|',len(t['baris']),'baris |',t['sub'][:60] or o['judul'][:40])
print('Selesai ->',os.path.normpath(dst))
"""Build prefix shards from GeoNames cities5000, by normalized first character."""
import gzip,json,zipfile,sys,unicodedata,collections,pathlib
out=pathlib.Path(sys.argv[2])
out.mkdir(exist_ok=True,parents=True)
letters=collections.defaultdict(list)
with zipfile.ZipFile(sys.argv[1]) as z:
 for line in z.open("cities5000.txt"):
  c=line.decode().split('\t')
  name,ascii_name,lat,lon,iso,pop=c[1],c[2],float(c[4]),float(c[5]),c[8],int(c[14])
  for label in dict.fromkeys([name,ascii_name]):
   if not label: continue
   text=''.join(v for v in unicodedata.normalize('NFKD',label) if not unicodedata.category(v).startswith('M')).lower().strip()
   if not text:continue
   letters[ord(text[0]) if text[0].isascii() else 0].append([label,iso,lat,lon,pop,text])
for key,rows in letters.items():
 rows.sort(key=lambda a:-a[4])
 (out/(str(key)+'.gz')).write_bytes(gzip.compress(json.dumps(rows,ensure_ascii=False,separators=(',',':')).encode(),6,mtime=0))
(out/'credits.txt').write_text('Place names, country, population and coordinates extracted and normalized from GeoNames cities5000. https://download.geonames.org/export/dump/ · CC BY 4.0 https://creativecommons.org/licenses/by/4.0/')

"""Index one Overpass TSV response. Keep OpenStreetMap data separately redistributable under ODbL."""
import csv, gzip, collections,sys,json,math,pathlib
query='[out:csv(::type,::id,::lat,::lon,name,operator,"addr:city","addr:street","addr:country",access,opening_hours,"socket:type2","socket:type2_combo","socket:chademo","socket:type1_combo","socket:nacs","socket:type2:output","socket:type2_combo:output","socket:chademo:output","socket:type1_combo:output","socket:nacs:output",::count)][timeout:120];nwr["amenity"="charging_station"];out center;out count;'
if len(sys.argv)==1:
 print(query)
 sys.exit()
src,out=sys.argv[1:]
base=pathlib.Path(out)
base.mkdir(exist_ok=True,parents=True)
tiles=collections.defaultdict(list)
links=collections.defaultdict(dict)
count=None
missing=0
with open(src,newline='') as f:
 for i,row in enumerate(csv.DictReader(f,delimiter='\t')):
  t=row['@type']
  if t=='count':
   count=int(row['@count']);assert count==i;break
  assert t in ('node','way','relation')
  uid=int(row['@id'])
  if not row["@lat"] or not row["@lon"]:
   missing+=1;continue
  y,x=float(row['@lat']),float(row['@lon'])
  assert -90<=y<=90 and -180<=x<=180
  key=f'{math.floor(y)}_{math.floor(x)}'
  links[uid%128][f'osm-{t}-{uid}']=key
  tiles[key].append(dict(id=uid,type=t,lat=y,lon=x,tags={k:v for k,v in row.items() if not k.startswith('@') and v}))
count-=missing
assert count and sum(map(len,links.values()))==count
def write(name,data):
 (base/(str(name)+'.gz')).write_bytes(gzip.compress(json.dumps(data,separators=(',',':'),ensure_ascii=False).encode(),6,mtime=0))
for k,v in tiles.items():write(k,v)
for k,v in links.items():write('id'+str(k),v)
write('index',dict(total=count,tiles={k:len(v) for k,v in tiles.items()}))
(base/'LICENSE.txt').write_text('© OpenStreetMap contributors. Database licensed under the Open Database License 1.0. https://www.openstreetmap.org/copyright and https://opendatacommons.org/licenses/odbl/1-0/ . Geographic shards contain the selected station fields from Overpass, separately provided in machine-readable gzip JSON.\nQuery\n'+query)
print(len(tiles),count)

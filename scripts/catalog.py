"""Build a fresh, versioned set of geographic shards from the OCM GitHub archive."""
import collections, gzip, json, math, sys, tarfile, pathlib, datetime
archive, output=sys.argv[1:]
out=pathlib.Path(output)
out.mkdir(parents=True,exist_ok=True)
def write(path,data):
 raw=json.dumps(data,separators=(',',':'),ensure_ascii=False).encode()
 (out/path).write_bytes(gzip.compress(raw,6,mtime=0) if path.endswith('.gz') else raw)
def records():
 with tarfile.open(archive,'r|gz',bufsize=1024*128) as f:
  for entry in f:
   if not entry.isfile():continue
   if entry.name.endswith('/referencedata.json'):
    yield 'ref',json.load(f.extractfile(entry))
   elif '/OCM-' in entry.name and entry.name.endswith('.json'):
    yield entry.name.split('/')[-2],json.load(f.extractfile(entry))
   f.members.clear()
tiles=collections.defaultdict(list)
ids=collections.defaultdict(dict)
cities=collections.defaultdict(list)
counts=collections.Counter()
providers=collections.Counter()
skipped=collections.Counter()
for code,p in records():
 if code=='ref':
  ref=p
  continue
 a=p.get('AddressInfo') or {}
 lat,lng=a.get('Latitude'),a.get('Longitude')
 if p.get('SubmissionStatusTypeID') not in (100,200) or p.get('StatusTypeID') in (150,200,210):
  skipped['unpublished/planned/removed']+=1;continue
 if lat is None or lng is None or not(-90<lat<90 and -180<=lng<180) or (not lat and not lng):continue
 provider=p.get('DataProviderID')
 if provider not in (1,2,18,19,24,28,29,30,32) and not (provider and provider>=31 and provider!=32):
  skipped[str(provider)]+=1;continue
 key=str(math.floor(lat))+'_'+str(math.floor(lng))
 city=(a.get('Town') or '').strip()
 i=p['ID']
 if i in ids[i//5000]:continue
 ids[i//5000][i]=key
 counts[code]+=1;providers[provider]+=1
 if city:cities[city,code].append((lat,lng))
 tiles[key].append([i,round(lat,6),round(lng,6),code,a.get('Title'),a.get('AddressLine1'),city,a.get('StateOrProvince'),a.get('Postcode'),p.get('OperatorID'),p.get('UsageTypeID'),p.get('StatusTypeID'),(p.get('DateLastVerified') or '')[:10],provider,(p.get('UsageCost') or '')[:180],[[c.get('ConnectionTypeID'),c.get('PowerKW'),c.get('CurrentTypeID'),c.get('Quantity')] for c in p.get('Connections') or []]])
print(counts.most_common(15),providers,skipped,flush=True)
lookup={k:{a['ID']:a['Title'] for a in ref[k]} for k in ['Operators','ConnectionTypes','UsageTypes','CurrentTypes','StatusTypes']}
lookup['Countries']={a['ISOCode']:a['Title'] for a in ref['Countries']}
lookup['Providers']={a['ID']:a['Title'] for a in ref['DataProviders'] if a['ID'] in providers}
notes=['Station data via https://github.com/openchargemap/ocm-export, compacted and geographically indexed. Names and license statements from the included reference data.','CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ · CC BY 3.0 https://creativecommons.org/licenses/by/3.0/ · CC0 https://creativecommons.org/publicdomain/zero/1.0/ · OGL https://www.nationalarchives.gov.uk/doc/open-government-licence/version/2/']
for a in ref['DataProviders']:
 if a['ID'] not in providers:continue
 if a['ID']>=31 and a['ID'] not in (32,147) and 'CC0' not in (a.get('License') or '').replace('-',''):raise ValueError((a['ID'],a['Title'],a['License']))
 notes.append(str(a['ID'])+' '+a['Title']+' '+str(a.get('WebsiteURL') or '')+' '+str(a.get('License')))
(out/'credits.txt').write_text('\n\n'.join(notes))
for key,data in tiles.items():write(key+'.gz',data)
for key,data in ids.items():write('id'+str(key)+'.gz',data)
def center(pos):
 pos.sort()
 return [round(n,5) for n in pos[len(pos)//2]]
write('places.gz',[[c,k,*center(pos),len(pos)] for (c,k),pos in sorted(cities.items(),key=lambda x:-len(x[1]))])
write('index.gz',dict(**lookup,tiles={k:len(v) for k,v in tiles.items()},counts=counts,total=sum(counts.values())))
print(len(tiles),len(cities),sum(counts.values()))

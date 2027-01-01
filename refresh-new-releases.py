from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.request import urlopen, Request
from urllib.parse import urlencode
import json, re, sys, time, xml.etree.ElementTree as ET
root=Path(__file__).resolve().parent
cfg=(root/'config.js').read_text()
ids=sorted(set(re.findall(r'\burl:\s*"(PL[a-zA-Z0-9_-]+)"',cfg)))
assert ids
path=root/'recent-releases.json'
old=json.loads(path.read_text()) if path.exists() else {}
now=datetime.now(timezone.utc)
stamp=now.isoformat()
floor=(now-timedelta(days=120)).isoformat()[:10]
ns={'a':'http://www.w3.org/2005/Atom','yt':'http://www.youtube.com/xml/schemas/2015'}
def fetch(id):
 reason='Feed unavailable'
 for attempt in range(2):
  try:
   url='https://www.youtube.com/feeds/videos.xml?'+urlencode({'playlist_id':id})
   with urlopen(Request(url,headers={'User-Agent':'MusicForTheSpirit-ReleaseFeed/1.0'}), timeout=12) as r:
    feed=ET.fromstring(r.read(2_000_000))
   if feed.tag!='{'+ns['a']+'}feed':raise ValueError('Not an Atom feed')
   items=[]
   for e in feed.findall('a:entry',ns):
    vid=e.findtext('yt:videoId',default='',namespaces=ns)
    title=e.findtext('a:title',default='',namespaces=ns).strip()
    date=e.findtext('a:published',default='',namespaces=ns)
    if re.fullmatch(r'[A-Za-z0-9_-]{11}',vid) and title and re.match(r'^\d{4}-\d\d-\d\dT',date):
     items.append((vid,title,date))
   return id,items,None
  except Exception as e:
   reason=f'{type(e).__name__}: {e}'
   if not attempt: time.sleep(2)
 return id,None,reason
def fetch_all(wanted):
 with ThreadPoolExecutor(max_workers=5) as pool: return {r[0]:r for r in pool.map(fetch,wanted)}
# YouTube sometimes refuses every feed for a minute or so. Wait and ask again
# for only the missing ones, staying inside the workflow's five-minute limit.
started=time.monotonic()
found=fetch_all(ids)
last=time.monotonic()-started
for wait in (15,30,60):
 missing=[i for i in ids if found[i][1] is None]
 if not missing or time.monotonic()-started+wait+last>170:break
 print(f'{len(missing)}/{len(ids)} feeds unavailable; trying those again in {wait}s.',file=sys.stderr)
 time.sleep(wait)
 again=time.monotonic()
 found.update(fetch_all(missing))
 last=time.monotonic()-again
results=[found[i] for i in ids]
failed=[i for i,a,_ in results if a is None]
for why in sorted({w for _,a,w in results if a is None}):print('Feed error: '+why,file=sys.stderr)
if len(failed)==len(ids):sys.exit('All feeds unavailable; keeping the last good index.')
videos={}
for row in old.get('videos',[]):
 if row['date'][:10]>=floor:
  copies=[p for p in row['playlists'] if p in ids]
  if copies: videos[row['id']]={**row,'playlists':copies}
for pid,rows,_ in results:
 if rows is None:continue
 current={v for v,_,_ in rows}
 # A short feed represents the whole playlist. A full feed only gives recent
 # entries; retain earlier observations rather than treating omissions as deletes.
 if len(rows)<15:
  for vid,row in list(videos.items()):
   if pid in row['playlists'] and vid not in current:
    row['playlists'].remove(pid)
    if not row['playlists']:del videos[vid]
 for vid,title,date in rows:
  if date[:10]<floor:continue
  row=videos.setdefault(vid,{'id':vid,'title':title,'date':date,'firstIndexedAt':stamp,'playlists':[]})
  row['title']=title
  row['date']=date
  if pid not in row['playlists']:row['playlists'].append(pid)
out={'checkedAt':stamp,'playlistCount':len(ids),'failedPlaylists':failed,'videos':sorted(videos.values(),key=lambda x:(x['date'],x['id']),reverse=True)}
path.write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n')
print(f'{len(videos)} distinct recent videos; {len(ids)-len(failed)}/{len(ids)} playlist feeds checked.')
if failed:print('Unavailable playlists: '+', '.join(failed),file=sys.stderr)

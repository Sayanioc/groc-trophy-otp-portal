"""Convert the reviewed private Excel into private/winner_registry.json using only Python's standard library."""
from zipfile import ZipFile
from xml.etree import ElementTree as ET
from pathlib import Path
import json,re,sys
MAIN='{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'; REL='{http://schemas.openxmlformats.org/officeDocument/2006/relationships}'; PKG='{http://schemas.openxmlformats.org/package/2006/relationships}'
def ci(ref):
 n=0
 for c in re.match(r'([A-Z]+)',ref).group(1):n=n*26+ord(c)-64
 return n-1
def read(path):
 with ZipFile(path) as z:
  ss=[]
  if 'xl/sharedStrings.xml' in z.namelist():
   root=ET.fromstring(z.read('xl/sharedStrings.xml'));ss=[''.join(t.text or '' for t in si.iter(MAIN+'t')) for si in root.findall(MAIN+'si')]
  wb=ET.fromstring(z.read('xl/workbook.xml'));rels=ET.fromstring(z.read('xl/_rels/workbook.xml.rels'));rm={r.attrib['Id']:r.attrib['Target'] for r in rels.findall(PKG+'Relationship')}
  sh=next(s for s in wb.find(MAIN+'sheets') if s.attrib['name']=='Primary Mobile Registry');target=rm[sh.attrib[REL+'id']];root=ET.fromstring(z.read('xl/'+target));out=[]
  for row in root.iter(MAIN+'row'):
   d={}
   for c in row.findall(MAIN+'c'):
    t=c.attrib.get('t');v=c.find(MAIN+'v');ins=c.find(MAIN+'is');value=''
    if t=='s' and v is not None:value=ss[int(v.text)]
    elif t=='inlineStr' and ins is not None:value=''.join(x.text or '' for x in ins.iter(MAIN+'t'))
    elif v is not None:value=v.text or ''
    d[ci(c.attrib['r'])]=value
   if d:
    a=['']*(max(d)+1)
    for k,v in d.items():a[k]=v
    out.append(a)
  return out
src=Path(sys.argv[1] if len(sys.argv)>1 else 'GROC_Primary_Mobile_Registry_Review.xlsx');rows=read(src);header_index=next(i for i,row in enumerate(rows) if 'Result ID' in row);h={v:i for i,v in enumerate(rows[header_index])};rows=rows[header_index+1:];output=[]
for r in rows:
 def g(k):return r[h[k]].strip() if h[k]<len(r) else ''
 if not g('Result ID'):continue
 approved=re.sub(r'\D','',g('Approved Mobile'));mobile='+91'+approved[-10:] if len(approved)>=10 else ''
 participants=[g('Primary Participant')]+([g('Partner Participant')] if g('Partner Participant') else [])
 guardians=[g('Primary Guardian')]+([g('Partner Guardian')] if g('Partner Participant') else [])
 output.append({'resultId':g('Result ID'),'category':g('Category'),'event':g('Event'),'eventType':g('Event Type'),'position':g('Position'),'participants':participants,'guardians':guardians,'primaryMobileE164':mobile,'suggestedMobileE164':g('Suggested Mobile'),'mobileMatchStatus':g('Match Status'),'requiredPhotoCount':int(float(g('Required Photos'))),'isActive':g('Active For OTP').upper()=='YES' and bool(mobile),'sourceRow':int(float(g('Source Row'))) if g('Source Row') else None})
out=Path('private/winner_registry.json');out.parent.mkdir(exist_ok=True);out.write_text(json.dumps(output,indent=2,ensure_ascii=False),encoding='utf-8');print(f'Wrote {out}: {len(output)} results, {sum(x["isActive"] for x in output)} active')

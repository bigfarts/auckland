// A shared drive belongs to a development, not to any one doorway. Pin
// all its plans plus the approaches, barriers and addresses in the yard.
import sites from './streetscape-rebuilt-court-data.js'
import {pathBounds} from './world-math.js'
import {laneStamp,structureStamp} from './architecture-plan-stamp.js'

export function rebuiltCourtStamp(s,owners,paving){
  if(!s.b||!s.r||!s.l||!s.d)return
  const ids=new Set(owners),seen=new Set()
  let {a,b,c,d}=pathBounds(paving.flat(),.1)
  for(const r of s.b){
    if(!ids.has(r[0]))continue
    if(seen.has(r[0]))return
    seen.add(r[0])
    const p=pathBounds(r[1],.1)
    a=Math.min(a,p.a)
    b=Math.min(b,p.b)
    c=Math.max(c,p.c)
    d=Math.max(d,p.d)
  }
  if(!owners.length||owners.length!==seen.size)return
  const contacts=[]
  const near=(line,scale,pad=3)=>{
    const q=pathBounds(line,scale)
    return q.a<=c+pad&&q.b<=d+pad&&q.c>=a-pad&&q.d>=b-pad
  }
  for(const r of s.b)if(near(r[1],.1))contacts.push(['b',r[0],r[6],structureStamp(r)])
  for(const r of s.r)if(near(r[7],.05,3+r[2]*.005))contacts.push(['r',r[0],laneStamp(r)])
  for(const r of s.l)if(r[0]>=4&&r[0]<=10&&r[0]!==9&&near(r[3],.1))contacts.push(['l',r])
  for(const r of s.d)if(r[0]>=a-3&&r[0]<=c+3&&r[1]>=b-3&&r[1]<=d+3)contacts.push(['d',r])
  // Reordering unrelated sheet records must not invalidate a survey.
  const signature=JSON.stringify([s.i,s.j,owners,paving,contacts.map(r=>JSON.stringify(r)).sort()])
  let h=2166136261
  for(let i=0;i<signature.length;i++)h=Math.imul(h^signature.charCodeAt(i),16777619)
  return h>>>0
}

export function rebuiltSurfaces(s,key){
  const page=sites[key]
  if(!page)return
  const out=[]
  for(const [ids,stamp,quads] of page){
    if(rebuiltCourtStamp(s,ids,quads)!==stamp)continue
    for(const q of quads){
      const p=q.map(v=>v*.1)
      out.push({...pathBounds(p),p,id:ids[0],chip:false})
    }
  }
  return out
}

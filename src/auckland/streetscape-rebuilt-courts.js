// A shared drive belongs to a development, not to any one doorway. Pin
// all its plans plus the approaches, barriers and addresses in the yard.
import sites from './streetscape-rebuilt-court-data.js'
import {drivePitch,driveBlue,driveFinish} from './streetscape-drive-finish.js'
import {pathBounds} from './world-math.js'
import {laneStamp,structureStamp} from './architecture-plan-stamp.js'

export function rebuiltCourtStamp(s,owners,paving,way){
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
  if(way)contacts.push(['drive',way])
  // Reordering unrelated sheet records must not invalidate a survey.
  const signature=JSON.stringify([s.i,s.j,owners,paving,contacts.map(r=>JSON.stringify(r)).sort()])
  let h=2166136261
  for(let i=0;i<signature.length;i++)h=Math.imul(h^signature.charCodeAt(i),16777619)
  return h>>>0
}

// Resolve the measured strip in the same direction as the clipped
// way. Project both ends onto its straight segment. Keep the original
// phase through the earlier corners of the drive.
function jointRun(r,p){
  const line=r[7],way=r[0],finish=driveFinish(way,r[1],r[4])
  if(finish&&finish.mask!=='#00db08')return
  const pitch=drivePitch(way,finish)
  let prior=0
  for(let i=2;i<line.length;i+=2){
    const x=line[i-2]*.05,z=line[i-1]*.05
    const dx=line[i]*.05-x,dz=line[i+1]*.05-z
    const length=Math.hypot(dx,dz)
    if(length<.002)continue
    const project=j=>((p[j]-x)*dx+(p[j+1]-z)*dz)/length
    const t=[project(0),project(2),project(4),project(6)]
    const first=Math.min(t[0],t[3]),last=Math.max(t[1],t[2])
    const inner=Math.max(t[0],t[3]),outer=Math.min(t[1],t[2])
    if(first>1.4&&last<length-1.4&&inner>3&&outer<length-3&&outer-inner>8.8&&
      [0,2,4,6].every(j=>Math.abs(dx*(p[j+1]-z)-dz*(p[j]-x))<length*3.7)){
      // Intersect each existing transverse joint with both edges,
      // including the slanted ends of a narrowing shoulder.
      const lines=[]
      const cut=(a,b,u)=>{
        const v=(u-t[a])/(t[b]-t[a])
        lines.push(p[2*a]*(1-v)+p[2*b]*v,p[2*a+1]*(1-v)+p[2*b+1]*v)
      }
      const phase=pitch*.516-prior-first
      const offset=phase-Math.floor(phase/pitch)*pitch
      for(let u=first+offset;u<last;u+=pitch){
        if(u<t[0])cut(3,0,u)
        else if(u>t[1])cut(1,2,u)
        else cut(0,1,u)
        if(u<t[3])cut(0,3,u)
        else if(u>t[2])cut(2,1,u)
        else cut(3,2,u)
      }
      return {lines,chip:driveBlue(way,r[4],false,finish)===18,
        mask:finish?.mask??'#00db00',far:finish?.far??'#008900'}
    }
    prior+=length
  }
}

export function rebuiltSurfaces(s,key,table=sites){
  const page=table[key]
  if(!page)return
  const out=[]
  for(const [ids,stamp,quads,way] of page){
    if(rebuiltCourtStamp(s,ids,quads,way)!==stamp)continue
    const line=way&&s.r.filter(r=>r[0]===way)
    if(way&&line.length!==1)continue
    const parts=[]
    for(const q of quads){
      const p=q.map(v=>v*.1)
      const joints=way&&jointRun(line[0],p)
      if(way&&!joints)break
      const surface={...pathBounds(p),p,id:ids[0],chip:joints?.chip??false}
      if(joints)Object.assign(surface,{way,joints})
      parts.push(surface)
    }
    if(parts.length===quads.length)out.push(...parts)
  }
  return out
}

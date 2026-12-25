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
    const u=(p[0]+p[6])*.5-x,v=(p[1]+p[7])*.5-z
    const a=(p[2]+p[4])*.5-x,b=(p[3]+p[5])*.5-z
    const start=(dx*u+dz*v)/length,end=(dx*a+dz*b)/length
    if(start>3&&end<length-3&&end-start>8.8&&
      Math.abs(dx*v-dz*u)<length*2.5&&Math.abs(dx*b-dz*a)<length*2.5){
      const phase=pitch*.516-prior-start
      return {pitch,first:phase-Math.floor(phase/pitch)*pitch,length:end-start,
        chip:driveBlue(way,r[4],false,finish)===18,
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

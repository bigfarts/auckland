// Rebuild against the current active geometry, retaining the original
// known controls. Native checks are required for every released fit.
import {readFileSync,writeFileSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {originalLayout,driveClearance} from '../../test/pad-clearance.mjs'
import widths from '../../src/auckland/architecture-width-data.js'

const [source,other,output,review,index,report]=process.argv.slice(2)
const discover=review==='--discover'
const approved=discover?null:new Map(JSON.parse(readFileSync(review)).map(q=>[q.id,q]))
const counts={},count=k=>counts[k]=(counts[k]||0)+1
const {get,world}=district()
const pending=new Map(),accepted=[],pages={}
widths.clear()

function propose(q){
  const {near:a,far:b}=q
  const [centre,width,score,margin]=q.pad
  const [low,peak,roof,height,slope]=q.laser
  const [,,,,w,t,span]=q.face
  if(!q.drive||q.way||q.control||score<.581||margin<.017)return
  if(roof<.82||height<2.13||low<.57||peak>1.92||slope>1.25)return
  if(width<2.5||width>5.75||width>3.76&&width<4.49)return
  if(Math.min(a[2],b[2])<.55||Math.min(a[3],a[4],b[3],b[4])<.29||
    Math.min(a[0]+b[0],a[1]+b[1])<.42||Math.max(a[0]+b[0],a[1]+b[1])<.82)return
  const leaf=width>4?4.92:2.65,edge=(span-leaf)*.5-.29
  const s=t+centre
  if(edge<.01||Math.abs(s)-edge>.25)return
  const v=Math.min(edge,Math.max(-edge,s))
  if(q.kind!==9&&(Math.abs(q.door-v)<leaf*.5+.9||v*t<=0))return
  if(Math.abs(v-t)<.52&&Math.abs(leaf-w)<.62)return
  const gain=Math.abs(width-2*q.drive[2])+Math.abs(centre)*.8-
    Math.abs(width-(leaf<3?3.09:4.96))-Math.abs(v-s)
  if(gain<.37)return
  return [Math.round(v*100),Math.round(leaf*100)]
}
for(const file of [source,other]){
  for(const line of readFileSync(file,'utf8').trim().split('\n')){
    const [key,rows]=JSON.parse(line)
    for(const q of rows){
      if(q.control){count('reference');continue}
      const trial=propose(q)
      if(!trial)continue
      count('proposed')
      const selection=approved?.get(q.id)
      if(approved&&!selection)continue
      if(!pending.has(key))pending.set(key,new Map())
      pending.get(key).set(q.id,{...q,key,trial,selection})
    }
  }
}

for(const [key,items] of pending){
  const s=get(key)
  world.tiles.clear()
  world.tiles.set(key,s)
  const houses=()=>world.houses(s.x+600,s.z+600,600)
  const before=new Map()
  for(const m of houses()){
    const q=items.get(m.id)
    if(!q)continue
    const prior=originalLayout(world,m)
    if(typeof prior==='string'){count('before_'+prior);continue}
    const {f:{garage:g},q:{drive:p}}=prior
    const [x,z,nx,nz,w,t]=q.face,[bx,bz,half]=q.drive
    if(q.stamp!=null&&q.stamp!==prior.stamp||JSON.stringify(q.ring)!==JSON.stringify(m.r[1])||
      Math.hypot(g.x-s.x-x,g.z-s.z-z)>.001||Math.hypot(g.nx-nx,g.nz-nz)>.001||
      Math.hypot(g.t-t,g.w-w)>.001||Math.hypot(p.bx-s.x-bx,p.bz-s.z-bz,p.half-half)>.001){
      count('stale')
      continue
    }
    const decision=q.selection
    if(decision&&(decision.stamp!==prior.stamp||decision.key!==key))throw Error('Stale observation '+q.id)
    q.record=[prior.stamp,...q.trial]
    if(decision){
      const [,l,r]=decision.edge
      const wide=q.trial[1]>400
      const measured=(l+r)*.5
      if(wide?r-l<4.34:r-l>4.04)throw Error('Conflicting widths '+q.id)
      if(Math.abs(measured-q.pad[0])>.58)throw Error('Conflicting stations '+q.id)
      if(wide&&g.w>=4.89)q.record[2]=Math.round(100*g.w)
      const edge=.5*(q.face[6]-q.record[2]*.01)-.29
      // Follow the near photo section to the same wall. The second
      // section is withheld until after all openings have been fitted.
      const centre=Math.min(edge,Math.max(-edge,g.t+measured))
      q.record[1]=Math.round(centre*20)*5
      const {light,sealed,grass}=decision
      if(!Number.isInteger(light)||light<48||light>232||sealed&&light>122)throw Error('Paving tone '+q.id)
      q.record.push(sealed?-light:light)
      if(grass){
        const [a,b,w,t]=grass
        if(sealed||grass.length!==4||!grass.every(Number.isFinite)||a<0||b<a+.45||
           w<.22||w>.92||Math.abs(t)+.98>=q.record[2]*.005+.22)throw Error('Track shape '+q.id)
        q.record.push(...grass.map(v=>Math.round(100*v)))
      }
    }
    before.set(m.id,prior)
  }
  for(const id of before.keys())widths.set(id,items.get(id).record)
  world.tiles.set(key,{...s,houses:undefined,houseMasks:undefined,lots:undefined})
  for(const m of houses()){
    const prior=before.get(m.id)
    if(!prior)continue
    const q=items.get(m.id)
    const current=driveClearance(world,m,prior,q.record)
    if(typeof current==='string'){count(current);continue}
    const g=current.f.garage
    q.street=current.f.street
    q.old=prior.f.garage
    q.now=g
    q.route=current.q.drive
    q.previous=prior.q.drive
    count(q.kind===9?'shed':'house')
    count(g.w>q.old.w+.1?'wide':g.w<q.old.w-.1?'narrow':'move')
    ;(pages[key]??=[]).push(m.id)
    accepted.push(q)
  }
  widths.clear()
}
console.log(counts)
accepted.sort((a,b)=>a.id-b.id)
if(!accepted.length||new Set(accepted.map(q=>q.id)).size!==accepted.length)throw Error('Owners')
if(discover){
  writeFileSync(output,JSON.stringify(accepted))
}else{
  if(approved.size!==accepted.length)throw Error('A reviewed opening no longer fits')
  const rows=accepted.map(q=>'  ['+q.id+',['+q.record+']],')
  writeFileSync(output,'// Generated by register-pad-openings.mjs. OpenStreetMap data, ODbL 1.0.\n'+
    '// Wall stamp, station, width, paving light (negative for sealed) and\n'+
    '// optional grass start, end, width and offset. All distances in cm.\n'+
    'export default new Map([\n'+rows.join('\n')+'\n])\n')
  writeFileSync(index,'{\n'+Object.entries(pages).map(([key,ids])=>'  "'+key+'":['+ids+']').join(',\n')+'\n}\n')
  if(report)writeFileSync(report,JSON.stringify(accepted))
  const scores=accepted.filter(q=>q.selection.check).map(q=>{
    const [distance,left,right]=q.selection.check
    const {x,z,nx,nz}=q.old
    const offset=p=>{
      const dx=p.bx-p.ax,dz=p.bz-p.az
      const s=dx*nx+dz*nz
      const c=(p.ax-x)*nz-(p.az-z)*nx+distance*(dx*nz-dz*nx)/s
      const h=p.half*Math.hypot(dx,dz)/s
      return [Math.abs(c-(left+right)*.5),.5*(Math.abs(c-h-left)+Math.abs(c+h-right))]
    }
    return [...offset(q.previous),...offset(q.route)]
  })
  const mean=scores.reduce((a,r)=>r.map((v,i)=>(a[i]||0)+v),[]).map(v=>v/scores.length)
  console.log({sites:accepted.length,pages:Object.keys(pages).length,
    checks:scores.length,meanCentreAndEdgeError:mean})
}

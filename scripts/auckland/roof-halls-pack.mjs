// Link a surveyed cross-section only if the full historical position
// stream matches and none of the existing registrations own the range.
import {readFileSync,writeFileSync} from 'node:fs'
import {isDeepStrictEqual} from 'node:util'
import assert from 'node:assert/strict'
import {packRoofs} from './packed-roofs.mjs'
import {previous} from './roof-spans.mjs'
import {archived,owner,street,distant,packed,fittings} from './roof-halls-mesh.mjs'
import {observations} from './roof-compound-surface.mjs'
import {district} from '../../test/district.mjs'
import {withSeed} from '../../src/mesh.js'
import {hash} from '../../src/auckland/world.js'
import {roofColour} from '../../src/auckland/homes.js'
import {shapeHash} from '../../src/auckland/architecture-clearance.js'
import {pitchStamp} from '../../src/auckland/architecture-hips.js'
import {outlook} from '../../src/auckland/outlook-build.js'
import {profile} from '../../src/auckland/architecture-elevation.js'
import {shoppingBlock,floorCount} from '../../src/auckland/architecture-mall.js'
import {retailWalk} from '../../src/auckland/architecture-walk.js'
import {arcades} from '../../src/auckland/architecture-arcades.js'
import {corners,edges} from '../../src/auckland/roofs.js'
import {refitRanges} from '../../src/auckland/architecture-refit-data.js'
import {fallRanges} from '../../src/auckland/architecture-fall-data.js'
import {bayRanges as hallRanges} from '../../src/auckland/architecture-bay-data.js'
import {bayProfile} from '../../src/auckland/architecture-bay-roof.js'

const shallow=process.argv.includes('--falls')
const refit=process.argv.includes('--refit')
const bayRanges=refit?refitRanges:shallow?fallRanges:hallRanges
const [fits,check,out,report]=process.argv.slice(2).filter(q=>q!=='--falls'&&q!=='--refit')
const rows=readFileSync(fits,'utf8').trim().split('\n').map(q=>JSON.parse(q))
const {get,area,world}=district()
const probes=observations(check)
const rejected=[],accepted=[]
for(const key of Object.keys(bayRanges))delete bayRanges[key]
function locate(block,p,n){
  const count=block.readUInt32LE(0)
  if(!count)return
  const coords=block.subarray(8)
  let start=-1
  outer:for(let k=0;k+count<=n;k++){
    if(p[k]!==coords[0]||p[k+n]!==coords[count])continue
    for(let a=0;a<6;a++){
      if(!p.subarray(k+a*n,k+a*n+count).equals(coords.subarray(a*count,(a+1)*count)))continue outer
    }
    if(start!==-1)throw Error('Ambiguous skyline sequence')
    start=k
  }
  if(start>=0)return [start,count,shapeHash(p,n,start,count)]
}

function clearance(m,skin){
  const {r,s}=m
  const level=r[3]*.1,low=r[2]*.1,a=profile(m)
  const walk=retailWalk(m,world)
  if(a.hall||a.special||a.characterRow||walk.cover||walk.lines||walk.fronts)return 'retail'
  const lines=edges(corners(r[1],s))
  const b={region:world,level:0,ground:(x,z)=>world.terrain(x,z)}
  // On an ordinary low school block commercial() dispatches to campus()
  // before any potential arcade, just as on a workshop.
  const school=r[6]===7&&level<=11.1&&!a.central&&!/hospital|university|clinic|theatre/.test(a.use)&&
    !/hospital|medical|science centre|university|engineering|laborator|general library/i.test(a.title)
  const retained=skin.inset||r[6]===4&&r[8]!==0&&Math.abs(level+low-skin.wall)<1e-7
  if(shoppingBlock(b,m,a)||!retained&&r[6]!==6&&!school&&arcades(b,m,lines,a).size)return 'shops'
  if(!skin.inset&&floorCount(a,level,r[7])!==floorCount(a,skin.wall-low,r[7]))return 'levels'
  if(r[6]===7&&(level>11.10)!==(skin.wall-low>11.10))return 'floor'
  for(const e of lines){
    const n=Math.ceil(e.w)
    for(let k=0;k<=n;k++){
      const a=k/n,x=e.x+(e.u-e.x)*a,z=e.z+(e.v-e.z)*a
      if((skin.wallAt?.(e)??skin.wall)-b.ground(x,z)<2.53)return 'clearance'
      if(world.blocked(x,z,.18,q=>q.id!==m.id))return 'adjacent'
    }
    if(skin.returns&&skin.returns.some(([v])=>Math.abs(skin.v(e.x,e.z)-v)<.044))return 'corner'
  }
}

const sum=a=>a.reduce((s,x)=>s+x,0)
const average=(q,points)=>sum(q(points))/points.length
const better=(a,b)=>Number.isFinite(a)&&b+.066<a&&b<.699*a
const selected={}
for(const [key,candidates] of rows){
  const s=get(key),{i,j}=s
  const {n,size,p,raw}=archived(key)
  const occupied=previous(i,j,p,n,size)
  let prior
  const page=[n,size]
  for(const [id,stamp,section,kind,named,plan,jumps,scores,photo] of candidates){
    const skip=(why,...detail)=>rejected.push([key,id,why,...detail])
    const r=s.b.find(q=>q[0]===id)
    assert(r&&pitchStamp(r)===stamp&&!bayProfile(owner(s,r)))
    const m=owner(s,r),far=r.slice(0,15)
    far[5]=withSeed(hash(m.x,m.z,id),()=>roofColour(r[5]))
    const span=locate(packRoofs(i,j,[far]),p,n)
    if(!span){skip('span');continue}
    const [first,count]=span,end=first+count
    if(occupied.some(q=>q.first<end&&q.end>first)){skip('registered');continue}
    area(m.x,m.z,Math.max(168,(m.c-m.a+m.d-m.b)*.5+134))
    const record=[...span,far,stamp,section]
    bayRanges[key]=[n,size,record]
    const skin=bayProfile(m)
    assert(skin)
    const why=clearance(m,skin)
    delete bayRanges[key]
    if(why){skip(why);continue}
    const points=probes.get(id)
    assert.equal(points.length,scores[1][0])
    prior??=outlook(raw,false).city
    const before=street(world,m),old=packed(prior,first,end)
    const fixtures=fittings(world,m)
    const lower=r[6]===4?[1,2].map(level=>street(world,m,level).access):[]
    bayRanges[key]=[n,size,record]
    const after=street(world,m),next=distant(s,far)
    const present=fittings(world,m)
    const same=lower.every((access,i)=>isDeepStrictEqual(access,street(world,m,i+1).access))
    delete bayRanges[key]
    if(fixtures.some((q,i)=>q&&!present[i])){skip('fixtures');continue}
    if(!same){skip('shopfront');continue}
    if(!isDeepStrictEqual(before.access,after.access)){skip('access');continue}
    const errors=[before.error,after.error,old,next.error].map(q=>average(q,points))
    if(!better(errors[0],errors[1])||!better(errors[2],errors[3])){skip('geometry',errors);continue}
    if(next.count>count*3+80){skip('expense');continue}
    const vertices=[before.count,after.count,count,next.count]
    occupied.push({first,end})
    page.push(record)
    accepted.push({page:key,id,kind,plan,named,jumps,profiles:(section.length-2)/3,
      scores,photo,errors,vertices,openings:before.access.portals.length})
  }
  if(page.length>2)selected[key]=page
}
const code='// Generated by scripts/auckland/roof-halls-pack.mjs. See '+(refit?'roof-refits':shallow?'roof-falls':'roof-halls')+'.md.\n'+
  'export const '+(refit?'refitRanges':shallow?'fallRanges':'bayRanges')+'={\n'+Object.entries(selected).map(([k,q])=>
    '  '+JSON.stringify(k)+':'+JSON.stringify(q)).join(',\n')+'\n}\n'
writeFileSync(out,code)
writeFileSync(report,JSON.stringify({accepted,rejected}))
console.log({accepted:accepted.length,area:sum(accepted.map(q=>q.plan)),pages:Object.keys(selected).length,
  vertices:[0,1,2,3].map(k=>sum(accepted.map(q=>q.vertices[k]))),
  declined:rejected.reduce((t,[,,k])=>{t[k]=(t[k]||0)+1;return t},{})})

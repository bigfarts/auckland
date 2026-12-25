// node test/roof-plates.mjs [--all]
// Read both source streams and probe the actual three emitted meshes.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {measureSheet} from '../scripts/auckland/mesh-heights.mjs'
import {surveyBuildings} from '../src/auckland/architecture-registration.js'
import {plateInlays} from '../src/auckland/architecture-plate-inlay-data.js'
import {plateTints,plateHousing,plateInlay} from '../src/auckland/architecture-plate-finish.js'
import {plateTones} from '../src/auckland/architecture-plate-tone-data.js'
import {plateSites} from '../src/auckland/architecture-plate-data.js'
import {plateSurvey,plateEnvelope,plateRows} from '../src/auckland/architecture-plate-plan.js'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {profile} from '../src/auckland/architecture-elevation.js'
import {floorCount} from '../src/auckland/architecture-mall.js'
import {upperFloors} from '../src/auckland/architecture-towerlines.js'
import {pathBounds,within,nearSegment} from '../src/auckland/world.js'

const data=readFileSync('Auckland-data/skyline.js','utf8').split('"')[3]
const {skyline}=JSON.parse(gunzipSync(Buffer.from(data,'base64')))
const atlas=district()
const all=process.argv.includes('--all')
const test=new Set([3919481,3922720,-993375822,-1089409215,3962605,3919918,3972748,3972970])
const unmatched=new Set(Object.keys(plateSites).map(Number))
const stats={plans:0,tiers:0,boxes:0,checks:0,surfaces:0}

function units(group){
  if(!group)return []
  const t=group[0]*Math.PI/720,c=Math.cos(t),s=Math.sin(t),result=[]
  for(let k=1;k<group.length;k+=5){
    const [a,b,w,d,h]=group.slice(k,k+5).map(v=>v*.1)
    const point=(u,v)=>[a+c*u-s*v,b+s*u+c*v]
    const includes=(x,z)=>Math.abs(c*(x-a)+s*(z-b))<=w*.5+.3&&Math.abs(c*(z-b)-s*(x-a))<=d*.5+.3
    result.push({h,point,includes,w,d})
  }
  return result
}

// Inspect all registered colours without a GPU. The pitched material's
// UV phase must survive colour boundaries and the skyline transition.
function cladding(){
  const unresolved=new Set(Object.values(plateTones).flat())
  const patterns=new Set(Object.values(plateInlays).flat())
  let painted=0,bands=0,marks=0
  for(const [id,[,levels]] of Object.entries(plateSites))for(const [,wall,group] of levels){
    const row=plateTints(id,wall,group)
    if(row){
      assert(unresolved.delete(row))
      assert.equal(row.length,1+(group.length-1)/5)
      assert(!plateTints(id,wall+1,group))
      assert(!plateTints(id,wall,[group[0]+1,...group.slice(1)]))
    }
    for(const [index,{w,d,h}] of units(group).entries()){
      const tint=row?.[index+1],grid=plateInlay(id,row,index+1)
      if(grid){
        assert(patterns.delete(grid))
        const changed=structuredClone(row)
        changed[index+1]=0x123456
        assert(!plateInlay(id,changed,index+1))
      }
      if(tint)painted++
      if(Array.isArray(tint))bands++
      const q={center:wall*.1,point:(x,y,z)=>[x,y,z]}
      let top
      for(const level of [0,1,2,3]){
        const tiles=[],side=[]
        const b={level,mode:18,face(material,colour,a,c,e,f,uv){
          assert(Number.isInteger(colour)&&colour>0&&colour<=0xffffff)
          for(const [x,y,z] of [a,c,e,f]){
            assert(Math.abs(x)<=w*.5+.001&&Math.abs(z)<=d*.5+.001)
            assert(y>=q.center-.03&&y<=q.center+h+.001)
          }
          if(material==='batten')side.push(uv)
          if(material!=='roof')return
          if(level===3)assert.equal(this.mode,19)
          for(const p of [a,c,e,f])assert.equal(p[1],q.center+h)
          assert((c[2]-a[2])*(f[0]-a[0])-(c[0]-a[0])*(f[2]-a[2])>0)
          if(!grid&&tiles.length){
            const previous=tiles.at(-1)
            assert.deepEqual(a,previous.c)
            assert.deepEqual(f,previous.e)
            assert.equal(uv[0],previous.uv[2])
          }
          tiles.push({colour,a,c,e,f,uv})
        }}
        plateHousing(b,q,w,d,h,tint,grid)
        assert.equal(b.mode,18)
        if(level<3){
          assert.equal(side.length,4)
          for(const uv of side)assert(uv[2]>0&&uv[5]>0)
        }
        assert.equal(tiles[0].uv[0],0)
        assert(Math.abs(tiles.at(-1).uv[2]*.615-Math.max(w,d))<1e-6)
        if(grid){
          const [,,palette,slot,along,across,tone]=grid
          const n=(along.length-2)*(across.length-2)/4
          assert.equal(tiles.filter(t=>t.colour===tone).length,n)
          if(!level)marks+=n
          assert.equal(along[0],palette[slot-1]??0)
          assert.equal(along.at(-1),palette[slot+1]??Math.round(10*Math.max(w,d)))
          assert.equal(across[0],0)
          assert.equal(across.at(-1),Math.round(10*Math.min(w,d)))
          const area=tiles.reduce((sum,{uv})=>sum+(uv[2]-uv[0])*(uv[5]-uv[1])*.615**2,0)
          assert(Math.abs(area-w*d)<1e-6)
          for(const [j,{uv:a}] of tiles.entries())for(const {uv:b} of tiles.slice(j+1))
            assert(a[2]<=b[0]||b[2]<=a[0]||a[5]<=b[1]||b[5]<=a[1])
        }else if(tint)assert.deepEqual(tiles.map(p=>p.colour),Array.isArray(tint)?tint.filter((_,i)=>!(i%2)):[tint])
        if(!top)top=tiles
        else assert.deepEqual(tiles,top)
      }
    }
  }
  assert(!unresolved.size)
  assert(!patterns.size&&painted&&bands&&marks)
  console.log({painted,bands,marks})
}
cladding()

function probes(r,s){
  const id=r[0],a=plateEnvelope(r),match=plateSurvey(r),points=[]
  const m={id,r,s,...pathBounds(r[1],.1,s.x,s.z)},p=profile(m)
  assert.deepEqual(a[1],r[1])
  assert.deepEqual(a[11],r[11])
  assert.deepEqual(a[13],r[13])
  assert.equal(a[2],r[2])
  const stack=record=>upperFloors(s,p,record[3]*.1,record[10]||[])
  const old=stack(r),next=stack(a)
  assert.equal(old.length,next.length)
  for(let k=0;k<next.length;k++){
    assert.deepEqual(old[k].ring,next[k].ring)
    assert.equal(old[k].start,next[k].start)
  }
  const rows=plateRows(r,floorCount(p,a[3]*.1,a[7]))
  if(id===-1089409215)assert.equal(rows,20)
  if(id===3919918)assert.equal(rows,8)
  for(const [tier,wall,boxes] of match){
    const skin=tier?next[tier-1]:null
    const level=skin?skin.h:a[3]*.1
    assert(level<(skin?old[tier-1].h:r[3]*.1)-1)
    assert.equal(Math.round(level*10),wall)
    const y=a[2]*.1+level,add=units(boxes)
    if(id===3972748||id===3972970){
      assert.equal(add.length,2)
      assert(add[0].h-add[1].h>=1.35)
      const tones=plateTints(id,wall,boxes)
      assert.equal(tones[1],id===3972748?13354949:14079187)
      assert.equal(tones[2],id===3972748?0:tones[1])
    }
    const ring=skin?skin.path:r[1].map((v,k)=>v*.1+(k%2?s.z:s.x))
    const hits=(x,z)=>within(ring,x+s.x,z+s.z)&&within(r[1],x,z,.1)&&
      !r[11]?.some(hole=>within(hole,x,z,.1))
    const hide=[...units(r[13]),...add]
    for(const q of add){
      assert(q.w>2&&q.d>2&&q.h>1)
      for(const [u,v] of [[0,0],[-.31,-.31],[-.31,.31],[.31,-.31],[.31,.31]]){
        const [x,z]=q.point(u*q.w,v*q.d)
        assert(hits(x,z))
        assert(!hide.some(b=>b!==q&&b.includes(x,z)))
        points.push([x-.5,z-.5,y+q.h,tier,'raised'])
      }
      stats.boxes++
    }
    const top=points.length
    const x=ring.filter((_,k)=>!(k%2)),z=ring.filter((_,k)=>k%2)
    const xmax=Math.max(...x),zmax=Math.max(...z)
    for(let u=Math.min(...x)+1;u<xmax&&points.length<top+12;u+=2.143)
      for(let v=Math.min(...z)+1;v<zmax&&points.length<top+12;v+=1.847){
        const dx=u-s.x,dz=v-s.z
        if(!hits(dx,dz)||hide.some(b=>b.includes(dx,dz)))continue
        if(next.some(t=>t.h>level+.1&&within(t.path,u,v)))continue
        if(x.some((a,k)=>nearSegment(u,v,a,z[k],x[(k+1)%x.length],z[(k+1)%x.length])<1))continue
        points.push([dx-.5,dz-.5,y,tier,'deck'])
      }
    assert(points.length>top)
    stats.tiers++
  }
  return {id,key:s.i+'_'+s.j,stamp:structureStamp(r),probes:points,interior:points.length}
}

for(const [i,j,raw] of skyline){
  const rows=surveyBuildings(i,j,raw).filter(r=>unmatched.has(r[0]))
  if(!rows.length)continue
  const s=atlas.get(i+'_'+j),pending=[]
  for(const distant of rows){
    const id=distant[0],r=s.b.find(v=>v[0]===id)
    assert(r&&plateSurvey(r)&&plateSurvey(distant)===plateSurvey(r),'stale '+id)
    const copy=structuredClone(r)
    assert.deepEqual(plateEnvelope(r)[10]||[],plateEnvelope(distant)[10]||[])
    for(const k of [1,2,3,4,6,7,8,10,11,12,13,14]){
      const stale=r.slice()
      if(k===1||k>=10)stale[k]=[...r[k]||[],1]
      else stale[k]++
      assert.equal(plateSurvey(stale),null)
      assert.equal(plateEnvelope(stale),stale)
    }
    assert.deepEqual(r,copy)
    unmatched.delete(id)
    if(all||test.has(id))pending.push(probes(r,s))
    stats.plans++
  }
  if(!pending.length)continue
  const samples=measureSheet(atlas,pending)
  for(const [index,q] of samples.entries()){
    const probes=pending[index].probes
    for(const [j,levels] of q.levels.entries()){
      const [, ,level,tier,role]=probes[j]
      if(q.excluded.includes(j))continue
      assert(levels.every(v=>v!=null&&Math.abs(v*.001-level)<.04),q.id+' '+role+' '+tier+' '+level+' '+levels)
      if(role==='deck')stats.surfaces++
      stats.checks++
    }
    test.delete(q.id)
  }
}
assert(!unmatched.size&&!test.size&&stats.checks)
console.log(stats)

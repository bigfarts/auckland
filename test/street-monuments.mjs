import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {decodeLamps,lampSelection,kind as lights} from '../src/auckland/night-lamps-data.js'
import {home,toVilla,toRegion} from '../src/auckland/archive.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {monumentSites,northcoteID,monumentPoint,monumentSheet,threeLamps,hangingLamps} from '../src/auckland/monument-sites.js'
import {streetMonuments} from '../src/auckland/streetscape-monuments.js'
import {court,blockedCourt} from '../src/auckland/architecture-signature.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {outlook} from '../src/auckland/outlook-build.js'

const {world,area}=district()
const measured={
  artillery:[1594.42,-723.34,25.62],
  nixon:[8271.55,10517.64,12.535],onehunga:[2492.89,6829.54,5.06],
  epsom:[2217.225,3215.406,3.333],
  northcote:[-486.985,-5093.051,5.851],
  waikumete:[-8563,4890.47,8.136],warkworth:[-6774.81,-50651.29,5.286],
  portAlbert:[-24105.26,-64490.414,3.065],wellsford:[-19301.28,-62386.4,2.133],
  lamps:[-503.947,-1032.046,10.93],
  beacon:[1454.69,-1501.13,5.805],howick:[15777.72,4248.94,5.912],
  manurewa:[12638.02,18460.03,4.648],clevedon:[25210.13,15865.05,5.274],
  drury:[17530.35,27634.77,3.56],waiuku:[-2490.96,44212.36,5.635]
}
const counts=[0,0,0]
let samples=0,packed=0
function meshPoints(mesh){
  const tris=[]
  for(const {p,i,n,u} of mesh.parts){
    assert(p.every(Number.isFinite)&&u.every(Number.isFinite))
    assert.equal(n.length,p.length)
    const v=j=>[p[3*j]+mesh.x,p[3*j+1],p[3*j+2]+mesh.z]
    for(let k=0;k<i.length;k+=3){
      const a=v(i[k]),b=v(i[k+1]),c=v(i[k+2])
      const [x,y,z]=b.map((v,i)=>v-a[i]),[s,t,u]=c.map((v,i)=>v-a[i])
      assert(Math.hypot(y*u-z*t,z*s-x*u,x*t-y*s)>1e-8,'collapsed triangle')
      tris.push([a,b,c])
    }
  }
  return tris
}

// Vertical ray through up-facing triangles. A collision on a walkable
// tread must agree with the actual faces in all three walking meshes.
function height(tris,x,z,ceiling=Infinity){
  let h=-Infinity
  for(const [a,b,c] of tris){
    const u=b[0]-a[0],v=b[2]-a[2],p=c[0]-a[0],q=c[2]-a[2]
    const det=u*q-v*p
    if(det>=-1e-8)continue
    const t=((x-a[0])*q-(z-a[2])*p)/det
    const r=(u*(z-a[2])-v*(x-a[0]))/det
    const y=a[1]+t*(b[1]-a[1])+r*(c[1]-a[1])
    if(t>=0&&r>=0&&t+r<=1&&y<ceiling)h=Math.max(h,y)
  }
  return h
}
assert.equal(monumentSites.length,Object.keys(measured).length)
for(const m of monumentSites){
  const {x,z,y,top,foot,kind,steps}=m
  const [a,c,h]=measured[kind]
  assert(Math.hypot(x-a,z-c)<.2&&Math.abs(h-top)<.19)
  const i=Math.floor(x/1200),j=Math.floor(z/1200),gx=60*Math.floor(x/60),gz=60*Math.floor(z/60)
  const point=(u,v)=>{
    const [x,,z]=monumentPoint(m,u,0,v)
    return [x,z]
  }
  assert(monumentSheet(i,j).includes(m))
  const gate=kind==='wellsford',loggia=kind==='northcote'
  if(!gate&&!loggia&&!m.arches){
    assert(blockedCourt(x,z))
    assert(blockedCourt(...point(foot+.12,0)))
    assert(!blockedCourt(...point(foot+.31,0)))
  }
  if(m.arches){
    const shot=(a,b)=>point(a-m.shear*b,b)
    for(const [l,r] of m.piers)for(let v=-m.depth;v<=m.depth;v+=.097){
      assert(blockedCourt(...shot(l+.15,v)))
      assert(blockedCourt(...shot(r-.15,v)))
    }
    for(const [u,v] of [...m.returns,...m.bollards||[]])assert(blockedCourt(...shot(u,v)))
    for(const [u] of m.arches)for(let a=-.48;a<=.48;a+=.161)
      for(let t=-m.depth-.84;t<m.depth+.84;t+=.103)
        assert(!blockedCourt(...shot(u+a,t)),'closed gate '+kind)
  }
  if(m.marker)assert(blockedCourt(...point(m.marker[0],m.marker[1])))
  if(m.tablet){
    assert(blockedCourt(...point(m.tablet.u,m.tablet.v)))
    assert(!blockedCourt(...point(-.25,-2.413)))
  }
  area(x,z,210)
  assert(!world.blocked(x,z,.25),'conflicting building '+kind)
  if(loggia){
    const records=Array.from(world.houses(x,z,5)).filter(q=>q.id===northcoteID)
    assert.equal(records.length,1)
    assert.equal(records[0].r[6],13)
    assert(blockedCourt(...point(0,-2.5))&&blockedCourt(...point(0,-3.56)))
    for(const z of m.rows)for(const u of m.posts)for(const sign of [-1,1])
      assert(blockedCourt(...point(sign*u,z)))
    for(const sign of [-1,1]){
      assert(blockedCourt(...point(sign*1.36,2.643)))
      assert(blockedCourt(...point(sign*4,-5.928)))
      assert(!blockedCourt(...point(sign*4,-3.154)))
    }
    const b=new District(world,gx,gz,60,0,1)
    homes(b)
    for(const {p} of b.finish().parts)for(let i=0;i<p.length;i+=3)
      assert(Math.hypot(p[i]+gx-x,p[i+2]+gz-z)>3.9,'generic shelter still visible')
  }
  if(gate){
    for(const sign of [-1,1]){
      assert(blockedCourt(...point(sign*m.span,0)))
      for(const [u,v] of m.walls[sign<0?0:1])assert(blockedCourt(...point(u,v)))
    }
    for(let u=-2;u<=2;u+=.25)for(let v=-3;v<=3;v+=.25){
      const p=point(u,v)
      assert(!blockedCourt(...p)&&!world.blocked(...p,.24),'closed library walk')
    }
  }
  if(kind==='waikumete'){
    for(const sign of [-1,1]){
      for(let t=-m.arc;t<=m.arc;t+=.04){
        const polar=r=>point(Math.sin(t)*r,sign*Math.cos(t)*r)
        assert(blockedCourt(...polar(5.35))&&!blockedCourt(...polar(4.47)))
      }
      for(let r=3;r<7;r+=.1)assert(!blockedCourt(...point(sign*r,0)))
    }
  }
  for(let k=0;!loggia&&!m.arches&&k<20;k++){
    // The Ponsonby post is on a narrow footpath beside an awning.
    const a=k*Math.PI*.1,r=m.marker?3.54:Math.min(foot+1.255,foot>2?3.85:2.492)
    const p=point(Math.cos(a)*r,Math.sin(a)*r)
    assert(!blockedCourt(...p)&&!world.blocked(...p,.24),'blocked perimeter '+kind)
  }
  for(let level=0;level<3;level++){
    const b=new District(world,gx,gz,60,level,1)
    streetMonuments(b)
    const tris=meshPoints(b.finish())
    assert(tris.length>50&&tris.length<5500,kind+' triangles '+tris.length)
    if(m.arches){
      for(const [u] of m.arches)for(let v=-m.depth+.1;v<m.depth;v+=.237){
        const p=point(u-m.shear*v,v)
        assert.equal(height(tris,...p,y+1.83),-Infinity)
        assert(height(tris,...p)>y+2.43)
        samples++
      }
    }
    counts[level]+=tris.length
    assert(Math.abs(Math.max(...tris.flat().map(q=>q[1]))-y-top)<.001)
    if(loggia){
      for(let u=3.28;u<=5.15;u+=.218)for(let v=-5.3;v<2;v+=.254){
        const p=point(u,v)
        assert(!blockedCourt(...p))
        const f=court(...p)
        assert(Math.abs(height(tris,...p,y+2)-f)<.002,'missed east landing')
        assert(groundAt(b,...p)+.132<f+.015,'pavement above apron '+[u,v,level])
        samples++
      }
      for(let a=-.45;a<=.45;a+=.18)for(let t=0;t<3.1;t+=.047){
        for(const [u,v] of [[t,a],[-t,a],[a,t]]){
          const p=point(u,v)
          assert(!blockedCourt(...p)&&!world.blocked(...p,.25),'portal obstructed')
          const f=court(...p)
          if(f==null)continue
          const surface=height(tris,...p,y+2)
          assert(Math.abs(surface-f)<.001,'loggia floor mismatch '+[u,v,f,surface])
          assert(groundAt(b,...p)+.132<f+.015,'pavement above loggia')
          samples++
        }
      }
    }
    const other=new District(world,gx-60,gz,60,level,1)
    streetMonuments(other)
    assert.equal(other.finish().parts.length,0)
    if(loggia||m.arches)continue
    const w=m.apron??steps[0]?.[0]??foot
    for(let j=0;j<16;j++){
      const a=(j+.372)*Math.PI/8
      for(let d=foot+.259;d<w*1.42;d+=.063){
        const p=point(d*Math.cos(a),d*Math.sin(a))
        if(blockedCourt(...p))continue
        const f=court(...p)
        if(f==null)continue
        const h=height(tris,...p)
        assert(Math.abs(h-f)<.015,'walk misses stone '+[kind,level,...p,h,f])
        assert(groundAt(b,...p)+.132<f+.015,'terrain above tread '+kind)
        samples++
      }
    }
  }
  const walking=new District(world,gx,gz,60,0,1)
  streetscape(walking)
  const street=walking.finish(),built=street.parts
  if(loggia)for(const [a,c] of street.solids)
    assert(court(a,c)==null,'sign moved into portal')
  const finish=m.arches?'basaltWall':loggia?'panTiles':kind==='beacon'?'archBeacon':kind==='lamps'||kind==='artillery'?'metal':'ashlar'
  assert(built.some(({id,p})=>id===finish&&p.some((v,k)=>k%3===1&&Math.abs(v-y-top)<.001)))
  const url=new URL('../Auckland-data/outlook/'+i+'_'+j+'.js',import.meta.url)
  const bytes=gunzipSync(Buffer.from(readFileSync(url,'utf8').split('"')[3],'base64'))
  const {city}=outlook(bytes,false)
  const {owner,position,index}=city
  if(loggia){
    const off=16+14*bytes.readUInt32LE(8)
    if(bytes.readUInt32LE(off)===191940&&bytes.readUInt32LE(off+4)===252366)
      assert(!index.some(k=>k>=189340&&k<189370),'old AKV2 shell visible')
  }
  const used=new Set(),points=[]
  // Use indexed vertices after packing, as the draw call does.
  for(const k of index){
    if(used.has(k)||owner[2*k]!==gx/60||owner[2*k+1]!==gz/60)continue
    const u=position[3*k]/32+i*1200+600,v=position[3*k+2]/32+j*1200+600,t=position[3*k+1]/32
    if(Math.hypot(u-x,v-z)>(m.arches?11:loggia?10:gate?4:.84)||t<y+1.5||t>y+top+.022)continue
    used.add(k)
    points.push(t)
  }
  let bad=0
  for(let n=0;n<index.length;n+=3){
    const a=index[n],b=index[n+1],c=index[n+2]
    if(!used.has(a)||!used.has(b)||!used.has(c))continue
    const ab=[0,1,2].map(i=>position[b*3+i]-position[a*3+i])
    const ac=[0,1,2].map(i=>position[c*3+i]-position[a*3+i])
    if(ab[1]*ac[2]===ab[2]*ac[1]&&ab[0]*ac[2]===ab[2]*ac[0]&&ab[0]*ac[1]===ab[1]*ac[0])bad++
  }
  assert.equal(bad,0,kind+' has collapsed triangles in packed view')
  assert(points.length>=32&&Math.abs(Math.max(...points)-y-top)<.021,kind+' lost in packed view')
  packed+=points.length
}
// Three separate emitters, each at its physical lens. The former
// generic arterial head must disappear from the night survey.
{
  const m=threeLamps
  const table=decodeLamps(gunzipSync(readFileSync(new URL('../public/assets/light/night-lamps.bin',import.meta.url))))
  const [x,z]=toVilla(m.x,m.z)
  const {entries}=lampSelection(table,null,{x,z},180,180,world.bridges)
  const found=new Set()
  for(let i=0;i<entries.length;i+=8){
    const [u,v]=toRegion(entries[i],entries[i+2])
    if(Math.hypot(u-m.x,v-m.z)>4)continue
    assert.equal(entries[i+6],lights.lantern)
    const index=hangingLamps.findIndex(([a,b])=>Math.hypot(a-u,b-v)<.01)
    assert(index>=0&&Math.abs(entries[i+1]+home.alt-m.y-m.lens)<.01)
    found.add(index)
  }
  assert.equal(found.size,3)
}
assert(samples>2500)
console.log('Street monuments',monumentSites.length,'triangles',counts,'floor probes',samples,'packed vertices checked',packed)

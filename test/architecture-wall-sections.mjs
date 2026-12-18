// node test/architecture-wall-sections.mjs
// Sample an upper return at Papatoetoe, both sides of Church Street and
// the tall-side clerestory on Shirley Road. Exercise the native builder.
import assert from 'node:assert/strict'
import {Ray,Vector3} from '../vendor/three/three.core.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {district} from './district.mjs'
import {finishSources} from './wgsl-finish.mjs'
import {District} from '../src/auckland/batch.js'
import {residence} from '../src/auckland/architecture-residence.js'
import {roofColour} from '../src/auckland/homes.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {hash} from '../src/auckland/world.js'
import {withSeed} from '../src/mesh.js'

const {area,world}=district()
const cases=[
  [8142,12649,-170277441360,9.85],
  [8142,12649,-170277441360,5.00],
  [4704,-3180,3802131,11.56],
  [4704,-3180,3802137,17.45,2],
  [-1421,1091,3963867,12.82]
]
function faces(m,e,outline,lines,level){
  const b=new District(world,m.x,m.z,36,level,1)
  const groups={siding:[],urbanGlass:[],housePane:[]}
  const face=b.face.bind(b)
  b.face=(id,col,a,c,d,f,uv,ao,normals)=>{
    if(f&&groups[id]&&uv){
      const points=[a,c,d,f].map(p=>{
        const {x,y,z}=b.worldPoint(...p)
        return [(x-e.cx)*e.nz-(z-e.cz)*e.nx,y,(x-e.cx)*e.nx+(z-e.cz)*e.nz]
      })
      if(points.every(([u,,v])=>Math.abs(v)<.247&&Math.abs(u)<e.w*.5+.04)){
        const [P,Q,R,S]=points
        if(Q[0]-P[0]>.044&&S[1]-P[1]>.021)groups[id].push({
          l:P[0],r:Q[0],a:P[1],c:S[1],d:P[2],slope:Math.abs(R[1]-S[1])>.001,
          uv:Float32Array.from(uv)
        })
      }
    }
    return face(id,col,a,c,d,f,uv,ao,normals)
  }
  withSeed(hash(m.x,m.z,m.id),()=>residence(b,m,outline,lines,m.r[2]*.1,null,roofColour(m.r[5])))
  for(const p of b.finish().parts){
    assert(p.p.every(Number.isFinite)&&p.u.every(Number.isFinite))
    assert(p.i.every(k=>3*k<p.p.length))
  }
  return groups
}

// In reduced walls the vertex shader interpolates a siding course where
// shops store a recess in metres. Exercise both assembled variants with the
// packed coordinates below, including the upper floor of a tall return.
const insets=finishSources('Auckland bays and shopfronts').map(({vertex,fragment,variant})=>{
  assert.match(vertex,/vertexOut\.shopEntry = vec2f\(count, 1f\) \* step/)
  const gate=fragment.match(/let retail = form >= ([\d.]+)f;/)
  const choice=fragment.match(/let inset = select\(([\d.]+)f, abs\(fragmentIn\.shopEntry\.x\), retail\);/)
  assert(gate&&choice,'Expected a retail-only room inset in '+variant)
  const inset=(form,x)=>form>=Number(gate[1])?Math.abs(x):Number(choice[1])
  assert.equal(inset(16,-.37),.37,'Lost the shop display recess')
  assert.equal(inset(15,37),0,'Siding counted as depth on a residential wall')
  return inset
})

let folded=0,hidden=0
for(const [x,z,id,w,sections=1] of cases){
  area(x,z,150)
  const m=[...world.houses(x,z,75,true)].find(h=>h.id===id)
  assert(m,'Expected survey building '+id)
  const outline=corners(m.r[1],m.s),lines=edges(outline)
  const e=lines.find(t=>Math.abs(t.w-w)<.018&&t.nx*(x-t.cx)+t.nz*(z-t.cz)>0)
  assert(e,'Expected study wall on '+id)
  const close=faces(m,e,outline,lines,0)
  const medium=faces(m,e,outline,lines,1)
  const reduced=faces(m,e,outline,lines,2)
  assert.equal(reduced.urbanGlass.length,sections)
  const width=reduced.urbanGlass.reduce((sum,q)=>sum+q.r-q.l,0)
  assert(Math.abs(width-e.w)<.01,'Missing wall at a split level')
  assert(close.housePane.length>=2*sections)
  let panes=0
  let visible=0
  for(const panel of reduced.urbanGlass){
    const count=checkSection(close,panel)
    panes+=count
    const same=q=>Math.abs(panel.l-q.l)<.01&&Math.abs(panel.r-q.r)<.01
    const fallback=medium.urbanGlass.find(same)
    if(fallback){
      hidden++
      assert.equal(checkSection(close,fallback),count)
      continue
    }
    // A return open to the street retains actual folded reveals and
    // the same room layout, measured against the distant wall section.
    folded++
    visible+=checkSection(medium,panel)
    const within=q=>q.l>=panel.l-.01&&q.r<=panel.r+.01
    for(const pane of close.housePane.filter(within)){
      assert(medium.housePane.some(q=>samePane(pane,q)), 'Window moved between detail levels')
    }
  }
  assert.equal(visible,medium.housePane.length,'Pane crosses a level change')
  assert.equal(panes,close.housePane.length,'Pane crosses a level change')
}

function samePane(a,b){
  return Math.abs(a.l-b.l)<.11&&Math.abs(a.r-b.r)<.11&&a.c>=b.a&&b.c>=a.a
}

function checkSection(close,{a,c,uv,l,r}){
  const part=q=>q.l>=l-.01&&q.r<=r+.01
  const near={housePane:close.housePane.filter(part),siding:close.siding.filter(part)}
  const count=Math.floor(uv[1]/(128*1024))
  assert(count>0&&count<127)
  const rows=uv[5]-uv[1],form=Math.floor(uv[0]/512)
  assert(Number.isInteger(rows)&&rows>=1)
  const topWindow=count*(rows-.5)/rows
  assert(topWindow>4.24,'Expected a course beyond the 4.24 m room depth')
  for(const inset of insets)assert.equal(inset(form,topWindow),0,'Room origin moved off the glass')
  assert(near.housePane.length&&near.siding.length)
  const first=Math.min(...near.siding.map(q=>q.uv[0]))
  assert(first>=-96&&first<=-57&&Number.isInteger(first))
  // The reduced foundation extends farther below the DEM. Check pitch
  // against its own datum and the phase of every piece from the eave.
  const boards=near.siding.filter(q=>!q.slope&&q.c<=c+.001)
  const foot=Math.min(...boards.map(q=>q.a))
  const courses=Math.round(21*(Math.max(...boards.map(q=>q.uv[4]))-first))
  assert(Math.abs((c-foot)/courses-(c-a)/count)<.006)
  for(const q of near.siding){
    assert(q.uv[0]>=first-.001)
    if(q.slope||q.c>c+.001)continue
    for(const [index,height] of [[0,q.a],[4,q.c]]){
      const actual=(q.uv[index]-first)*21
      assert(Math.abs(actual-courses*(height-foot)/(c-foot))<.001,'Course phase drift')
    }
    for(const glass of near.housePane){
      const across=Math.min(q.r,glass.r)-Math.max(q.l,glass.l)
      const rise=Math.min(q.c,glass.c)-Math.max(q.a,glass.a)
      assert(across<.001||rise<.001,'Cladding crosses a pane')
    }
  }
  for(const q of near.housePane){
    assert(q.d<-.031,'Glass outside the wall plane')
    assert(c-q.c>.245,'Soffit clips the head')
    assert(q.c-q.a>.72||q.r-q.l<1.4,'Service window spans the whole bay')
  }
  return near.housePane.length
}
assert(folded&&hidden)
console.log({folded,hidden,alignedWallSections:cases.reduce((sum,c)=>sum+(c[4]||1),0)})

// Obstacles at a party line shorten one eave. A mitred return must
// still close the adjoining soffit, whether the roof is flat or pitched.
let stops=0,courts=0
for(const [x,z,id] of [[8208,12563,4085454],[8020,12718,4085744],
    [4703,-3090,3802103],[13546,37797,4224166],[13451,37919,4224588],
    [-1289,1151,3963819],[23298,-7977,4261590]]){
  area(x,z,144)
  const m=[...world.houses(x,z,29,true)].find(h=>h.id===id)
  assert(m)
  const outline=corners(m.r[1],m.s),lines=edges(outline)
  const holes=(m.r[11]||[]).flatMap(q=>edges(corners(q,m.s).reverse()))
  for(const level of holes.length?[0,1,2]:[0]){
    const b=new District(world,x,z,60,level,1)
    withSeed(hash(m.x,m.z,m.id),()=>residence(b,m,outline,lines,m.r[2]*.1,null,roofColour(m.r[5])))
    const parts=b.finish().parts
    const lining=new Set()
    let endCount=0
    for(const part of parts){
      for(let j=0;j<part.i.length;j+=3){
        const vertex=k=>3*part.i[j+k]
        const at=k=>[part.p[vertex(k)]+x,part.p[vertex(k)+1],part.p[vertex(k)+2]+z]
        const a=at(0),c=at(2)
        if(part.id==='paint'){
          const d=at(1),upright=q=>Math.hypot(a[0]-q[0],a[2]-q[2])<.001&&Math.abs(a[1]-q[1])>.185
          const other=upright(d)?c:upright(c)?d:null
          if(!other)continue
          for(const [i,e] of lines.entries()){
            if(Math.hypot(a[0]-e.x,a[2]-e.z)>.001)continue
            const prev=lines.at(i-1),dx=other[0]-a[0],dz=other[2]-a[2]
            const out=dx*e.nx+dz*e.nz
            if(out>.077&&Math.abs(out-dx*prev.nx-dz*prev.nz)<.001)endCount++
          }
        }else if(holes.length){
          const v=vertex(0)
          for(const e of holes){
            const dist=q=>(q[0]-e.cx)*e.nx+(q[2]-e.cz)*e.nz
            if(Math.abs(dist(a))>.001||Math.abs(dist(c))>.001||Math.abs(c[1]-a[1])<1)continue
            if(Math.hypot(c[0]-a[0],c[2]-a[2])>e.w-.01&&
               part.n[v]*e.nx+part.n[v+2]*e.nz>125)lining.add(e)
          }
        }
      }
    }
    if(holes.length){
      assert.equal(lining.size,holes.length,'Opening missing an inner face '+id)
      courts+=lining.size
    }else{
      assert.equal(endCount,2,'Exposed eave ends '+id)
      stops+=endCount
    }
  }
}
console.log({stops,courts})


// The same surveyed or inferred layout drives both models. Probe inside
// the leaf, off the frame, so a wall or uncut foundation in front fails.
let leaves=0
for(const [x,z,id] of [[4695,-3089,3802105],[8057,12700,4085738],
    [-2216,-1117,4005233],[4777,-3142,3802255],[4686,-3080,3802101]]){
  area(x,z,175)
  const m=[...world.houses(x,z,22,true)].find(h=>h.id===id)
  assert(m)
  const outline=corners(m.r[1],m.s),lines=edges(outline),base=m.r[2]*.1
  for(const level of [0,1]){
    const b=new District(world,x,z,60,level,1)
    const f=frontage(b,m,lines),g=f.garage||f.service
    assert(g,'Missing bay '+id)
    withSeed(hash(m.x,m.z,m.id),()=>residence(b,m,outline,lines,base,null,roofColour(m.r[5])))
    const parts=b.finish().parts
    const a=new Vector3(),d=new Vector3(),c=new Vector3(),hit=new Vector3()
    const ray=new Ray(new Vector3(),new Vector3(-g.nx,0,-g.nz))
    for(const u of [-.373*g.w,.15*g.w,.379*g.w])for(const h of [.267,.736,1.297]){
      ray.origin.set(g.x-x+g.nz*u+g.nx*.383,base+g.y+h,g.z-z-g.nx*u+g.nz*.383)
      let depth=-Infinity
      for(const {id:key,p,i} of parts){
        if(key==='archRecess')continue
        for(let j=0;j<i.length;j+=3){
          a.fromArray(p,3*i[j]);d.fromArray(p,3*i[j+1]);c.fromArray(p,3*i[j+2])
          if(ray.intersectTriangle(a,d,c,true,hit))depth=Math.max(depth,.383-ray.origin.distanceTo(hit))
        }
      }
      assert(g.service?depth>-.08&&depth<-.02:depth>-.211&&depth<-.14,'Door depth '+id)
      leaves++
    }
  }
}
console.log({doorProbes:leaves})

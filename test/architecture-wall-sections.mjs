// node test/architecture-wall-sections.mjs
// Sample an upper return at Papatoetoe, both sides of Church Street and
// the tall-side clerestory on Shirley Road. Exercise the native builder.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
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
  assert(Number.isInteger(uv[5]-uv[1])&&uv[5]-uv[1]>=1)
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

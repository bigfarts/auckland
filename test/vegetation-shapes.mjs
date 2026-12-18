// node test/vegetation-shapes.mjs
// Check the geometry before instancing, then use the actual survey positions
// and the worker's transforms to check clearance at street level.
import assert from 'node:assert/strict'
import {Ray,Vector3} from '../vendor/three/three.module.js'
import {Surface,tint} from '../src/auckland/vegetation-geometry.js'
import {grownForks} from '../src/auckland/vegetation-callus.js'
import {district} from './district.mjs'
import {treesIn} from '../src/auckland/forest.js'
import {District} from '../src/auckland/batch.js'
import {plant,gardenForms,leafyShrub} from '../src/auckland/vegetation-flora.js'
import {habit} from '../src/auckland/vegetation-garden-calendar.js'
import {crown,tipMatrices,tipPattern} from '../src/auckland/vegetation-growth.js'
import {shootHabit,evergreenTip} from '../src/auckland/vegetation-shoots.js'
import {thatch,clover,fallen,raspFern} from '../src/auckland/vegetation-duff.js'
import {patterns} from '../src/auckland/vegetation-clusters.js'
import {correctedTrees} from '../src/auckland/vegetation-sites.js'
import {treeForm,treePacket} from '../src/auckland/vegetation-packet.js'
import {winterGarden} from '../src/auckland/vegetation-glasshouse.js'
import {greenhouseFrame,coolHouse,hotHouse,slab} from '../src/auckland/vegetation-glasshouse-plan.js'
import {insideArcade} from '../src/auckland/architecture-walk.js'

const forms=[...gardenForms,...patterns.map((_,i)=>'vault'+i),
  'road-young','road-standard','road-verge',
  'road-lime','road-bush','road-plane','road-avenue','road-broad','road-coast','road-rock','road-thicket',
  'avenue','broad','plane','verge','lime','bush','coast','rock','pine','pineGrove','norfolk','norfolkTall',
  'cedar','fig','kauri','poplar','podocarp','thicket']
const shapes=new Map(),crowns=new Map()
const palms=new Set(['palm','plume','nikau','nikauYoung','fan','fanCompact','fanTall','ti','tiRosette','tiYoung','tiTall'])
let triangles=0,stems=0,steps=0

function verify(g,name){
  const {position,normal}=g.attributes,n=position.count
  for(const [key,a] of Object.entries(g.attributes)){
    assert.equal(a.count,n,name+' '+key)
    assert(a.array.every(Number.isFinite),name+' nonfinite '+key)
  }
  const p=position.array,ix=g.index.array
  assert(ix.length&&ix.length%3===0&&ix.every(i=>i>=0&&i<n),name+' invalid triangle index')
  for(let i=0;i<n;i++){
    const norm=normal.getX(i)**2+normal.getY(i)**2+normal.getZ(i)**2
    if(Math.abs(norm-1)>.035)assert.fail(name+' bad normal at vertex '+i)
  }
  for(let j=0;j<ix.length;j+=3){
    const i=ix[j]*3,k=ix[j+1]*3,q=ix[j+2]*3
    const ax=p[k]-p[i],ay=p[k+1]-p[i+1],az=p[k+2]-p[i+2]
    const bx=p[q]-p[i],by=p[q+1]-p[i+1],bz=p[q+2]-p[i+2]
    const area=(ay*bz-az*by)**2+(az*bx-ax*bz)**2+(ax*by-ay*bx)**2
    if(area<1e-22)assert.fail(name+' degenerate triangle '+j/3)
  }
  triangles+=ix.length/3
}

// Reconstruct each support chain independently of the renderer. A
// retained end shoot needs an edge of timber from its joint back to
// its parent, especially when no leaves conceal a missing link.
function checkSupports(form,limbs,geometry){
  const parent=new Map(),required=new Set(),fans=new Map()
  for(const m of limbs){
    for(let i=1;i<m.path.length;i++)parent.set(m.path[i],m)
  }
  let twigs=0
  for(const m of limbs){
    if(!m.terminal)continue
    const p=m.path[0]
    fans.set(p,(fans.get(p)??0)+1)
    twigs++
    for(let q=parent.get(p);q&&q.rank>2&&!required.has(q);q=parent.get(q.path[0]))required.add(q)
  }
  let crowded=0
  for(const count of fans.values())if(count>=3)crowded+=count
  assert(crowded<twigs*.5,form+' terminals stacked on a single node')

  // The surface follows either the two-segment bend or its chord.
  // Test the actual edges, since a neighbouring child's own collar
  // can leave several vertices at a missing branch's expected tip.
  const p=geometry.attributes.position.array,ix=geometry.index.array
  const at=(k,v)=>(p[k]-v.x)**2+(p[k+1]-v.y)**2+(p[k+2]-v.z)**2<.028**2
  function connected(m){
    const end=m.path.at(-1)
    for(let i=0;i<ix.length;i++){
      if(!at(ix[i]*3,end))continue
      const j=ix[i%3===2?i-2:i+1]*3
      if(at(j,m.path[0])||at(j,m.path.at(-2)))return true
    }
    return false
  }
  assert(required.size,form+' has no supporting lower forks')
  for(const m of required)assert(connected(m),form+' missing support at '+m.path.at(-1).toArray())
}
// A hanging evergreen cluster needs a real shoot all the way to its
// leading bud. The sleeve should not be wider than the parent collar.
function checkShoots(form,model){
  const parent=new Map()
  for(const {path,r} of model.limbs){
    for(let i=1;i<path.length;i++)parent.set(path[i],r[i])
  }
  let extended=0
  for(const {path,r,terminal,reach} of model.limbs){
    if(!terminal)continue
    assert(r[0]>0&&r[1]>0&&r[0]<=parent.get(path[0])*1.106,form+' unsupported tip')
    if(path[0].distanceTo(path.at(-1))<.77)continue
    assert(reach&&reach.distanceTo(path.at(-1))>.031,form+' missing upper sleeve')
    extended++
  }
  assert(extended>0,form+' missing long laterals')
}
// A downward-growing aerial root may project against a bright sky.
// Check that it starts inside the carved arm, even on the reduced
// mesh and where the lower crown rises to clear a public footway.
function checkAerialRoots(form,{cfg,limbs},level){
  const out=new Surface()
  grownForks(out,cfg.form,level,cfg,tint(cfg.bark))
  const ray=new Ray(new Vector3(),new Vector3(.193,.59,.731).normalize())
  const a=new Vector3(),b=a.clone(),c=a.clone(),hit=a.clone()
  const roots=limbs.filter(m=>m.aerial)
  assert(roots.length,form+' lost its aerial roots')
  for(const {path} of roots){
    for(let i=1;i<path.length;i++)assert(path[i].y<path[i-1].y&&path[i].y>0)
    ray.origin.copy(path[0])
    let crossings=0
    for(let j=0;j<out.i.length;j+=3){
      a.fromArray(out.p,3*out.i[j])
      b.fromArray(out.p,3*out.i[j+1])
      c.fromArray(out.p,3*out.i[j+2])
      if(ray.intersectTriangle(a,b,c,false,hit))crossings++
    }
    assert.equal(crossings%2,1,form+' detached aerial root at LOD '+level)
  }
}

function checkTree(form,parts,level){
  const [[wood],[leaves]]=parts,p=wood.attributes.position.array
  const q=leaves.attributes.position.array
  let foot=Infinity,head=0,width=0
  for(let i=1;i<p.length;i+=3)foot=Math.min(foot,p[i])
  for(let i=1;i<q.length;i+=3){
    head=Math.max(head,q[i])
    if(q[i]>8.33)width=Math.max(width,Math.hypot(q[i-1],q[i+1]))
  }
  // Axes scale a normalised model by .097 times the surveyed height.
  // Check both the buried base and the envelope at every distance.
  assert(foot<-.26,form+' suspended base at LOD '+level)
  assert(head*.097>.901&&head*.097<1.143,form+' lost apex at LOD '+level)
  if(form==='norfolkTall')assert(width>2.86,'missing mature upper whorls')
  if(level===1&&form.startsWith('vault'))checkSupports(form,shapes.get(form).limbs,wood)
  const model=shapes.get(form)
  if(!level&&model?.cfg.atlas===1&&model.tips)checkShoots(form,model)
  if(level<2&&model?.cfg.sea)checkAerialRoots(form,model,level)
  if(level||model?.cfg.atlas!==0)return

  // Seasonal buds use negative texture coordinates. A shared edge
  // has to join every terminal bud to a positive-UV woody shoot.
  const uv=wood.attributes.uv,idx=wood.index.array
  const buds=new Set(),joins=new Set()
  for(let k=0;k<uv.count;k++)if(uv.getY(k)<-10)buds.add(k)
  assert(buds.size>0,form+' lacks dormant buds')
  for(let i=0;i<idx.length;i+=3){
    const a=idx[i],b=idx[i+1],c=idx[i+2]
    if(!buds.has(a)||!buds.has(b)||!buds.has(c)){
      if(buds.has(a))joins.add(a)
      if(buds.has(b))joins.add(b)
      if(buds.has(c))joins.add(c)
    }
  }
  for(let i=0;i<idx.length;i+=3){
    const a=idx[i],b=idx[i+1],c=idx[i+2]
    if(buds.has(a)&&buds.has(b)&&buds.has(c))
      assert(joins.has(a)||joins.has(b)||joins.has(c),form+' detached bud')
  }
}
// Tī kōuka keeps the same rosettes across levels. At distance it sheds
// individual blades. Each remaining tip must coincide with a full-
// detail tip, and every flower spray needs a single pivot on a head.
function checkCordyline(form){
  const tips=new Set(),anchors=new Set(),surface=[]
  for(const level of [0,1,2]){
    const [[wood],[leaves]]=plant(form,level)
    const {position:p,uv}=leaves.attributes,index=leaves.index
    const key=i=>[p.getX(i),p.getY(i),p.getZ(i)].join('/')
    const pivots=new Set()
    let count=0
    for(let i=0;i<p.count;i++){
      if(uv.getX(i)!==.5||uv.getY(i)!==1)continue
      if(level)assert(tips.has(key(i)),form+' changed strap tip')
      else tips.add(key(i))
      count++
    }
    assert(count>(level===2?21:level?73:150),form+' sparse crown')
    const part=i=>{
      const u=-uv.getX(i),v=uv.getY(i)
      if(u<32768)return null
      assert.equal(Math.floor(u/32768),habit.cordyline)
      assert(Number.isInteger(u)&&Number.isInteger(v)&&v<16777216)
      return [u%512,v%512,Math.floor(v/512)%512].join('/')
    }
    const a=new Vector3(),b=a.clone(),c=a.clone()
    let area=0
    for(let i=0;i<index.count;i+=3){
      const x=index.getX(i),y=index.getX(i+1),z=index.getX(i+2)
      const tag=part(x)
      assert.equal(tag,part(y))
      assert.equal(tag,part(z))
      if(tag){pivots.add(tag);continue}
      a.fromBufferAttribute(p,x)
      b.fromBufferAttribute(p,y).sub(a)
      c.fromBufferAttribute(p,z).sub(a)
      area+=.5*b.cross(c).length()
    }
    surface.push(area)
    const pos=wood.attributes.position
    for(const pivot of pivots){
      if(level)assert(anchors.has(pivot),form+' shifted flowers')
      else anchors.add(pivot)
      a.set(...pivot.split('/').map(Number)).sub(b.set(256,60,256)).multiplyScalar(.025)
      let distance=Infinity
      for(let i=0;i<pos.count;i++)distance=Math.min(distance,a.distanceTo(c.fromBufferAttribute(pos,i)))
      assert(distance<.239,form+' detached flowers')
    }
    if(form==='tiYoung'||form==='tiRosette')assert.equal(pivots.size,0)
    else assert(pivots.size>=2)
  }
  assert(surface[1]>.741*surface[0]&&surface[2]>.591*surface[0],form+' lost foliage at distance')
}

for(const [h,r,form] of [[1.6,.75,'tiRosette'],[2.9,.83,'tiYoung'],[4.1,1.11,'ti'],[9,1.16,'tiTall']]){
  assert.equal(treeForm({kind:5,h,rx:r,rz:r}),form)
  checkCordyline(form)
}

assert.equal(treeForm({kind:3,h:31,grove:true}),'pineGrove')
assert.equal(treeForm({kind:3,h:31,grove:false}),'pine')
assert.equal(treeForm({kind:6,h:35}),'norfolkTall')
assert.equal(treeForm({kind:6,h:16}),'norfolk')
for(const make of [thatch,clover,fallen,raspFern])verify(make(),make.name)
for(const form of forms){
  const garden=gardenForms.has(form)
  const make=garden?plant:crown
  for(const level of [2,1,0]){
    const parts=make(form,level,shapes)
    assert(parts.length,form+' empty at LOD '+level)
    if(!garden||palms.has(form))checkTree(form,parts,level)
    for(const [g,material] of parts){
      verify(g,form+' '+material)
      if(form.startsWith('vault')){
        if(!crowns.has(form))crowns.set(form,[])
        crowns.get(form).push(g.attributes.position.array)
      }
    }
  }
  if(!garden||leafyShrub.has(form)){
    const {matrices,colours,extent,count}=tipMatrices(form,shapes)
    assert(count&&matrices.length===count*16&&colours.length===count*3,form+' tips')
    assert(matrices.every(Number.isFinite)&&colours.every(Number.isFinite),form+' tips')
    assert(extent.every(r=>r>0&&Number.isFinite(r)),form+' tip scale')
  }
}
for(const atlas of [0,1,3,4,5])for(const compact of [false,true])verify(tipPattern(atlas,compact),'tip '+atlas)

// Specialised evergreen leaves must not jump when a petiole drops to
// a subpixel detail. The endpoint and total one-sided leaf area are
// measured independently from the final meshes, excluding the wood.
for(const kind of ['rock','coast','kauri','podocarp','fig']){
  assert.equal(shootHabit(kind),kind)
  assert.equal(shootHabit('road-'+kind),kind)
  let previous
  for(const [compact,near] of [[true,false],[false,false],[false,true]]){
    const g=evergreenTip(kind,compact,near)
    verify(g,kind+' shoots')
    const {uv,position:p}=g.attributes,ix=g.index.array
    const at=i=>new Vector3().fromBufferAttribute(p,i)
    const tips=[]
    for(let i=0;i<p.count;i++)if(uv.getX(i)===.5&&uv.getY(i)===1)tips.push(at(i))
    let area=0
    for(let j=0;j<ix.length;j+=3){
      if(uv.getX(ix[j])<0)continue
      const a=at(ix[j]),b=at(ix[j+1]),c=at(ix[j+2])
      area+=.5*b.sub(a).cross(c.sub(a)).length()
    }
    assert.ok(area>.19&&area<.37,kind+' coverage')
    assert.ok(tips.length>=(kind==='kauri'||kind==='podocarp'?120:30))
    if(previous){
      assert.equal(tips.length,previous.length)
      assert.ok(tips.every((p,i)=>p.distanceTo(previous[i])<1e-6),kind+' tips moved')
    }
    previous=tips
  }
}

const {world,area}=district()
const block=(x,z)=>new District(world,Math.floor(x/60)*60,Math.floor(z/60)*60,60,0,2)
// Verify the same young head after the planting, building-clearance
// and instancing passes. A neighbouring clipped hedge can otherwise
// inflate the metre-wide survey cells into a flat, oversized crown.
const youngHeads=new Set()
for(const [x,z] of [[6705,10982],[-84,3083],[-3535,-6108],[-760,927],[12969,36790]]){
  area(x,z,136)
  const b=block(x,z)
  treesIn(b)
  for(const t of b.crowns){
    const form=treeForm(t)
    if(!t.raised||t.deck||t.pit!==undefined||t.h>=4.851)continue
    assert.notEqual(form,'road-ti','pruned tree lost its growth form')
    if(form!=='road-young'&&form!=='road-standard')continue
    youngHeads.add(form)
    assert(Math.max(t.rx,t.rz)<(form==='road-young'?.39:.51)*t.h,form+' too wide')
    const [{data}]=treePacket([t],2)
    assert(data.every(Number.isFinite))
    assert(Math.abs(data[5]-.097*t.h)<.001,'lost measured height')
  }
}
assert.equal(youngHeads.size,2,'No small and medium street crowns')

for(const [x,z] of [[-187,-56],[-138,-95],[978,-235],[32,-678],[1125,-370],[398,-155]]){
  area(x,z)
  for(const t of correctedTrees(block(x,z))){
    if(t.vault===undefined)continue
    const hit=world.roadAt(t.x,t.z,6,r=>r.k>2&&r.k<9&&!(r.flags&6))
    if(!hit)continue
    const {road:r,side}=hit
    const [{form,data:m}]=treePacket([t],2)
    assert(m.every(Number.isFinite),form+' instance')
    if(!crowns.has(form))continue
    // Project each stem and branch onto the inward road normal. Low
    // flares at the roots are below the bumper and follow the verge.
    const nx=-Math.sign(side)*r.tz,nz=Math.sign(side)*r.tx
    const dx=m[0]*nx+m[2]*nz,dy=m[4]*nx+m[6]*nz,dz=m[8]*nx+m[10]*nz
    const gap=hit.d-r.half
    for(const p of crowns.get(form))for(let i=0;i<p.length;i+=3){
      const h=p[i+1]*m[5]
      if(p[i+1]<.55||h>=4.198)continue
      const into=dx*p[i]+dy*p[i+1]+dz*p[i+2]-gap
      if(into>1.92||into>0&&h<2.291)assert.fail(form+' intrudes into carriageway at '+[t.x,t.z,h])
    }
    stems++
  }
}
assert(stems>0,'No street trees tested')

// Traverse the central entrance, both side aisles and their connections.
// Check the floor, the building footprint and individual beds and benches.
area(2146.9,437.6)
for(const side of [-1,1]){
  const [x,z,a]=greenhouseFrame(side),b=block(x,z)
  assert(winterGarden(b,{id:side===1?coolHouse:hotHouse}))
  for(const [material,g] of b.batches)
    for(const v of [g.p,g.n,g.c,g.u])assert(v.every(Number.isFinite),material)
  function walk(u,v){
    const px=x+Math.cos(a)*u-Math.sin(a)*v,pz=z+Math.sin(a)*u+Math.cos(a)*v
    const where='aisle '+[side,u,v]
    if(v<5.39)assert(Math.abs(world.terrain(px,pz)+.132-slab)<.001,where+' floor')
    assert(!world.blocked(px,pz,.22,m=>!insideArcade(m,px,pz,.22,world)),where+' footprint')
    for(const [cx,cz,w,d,yaw] of b.obstacles){
      const dx=px-cx,dz=pz-cz,c=Math.cos(yaw),s=Math.sin(yaw)
      const ox=Math.abs(dx*c-dz*s)-w,oz=Math.abs(dx*s+dz*c)-d
      assert(Math.hypot(Math.max(0,ox),Math.max(0,oz))>.202,where+' furnishing')
    }
    steps++
  }
  for(let i=30;i<=100;i++)walk(0,i*.1)
  const cross=side===1?12.16:12.94
  for(const sign of [-1,1]){
    for(let i=-130;i<=130;i++)walk(i/130*cross,sign*2.929)
    for(let i=-29;i<=29;i++)walk(sign*cross,i*.1)
  }
}
console.log({forms:forms.length,triangles,stems,steps})

// node test/groundcover.mjs
// Compare the instanced foot-level vegetation to the exact rendered
// triangles, including coastal substrates and cut retaining walls.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {meshFrom} from '../src/auckland/materials.js'
import {treesIn} from '../src/auckland/forest.js'
import {vergeCover} from '../src/auckland/vegetation-floor.js'
import {streetLawn} from '../src/auckland/vegetation-verge.js'
import {PlantingSite} from '../src/auckland/vegetation-sites.js'
import {plantingBed} from '../src/auckland/vegetation-soil.js'
import {shopOpening} from '../src/auckland/vegetation-shop-well.js'
import {woodlandCover} from '../src/auckland/vegetation-woodland.js'
import {mulchCover,bindBeds,bedsAt,inBed} from '../src/auckland/vegetation-mulch.js'
import * as T from '../vendor/three/three.module.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {lawnMesh} from '../src/auckland/vegetation-lawn.js'
import {plant,groundHugging} from '../src/auckland/vegetation-flora.js'
import {treeAxes} from '../src/auckland/vegetation-packet.js'
import {plantContacts} from '../src/auckland/vegetation-contact.js'
import {empire,plantings} from '../src/auckland/architecture-whitaker-plan.js'
import {pemSide,pemDepth,pemPlanters} from '../src/auckland/architecture-pembridge-plan.js'
import {pembridgeBoxes} from '../src/auckland/vegetation-pembridge.js'
import {campbellLocal} from '../src/auckland/architecture-campbell-plan.js'
import {pondPacket} from '../src/auckland/vegetation-pond-bank.js'
import {habit} from '../src/auckland/vegetation-garden-calendar.js'

import {packSward} from '../src/auckland/vegetation-sward.js'
import {packDuff} from '../src/auckland/vegetation-duff-scan.js'
import {fallen,raspFern,threadFern,thatch,clover,plantain,daisy} from '../src/auckland/vegetation-duff.js'

// The forest scans are never separate GPU textures. Repack into three
// unused alpha channels of the array and verify every RGB byte survives.
const bytes=5*5*4
const original=Uint8Array.from({length:16*bytes},(_,k)=>(7*k+133)%256)
const pixels=original.slice()
const a1=Uint8Array.from({length:bytes},(_,k)=>(k*11)%256)
const a3=Uint8Array.from({length:bytes},(_,k)=>(k*31)%256)
let source,draws=0
const g={
  setTransform(...args){assert.deepEqual(args,[1,0,0,-1,0,5])},
  drawImage(bitmap,...args){
    source=bitmap;draws++
    assert.deepEqual(args,[0,0,5,5])
  },
  getImageData(){return {data:source}}
}
packDuff(pixels,g,5,{})
assert.equal(draws,0,'reduced quality should not load forest maps')
assert.deepEqual(pixels,original)
const sheets={forest01:a1,forest03:a3}
packDuff(pixels,g,5,sheets)
assert.deepEqual(sheets,{},'scan remained allocated after upload')
assert.equal(draws,2)
for(let k=0;k<pixels.length;k++){
  const layer=Math.floor(k/bytes),i=k%bytes
  const expected=i%4!==3?original[k]:layer===3?a1[i-2]:layer===6?a1[i-3]:layer===10?a3[i-2]:original[k]
  assert.equal(pixels[k],expected,'terrain atlas byte '+k)
}
const packed=pixels.slice(),swardSheets={shortGrass:a3}
packSward(pixels,g,5,swardSheets)
assert.deepEqual(swardSheets,{})
for(let k=0;k<pixels.length;k++){
  const layer=Math.floor(k/bytes),i=k%bytes
  const expected=i%4!==3?packed[k]:layer===1?a3[i-2]:layer===2?a3[i-3]:layer===4?a3[i-1]:packed[k]
  assert.equal(pixels[k],expected,'grass channel '+k)
}
console.log('6 alpha channels, all 16 RGB layers intact')

const chunk={x:1380,z:4260,size:60}
const height=(x,z)=>45+.083*x-.127*z
function sward(q,mode='urban',step=1,edge=null,groundGrid=false){
  // At the actual 120 m terrain pitch the distance between samples
  // is fractional. Use half a packet, with half its margin, here.
  const ppm=groundGrid?(q===2?2048:1536)/124:edge?q===2?32:24:8
  const {size}=chunk,pad=groundGrid?1:3,n=size/step+1,width=(size+2*pad)*ppm
  const heights=Float32Array.from({length:n*n},(_,i)=>height((i%n)*step,Math.floor(i/n)*step))
  const mask=new Uint8Array(width*width*4)
  for(let i=0;i<width*width;i++){
    const x=((i%width)+.5)/ppm-pad,z=(Math.floor(i/width)+.5)/ppm-pad
    const rim=mode==='pond'?Math.max(0,Math.min(1,(x-9)/32)):0
    const trail=edge?edge(x,z)<0:mode==='mixed'&&Math.abs(x-.2*z-24)<1
    mask[i*4+1]=trail?237:mode==='pasture'?47:Math.round(32-21*rim)
    mask[i*4+2]=mode==='pasture'?11:mode==='forest'?68:Math.round(207*rim)
    if(mode==='antialias'||mode==='bitumen'||mode==='scored'){
      const cover=Math.min(1,Math.max(0,.5-edge(x,z)*ppm))
      const green=mode==='bitumen'?216:mode==='scored'?255:237
      mask[i*4+1]=32+Math.round((green-32)*cover)
      if(mode==='bitumen')mask[i*4+2]=Math.round(255*cover)
      if(mode==='scored'&&cover===1)mask[i*4]=21
    }
    mask[i*4+3]=255
  }
  const strand=new Uint8Array((size+1)**2*3)
  if(mode==='coast')for(let j=0;j<=size;j++)for(let i=0;i<=size;i++){
    if(i<31)strand[(j*(size+1)+i)*3+j%3]=127
    else if(i>41)strand[(j*(size+1)+i)*3]=70
  }
  const cuts=[]
  if(mode==='mixed')for(let j=14/step;j<44/step;j++)for(let i=32/step;i<36/step;i++)
    cuts.push([2*(i+(n-1)*j)+(j&1)])
  const mesh=new T.Group(),mat=new T.MeshBasicMaterial()
  const camera=new T.PerspectiveCamera(56,16/9,.05,1000),eye=camera.position
  camera.rotation.set(-.109,.549,0,'YXZ')
  lawnMesh(mesh,{mask,heights,n,step,width,pad,strand,retention:{cuts}},chunk,
    {plantEye:eye,plantQuality:q,plantGrass:mat,plantDuff:mat,plantChip:mat})
  const s=mesh.children[0]
  const view=(x,z,clip=true)=>{
    const [u,v]=toVilla(chunk.x+x,chunk.z+z)
    eye.set(u,height(x,z)+1.74-home.alt,v)
    camera.updateMatrixWorld(true)
    s.update(clip?camera:null)
  }
  return {s,view,camera}
}
let samples=0,visible=0,triangles=0,drawn=0
function roots(s){
  const list=new Map()
  for(const m of s.children){
    if(!m.visible)continue
    const a=m.instanceMatrix.array
    const locations=new Set()
    list.set(m.name,locations)
    for(let i=0;i<m.count*16;i+=16)locations.add(a[i+12]+','+a[i+14])
  }
  return list
}

for(const quality of [1,2])for(const mode of ['urban','mixed','forest','pasture','coast','pond']){
  const step=quality===1?2:1
  const full=sward(quality,mode,step),test=sward(quality,mode,step)
  const {camera}=test
  full.view(30,30,false)
  const points=[],sphere=new T.Sphere(new T.Vector3(),.126)
  let all=0
  for(const m of full.s.children){
    const a=m.instanceMatrix.array,col=m.instanceColor.array
    assert(m.count>0)
    assert(a.every(Number.isFinite))
    assert(col.every(Number.isFinite))
    all+=m.geometry.index.count/3*m.count
    for(let i=0;i<m.count;i++){
      const k=i*16,x=a[k+12],y=a[k+13],z=a[k+14]
      assert(Math.abs(y-height(x,z)-.132)<.006,'floating '+m.name)
      const dx=a[k]*.083-a[k+2]*.127,dz=a[k+8]*.083-a[k+10]*.127
      assert(Math.abs(dx-a[k+1])+Math.abs(dz-a[k+9])<.00001)
      if(mode==='mixed'){
        const j=Math.floor(z/step)
        const tri=x%step+z%step<=step?0:1
        assert(x<32||x>=36||z<14||z>=44||(j&1)!==tri,'retained slope')
        assert(Math.abs(x-.2*z-24)>=.92,'path')
      }
      if(mode==='coast')assert(x>=30.49999,'beach')
      if(mode==='pond'&&x>12){
        assert.equal(m.name,'Auckland verge tufts','woodland debris at pond')
        assert(x<34.32,'grass in water')
      }
      if(mode==='urban')assert(!m.name.includes('fern')&&!m.name.includes('litter'))
      const [u,v]=toVilla(chunk.x+x,chunk.z+z)
      points.push([m.name,x+','+z,u,y+.056-home.alt,v])
      samples++
    }
  }
  for(const [yaw,pitch] of [[0,-.11],[1.14,-.76],[-2.49,.003],[2.31,-1.28]]){
    camera.rotation.set(pitch,yaw,0,'YXZ')
    test.view(30,30)
    const loaded=roots(test.s)
    for(const m of test.s.children)if(m.visible)drawn+=m.geometry.index.count/3*m.count
    triangles+=all
    // Check between updates at the edge of the rotation/motion guard.
    camera.rotation.set(pitch,yaw+.112,0,'YXZ')
    test.view(30.37,29.71)
    const frustum=new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(const [name,pos,x,y,z] of points){
      sphere.center.set(x,y,z)
      if(!frustum.intersectsSphere(sphere))continue
      assert(loaded.get(name)?.has(pos),name+' popped into view at '+pos)
      visible++
    }
  }
}
assert(drawn<triangles*.721,'camera bounds rejected too little grass')
console.log(samples+' terrain roots and '+visible+' visible samples, '+Math.round((1-drawn/triangles)*100)+'% fewer triangles sent')


// A two-metre paved path oblique to the mask grid. Check roots,
// actual blade tips and the maximum lateral shift used by grassWind.
// A falloff that suppresses the whole strip would also fail here.
let checks=0,edges=0,white=0
for(const grid of [true,false])for(const q of [1,2])for(const angle of [0,.391,Math.PI/4,1.137]){
  const nx=Math.cos(angle),nz=Math.sin(angle)
  const path=(x,z)=>Math.abs((x-30)*nx+(z-30)*nz+.154)-1
  const {s,view}=sward(q,'edging',1,path,grid)
  view(30,30,false)
  let blades=0,close=0,total=0
  for(const m of s.children){
    if(!m.visible)continue
    const p=m.geometry.attributes.position.array,d=m.instanceMatrix.array
    const wind=m===s.grass||m===s.thatch
    if(m===s.daisies)white+=m.count
    total+=m.count*m.geometry.index.count/3
    for(let i=0;i<m.count*16;i+=16){
      const x=d[i+12],z=d[i+14],gap=path(x,z)
      assert(gap>0,'grass root on footway')
      if(m===s.grass){blades++;if(gap<.131)close++}
      if(gap>.37)continue
      for(let j=0;j<p.length;j+=3){
        const a=p[j],b=p[j+1],c=p[j+2]
        const X=x+a*d[i]+b*d[i+4]+c*d[i+8]
        const Z=z+a*d[i+2]+b*d[i+6]+c*d[i+10]
        const bend=wind?Math.max(.0073,.741*b*d[i+5]):0
        assert(path(X,Z)>bend-.0001,'grass tip beyond kerb')
        checks++
      }
    }
  }
  assert(close>blades*.012,'excessive bare edge')
  assert(total<(q===1?810000:1680000),'excessive sward cost')
  edges+=close
}
assert(white>0,'lost daisy rosettes')
console.log(checks,'vertices at pavement edges,',edges,'close clumps and',white,'rosettes')

// A partially covered path can have the same green value as gravel.
// Check maximum wind clearance here too, and demand actual upright tips
// close to the pavement instead of just counting suppressed roots.
let tufts=0
for(const q of [1,2])for(const mode of ['antialias','bitumen','scored']){
  const path=(x,z)=>Math.abs(.96*(x-30)+.28*(z-30)+.171)-.89
  const {s,view}=sward(q,mode,1,path,true)
  view(30,30,false)
  assert(!s.grit?.visible,'gravel inferred from footpath antialiasing')
  const tuft=s.grass,p=tuft.geometry.attributes.position.array,d=tuft.instanceMatrix.array
  let near=0,fringe=0
  for(let i=0;i<tuft.count*16;i+=16){
    const x=d[i+12],z=d[i+14]
    if(path(x,z)>.29)continue
    let upright=false
    for(let j=0;j<p.length;j+=3){
      const a=p[j],b=p[j+1],c=p[j+2]
      const X=x+a*d[i]+b*d[i+4]+c*d[i+8],Z=z+a*d[i+2]+b*d[i+6]+c*d[i+10]
      const gap=path(X,Z),rise=b*d[i+5]
      assert(gap>Math.max(.0073,.741*rise)-.0001,'blade over antialiased paving')
      if(gap<.114&&rise>.018)upright=true
    }
    if(upright&&Math.abs(z-30)<2.1){
      near++
      if(path(x,z)<.075)fringe++
    }
  }
  if(mode!=='antialias')assert(fringe>near*.23,'bare strip beside '+mode)
  assert(near>24,'sparse clipped edge at walking distance')
  tufts+=near
}
console.log(tufts,'upright tufts on antialiased path')

const {world,area}=district()
const x=-212,z=-68
area(x,z)
const tile=world.at(x,z)
const i=Math.floor((x-tile.x)*.25)+300*Math.floor((z-tile.z)*.25)
const full=woodlandCover(tile),copy=full.slice(),verge=vergeCover(tile)
assert(verge[i]*68/255<19&&full[i]>177,'park tree inferred as forest')
assert(verge.every((v,k)=>v<=full[k]&&(tile.zone[k]!==5||v===full[k])),'forest cleared')
assert.deepEqual(full,copy,'tree placement mask modified')
assert.equal(vergeCover(tile),verge,'repeated cover work')

// A mown roadside strip on Somerfield Street shares its 4 m cell
// with the outer leaves of the adjacent street tree. Neither the tree
// nor the separate garden behind the footpath should be suppressed.
area(5038,4230)
assert(streetLawn(world,5037.71,4229.718))
assert(!streetLawn(world,5046.06,4235.884))
const lawn=new District(world,4980,4200,60,0,1)
treesIn(lawn)
assert(lawn.crowns.some(t=>t.h>4&&Math.hypot(t.x-56.5,t.z-33.5)<1.9),'street tree removed')
assert(!lawn.crowns.some(t=>t.h<1.86&&Math.hypot(t.x-57.71,t.z-29.718)<1.2),'false berm planting')
area(x,z)
assert(!streetLawn(world,-229.219,-70.74),'walkside garden treated as street lawn')

// Exercise a real stream boundary. A chunk's origin in the foliage
// group is independent of the ground origin. Overlap two incoming LODs
// briefly to match the scene transfer and release each.
const b=new District(world,-240,-120,60,0,1)
treesIn(b)
const packet=b.finish(),bed=packet.parts.find(p=>p.id==='plantBed')
assert(bed,'no tree beds loaded')
const patch=sward(1),mat=patch.s.mat
mat.plantBed={userData:{}}
const field=mulchCover(mat)
const meshes=[meshFrom(bed,mat,packet),meshFrom(bed,mat,packet)]
const ax=chunk.x+30,az=chunk.z+30
const offset={x:chunk.x+2,z:chunk.z-19,level:0}
const hasBed=()=>inBed(bedsAt(field,ax,az)||[],ax+.16,az+.04)
patch.view(30,30,false)
const before=patch.s.grass.count
for(const mesh of meshes)bindBeds(mesh,offset,mat)
assert(hasBed(),'visible trunk without mulch')
patch.view(30,30,false)
const after=patch.s.grass.count
assert(before>after,'late mulch did not clear current grass')
for(const m of patch.s.children){
  if(!m.visible)continue
  for(let k=0;k<m.count;k++){
    const a=m.instanceMatrix.array
    const x=chunk.x+a[k*16+12],z=chunk.z+a[k*16+14]
    const list=bedsAt(field,Math.floor(x),Math.floor(z))
    assert(!list||!inBed(list,x,z),m.name+' through tree bed')
  }
}
meshes[0].geometry.dispose()
assert(hasBed(),'replacing a detail block removed the new plant cover')
const spans=field.cells.size
meshes[1].geometry.dispose()
assert.equal(field.cells.size,0,'retained a discarded bed')
patch.view(30,30,false)
assert.equal(patch.s.grass.count,before,'unloaded mulch left holes in turf')
console.log(spans+' live ground cells, '+(before-after)+' buried tufts excluded')

// The small chips sit on the raised soil mesh. A second ring of
// standing grass here used to survive even on a concrete shop apron.
function chips(quality,canopy,slope,key){
  const block=new District(world,480,-360,60,0,quality)
  const elevation=(x,z)=>13.68+slope*(x-510)-.073*(z+330)
  const site={block,elevation,probe:()=>0,bedRadius:(x,z,r)=>r,clearOfPaths:()=>true}
  plantingBed(site,510.53,-330.1,canopy?.84:.531,key,canopy)
  const soil=block.batches.get('plantBed'),debris=block.batches.get('plantLitter')
  assert(soil&&soil.i.length>0)
  if(!quality){assert(!debris);return 0}
  assert(debris?.i.length&&debris.p.length%21===0)
  const points=new T.Triangle(),tip=new T.Vector3(),nearest=new T.Vector3()
  let total=0
  for(let i=0;i<debris.p.length;i+=21){
    tip.fromArray(debris.p,i)
    let depth=Infinity
    for(let j=0;j<soil.i.length;j+=3){
      points.a.fromArray(soil.p,3*soil.i[j])
      points.b.fromArray(soil.p,3*soil.i[j+1])
      points.c.fromArray(soil.p,3*soil.i[j+2])
      depth=Math.min(depth,points.closestPointToPoint(tip,nearest).distanceTo(tip))
    }
    assert(depth>=.00291&&depth<=.0071,'bark chip detached from the soil')
    total++
  }
  for(const n of debris.n)assert(Number.isFinite(n))
  assert(debris.u.every((v,i)=>i%2===0||v===0),'second grass pass inside planted well')
  return total
}
let chipCount=0
for(const q of [0,1,2])for(const tree of [true,false])for(let i=0;i<11;i++)
  chipCount+=chips(q,tree,-.47+.091*i,5341+127*i)
console.log(chipCount+' grounded chips on sloping beds')

// Paved shop returns at Customs, Sale, Fanshawe, Hobson, Picton,
// Gribblehirst and Mt Eden. Confirm that the entire surround fits on
// concrete and the sloping slab never pokes through the chip surface.
// Guard both the rectangular opening and the circle beside a bike rack.
function shopTest(quality,x,z,r,seed){
  const block=new District(world,60*Math.floor(x/60),60*Math.floor(z/60),60,0,quality)
  const site=new PlantingSite(block)
  const plan=shopOpening(site,x,z,r)
  assert(plan&&site.shopReturn(x,z,plan.room),'opening extends off the apron')
  assert(site.clearOfPaths(x,z,plan.room),'surround across a public path')
  if(plan.compact)assert(plan.d<r)
  plantingBed(site,x,z,r,seed,true)
  const soil=block.batches.get('plantBed'),lip=block.batches.get('kerb')
  assert(soil&&lip&&!block.obstacles.length)
  const at=(g,i)=>new T.Vector3().fromArray(g.p,3*g.i[i])
  for(const g of [soil,lip]){
    assert(g.n.every(Number.isFinite)&&g.p.every(Number.isFinite))
    for(let j=0;j<g.i.length;j+=3){
      const a=at(g,j),b=at(g,j+1),c=at(g,j+2)
      assert(new T.Triangle(a,b,c).getArea()>1e-9)
      if(g!==soil)continue
      for(let i=0;i<=4;i++)for(let k=0;k+i<=4;k++){
        const pt=a.clone().multiplyScalar((4-i-k)/4).addScaledVector(b,i/4).addScaledVector(c,k/4)
        const u=pt.x+block.ox,v=pt.z+block.oz
        const gap=pt.y-site.elevation(u,v)-.132
        assert(gap>0&&gap<.06,'soil intrudes through concrete')
        assert(Math.hypot(u-x,v-z)<plan.room)
      }
    }
  }
  return plan.compact?1:0
}
let collars=0
for(const [x,z,r,id] of [
  [915.5,-1230.5,.5158,1334165446],[633.5,-818.5,.6252,3037842698],
  [979.5,-1197.5,.9508,2200817114],[839.5,-407.5,.7569,1925481799],
  [-259.5,-51.5,.5881,2462876109],[-909.5,2607.5,.6174,3989714117],
  [934.5,1375.5,.4318,1987884347]
]){
  area(x,z)
  for(const quality of [0,1])collars+=shopTest(quality,x,z,r,id)
}
assert(collars>0&&collars<14)
console.log('14 shop tree wells, '+collars+' compact collars')

// The public lawn beside a tree is separate from the measured paving
// around an entry. Keep the planted pocket and canopy at St Alban's
// while leaving both the concrete drive and sealed court open.
area(-206,3055)
const frontage=new District(world,-240,3000,60,0,1),site=new PlantingSite(frontage)
assert(site.paved(-211.4,3050.4)&&site.paved(-217.7,3056.53),'missing apron')
assert(!site.paved(-206.01,3055.01),'missing pocket garden')
treesIn(frontage)
let low=0,high=0
for(const t of frontage.crowns){
  const x=t.x+frontage.ox,z=t.z+frontage.oz
  if(Math.hypot(x+209,z-3049)>11)continue
  assert(!site.paved(x,z),'plant in the sealed court')
  if(t.h<1&&Math.hypot(x+206,z-3055)<2)low++
  if(t.h>6)high++
}
assert(low>=3&&high>=1,'lost planting at canopy edge')

// Each moving petal, leaf or spikelet must be attached to a single
// packed pivot on all its vertices, at every detail level. A split
// triangle leaves an obvious line between the flower and its stalk
// after the wind, date or degree of opening changes.
const profiles={
  iris:[habit.agapanthus],lily:[habit.agapanthus],
  hydrangea:[habit.mophead,habit.pairedLeaves],flowers:[habit.mophead],
  camellia:[habit.camellia],salvia:[habit.scarlet],hebe:[habit.hebe],
  strelitzia:[habit.crane],
  citrus:[habit.meyer,habit.citrusBloom],karamu:[habit.karamu],
  lobelia:[habit.scarlet],alyssum:[habit.scarlet],
  toetoe:[habit.plume],korari:[habit.flax]
}
const garden=new Map()
let flowers=0
for(const [form,expected] of Object.entries(profiles))for(let level=0;level<3;level++){
  const seen=new Set()
  for(const [g,id] of plant(form,level,garden)){
    if(!id.startsWith('treeFlax'))continue
    const uv=g.attributes.uv
    for(let i=0;i<g.index.count;i+=3){
      let tag,x,yz
      for(let j=0;j<3;j++){
        const k=g.index.getX(i+j),u=-uv.getX(k),v=uv.getY(k)
        const picked=u>=32768?Math.floor(u/32768):0
        if(!j){tag=picked;x=u%512;yz=v%262144}
        assert.equal(tag,picked,'mixed seasonal surface '+form)
        if(!tag)continue
        seen.add(tag)
        assert(Number.isInteger(u)&&Number.isInteger(v)&&v>=0&&v<16777216,'packed UV '+form)
        assert(x===u%512&&yz===v%262144,'detached seasonal part '+form)
      }
      if(tag)flowers++
    }
  }
  const tags=form==='karamu'&&level?[]:expected
  assert.deepEqual(seen,new Set(tags),form+' level '+level)
}
console.log(flowers+' seasonal plant triangles across all levels')

// A low spot between the 1 m terrain corners used to leave blocks of
// exposed bank and cut the reeds off above the wet grass. Exercise the
// four streams which meet at one corner of a varied, sloping pond.
const ring=[34,30,86,30,86,78,76,90,37,90,34,30]
const reference={p:ring,a:34,b:30,c:86,d:90,x:60,z:60,area:2970,
  survey:{level:15.31,formal:false,mats:0}}
const measured=(x,z)=>15.141+.002*(x-60)+.124*Math.sin(2.51*x)*Math.sin(1.23*z)
const grade=(x,z)=>{
  const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j
  const a=measured(i+1,j),b=measured(i,j+1)
  return u+v<=1?(1-u-v)*measured(i,j)+a*u+b*v:(u+v-1)*measured(i+1,j+1)+a*(1-v)+b*(1-u)
}
let wet=0,bank=0
const border=new Map()
for(let oz=0;oz<120;oz+=60)for(let ox=0;ox<120;ox+=60){
  const site={block:{ox,oz,size:60},elevation:grade}
  const {level,data,offset}=pondPacket(site,reference)
  const shared=new Set()
  for(let i=0;i<offset;i+=7){
    const x=ox+data[i],z=oz+data[i+2],y=data[i+1]
    const floor=grade(x,z)+.132
    const d=data[i+3],depth=data[i+5]
    assert(Math.abs(level-depth-floor)<.00001,'water-depth interpolation')
    if(d>=0){
      assert(Math.abs(y-level)<.00001,'tilted pond')
      wet++
    }else{
      if(d< -1.26)assert(y<floor-.211,'exposed berm cut')
      bank++
    }
    if(Math.abs(x-60)+Math.abs(z-60)<.0001)continue
    if(x===60||z===60)shared.add([x,z,y,d].map(v=>v.toFixed(4)).join(','))
  }
  for(const point of shared)border.set(point,(border.get(point)||0)+1)
}
assert(bank>323&&wet>1270&&border.size>117)
for(const [point,matches] of border)assert.equal(matches,2,'unpaired water edge '+point)
console.log(wet+' flat pond vertices, '+bank+' clipped bank vertices, '+border.size+' seamless border contacts')

// Wind and translucency use the front face as well as the normal.
// Inward-facing petals rendered nearly black in a patch of bright sun.
// Also verify that the geometry fits the clearances used by the site
// planner, including the cheaper, broader middle and distant leaves.
const plantEnvelopes={kiokio:1.14,kawakawa:1.15,creeper:1.72,flax:1.2,korari:1.22,
  griselinia:1.162,strelitzia:1.071,
  iris:1.33,lily:1.33,camellia:1.19,citrus:1.16,toetoe:1.18,hydrangea:1.091,
  sedge:1.25,fescue:1.15,hebe:1.115,salvia:1.2,astelia:1.13,nest:1.16,horoeka:1.17,karamu:.947}
const pa=new T.Vector3(),pb=new T.Vector3(),pc=new T.Vector3()
const na=new T.Vector3(),nb=new T.Vector3(),nc=new T.Vector3()
let faces=0,perforated=0
for(const [form,reach] of Object.entries(plantEnvelopes))for(let level=0;level<3;level++){
  let count=0,flips=0
  const projected=new T.Vector3()
  for(const [g,id] of plant(form,level,garden)){
    const {position,normal,uv}=g.attributes
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),z=position.getZ(i)
      assert(.259*Math.hypot(x,z)<reach,form+' outside planting clearance')
      if(form==='horoeka'&&uv.getY(i)<-.91){
        // Juvenile leaves hang from the upper shaft. The lowest
        // retained tips should still clear the basal scars and soil.
        assert(position.getY(i)>2.71&&position.getY(i)<10.56)
      }
      if(id.startsWith('treeFlax')&&uv.getY(i)< -6){
        assert.equal(form,'kawakawa','erroneous insect damage')
        perforated++
      }
    }
    for(let j=0;j<g.index.count;j+=3){
      const i=g.index.getX(j),k=g.index.getX(j+1),m=g.index.getX(j+2)
      pa.fromBufferAttribute(position,i)
      pb.fromBufferAttribute(position,k).sub(pa)
      pc.fromBufferAttribute(position,m).sub(pa)
      pb.cross(pc)
      if(form==='karamu'&&uv.getX(i)>=0){
        projected.x+=.5*Math.abs(pb.x)
        projected.y+=.5*Math.abs(pb.y)
        projected.z+=.5*Math.abs(pb.z)
      }
      assert(pb.lengthSq()>1e-18,form+' degenerate face')
      na.fromBufferAttribute(normal,i)
      nb.fromBufferAttribute(normal,k)
      nc.fromBufferAttribute(normal,m)
      if(pb.normalize().dot(na.add(nb).add(nc))<-.63)flips++
      count++
    }
  }
  assert(flips<count*.023,form+' reversed leaf or bloom faces')
  if(form==='karamu'){
    // Opposite leaves must still have a broad profile from the path,
    // including on the two simpler models seen across the road.
    assert(projected.y>12&&Math.min(projected.x,projected.z)>.82*projected.y,
      'Karamu turned edge-on at level '+level)
  }
  faces+=count
}

// Thin leaf surfaces get markedly darker if the front faces flip. A
// fresh joint must not reverse or collapse any of the narrow pinnae.
for(const make of [fallen,raspFern,threadFern,thatch,clover,plantain,daisy]){
  const mesh=make(),{position,normal}=mesh.attributes
  let n=0
  for(let k=0;k<mesh.index.count;k+=3){
    const i=mesh.index.getX(k),j=mesh.index.getX(k+1),l=mesh.index.getX(k+2)
    pa.fromBufferAttribute(position,i)
    pb.fromBufferAttribute(position,j).sub(pa)
    pc.fromBufferAttribute(position,l).sub(pa)
    pb.cross(pc)
    na.fromBufferAttribute(normal,i)
    nb.fromBufferAttribute(normal,j)
    nc.fromBufferAttribute(normal,l)
    assert(pb.lengthSq()>1e-20,make.name+' zero-area face')
    assert(pb.normalize().dot(na.add(nb).add(nc))>0,make.name+' back-to-front face')
    n++
  }
  assert(n>34,make.name+' empty')
  faces+=n
}
assert(perforated>600,'missing kawakawa blades')
console.log(faces+' plant faces checked for orientation and planting clearance')

// Raised planting boxes on both sides of stairs. Sample the actual
// submitted mesh vertices after rotation and horizontal compression,
// including quarter turns of hedges and the different scale of palms.
for(const [x,z,n] of [[-224,3046,5],[1377,-411,22],[1436,140,28],[1584,-168,10]]){
  const vessel=[]
  area(x,z,664)
  for(let i=Math.floor((x-15)/60);i<=Math.floor((x+15)/60);i++)
    for(let j=Math.floor((z-15)/60);j<=Math.floor((z+15)/60);j++){
      const b=new District(world,60*i,60*j,60,0,1)
      treesIn(b)
      const contacts=plantContacts(new PlantingSite(b),b.crowns)
      assert(!contacts||contacts.data.every(Number.isFinite),'invalid ground contact on raised bed')
      for(const t of b.crowns)if(t.vessel)vessel.push({...t,x:t.x+b.ox,z:t.z+b.oz})
    }
  assert.equal(vessel.length,n,'incomplete planter at '+x)
  for(const t of vessel){
    const m=new Float32Array(12)
    treeAxes(m,0,t,t.form)
    const y=t.y+(groundHugging.has(t.form)?.132-Math.min(.077,.041*t.h):.055)
    if(x<0){
      assert(Math.abs(y-52.679)<1e-5)
      continue
    }
    if(x<1400){
      const [u,v]=campbellLocal(t.x,t.z)
      const [a,b,soil]=u<55?[51.177,2.509,27.396]:[62.334,5.419,27.786]
      assert(Math.abs(u-a)<.571&&Math.abs(v-b)<.88&&Math.abs(y-soil)<1e-5)
      continue
    }
    const symonds=x>1500
    const box=(symonds?pemPlanters:plantings).find(box=>Math.abs(box[4]-y)<1e-5)
    assert(box,'incorrect planter height')
    const X=t.x-empire.x,Z=t.z-empire.z
    const U=symonds?pemSide(t.x,t.z):empire.c*X-empire.s*Z
    const V=symonds?pemDepth(t.x,t.z):empire.s*X+empire.c*Z
    assert(U>box[0]&&U<box[1]&&V>box[2]&&V<box[3],'root off bed')
    for(let level=0;level<3;level++)for(const [g] of plant(t.form,level,garden)){
      const p=g.attributes.position
      for(let j=0;j<p.count;j++){
        const xx=p.getX(j),zz=p.getZ(j)
        const u=xx*m[0]+zz*m[8],v=xx*m[2]+zz*m[10]
        if(symonds){
          const s=pemSide(t.x+u,t.z+v),d=pemDepth(t.x+u,t.z+v)
          assert((s<7.69||s>9.76)&&d> -3.33&&d< -1.4,'foliage outside rail box')
        }else{
          const at=U+empire.c*u-empire.s*v
          assert(at<empire.left-.18||at>empire.right+.18,'foliage through stair handrail')
        }
      }
    }
  }
}
// Check the woody stems and the shoots above the two arches separately
// from the instanced foliage. They share the building's local frame.
for(const level of [0,1]){
  const b=new District(world,1560,-180,60,level,1)
  pembridgeBoxes(b)
  let tips=0
  for(const {p,n} of b.batches.values())for(let j=0;j<p.length;j+=3){
    const x=b.ox+p[j],z=b.oz+p[j+2],u=pemSide(x,z),v=pemDepth(x,z)
    assert((u<7.69||u>9.76)&&v> -3.03,'shoot in entrance or footpath')
    assert(Math.hypot(n[j],n[j+1],n[j+2])>.99,'collapsed leaf or branch')
    if(p[j+1]>54.73)tips++
  }
  assert(tips>20,'missing forked stems')
}
console.log('65 planter roots and adjacent stair clearances checked')

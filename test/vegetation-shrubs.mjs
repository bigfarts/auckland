// node test/vegetation-shrubs.mjs [--all | i_j ...]
// Verify measured low garden patches against the other surveys and
// the final per-species geometry. Driveways, paths, letterboxes, bins,
// parking surfaces and original trees must all retain their space.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {treesIn} from '../src/auckland/forest.js'
import {gardenGroups,gardenGap} from '../src/auckland/vegetation-shrubs.js'
import data from '../src/auckland/vegetation-shrubs-data.js'
import {PlantingSite,resolvedTrees} from '../src/auckland/vegetation-sites.js'
import {touchesFurniture} from '../src/auckland/vegetation-furniture.js'
import {plant} from '../src/auckland/vegetation-flora.js'
import {crown,tipMatrices,tipPattern} from '../src/auckland/vegetation-growth.js'
import {treeAxes,treeForm} from '../src/auckland/vegetation-packet.js'
import {trimForEntries,shrubProfile} from '../src/auckland/vegetation-hedgerows.js'
import {hash,nearSegment} from '../src/auckland/world.js'

const args=process.argv.slice(2)
const sample=['-1_-1','-1_2','4_3','1_-6','8_-1','-4_-1','-13_0','10_14']
const chosen=new Set(args.includes('--all')?Object.keys(data):args.length?args:sample)
const cells=new Map(),groups=new Map()
for(const [key,page] of Object.entries(data)){
  const [i,j]=key.split('_').map(Number)
  const s={i,j,x:i*1200,z:j*1200}
  const rows=gardenGroups(s)
  assert.equal(rows,gardenGroups(s),'uncached page')
  assert.equal(5*rows.length,atob(page).length)
  for(const g of rows){
    const {x,z,tx,tz,height,length,width}=g
    assert(x>s.x&&z>s.z&&x<s.x+1200&&z<s.z+1200)
    assert(Math.abs(Math.hypot(tx,tz)-1)<1e-9)
    assert(height>=.6&&height<=1.5&&length>=1.95&&length<=7.21&&width>=1.5&&width<=5)
    const id=hash(x,z,83835)
    if(!groups.has(id))groups.set(id,[])
    groups.get(id).push(g)
    if(!chosen.has(key))continue
    const dx=Math.abs(tx)*length*.5+Math.abs(tz)*width*.5+.25
    const dz=Math.abs(tz)*length*.5+Math.abs(tx)*width*.5+.25
    for(let u=Math.floor((x-dx)/60);u<=Math.floor((x+dx)/60);u++)
      for(let v=Math.floor((z-dz)/60);v<=Math.floor((z+dz)/60);v++)
        cells.set(u*65536+v,[u*60,v*60])
  }
}
assert(groups.size>8000&&Object.keys(data).length>700)
const extent=new Map(),models=new Map()
function envelope(form){
  if(extent.has(form))return extent.get(form)
  let reach=0
  for(let lod=0;lod<3;lod++)for(const [g] of plant(form,lod,models)){
    const p=g.attributes.position
    for(let k=0;k<p.count;k++)reach=Math.max(reach,.259*Math.hypot(p.getX(k),p.getZ(k)))
  }
  assert(reach>0&&reach<1.163,form+' changed width')
  extent.set(form,reach)
  return reach
}

const {world,area}=district()
const seen=new Set(),active=new Set(),streets=new Set()
let blocks=0,stems=0,page
for(const [x,z] of cells.values()){
  const i=Math.floor(x/1200),j=Math.floor(z/1200)
  if(page!==i+'_'+j){
    area(1200*i+600,1200*j+600,812)
    page=i+'_'+j
  }
  if(!world.at(x+30,z+30))continue
  const b=new District(world,x,z,60,0,1)
  treesIn(b)
  const added=b.crowns.filter(t=>t.cluster!==undefined)
  if(!added.length)continue
  blocks++
  const site=new PlantingSite(b)
  const original=new Set(b.crowns.filter(t=>t.cluster===undefined).map(t=>t.key))
  for(const t of resolvedTrees(site)){
    if(t.mast)continue
    assert(original.has(t.key),'Lost measured tree '+[t.x,t.z,t.key])
    stems++
  }
  for(const t of added){
    const u=x+t.x,v=z+t.z,id=u.toFixed(3)+','+v.toFixed(3)
    assert(!seen.has(id),'Duplicate root '+id)
    seen.add(id)
    const reach=envelope(t.form)*Math.max(t.rx,t.rz)
    const row=groups.get(t.cluster).find(g=>Math.hypot(g.x-u,g.z-v)<4.79)
    assert(row,'Unknown garden '+id)
    const a=u-row.x,c=v-row.z
    assert(Math.abs(a*row.tx+c*row.tz)<row.length*.5+.25)
    assert(Math.abs(a*row.tz-c*row.tx)<row.width*.5+.25)
    assert(t.h<=row.height*1.05)
    active.add(row)
    streets.add(world.roadAt(u,v,20,r=>r.k>=3&&r.k<=8)?.road.name)
    assert(gardenGap(site,u,v,reach),'Drive, stall, tree or boundary conflict '+id)
    assert(!touchesFurniture(site,u,v,reach),'Bus stop or furniture conflict '+id)
    assert(Math.abs(t.y-site.elevation(u,v))<.01,'Incorrect root elevation '+id)
  }
}
if(!args.length)assert(seen.size>91&&blocks>38&&stems>110)
console.log('Low garden patches',cells.size,'blocks surveyed,',blocks,'active,',
  active.size,'groups,',seen.size,'plants,',streets.size,'streets,',stems,'trees retained')

// Low shrubs beside a private approach must give way even when their
// measured roots already clear the edges. Verify the bound including
// the detailed forked leaf geometry which replaces the base sprays.
function crownVertices(form,check){
  const cache=new Map(),points=[]
  function vertex(x,y,z){
    if(check)check(x,y,z)
    points.push(x,y,z)
  }
  const model=form.startsWith('road-')?crown:plant
  for(let lod=0;lod<3;lod++)for(const [g] of model(form,lod,cache)){
    const p=g.attributes.position
    for(let i=0;i<p.count;i++)vertex(p.getX(i),p.getY(i),p.getZ(i))
  }
  const {matrices:m,count,atlas}=tipMatrices(form,cache)
  for(const [compact,near] of [[true,false],[false,false],[false,true]]){
    const p=tipPattern(atlas,compact,near).attributes.position
    for(let i=0;i<count*16;i+=16)for(let j=0;j<p.count;j++){
      const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
      vertex(x*m[i]+y*m[i+4]+z*m[i+8]+m[i+12],x*m[i+1]+y*m[i+5]+z*m[i+9]+m[i+13],
        x*m[i+2]+y*m[i+6]+z*m[i+10]+m[i+14])
    }
  }
  return new Float32Array(points)
}

const canopies={
  shrub:crownVertices('shrub',(x,y,z)=>{
    let upper
    for(let j=1;j<shrubProfile.length;j++){
      const [low,a]=shrubProfile[j-1],[high,b]=shrubProfile[j]
      if(y<low||y>high)continue
      upper=a+(b-a)*(y-low)/(high-low)
      break
    }
    assert(Math.hypot(x,z)<=upper,'shrub trim profile needs updating')
  }),
  sideShrub:crownVertices('sideShrub',(x,y,z)=>{
    assert(Math.hypot(x,z-6.49)<=6.32||Math.hypot(x,z)<=.142,'one-sided trim changed')
  }),
  'road-young':crownVertices('road-young')
}
const root={x:0,z:0,y:2,h:3,dx:-1.222,dz:-.474,rx:2.083,rz:2.417,key:3705358477,form:'shrub'}
const site={houses:[],world:{segments:()=>[]},elevation:()=>root.y}
const cases=[
  // An apartment entrance, an oblique apron and two house approaches.
  [{ax:-2.84,az:4.95,bx:.245,bz:-6.216,half:1.0455}],
  [{ax:1.168,az:2.874,bx:-3.981,bz:-1.04,half:.769}],
  [{ax:-1.179,az:-3,bx:-1.179,bz:3,half:.813},{ax:1.592,az:-3,bx:1.592,bz:3,half:1.038}],
  [{ax:1.29,az:-3,bx:1.29,bz:2,half:.71},{ax:1.29,az:2,bx:-6,bz:2,half:1.1}],
  // A heavily cut back plant and a round young tree opposite a garage.
  [{ax:1.02,az:-3,bx:1.02,bz:3,half:.721}],
  [{ax:-1.22,az:-4,bx:-1.22,bz:4,half:.912}]
]
let checked=0
for(const [index,paths] of cases.entries()){
  const stem={...root,h:index===5?4:root.h}
  const t=trimForEntries({...site,paths},stem)
  assert.equal(t.x,stem.x)
  assert.equal(t.z,stem.z)
  assert.equal(t.h,stem.h)
  const form=treeForm(t),vertices=canopies[form]
  if(index===4)assert.equal(form,'sideShrub')
  if(index===5)assert.equal(form,'road-young')
  const a=new Float32Array(12)
  treeAxes(a,0,t,form)
  assert(a.every(Number.isFinite))
  assert(a[0]*a[10]-a[8]*a[2]>0)
  for(let k=0;k<vertices.length;k+=3){
    const x=vertices[k]*a[0]+vertices[k+1]*a[4]+vertices[k+2]*a[8]
    const y=vertices[k+1]*a[5]+t.y+.055
    const z=vertices[k]*a[2]+vertices[k+1]*a[6]+vertices[k+2]*a[10]
    for(const p of paths)assert(nearSegment(x,z,p.ax,p.az,p.bx,p.bz)>p.half*p.half||
      y>=site.elevation(x,z)+.132+1.87,'leaf interfering with a driveway or path')
  }
  checked+=vertices.length/3
}
console.log(checked,'vertices checked in',cases.length,'residential entrances')

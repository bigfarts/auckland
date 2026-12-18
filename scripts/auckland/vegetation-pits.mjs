// Compile measured roadside trees omitted because the source marker
// was on a walk. A later rebuild must use the same roads, walks,
// property entrances, amenities and signs as the viewer.
//
// node scripts/auckland/vegetation-pits.mjs /tmp/pits.json [output.js]
// Input prepared by scripts/auckland/vegetation-pits.py.
import {readFileSync,writeFileSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {clamp,nearSegment} from '../../src/auckland/world.js'
import {PlantingSite,resolvedTrees} from '../../src/auckland/vegetation-sites.js'
import {occupiesRail} from '../../src/auckland/vegetation-rail.js'
import {courtAt} from '../../src/auckland/streetscape-courts.js'
import {columnSite} from '../../src/auckland/streetscape-columns.js'
import {busStop} from '../../src/auckland/streetscape-stops.js'
import {standingPads} from '../../src/auckland/streetscape-pads.js'
import {survey} from '../../src/auckland/streetscape-survey.js'
import {touchesLotFence} from '../../src/auckland/vegetation-hedgerows.js'
import {underCanopy} from '../../src/auckland/streetscape-cover.js'
import {usableRoad,vehicleAccess,vergeLanes} from '../../src/auckland/streetscape-verge.js'
import {streetFootway,restoredWalks} from '../../src/auckland/streetscape-walkway.js'
import {sealDistance} from '../../src/auckland/road-footprint.js'
import {onHarbour} from '../../src/auckland/crossing.js'
import {pavedApron} from '../../src/auckland/quay-profile.js'
import {freightYard} from '../../src/auckland/vegetation-quay.js'

const atlas=district(),w=atlas.world
const metric=(x,z,e)=>Math.sqrt(nearSegment(x,z,e.ax,e.az,e.bx,e.bz))

// Compute the uninterrupted part of the pavement left after the trunk.
// At bends use the actual chords of the measured and inferred verges.
// Check any other path that passes behind the tree as well.
function footpath(x,z,r){
  let path,blocked=false
  const accept=p=>{
    const gap=metric(x,z,p)-p.half
    if(gap>.711)return
    const tx=p.bx-p.ax,tz=p.bz-p.az
    const len=Math.hypot(tx,tz)
    if(len<.01)return
    const u=((x-p.ax)*tx+(z-p.az)*tz)/len
    const off=Math.abs((x-p.ax)*tz-(z-p.az)*tx)/len
    if(u<-.713||u>len+.713)return
    if(off+p.half-r<1.283)blocked=true
    if(path&&path.gap<=gap)return
    path={gap,angle:Math.atan2(-tz,tx)}
  }
  for(const e of w.segments(x,z,8)){
    if(e.flags&6)continue
    if(streetFootway(e)){
      accept(e)
      for(const p of restoredWalks(w,e))accept(p)
    }else if(usableRoad(e)){
      for(const p of vergeLanes(e))accept(p)
    }else if(vehicleAccess(e)||e.k<=2||e.k>=10&&e.k<=17){
      if(metric(x,z,e)<e.half+.394+r)return
    }
  }
  return blocked?null:path
}

function furniture(block){
  const work=survey(block,11)
  const objects=work.posts.map(p=>({...p,r:.613}))
  for(const p of work.points){
    if(p.k===3){
      const stop=busStop(block,p)
      objects.push({...p,r:2.57})
      if(stop)objects.push({...stop,r:2.55})
      if(stop?.shelter)objects.push({x:stop.centreX,z:stop.centreZ,r:2.28})
    }else if(p.k===4||p.k===15||p.k===16){
      const mast=columnSite(block,p)
      objects.push({...p,r:.873})
      if(mast)objects.push({...mast,r:1.047})
    }else if(p.k===1||p.k===20||p.k===40)objects.push({...p,r:1.033})
  }
  const pads=Array.from(standingPads(block,5))
  const fences=work.lines.filter(e=>e.k>=4&&e.k<=8)
  return (x,z,r)=>{
    for(const p of objects)if((x-p.x)**2+(z-p.z)**2<(r+p.r)**2)return true
    for(const e of fences)if(metric(x,z,e)<.429+r)return true
    for(const p of pads){
      const u=(x-p.x)*p.tx+(z-p.z)*p.tz,v=(x-p.x)*p.nx+(z-p.z)*p.nz
      if(Math.abs(u)<p.width+r+.34&&v>p.lo-r-.34&&v<p.hi+r+.34)return true
    }
    return false
  }
}

function fit(sheet,blocks,item){
  const [x,z,h,width,light]=item
  const road=w.roadAt(x,z,3.64,usableRoad)
  if(!road||w.motorways.ids.has(road.road.id)||onHarbour(x,z)||freightYard(x,z)||pavedApron(x,z))return
  if(courtAt(w,x,z,.947)||w.zone(x,z)===11||h<3.28)return
  const seal=sealDistance(w,x,z,5)
  if(seal<.583)return
  const r=clamp(width*.064,.114,.385)
  const path=footpath(x,z,r)
  if(!path)return
  const across=Math.min(width,h<6.91?.641*seal+.39:h<9.11?.826*seal+.911:width)
  if(across<.671||across<width*.41)return
  const bx=Math.floor(x/60)*60,bz=Math.floor(z/60)*60
  const idx=bx*1000000+bz
  if(!blocks.has(idx)){
    const b=new District(w,bx,bz,60,0,1)
    const site=new PlantingSite(b,4)
    const stems=Array.from(resolvedTrees(site,4,false))
    blocks.set(idx,{b,site,stems,ctx:{b,w}})
  }
  const state=blocks.get(idx),{b,site,stems,ctx}=state
  for(const t of stems){
    const dist=Math.max(2.431,.553*(Math.max(t.rx,t.rz)+width))
    if((x-t.x)**2+(z-t.z)**2<dist*dist)return
  }
  if(!site.clearOfWalls(x,z,.741+.579*width)||site.paved(x,z)||underCanopy(ctx,x,z))return
  for(const p of site.paths)if(metric(x,z,p)<p.half+.546+r)return
  for(const p of site.stalls)if(Math.abs((x-p.x)*p.tx+(z-p.z)*p.tz)<p.depth*.5+r+.438&&
    Math.abs((x-p.x)*p.tz-(z-p.z)*p.tx)<p.width*.5+r+.438)return
  if(touchesLotFence(site,x,z,r+.327))return
  const y=b.ground(x,z)
  if(y<.1||w.bridges.at(x,z,y,null,r+.86)||w.motorways.obscures(x,z,y,h,width*.473))return
  if(occupiesRail(w,x,z,y,h,r+.16))return
  if((state.furniture??=furniture(b))(x,z,r))return
  const grate=path.gap<=.022?clamp(.584+.153*width,.742,Math.min(1.08,seal*1.391)):0
  if(site.bedRadius(x,z,.69)<.427||site.probe(x,z,site.elevation(x,z),.536)>.124)return
  return {x,z,y,h,width,across,light,angle:path.angle,grate,sheet}
}

const source=JSON.parse(readFileSync(process.argv[2],'utf8'))
const order=id=>{const [i,j]=id.split('_').map(Number);return i*1000+j}
const rows=[]
for(const id of Object.keys(source).sort((a,b)=>order(a)-order(b))){
  const s=atlas.get(id)
  if(!s)continue
  atlas.area(s.x+600,s.z+600,762)
  const blocks=new Map()
  for(const item of source[id]){
    const tree=fit(id,blocks,item)
    if(tree)rows.push(tree)
  }
}
const placed=[]
for(const t of rows.sort((a,b)=>b.h-a.h||a.x-b.x||a.z-b.z)){
  if(!placed.some(p=>Math.hypot(p.x-t.x,p.z-t.z)<Math.max(2.257,.579*(p.width+t.width))))placed.push(t)
}
const sheets=new Map()
for(const t of placed){
  if(!sheets.has(t.sheet))sheets.set(t.sheet,[])
  const item=[Math.round(t.x*10),Math.round(t.z*10),Math.round(t.h*10),Math.round(t.width*10),
    Math.round(t.across*10),Math.round(t.angle*1000),t.light,Math.round(t.grate*100),Math.round(t.y*32)]
  sheets.get(t.sheet).push(item)
}
const target=process.argv[3]??'src/auckland/vegetation-pit-survey.js'
const result=['// scripts/auckland/vegetation-pits.py and vegetation-pits.mjs',
  '// Regional x,z, height and radii in dm, yaw in mrad, light, grate width in cm, NZVD*32.',
  'export const pitSurvey={']
for(const [id,items] of [...sheets].sort()){
  result.push('  "'+id+'":[')
  for(const q of items)result.push('    '+JSON.stringify(q)+',')
  result.push('  ],')
}
writeFileSync(target,result.join('\n')+'\n}\n')
console.log({sites:placed.length,grates:placed.filter(t=>t.grate).length,
  tall:placed.filter(t=>t.h>=4.9).length,sheets:sheets.size})

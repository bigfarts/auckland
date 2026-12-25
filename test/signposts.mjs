// node test/signposts.mjs             Representative corners and roads
// node test/signposts.mjs --controls      All surveyed Stop and Give Way cells
// node test/signposts.mjs --all --diag    Every AT survey sheet and seam
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {nearSegment} from '../src/auckland/world.js'
import {columnSite} from '../src/auckland/streetscape-columns.js'
import {signalColumns} from '../src/auckland/traffic-lights.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {vergeLanes,usableRoad,vehicleAccess} from '../src/auckland/streetscape-access.js'
import {survey,junctions,controlAt} from '../src/auckland/streetscape-survey.js'
import {panel,signposts} from '../src/auckland/streetscape-signs.js'
import {groundStep,meshVertex,retainedHeight} from '../src/auckland/streetscape-height.js'
import {apronVertex} from '../src/auckland/quay-profile.js'

const full=process.argv.includes('--all'),diag=process.argv.includes('--diag')
const controls=!full&&process.argv.includes('--controls')
const {world,area,get,keys,sheet}=district()
const problems={},examples={},seen=new Map(),solved=new Set()
const stats={rows:0,cells:0,sites:0,controls:0,matched:0,setbacks:0,aligned:0,names:0,stacks:0,onSignals:0,islands:0,delineators:0,pairedSpeeds:0}
const d2=(p,q)=>(p.x-q.x)**2+(p.z-q.z)**2
function issue(kind,p,other){
  problems[kind]=(problems[kind]||0)+1
  const text=q=>[q.x.toFixed(2),q.z.toFixed(2),...q.faces.map(f=>f.msg||f.type)].join(' ')
  const log=examples[kind]??=[]
  if(log.length<(diag?22:3))log.push(text(p)+(other?' vs '+text(other):''))
}

// Verify real backing geometry against label coordinates in every quadrant
// with unequal chunk offsets. Rotating a glyph about the origin rather than
// its own board made it appear detached at certain viewing angles.
for(let i=-12;i<=12;i++){
  const b=new District(world,720,-1860,60,0,1),a=i*Math.PI/12
  b.at(741,42,-1822,a,()=>panel(b,{type:'blade',msg:'Dominion Rd'},.6,.1,0,1,.25,true))
  const [front,back]=b.labels
  assert(Math.cos(front[4]-a)>.99999&&Math.cos(back[4]-a)<-.99999)
  for(const [,x,y,z,angle] of b.labels){
    const {p}=b.batches.get('metal')
    let distance=Infinity
    for(let i=0;i<p.length;i+=3){
      const u=x-p[i],v=z-p[i+2]
      if(Math.abs(y-p[i+1])>.124)continue
      const across=u*Math.cos(angle)-v*Math.sin(angle)
      if(Math.abs(Math.abs(across)-.495)>.0001)continue
      distance=Math.min(distance,u*Math.sin(angle)+v*Math.cos(angle))
    }
    assert(Math.abs(distance-.004)<.0001)
  }
}

// Run the production sign builder. Capture posts and the actual transformed
// artwork, including double-sided faces, without retaining full meshes.
class Audit extends District{
  groups=[]
  at(x,y,z,a,fn,rx,rz){
    if(this.current)return super.at(x,y,z,a,fn,rx,rz)
    this.current={x,y,z,faces:[],hits:0,feet:[]}
    super.at(x,y,z,a,fn,rx,rz)
    if(this.current.hits||this.current.faces.length)this.groups.push(this.current)
    this.current=null
  }
  label(q,x,y,z,w,h){
    const p=this.current,t=this.worldPoint(x,y,z),e=this.m.elements
    const row={...q,x:t.x,y:t.y,z:t.z,w,h,tx:e[0],tz:e[2],nx:e[8],nz:e[10]}
    if(!p.faces.some(a=>d2(row,a)<.01&&Math.abs(row.y-a.y)<.01&&a.type===q.type&&a.msg===q.msg))
      p.faces.push(row)
  }
  hit(){this.current.hits++}
  pipe(a,c){
    const base=this.worldPoint(...a)
    if(this.current&&base.y<this.current.y+.21&&c[1]-a[1]>.212)this.current.feet.push(base)
  }
  box(x,y,z,w,h){
    if(!this.current||h<.48)return
    const foot=this.worldPoint(x,y-h*.5,z)
    if(foot.y<this.current.y-.087)this.current.feet.push(foot)
  }
  face(){} beam(){} line(){}
}
function triangulated(b,x,z){
  // The native camera mesh uses the one-metre grid where available.
  // Evaluate each actual foot, including paired poles and split edges.
  const step=groundStep(b),split=retainedHeight(b,x,z,step)
  if(split!==undefined)return split
  const a=step*Math.floor(x/step),c=step*Math.floor(z/step),u=(x-a)/step,v=(z-c)/step
  const vertex=(i,j)=>apronVertex(i,j,meshVertex(b,i,j,step),step)
  const h=vertex(a+step,c)*u+vertex(a,c+step)*v
  return u+v<=1?h+vertex(a,c)*(1-u-v):
    vertex(a+step,c)*(1-v)+vertex(a,c+step)*(1-u)+vertex(a+step,c+step)*(u+v-1)
}
function intersects(a,b){
  if(Math.abs(a.y-b.y)>(a.h+b.h)*.5)return false
  function beyond(a,b){
    const plane=Math.abs((a.x-b.x)*a.nx+(a.z-b.z)*a.nz)
    const extent=Math.abs(b.tx*a.nx+b.tz*a.nz)*b.w*.5
    if(plane>extent+.068)return true
    const along=Math.abs((a.x-b.x)*a.tx+(a.z-b.z)*a.tz)
    return along>(a.w+b.w*Math.abs(b.tx*a.tx+b.tz*a.tz))*.5+.036
  }
  return !beyond(a,b)&&!beyond(b,a)
}
function checkNeighbours(p){
  const key=Math.floor(p.x/7)*65536+Math.floor(p.z/7)
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const q of seen.get(key+i*65536+j)||[]){
    const d=d2(p,q)
    if(d<.69**2)issue('crowded',p,q)
    if(d>=6.55**2)continue
    for(const a of p.faces)for(const b of q.faces){
      if(a.type===b.type&&a.msg===b.msg){
        if(a.type==='blade'&&a.msg!=='No Exit')issue('repeatedName',p,q)
        else if(d<2.89**2&&a.nx*b.nx+a.nz*b.nz>.82)issue('duplicate',p,q)
      }
      if(d<3.43**2&&intersects(a,b))issue('overlap',p,q)
    }
  }
  if(!seen.has(key))seen.set(key,[])
  seen.get(key).push(p)
}
const cycle=r=>r.k===11&&!(r.flags&6)
const foot=r=>!(r.flags&6)&&(r.k>=12&&r.k<=14||r.k===17)
function check(b,p,all){
  const {x,z,faces}=p
  const median=faces.some(a=>a.type==='left'||a.type==='right'||a.type==='warn'&&a.msg==='5')
  let base=triangulated(b,x,z)
  if(median){
    const road=world.roadAt(x,z,.01,usableRoad,true)?.road
    const deck=road&&world.bridges.at(x,z,base,null,.08,road)
    if(deck?.route?.ramp&&deck.route.id===road.id&&Math.abs(deck.off)<.37)base=Math.max(base,deck.height+.052)
  }
  const island=median&&Math.abs(p.y-base)<.036
  const limits=faces.filter(a=>a.type==='speed')
  if(limits.length>1){
    stats.pairedSpeeds++
    const [a,c]=limits
    if(limits.length>2||Math.abs(a.y-c.y)>.01||a.nx*c.nx+a.nz*c.nz>-.998)issue('contradictorySpeed',p)
  }
  if(faces.some(a=>a.type==='advice'&&/^\d+$/.test(a.msg))&&!faces.some(a=>a.type==='warn'))issue('orphanAdvisory',p)
  const names=faces.filter(a=>a.type==='blade'&&a.msg!=='No Exit')
  const control=faces.find(a=>['stop','give','rotary'].includes(a.type))
  const signal=!p.hits&&names.length&&[...signalColumns(b,3)].find(s=>d2(p,s)<.008**2)
  if(faces.some(a=>['edge','bridge','hazard'].includes(a.type)))stats.delineators++
  stats.sites++
  if(island)stats.islands++
  if(names.length)stats.names++
  if(names.length>1)stats.stacks++
  let lightStandard
  if(signal){
    stats.onSignals++
    if(faces.some(q=>q.y-q.h*.5-p.y<4.106||signal.arm&&q.y+q.h*.5-p.y>4.765))issue('signalOverlap',p)
  }else if(!p.hits&&faces.length===1&&faces[0].type==='warn'){
    lightStandard=all.points.find(q=>{
      if(q.k!==4||!q.fixture?.panel)return false
      const site=columnSite(b,q)
      return site&&d2(p,site)<.008**2&&Math.abs(faces[0].y-p.y-q.fixture.panel[3])<.008
    })
    if(!lightStandard)issue('unsupported',p)
  }else if(!p.hits||!p.feet.length)issue('unsupported',p)
  if(!signal&&p.feet.some(q=>q.y>(island?base:triangulated(b,q.x,q.z)+.132)+.014))issue('floating',p)
  const site=all.signs?.find(a=>d2(a,p)<.0001)
  if(control){
    stats.controls++
    const a=site
    const c=a?.origin?.sources.length&&controlAt(a.origin,all.nodes)
    if(c){
      stats.matched++
      const {tx,tz}=c.e,dx=x-c.j.x,dz=z-c.j.z
      if(tx*control.nx+tz*control.nz>-.885)issue('direction',p)
      if(dx*tz-dz*tx<0&&!(c.e.flags&1))issue('wrongSide',p)
      const back=-dx*tx-dz*tz-c.distance
      // A real upstream post gets its own tight bound to its AT
      // position. Continue to reject inferred posts far from the line.
      const src=a.origin,side=c.side-c.e.width*.5
      const upstream=src.sources.length===1&&control.type==='give'&&
        c.e.k>=5&&c.e.k<=7&&c.e.flags&128&&!(c.e.flags&1)&&!c.e.circle&&
        side>=.2&&side<=3.55&&c.back-c.distance>=1.25&&c.back-c.distance<=8.25&&
        d2(p,src)<=1.081**2&&back>=1&&back<=8.251
      if(Math.abs(back)>4.11){
        const r=world.roadAt(src.x,src.z,13,usableRoad)?.road
        if(!upstream||r?.id!==c.e.id||Math.abs(r.tx*tx+r.tz*tz)<=.96)issue('pastLine',p)
        else stats.setbacks++
      }
    }else if(a?.arm){
      const e=all.nodes.flatMap(j=>j.in).find(e=>e.key===a.arm)
      if(!e||e.tx*control.nx+e.tz*control.nz>-.885)issue('missingApproach',p)
    }else{
      const src=a?.origin,near=src&&world.roadAt(src.x,src.z,13,usableRoad)
      const r=near?.road
      if(!r)issue('orphaned',p)
      else{
        const s=r.flags&1?(r.flags&8192?-1:1):Math.sign(near.side)||1
        if((r.tx*control.nx+r.tz*control.nz)*s>-.885)issue('midblockHeading',p)
      }
    }
  }
  for(const name of names){
    const blade=site?.blades.find(a=>name.msg===a.msg)
    if(!blade||Math.abs(blade.r.tx*name.tx+blade.r.tz*name.tz)<.998)issue('misalignedBlade',p)
    if(blade?.match)stats.aligned++
  }
  for(const a of faces){
    if(![a.x,a.y,a.z,a.w,a.h,a.tx,a.tz].every(Number.isFinite))issue('invalid',p)
    if(a.type==='blade'){
      if(!a.msg||/unknown|supp|symbol|street name|^[^\p{L}]|private road|\?|^pl name|\bsign\b/iu.test(a.msg))issue('name',p)
      if(world.blocked(a.x,a.z,.098))issue('bladeThroughWall',p)
    }
    if(island)continue
    for(const s of [-1,1])if(sealDistance(world,a.x+s*.5*a.w*a.tx,a.z+s*.5*a.w*a.tz,.83)<.253)
      issue('boardRoad',p)
  }
  const seal=sealDistance(world,x,z,2)
  if(island&&seal>-.4)issue('refuge',p)
  if(!island&&seal<.29)issue('kerb',p)
  if(!island&&world.blocked(x,z,.185))issue('wall',p)
  if(!island&&world.roadAt(x,z,0,vehicleAccess))issue('driveway',p)
  if(!island&&world.roadAt(x,z,0,cycle))issue('cycleway',p)
  const path=world.roadAt(x,z,.45,foot,true)
  if(!island&&path&&path.d<Math.min(.448,path.road.half*.621))issue('footway',p)
  if(!island&&!signal){
    // The 492 mm projection plus head flashing of a residential bay
    // can sit between a valid inventory point and the adjacent path.
    if(world.blocked(x,z,.713,m=>m.r[6]===1||m.r[6]===2))issue('bayWindow',p)
    const near=world.roadAt(x,z,12,usableRoad)
    if(near){
      // Curved, surveyed and joined sidewalks may have a different
      // centreline along each part of the signed street.
      if(vergeLanes(near.road).some(a=>nearSegment(x,z,a.ax,a.az,a.bx,a.bz)<.449**2))issue('vergePath',p)
    }
    if(all.lines.some(r=>r.k>=4&&r.k<=8&&nearSegment(x,z,r.ax,r.az,r.bx,r.bz)<(r.k===7?.5:.193)**2))issue('fence',p)
    if(all.points.some(q=>q!==lightStandard&&[3,4,15,16,21,22,23].includes(q.k)&&d2(q,p)<.57**2))issue('fixture',p)
  }
  checkNeighbours(p)
}
function enqueue(todo,x,z){
  const ox=Math.floor(x/60)*60,oz=Math.floor(z/60)*60,key=ox*65536+oz
  if(solved.has(key))return
  solved.add(key)
  todo.push([ox,oz])
}
function scan(todo){
  for(const [x,z] of todo){
    const b=new Audit(world,x,z,60,0,1),all=survey(b,31)
    all.nodes=junctions(b)
    if(!full&&!controls)for(const p of all.posts)if(b.covers(p.x,p.z))stats.rows+=p.boards.length
    signposts(b,all)
    for(const p of b.groups)check(b,p,all)
    for(const s of all.signs||[])if(s.origin&&b.covers(s.origin.x,s.origin.z)&&!b.covers(s.x,s.z))
      enqueue(todo,s.x,s.z)
    stats.cells++
  }
}
if(full||controls){
  let n=0
  for(const key of keys){
    const s=get(key),todo=[]
    for(const [u,v,code] of s.s){
      if(controls&&code!=='RG 5'&&code!=='RG 6')continue
      enqueue(todo,s.x+u/10,s.z+v/10)
      stats.rows++
    }
    if(!controls)for(const [k,u,v,h,tag] of s.p)if(k===5||k===6||k===2&&tag==='zebra')enqueue(todo,s.x+u/10,s.z+v/10)
    if(!todo.length)continue
    sheet(key)
    scan(todo)
    if(diag&&++n%250===0)console.log(n,stats.cells,stats.sites,problems)
  }
}else{
  for(const [x,z] of [[-186,2992],[1182,1196],[-1696,2859],[465,2020],[-2052,1367],[775,752],
    [-4417,4832],[-3956,-5017],[282,-920],[-516,1391],[12148,17844],[-309,-4244],[1475,-689],
    [-27252,-4383],[14976,41485],[-8270,-27312],[-4942,6080],[12904,38852],[3316,11819],[1073,9453],
    [-11613,-12705],[-10824,-17149],[-11912,6092],[-11687,-1430],[-11860,-8154],[-12359,-16228],[-11983,-49466],
    [-13907,-917],[-1041,6011],[-4241,-28511],[-9373,-22881],[1155,-249],[12524,18644],
    [16103,25612],[17771,26573],[19675,32383],[1291,795],[4095,3673],[5511,5778],
    [-273,-41],[-228,-157],[-181,-81],[-76,-115],[39,-161],[15895,4261],[16907,4419],[-706,467]]){
    const todo=[]
    area(x,z)
    for(const i of [-60,0,60])for(const j of [-60,0,60])enqueue(todo,x+i,z+j)
    scan(todo)
  }
}
console.log(stats,problems,examples)
assert.deepEqual(problems,{})
assert(stats.sites>100&&stats.names>18&&stats.stacks>0&&stats.matched>9&&stats.onSignals>0&&stats.delineators>4&&stats.pairedSpeeds>1)
if(full)assert(stats.sites>90000&&stats.matched>10000&&stats.names>20000)
if(controls)assert(stats.controls>10000&&stats.matched>8000&&stats.setbacks>500)

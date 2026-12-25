// Offline check of painted approaches and paired dropped kerbs.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {districtHeights} from './district-heights.mjs'
import {walking} from '../scripts/auckland/inner-step-walk.mjs'
import {District} from '../src/auckland/batch.js'
import {roadLayers} from '../src/auckland/paving.js'
import {survey,junctions} from '../src/auckland/streetscape-survey.js'
import {markings,crossingCuts,approaches} from '../src/auckland/streetscape-markings.js'
import {createKerbs} from '../src/auckland/streetscape-curbs.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {rampTiles} from '../src/auckland/streetscape-stair-index.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {pathSurveys} from '../src/auckland/streetscape-measured-paths.js'
import {fitSurveyRuns,variableSeal} from '../src/auckland/streetscape-path-fit.js'
import {observedYield,turnPaint} from '../src/auckland/streetscape-turn-paint.js'
import {Stream} from '../src/auckland/stream.js'
import {home,toVilla} from '../src/auckland/archive.js'

const {get,area,world}=district()
area(19192,22014,552)
const walk=walking(world)
function check(key,expectedBars,expectedOverrides,lanes){
  const plan=pathSurveys[key],s=get(key)
  let raw
  delete pathSurveys[key]
  try{raw=district().get(key)}finally{pathSurveys[key]=plan}
  // A subsequent crossing survey takes precedence. Stale seals cannot
  // leave a detached paint or ramp registration on the earlier geometry.
  const [cx,cz]=plan.ramps[0],prior=[2,cx-1,cz,0,'zebra']
  const copy=()=>structuredClone({r:raw.r,c:raw.c,p:[prior]})
  const [a,b]=plan.rings.at(-1),stale=copy()
  stale.c[a][b][2]++
  assert(!fitSurveyRuns(stale,plan))
  assert(!stale.pairedRamps&&!stale.cornerBars&&!stale.throughWalks)
  assert.deepEqual(stale.p,[prior])
  const newer=copy()
  assert(fitSurveyRuns(newer,plan))
  assert.deepEqual(newer.pairedRamps,plan.ramps.slice(1).map(r=>r[2]))
  assert.equal(newer.p.length,expectedBars)
  assert.deepEqual(newer.throughWalks,plan.throughWalks)
  assert.deepEqual(newer.p[0],prior)

  if(key==='15_18'){
    // The same ID continues onto the next sheet with separate signed limits.
    // Restrict seal-based walking to the corrected clip and segment range.
    const west=world.roadAt(18926.9,22050.9,8,a=>a.id===460139116).road
    assert(variableSeal(west))
    assert.equal(west.half,854*.005)
    assert(!variableSeal({...west,vertex:56}))
    assert(!variableSeal({...west,r:stale.r.find(r=>r[0]===west.id)}))
    const east=get('16_18').r.find(r=>r[0]===west.id)
    assert(!variableSeal({r:east,vertex:2}))
  }
  let bars=0,overrides=0,paths=0
  for(const {centre:[x,z],arms,reach,bars:holds,white,triangles,amber} of s.cornerBars){
    const block=new District(world,x-30,z-30,60,0,1)
    for(const {e,kind} of approaches(survey(block,66).posts,junctions(block,47))){
      if(Math.hypot(e.b.x-x,e.b.z-z)>.001||!arms.includes(e.id))continue
      assert.equal(kind,'yield')
      assert(observedYield(world,e))
      assert(!observedYield(world,{...e,b:{x:x+1,z}}))
      overrides++
    }
    assert.equal(holds.length,triangles.length)
    assert.equal(amber.length,0)
    for(const [,,u,v] of holds)assert(white.some(p=>p[0]===u&&p[1]===v))
    for(const [u,v,c,d] of triangles){
      assert(Math.hypot(c-u,d-v)>3.6)
      assert(sealDistance(world,u,v)<-1&&sealDistance(world,c,d)<-1)
    }
    for(const p of [...holds,...white]){
      const half=holds.includes(p)?.147:.075
      for(let k=2;k<p.length;k+=2){
        const u=p[k-2],v=p[k-1],dx=p[k]-u,dz=p[k+1]-v,len=Math.hypot(dx,dz)
        assert(len>0&&Math.hypot(p[k]-x,p[k+1]-z)<reach)
        const n=Math.ceil(len/.1)
        for(let i=0;i<=n;i++)for(const w of [-half,half]){
          const px=u+dx*i/n-dz*w/len,pz=v+dz*i/n+dx*w/len
          assert(sealDistance(world,px,pz)<-.08,'paint beyond seal at '+[px,pz])
        }
      }
    }
    bars+=holds.length
    paths+=holds.length+white.length+triangles.length*2
  }
  assert.equal(bars,expectedBars)
  assert.equal(overrides,expectedOverrides)
  function strokes(near){
    const paths=[]
    let ox=near?0:s.x,oz=near?0:s.z
    const g={
      save(){},restore(){},beginPath(){},closePath(){},stroke(){},fill(){},setLineDash(){},
      translate(x,z){assert.deepEqual([x,z],[-s.x,-s.z]);ox=oz=0},
      moveTo(x,z){paths.push([x+ox,z+oz])},lineTo(x,z){paths.at(-1).push(x+ox,z+oz)}
    }
    turnPaint(g,s,near?new District(world,s.x,s.z,1200,0,1):null)
    return paths
  }
  const ink=strokes(true)
  assert.equal(ink.length,paths+lanes)
  assert.deepEqual(ink,strokes(false))

  const groups=new Map(),stream=Object.assign(Object.create(Stream.prototype),{
    world,groups,traffic:{used:false},trains:{},marina:{},mat:{},
    gardenSteps:{at:()=>-Infinity},obstacles:new Map()
  })
  function rampsAt(x,z){
    const i=Math.floor(x/120),j=Math.floor(z/120),key='ground'+i+'_'+j
    if(!groups.has(key)){
      const b=new District(world,i*120,j*120,120,0,1)
      const {items,kerbs}=roadLayers(b,2),cuts=markings(b).cuts
      createKerbs(b,kerbs,new Uint8Array(768*768*4),768,items,accessPaths(b,3.76),cuts,(a,c)=>groundAt(b,a,c),[])
      const heights=districtHeights([b])
      groups.set(key,{ramps:rampTiles(b.finish()),heights,cuts,fast:crossingCuts(b)})
    }
    return groups.get(key)
  }

  assert.equal(s.pairedRamps.length,expectedBars)
  assert.equal(s.throughWalks?.length??0,lanes)
  let worst=0,probes=0,tiles=0
  for(const [x,z,u,v,width] of s.pairedRamps.concat(s.throughWalks??[])){
    const len=Math.hypot(u-x,v-z),extra=width?.75:key==='15_18'?2.25:1.80
    const route=d=>[x+d*(u-x)/len,z+d*(v-z)/len]
    // Include both footpaths, sign posts, trees, parking and buildings.
    const clear=walk((_,d)=>route(d-.39-extra),.39+len+2*extra)
    assert(!clear.blocked)
    probes+=clear.probes
    for(const [a,c] of [[x,z],[u,v]]){
      const {heights,cuts,fast}=rampsAt(a,c)
      const hit=p=>Math.hypot(p.x-a,p.z-c)<.015&&p.kind==='plain'
      if(width){
        assert(!cuts.some(hit))
        continue
      }
      assert(Math.abs(sealDistance(world,a,c,1))<.01)
      assert.equal(cuts.filter(hit).length,1)
      assert.deepEqual(cuts.filter(hit),fast.filter(hit))
      const {nx,nz}=cuts.find(hit)
      let pads=0
      for(let d=.05;d<1.06;d+=.04){
        const px=a+nx*d,pz=c+nz*d
        let top=-Infinity
        heights(px,pz,(m,y)=>{
          if(m==='kerb'||m==='tactile')top=Math.max(top,y)
          if(m==='tactile')pads++
        })
        assert(Math.abs(top-stream.floor(...toVilla(px,pz))-home.alt)<.0001)
        tiles++
      }
      assert(pads>=12)
    }
    if(width){
      // An unmarked private access gets a kerb drop without tactile paving.
      let faces=0
      for(let d=0;d<len;d+=.04){
        const [a,c]=route(d),dist=sealDistance(world,a,c,1.2)
        if(dist<.05||dist>.98)continue
        const {heights}=rampsAt(a,c)
        heights(a,c,(m,y)=>{
          assert.notEqual(m,'tactile')
          if(m!=='kerb')return
          assert(Math.abs(y-stream.floor(...toVilla(a,c))-home.alt)<.001)
          faces++
        })
      }
      assert(faces>26)
    }
    for(const reverse of [false,true]){
      let prior
      for(let d=-extra;d<=len+extra;d+=.04){
        const height=stream.floor(...toVilla(...route(reverse?len-d:d)),prior)
        if(prior!=null)worst=Math.max(worst,Math.abs(height-prior))
        prior=height
      }
    }
  }
  console.log('Street priority markings and dropped kerbs',{key,bars,paths,probes,tiles,worst})
  assert(worst<.055)
}

// Only the matched arms suppress synthetic bars. On the eastern sheet
// an AT post beside a private entrance would mark the through road.
check('15_18',5,4,0)
check('16_18',2,1,3)

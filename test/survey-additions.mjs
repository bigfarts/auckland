// node test/survey-additions.mjs [all-held-out-cells.json] [survey-support.json]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {districtHeights} from './district-heights.mjs'
import {raw} from './terrace-rays.mjs'
import {District} from '../src/auckland/batch.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {homes} from '../src/auckland/homes.js'
import {frontage,dwelling,housePeriod} from '../src/auckland/architecture-front.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {storeySurvey} from '../src/auckland/architecture-stepped-plan.js'
import {corners,edges,openingHeight} from '../src/auckland/roofs.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {installAdditions,newDevelopment} from '../src/auckland/architecture-renewed.js'
import {surveyAdditions} from '../src/auckland/architecture-survey-additions.js'
import {pathBounds,within,nearSegment} from '../src/auckland/world.js'
import {walking} from '../scripts/auckland/inner-step-walk.mjs'
import controls from '../scripts/auckland/survey-additions.json' with {type:'json'}

const {get,area,world}=district()
const full=process.argv[2]?JSON.parse(readFileSync(process.argv[2])):null
const clouds=process.argv[3]?JSON.parse(readFileSync(process.argv[3])):null
const laser={count:0,points:0,error:0}
const stats={homes:0,checks:0,error:0,rays:0,max:0,labels:0,paths:0,steps:0}
const checked=new Set(),addresses=new Set()

function edgeDistance(p,u,v){
  if(within(p,u,v,.1))return 0
  let value=Infinity
  for(let k=0,t=p.length-2;k<p.length;t=k,k+=2){
    value=Math.min(value,nearSegment(u,v,p[t]*.1,p[t+1]*.1,p[k]*.1,p[k+1]*.1))
  }
  return Math.sqrt(value)
}

// Project the roof separately from the occupied plan. An extended
// eave must show up in the far mesh without becoming a wall at grade.
function coverProbes(m,source){
  const {base:[ox,oz,c,s],roofs}=storeySurvey(m.r).sections
  const boxes=source.drips
  const outline=source.outline??boxes.flat()
  let hits=0,union=0
  const probes=[]
  const us=outline.filter((_,i)=>!(i%2)),vs=outline.filter((_,i)=>i%2)
  for(let u=Math.min(...us)-1;u<Math.max(...us)+1;u+=.16){
    for(let v=Math.min(...vs)-1;v<Math.max(...vs)+1;v+=.16){
      let h=-Infinity
      for(const [[l,r,a,b],planes] of roofs){
        if(u>=l&&u<=r&&-v>=a&&-v<=b)
          h=Math.max(h,Math.min(...planes.map(([x,y,z])=>x+y*u-z*v)))
      }
      const image=source.outline?within(outline,u,v,1):
        boxes.some(([l,t,r,b])=>l<=u&&u<=r&&t<=v&&v<=b)
      if(image||isFinite(h))union++
      if(!image||!isFinite(h))continue
      hits++
      // The packed mesh rounds each horizontal coordinate to 1/32 m.
      // Keep the ray off open edges and off the two stepped junctions.
      if(!source.outline&&!boxes.some(([l,t,r,b])=>Math.min(u-l,v-t,r-u,b-v)>.04))continue
      const x=ox+c*u-s*v,z=oz+s*u+c*v
      if(edgeDistance(m.r[1],x-m.s.x,z-m.s.z)<.37)continue
      if(probes.some(([a,b])=>Math.hypot(a-x,b-z)<2.4))continue
      assert(!world.blocked(x,z,.18,q=>q.id===m.id))
      probes.push([x,z,m.r[2]*.1+h])
    }
  }
  assert(hits/union>.89&&probes.length>=8)
  return probes
}

// Follow the two exposed sides of the lower rake below a higher
// overhang. Its trim must close at the wall, never through the joint.
function checkLip(b,survey){
  const {roofs,joints,base:[ox,oz,c,s]}=survey.sections
  const [upper,lower,,,stop,v]=joints[0]
  const left=roofs[lower][0][0],drip=roofs[upper][0][3]
  assert(drip>v+.45&&stop>left+1)
  const station=(x,z)=>[c*(x-ox)+s*(z-oz),s*(x-ox)-c*(z-oz)]
  const run=[],line=b.line.bind(b)
  b.line=(x,y,z,u,h,w,t,d,...rest)=>{
    if(t===.045&&d===.029&&Math.max(y,h)<survey.r[2]*.1+4.3)
      run.push([...station(x,z),...station(u,w)])
    line(x,y,z,u,h,w,t,d,...rest)
  }
  return ()=>{
    const count=(x,z)=>run.filter(q=>nearSegment(x,z,...q)<1e-6).length
    for(let t=.05;t<1;t+=.1){
      assert.equal(count(left,v+t*(drip-v)),1,'lower rake')
      assert.equal(count(left+t*(stop-left),v),1,'open turn')
    }
    assert.equal(count(stop+.30,v),0,'wall intersection')
  }
}


function checkProfile(b,survey,{bands,sharedSlope}){
  const {base:[ox,oz,c,d],joints,roofs}=survey.sections
  const high=bands[0].walls,low=bands.slice(1).flatMap(q=>q.walls)
  const inside=(rows,x,v)=>rows.some(([l,t,r,z])=>l<=x&&x<=r&&t<=v&&v<=z)
  // Cast horizontal rays into the built geometry in each local
  // direction. Vertical probes alone miss a reflected step wall.
  const probes=new Map()
  function projection(side){
    if(probes.has(side))return probes.get(side)
    const batches=new Map()
    for(const [key,g] of b.batches){
      const p=Array(g.p.length)
      for(let i=0;i<p.length;i+=3){
        const a=b.ox+g.p[i]-ox,h=b.oz+g.p[i+2]-oz
        const x=c*a+d*h,z=d*a-c*h
        p[i]=side?x:z
        p[i+1]=side?z:x
        p[i+2]=g.p[i+1]-survey.r[2]*.1
      }
      batches.set(key,{...g,p})
    }
    const sample=districtHeights([{batches,ox:0,oz:0}])
    probes.set(side,sample)
    return sample
  }
  for(const [upper,lower,x,z,u,w] of joints){
    const length=Math.hypot(u-x,w-z)
    assert(length>0&&(u===x||w===z))
    const dx=(w-z)/length*.012,dz=(x-u)/length*.012
    for(const t of [.13,.53,.91]){
      const a=x+(u-x)*t,h=z+(w-z)*t
      assert(inside(high,a-dx,-h+dz)&&inside(low,a+dx,-h-dz),'Unsupported joint '+survey.id)
      const height=k=>Math.min(...roofs[k][1].map(([y,p,q])=>y+p*a+q*h))
      const top=height(upper),foot=height(lower)
      // A lower hip can share one complete slope with the gable.
      // Its closing wall grows from a point at the common ridge.
      if(sharedSlope){
        const at=k=>Math.min(...roofs[k][1].map(([y,p,q])=>y+p*x+q*z))
        assert(Math.abs(at(upper)-at(lower))<.001)
        assert(top-foot>(t<.5?.2:1))
      }else assert(top>foot+.60)
      const side=z===w,probe=projection(side)
      const margin=sharedSlope?Math.min(.18,(top-foot)*.32):.18
      for(const y of [foot+margin,top-margin]){
        let delta=Infinity
        probe(side?a:h,y,(_,depth)=>delta=Math.min(delta,Math.abs(depth-(side?h:a))))
        assert(delta<.16,'Open step '+[survey.id,b.level,a,h,y,delta])
      }
    }
  }
}

// The light inner sheet is independent of the main roof height field.
// It should appear above open ground at every level, with posts only
// beside the measured outer edge. Keep the passage between them clear.
function screenProbes(m,screen){
  const {base:[ox,oz,c,d],lightRoof:q}=storeySurvey(m.r).sections
  const [back,to,l,r]=screen.edge
  const sign=Math.sign(to-back),[a,s,t]=q.plane
  const point=(u,v)=>[ox+c*u-d*v,oz+d*u+c*v]
  assert.equal(q.turn,sign)
  assert.deepEqual(q.ends,sign>0?[l,r]:[-r,-l])
  assert.deepEqual(q.bars,screen.bars)
  assert(q.plane.every(Number.isFinite)&&t<0)
  const probes=[]
  for(let i=1;i<=7;i++){
    const v=l+(r-l)*(i-.5)/7
    for(const part of [.26,.51,.84]){
      const u=back+(to-back)*part
      const [x,z]=point(u,v)
      const h=m.r[2]*.1+a+sign*(v*s+u*t)
      assert(!world.blocked(x,z,.18)&&h>world.terrain(x,z)+1.92)
      probes.push([x,z,h])
    }
  }
  const walk=walking(world)
  for(const offset of [-.31,.31]){
    const u=(back+to)*.5+offset
    const q=walk((_,v)=>point(u,l+.48+v),r-l-.96)
    assert(!q.blocked&&q.worst<.205,'Screen obstruction '+[m.id,q.blocked,q.worst])
  }
  const posts=screen.seats.map(v=>point(to-sign*.077,v))
  return (probe,tier,b)=>{
    for(const [x,z,h] of probes){
      let delta=Infinity
      probe(x,z,(name,y)=>{
        if(tier>=2||name==='winterGlass')delta=Math.min(delta,Math.abs(h-y))
      })
      assert(delta<.03,'Missing patio '+[m.id,tier,x,z,delta])
      stats.rays++
    }
    if(tier<2)for(const [x,z] of posts){
      assert(b.obstacles.some(([u,v,w,d])=>Math.hypot(x-u,z-v)<.002&&w<.06&&d<.06))
    }
  }
}

for(const [key,page] of Object.entries(surveyAdditions)){
  const [i,j]=key.split('_').map(Number)
  const sheet=raw('sheets',key),roof=raw('roofs',key)
  delete surveyAdditions[key]
  const old=unpackSheet(sheet,false,roof)
  surveyAdditions[key]=page
  const s=get(key),bare=unpackSheet(sheet,false)
  const plans=page.slice(2).map(([,rows])=>rows[0])
  const added=q=>plans.some(r=>r[0]===q[0])
  assert.deepEqual(s.b.filter(q=>!added(q)).map(r=>r[0]),old.b.map(r=>r[0]))
  assert.equal(s.b.length,old.b.length+plans.length)
  const source=raw('outlook',key),at=16+14*source.readUInt32LE(8)
  const n=source.readUInt32LE(at),size=source.readUInt32LE(at+4),p=source.subarray(at+8)
  const appends=(len=size)=>registeredBuildings(i,j,p,n,len,null)?.filter(q=>q.first===n&&q.end===n&&q.r&&added(q.r))||[]
  const spans=appends()
  assert.equal(spans.length,plans.length)
  assert.equal(appends(size+1).length,0)
  p[n]^=1
  assert.equal(appends().length,0)
  p[n]^=1
  const {trees,city}=outlook(source)
  const indices=[]
  for(const index of city.index)if(index>=n)indices.push(index-n)
  const xyz=Array.from(city.position.subarray(3*n),v=>v/32)
  const far=districtHeights([{ox:s.x+600,oz:s.z+600,batches:[['packed',{p:xyz,i:indices,n:[],u:[]}]]}])
  for(const [id,ring] of plans){
    assert(!checked.has(id))
    checked.add(id)
    const r=s.b.find(q=>q[0]===id)
    const control=controls.find(q=>q.id===id)
    const local=control.period==='local'
    assert(r&&dwelling(r))
    assert.equal(newDevelopment(r),!local)
    assert.deepEqual(bare.b.find(q=>q[0]===id),r)
    const span=spans.find(q=>q.r[0]===id)
    for(const field of [0,1,2,3,4,6,7,8,12])assert.deepEqual(span.r[field],r[field])
    const stale={...old,b:old.b.slice(),d:[...old.d,[ring[0]*.1,ring[1]*.1,'changed']]}
    installAdditions(i,j,stale)
    assert(!stale.b.some(q=>q[0]===id))
    const occupied={...old,b:old.b.slice()}
    installAdditions(i,j,occupied,[[0,[r]]])
    assert(!occupied.b.some(q=>q[0]===id))
    const duplicate={...s,b:s.b.slice()}
    installAdditions(i,j,duplicate)
    assert.equal(duplicate.b.length,s.b.length)
    const {x,z}=pathBounds(ring,.1,s.x,s.z)
    area(x,z,220)
    const m=[...world.houses(x,z,.1)].find(q=>q.id===id)
    assert(m&&m.r===r)
    for(const t of world.trees(x,z,31))assert(!within(ring,t.x-s.x,t.z-s.z,.1))
    for(let k=0;k<trees?.stem?.length;k+=4)assert(!within(ring,trees.stem[k]-s.x,trees.stem[k+2]-s.z,.1))
    const claims=s.d.filter(([u,v])=>edgeDistance(ring,u,v)<.50)
    assert.equal(claims.length,1)
    const a=claims[0]
    assert(!addresses.has(a))
    addresses.add(a)
    assert.equal(Math.round(edgeDistance(ring,a[0],a[1])*100),control.guard[4])
    const samples=full?full[id]:control.checks
    if(full)assert.deepEqual(control.checks,control.checks.map((_,k)=>samples[Math.round(k*(samples.length-1)/4)]))
    if(control.lowerWing||control.pulseHips||control.pulsePlan||control.pulseProfile){
      const survey=storeySurvey(r)
      assert(survey?.stepped)
      assert.deepEqual(storeySurvey(span.r)?.sections,survey.sections)
      assert.deepEqual(storeySurvey(bare.b.find(q=>q[0]===id))?.sections,survey.sections)
      assert.equal(survey.edge.length,ring.length/2)
      if(control.pulseProfile){
        const {roofs,joints,levels}=survey.sections
        const {bands}=control.pulseProfile
        assert.equal(levels,r[7])
        assert.equal(levels,control.pulseProfile.sharedSlope||bands.length===1?1:2)
        let index=0,high
        for(const b of bands){
          for(const [l,t,r,z] of b.drips)for(let j=0;j<(b.ridges?.length??1);j++){
            assert.deepEqual(roofs[index][0],[l,r,-z,-t])
            assert.equal(roofs[index][1].length,b.plane?1:4)
            index++
          }
          high??=index
        }
        const eave=control.pulseProfile.eave
        if(eave){
          const {drip:[l,t,x,z],parent:[k,i,j]}=eave
          const [box,planes]=roofs[index++]
          assert.deepEqual(box,[l,x,-z,-t])
          assert.deepEqual(planes[0],roofs[k][1][i])
          assert.equal(planes[1][1],roofs[k][1][j][1])
          assert(roofs[k][1][j][0]>planes[1][0]+.3)
        }
        assert.equal(roofs.length,index)
        assert.equal(Boolean(joints.length),bands.length>1)
        assert(joints.every(([a,b])=>a<high&&b>=high&&b<index))
      }else if(control.pulsePlan){
        const {ridges,divide,drips,source}=control.pulsePlan
        const {roofs,joints,levels}=survey.sections
        assert.notEqual(source[1],source[2])
        assert.equal(levels,2)
        assert(ridges?.length||divide)
        const count=ridges?.length??1
        assert.equal(roofs.length,drips.length*count)
        for(const [i,[l,t,r,b]] of drips.entries()){
          for(let k=0;k<count;k++)assert.deepEqual(roofs[i*count+k][0],[l,r,-b,-t])
        }
        if(divide){
          assert(joints.length&&joints.every(([a,b])=>a<divide&&b>=divide))
          assert(roofs.every(([,planes])=>planes.length===1))
        }else{
          assert.equal(joints.length,0)
          assert(roofs.every(([,planes])=>planes.length===4))
        }
        assert.equal(r[12].length,6)
      }else if(control.lowerWing){
        assert(survey.sections.joints.length)
        assert.equal(survey.sections.roofs.length,control.lowerWing.upper.length+control.lowerWing.low.length)
      }else{
        assert.equal(survey.sections.roofs.length,control.pulseHips.ridges.length)
        assert.equal(survey.sections.levels,r[7])
        assert.equal(survey.sections.joints.length,0)
        assert.equal(r[12].length,1+5*survey.sections.roofs.length)
      }
      const old=r[12][2]
      r[12][2]++
      assert(!storeySurvey(r))
      r[12][2]=old
      assert(storeySurvey(r))
      if(control.lowerWing)assert(samples.some(q=>q[2]-r[2]*.1>5.12)&&samples.some(q=>q[2]-r[2]*.1<4.54))
    }
    const surface=openingHeight(m,edges(corners(ring,s)))
    const traced=control.pulseProfile?{drips:control.pulseProfile.bands.flatMap(b=>b.drips)}:
      control.pulsePlan??control.pulseHips??(control.lowerWing?.drips&&control.lowerWing)
    const eave=control.pulseProfile?.eave
    if(eave)traced.drips.push(eave.drip)
    const drip=traced?coverProbes(m,traced):[]
    if(eave){
      // Directly sample the extended gable above the garage, including
      // its shallow pitch at both sides. Keep the court open at grade.
      const {base:[ox,oz,c,d],roofs}=storeySurvey(r).sections
      const {drip:[l,,end,b]}=eave
      const [,faces]=roofs.at(-1)
      for(let i=1;i<26;i++){
        const u=l+(end-l)*i/26,v=b-.25
        const x=ox+c*u-d*v,z=oz+d*u+c*v
        const h=Math.min(...faces.map(([h,a,g])=>h+a*u-g*v))
        assert(h>2.6&&h<5)
        assert(!world.blocked(x,z,.15,q=>q.id===id))
        drip.push([x,z,h+r[2]*.1])
      }
    }
    if(control.lowerWing?.drips){
      const survey=storeySurvey(r)
      const {upper,drips}=control.lowerWing
      const split=survey.edge.find(Array.isArray)
      assert(split&&split.some(i=>i<upper.length)&&split.some(i=>i>=upper.length))
      for(const [index,[l,z,r,v]] of drips.entries()){
        assert.deepEqual(survey.sections.roofs[index][0],[l,r,-v,-z])
      }
      assert(drip.some(([,,h])=>h-r[2]*.1<4)&&drip.some(([,,h])=>h-r[2]*.1>5))
    }
    if(control.pulseHips||control.pulsePlan||control.pulseProfile){
      const errors=samples.map(([u,v,h])=>Math.abs(h-r[2]*.1-surface(s.x+u,s.z+v)))
      assert(errors.reduce((t,v)=>t+v,0)/samples.length<(full&&(control.pulsePlan||control.pulseProfile) ? .09 : .12))
    }
    if(control.ridgeSegments){
      const axes=control.ridgeSegments.map(q=>q[0])
      assert.equal(r[12].length,1+5*axes.length)
      assert.equal(r[12][0],control.angle*4)
      assert.deepEqual(axes,r[12].slice(1).filter((_,i)=>!(i%5)).map(Math.sign))
      const errors=samples.map(([u,v,h])=>Math.abs(h-r[2]*.1-surface(s.x+u,s.z+v)))
      assert(errors.reduce((t,v)=>t+v,0)/samples.length<.16)
    }
    if(clouds?.[key]){
      // The 1 m grid and point cloud come from the same survey. This
      // checks the realised roof at raw, ungridded echo positions.
      const {pulses,ground}=clouds[key][id]
      assert.equal(ground,0,'Terrain cuts through the occupied core '+id)
      assert(pulses.length>=150,'Few building returns '+id)
      let error=0
      for(const [u,v,h] of pulses){
        assert(within(ring,u,v,.1))
        error+=Math.abs(h-r[2]*.1-surface(s.x+u,s.z+v))
      }
      assert(error/pulses.length<(control.pulseHips||control.pulseProfile ? .10 : control.ridgeSegments ? .16 : .34),'Roof height error '+id)
      laser.points+=pulses.length
      laser.error+=error
      laser.count++
    }
    // Across a clerestory the two slopes differ by over a metre.
    // A raw echo may fall between the surveyed and packed joint.
    // Verify that corresponding face within one horizontal grid unit.
    const step=control.pulsePlan?.divide&&storeySurvey(r).sections
    const onJoint=(x,z)=>{
      const {base:[ox,oz,c,d],joints}=step
      const u=c*(x-ox)+d*(z-oz),w=d*(x-ox)-c*(z-oz)
      return joints.some(([,,a,b,e,f])=>nearSegment(u,w,a,b,e,f)<.023**2)
    }
    const patio=control.pulseProfile?.screen
    const screen=patio?screenProbes(m,patio):null
    const compare=(probe,tier,b)=>{
      screen?.(probe,tier,b)
      for(const [x,z,expected] of drip){
        let delta=Infinity
        probe(x,z,(_,y)=>delta=Math.min(delta,Math.abs(y-expected)))
        assert(delta<.065,'Missing eave '+[id,tier,x,z,delta])
        stats.rays++
      }
      for(const [u,v,h] of samples){
        const x=s.x+u,z=s.z+v
        const expected=r[2]*.1+surface(x,z)
        let delta=Infinity
        probe(x,z,(_,y)=>delta=Math.min(delta,Math.abs(y-expected)))
        if(tier===3&&step&&delta>=.065&&onJoint(x,z)){
          for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]){
            probe(x+dx/32,z+dz/32,(_,y)=>delta=Math.min(delta,Math.abs(y-expected)))
          }
        }
        assert(delta<.065,'Roof mismatch '+[id,tier,u,v,delta])
        stats.max=Math.max(stats.max,delta)
        stats.rays++
        if(tier!==0)continue
        assert(world.blocked(x,z,.05,q=>q.id===id))
        assert(!world.blocked(x,z,.18,q=>q.id!==id))
        stats.checks++
        stats.error+=Math.abs(h-expected)
      }
    }
    compare(far,3)
    for(const level of [0,1,2]){
      const b=new District(world,x-.01,z-.01,.02,level,1)
      const lip=control.lowerWing?.drips&&level<2?checkLip(b,storeySurvey(r)):null
      homes(b)
      lip?.()
      if(control.pulseProfile)checkProfile(b,storeySurvey(r),control.pulseProfile)
      compare(districtHeights([b]),level,b)
      if(level)continue
      const f=frontage(b,m)
      assert(f?.door)
      assert.equal(f.period,local?housePeriod(null,m):'modern')
      if(f.number){
        assert.equal(f.number,a[2])
        assert.equal(f.street,a[3])
        stats.labels++
      }
      const {x:dx,z:dz,nx,nz}=f.door
      assert(!world.blocked(dx+nx*.37,dz+nz*.37,.18),'Blocked threshold '+id)
      const [px,pz]=world.spawn(s.x+a[0],s.z+a[1],true,a[3])
      assert(!world.blocked(px,pz,.48),'Blocked spawn '+id)
      const edge=frontagePlan(b,m)
      assert(edge?.paths?.length)
      if(patio?.pad){
        const [a,d,l,r,tone]=patio.pad,v=(l+r)*.5
        const {base:[ox,oz,c,s]}=storeySurvey(m.r).sections
        const pad=edge.paths.find(q=>q.enclosed&&q.observed)
        assert(pad&&!pad.drive&&pad.joined&&pad.slot&&pad.fullPaving&&!pad.maskOnly)
        assert.equal(pad.driveTone,tone)
        assert.equal(pad.half,(r-l)*.5)
        assert(Math.hypot(pad.ax-ox-c*a+s*v,pad.az-oz-s*a-c*v)<.001)
        assert(Math.hypot(pad.bx-ox-c*d+s*v,pad.bz-oz-s*d-c*v)<.001)
        for(const u of [a,d])for(const z of [l,r]){
          assert(!world.blocked(ox+c*u-s*z,oz+s*u+c*z,.16,q=>q.id!==m.id))
        }
      }
      if(control.lowerWing?.drips){
        assert.deepEqual([f.number,f.street],['4','Repehina Road'])
        assert(f.wing?.garage&&f.slab&&edge.drive?.observed&&edge.foot?.observed)
        const i=edges(corners(ring,s)).findIndex(e=>e.x===f.wing.front.x&&e.z===f.wing.front.z)
        assert(Array.isArray(storeySurvey(r).edge[i]))
        assert(!f.garage)
      }
      if(control.flights){
        // A second, transverse hip can vanish if the five-value step
        // record and longer ridge profiles are decoded interchangeably.
        assert.equal(r[12].length,11)
        assert(r[12][1]>0&&r[12][6]<0)
        assert(Math.abs(world.terrain(x,z)-r[2]*.1)<.24)
        const p=edge.foot
        assert(p&&(!p.joined||p.maskOnly&&p.observed&&edge.yard))
        const length=Math.hypot(p.bx-p.ax,p.bz-p.az)
        const route=walking(world)((_,d)=>[p.ax+(p.bx-p.ax)*d/length,
          p.az+(p.bz-p.az)*d/length],length)
        assert(!route.blocked&&route.probes>=60&&route.worst<.205)
      }
      for(const {ax,az,bx,bz} of edge.paths){
        const steps=Math.max(1,Math.ceil(Math.hypot(ax-bx,az-bz)*8))
        for(let k=0;k<=steps;k++){
          const t=k/steps
          assert(!world.blocked(ax+(bx-ax)*t,az+(bz-az)*t,.18,q=>q.id!==id),'Path through another home '+id)
          stats.steps++
        }
        stats.paths++
      }
    }
    stats.homes++
  }
}
if(clouds){
  const keys=Object.keys(clouds)
  assert(keys.length&&keys.every(k=>surveyAdditions[k]))
  assert.equal(laser.count,controls.filter(q=>keys.includes(q.sheet)).length)
  assert(laser.points>0&&laser.error/laser.points<.2)
  console.log({...laser,error:laser.error/laser.points})
}
assert.equal(stats.homes,controls.length)
assert.equal(stats.labels,stats.homes)
assert(stats.error/stats.checks<.28)
console.log({...stats,error:stats.error/stats.checks})

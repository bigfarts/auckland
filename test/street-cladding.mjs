// node test/street-cladding.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {hash} from '../src/auckland/world.js'
import {rgb,withSeed} from '../src/mesh.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {roofColour} from '../src/auckland/homes.js'
import {finishes,residence} from '../src/auckland/architecture-residence.js'
import {attachedHomes} from '../src/auckland/architecture-attached-shell.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {measuredSides,sideFinish,measuredShell,measuredWindows,intervalWindows,windowBlocksEntry,photoSegment} from '../src/auckland/architecture-street-cladding.js'
import {wingRoof} from '../src/auckland/architecture-wing-roof.js'
import {storeySurvey} from '../src/auckland/architecture-stepped-plan.js'
import {observedFaces as streetCladding} from '../src/auckland/architecture-band-plan.js'
import {cutWall,boardCount} from '../src/auckland/architecture-panelling.js'
import {veneerUV} from '../src/auckland/architecture-veneer.js'
import {streetPaint} from '../src/auckland/architecture-home-colour.js'
import {blocks,outlook} from '../src/auckland/outlook-build.js'

const {world,area}=district()
const pages=new Set()
const controls=JSON.parse(readFileSync(new URL('../scripts/auckland/street-cladding.json',import.meta.url)))
const pale=new Set(Object.values(controls.sequences).flatMap(s=>
  (s.paleSashes??[]).map(([id,k])=>id+'_'+k)))
assert(pale.size>=7)
let extra=0
const total={homes:0,faces:0,gables:0,mixed:0,split:0,measured:0,direct:0,packed:0,windows:0,estimated:0,mullions:0,rails:0,ground:0}
function shell(city){
  let count=0
  // Replaced AKV2 rows can retain unused vertices. Only indexed quads
  // contribute to the visible skyline after a setback or tier repair.
  const active=new Uint8Array(city.colour.length/4)
  for(const i of city.index)active[i]=1
  for(let k=0;k+15<city.colour.length;k+=4){
    const code=city.colour[k+3]
    if(![139,140,141,143].includes(code)||city.colour[k+7]!==code+32)continue
    const salt=city.uv[k>>1]-1
    const tone=measuredShell(city,k,salt)
    if(tone==null)continue
    if(!active[k/4])continue
    const rgb=t=>(city.colour[t]<<16)+(city.colour[t+1]<<8)+city.colour[t+2]
    for(let j=k;j<k+16;j+=4)assert.equal(rgb(j),tone)
    assert.equal(measuredShell(city,k,(salt+1)%59),undefined)
    const t=k/4*3,prior=city.position[t]
    city.position[t]+=1
    assert.equal(measuredShell(city,k,salt),undefined)
    city.position[t]=prior
    count++
  }
  return count
}

// Locate the emitted glass and metal strips in wall coordinates. Both
// walking levels should use the same centre, sill and internal bar axes.
function checkLights(batch,m,records){
  for(const [e,slots,companion] of records){
    function find(name,left,right,sill,head,exact=false){
      const {p,i}=batch.batches.get(name)
      for(let k=0;k<i.length;k+=3){
        let l=Infinity,r=-Infinity,a=Infinity,c=-Infinity
        for(let j=k;j<k+3;j++){
          const n=3*i[j]
          const x=p[n]+batch.ox-e.x,z=p[n+2]+batch.oz-e.z
          const d=x*e.nx+z*e.nz
          if(d>=0||d<-.21)continue
          const u=x*e.nz-z*e.nx,y=p[n+1]-m.r[2]*.1
          l=Math.min(l,u);r=Math.max(r,u)
          a=Math.min(a,y);c=Math.max(c,y)
        }
        if(Math.abs(l-left)<.001&&Math.abs(r-right)<.001&&
           (exact?Math.abs(a-sill)<.001&&Math.abs(c-head)<.001:
             Math.abs(a-sill)<.06&&c>=head-.275&&c<=head+.06))return true
      }
      return false
    }
    // Locate the upper panels on the actual rake, independently
    // of the colours on the wall, the window head and the trim.
    const rake=[
      [4100183,14794,1.47,3.96,6.73], [4100186,14801.4,2.22,4.95,6.675],
      [4100198,14846.2,.80,2.95,6.64], [4100198,14840.3,2.13,4.28,6.66]
    ].find(([id,x])=>m.id===id&&Math.abs(x-e.x)<.001)
    if(rake){
      const [,,left,right,crest]=rake
      const high=name=>{
        const {p,i}=batch.batches.get(name),nodes=[]
        for(const j of new Set(i)){
          const x=p[3*j]+batch.ox-e.x,z=p[3*j+2]+batch.oz-e.z
          const d=x*e.nx+z*e.nz,u=x*e.nz-z*e.nx,h=p[3*j+1]-m.r[2]*.1
          if(Math.abs(d)<.034&&h>5.46&&u>.023&&u<e.w-.023)nodes.push({u,h})
        }
        return nodes
      }
      const siding=high('siding'),brick=high('homeBrick')
      assert(siding.length>=(batch.level?3:45)&&brick.length>=2)
      assert(Math.abs(Math.max(...siding.map(p=>p.h))-crest)<.02)
      for(const join of [left,right]){
        assert(siding.some(p=>Math.abs(p.u-join)<.013))
        assert(brick.some(p=>Math.abs(p.u-join)<.013))
      }
      assert(siding.every(p=>p.u>=left-.013&&p.u<=right+.013))
      assert(brick.every(p=>p.u<=left+.013||p.u>=right-.013))
    }
    if(m.id===4100186&&Math.abs(e.x-14806.3)<.001){
      // The exposed light replaces a guessed full-height slider.
      // The measured two-tier roof clears the complete head.
      assert(find('housePane',1.86,4.37,3.73,4.90,true))
      assert(!find('housePane',1.131,4.304,2.605,4.689))
    }
    if(m.id===4100351||m.id===4100198){
      // Both floors share the registered run. No default picture
      // window or second opening may straddle its brick shoulders.
      const [l,r]=slots[0],{p,i}=batch.batches.get('housePane')
      for(const j of i){
        const x=p[j*3]+batch.ox-e.x,z=p[j*3+2]+batch.oz-e.z
        const d=x*e.nx+z*e.nz,u=x*e.nz-z*e.nx
        if(d>=0||d<-.21||u<.12||u>e.w-.12)continue
        assert(u>=l*.01-.02&&u<=r*.01+.02)
      }
    }
    if(m.id===3747001){
      // The two elevations of glass use the same interval. Verify
      // the side stays solid under the blind at both walking levels.
      const {p,i}=batch.batches.get('housePane')
      for(const j of i){
        const x=p[j*3]+batch.ox-e.x,z=p[j*3+2]+batch.oz-e.z
        const d=x*e.nx+z*e.nz,u=x*e.nz-z*e.nx
        if(d>=0||d<-.21||u<5.65||u>e.w)continue
        const y=p[j*3+1]-m.r[2]*.1
        assert(slots.some(([l,r,a,c])=>u>=l*.01-.02&&u<=r*.01+.02&&y>=a*.01-.02&&y<=c*.01+.02))
      }
    }
    for(const [l,r,a,c,posts,rails,divider,sideRail] of slots){
      const low=a*.01,top=c*.01
      assert(find('housePane',l*.01-.01,r*.01+.01,low,top),`Glass ${m.id} at level ${batch.level}`)
      // Actual glass overlaps each rebate by 1 cm. Confirm the six
      // former clips reach their heads. The remaining low eaves keep
      // the clearance imposed by the inner plate or projecting lip.
      const stop=[[4100441,97,4.91425],[4100425,441,4.779],[4102684,402,4.5695],[3728302,266,2.5222]]
        .find(([id,x])=>m.id===id&&x===l)
      if(stop||[4075714,4100183,4100198].includes(m.id)){
        assert(find('housePane',l*.01-.01,r*.01+.01,low-.01,stop?.[2]??top+.01,true))
      }
      for(const x of posts){
        const t=x*.01
        const halves=divider?[divider*.01]:[.023,.031]
        assert(halves.some(s=>find('paint',t-s,t+s,low,top)),`Mullion ${m.id} at ${t}`)
      }
      for(const y of rails){
        const t=y*.01
        assert([.023,.031].some(s=>find('paint',l*.01-.046,r*.01+.046,t-s,t+s,true)),
          `Rail ${m.id} at ${t} on level ${batch.level}`)
      }
      if(sideRail){
        assert.equal(posts.length,2)
        const t=sideRail*.01
        const bar=(left,right)=>[.017,.023,.031].some(s=>find('paint',left,right,t-s,t+s,true))
        assert(bar(l*.01-.046,posts[0]*.01))
        assert(bar(posts[1]*.01,r*.01+.046))
        assert(!bar(l*.01-.046,r*.01+.046))
        total.rails+=2
      }
      total.rails+=rails.length
      if(companion&&l===companion[0])total.estimated++
      else total.windows++
      total.mullions+=posts.length
    }
  }
}

// Verify the actual walking meshes. A correctly painted skyline alone
// would miss a side wall replaced by a simplified elevation at level 1.
function trackWalls(batch,planes){
  const remaining=new Set(planes)
  const face=batch.face.bind(batch)
  batch.face=(name,tint,...args)=>{
    if(name==='paint')for(const panel of remaining){
      if(panel.trim!==tint)continue
      const {e}=panel
      // A pale surround cannot substitute for a correctly coloured
      // mullion or rail. Check a bar within each measured opening.
      if(panel.bar){
        if(!args[3])continue
        const {along,at,cross}=panel.bar
        const points=args.slice(0,4).map(t=>batch.worldPoint(...t))
        const u=points.map(pt=>(pt.x-e.x)*e.nz-(pt.z-e.z)*e.nx)
        const v=points.map(pt=>pt.y)
        const [axis,span]=along?[u,v]:[v,u]
        const width=Math.max(...axis)-Math.min(...axis)
        if(panel.bar.jamb&&batch.level===1){
          // At the second LOD the flat jamb becomes a painted fold.
          const d=points.map(p=>(p.x-e.x)*e.nx+(p.z-e.z)*e.nz)
          if(Math.abs(Math.max(...axis)-at)<.001&&Math.abs(width-.046)<.001&&
             Math.max(...span)-Math.min(...span)>=cross&&Math.min(...d)<-.11&&
             Math.abs(Math.max(...d))<.001)remaining.delete(panel)
          continue
        }
        if(Math.abs((Math.min(...axis)+Math.max(...axis))*.5-at)>.001||
            width<.029||width>.22||Math.max(...span)-Math.min(...span)<cross*.78)continue
      }
      if(args.slice(0,4).every(point=>{
        const pt=batch.worldPoint(...point),x=pt.x-e.cx,z=pt.z-e.cz
        const d=x*e.nx+z*e.nz
        return d<-.012&&d>-.19&&Math.abs(x*e.nz-z*e.nx)<e.w*.5
      }))remaining.delete(panel)
    }
    if(name==='homeBrick'||name==='siding'||name==='plaster'||name==='batten'){
      for(const panel of remaining){
        const {e,paint}=panel
        if(!paint)continue
        if(name!==(paint.brick?'homeBrick':paint.material))continue
        const got=rgb(tint),want=rgb(paint.body)
        // Physical bevel-back boards are varied by up to 4.4% in linear light.
        if(['r','g','b'].some(c=>Math.abs(got[c]-want[c])>want[c]*.045+.0002))continue
        if(args.slice(0,4).every(p=>{
          const pt=batch.worldPoint(...p),x=pt.x-e.cx,z=pt.z-e.cz
          if(pt.y<panel.low-.001||pt.y>panel.top+.001)return false
          return Math.abs(x*e.nx+z*e.nz)<.04&&Math.abs(x*e.nz-z*e.nx)<=e.w*.5+.015
        }))remaining.delete(panel)
      }
    }
    return face(name,tint,...args)
  }
  return remaining
}

for(const [id,,i,j,,raw] of streetCladding){
  const x=i*60+30,z=j*60+30
  area(x,z,176)
  const m=[...world.houses(x,z,84)].find(q=>q.id===id)
  assert(m,id)
  pages.add(m.s.i+'_'+m.s.j)
  const outline=corners(m.r[1],m.s)
  const walls=measuredSides(m)
  const changed=m.r.slice()
  changed[1]=changed[1].slice()
  changed[1][0]++
  assert.equal(measuredSides({...m,r:changed}),undefined)
  const seed=hash(m.x,m.z,m.id)
  const layout=frontage({region:world},m,edges(outline))
  const period=layout?.period
  const swatch=roofColour(m.r[5])
  let base
  withSeed(seed,()=>base=finishes(m,period,swatch))
  const before={...base}
  const records=[],planes=[]
  let faces=0,gables=0
  const surveyed=storeySurvey(m.r),lines=edges(outline)
  if(surveyed)wingRoof({level:3,face(){}},surveyed,lines,m.r[5])
  for(const e of lines){
    const q=sideFinish(walls,e,base)
    if(!q)continue
    faces++
    assert.equal(sideFinish(walls,{...e,v:e.v+.1},base),undefined)
    assert.equal(sideFinish(walls,{...e,x:e.u,z:e.v,u:e.x,v:e.z},base),undefined)
    if(!q.wall){gables++;continue}
    if(surveyed)extra+=e.pieces.length-1
    const p=q.wall
    const trim=p.observedWindows?.trim
    if(trim!=null)planes.push({e,trim})
    if(pale.delete(id+'_'+lines.indexOf(e))){
      assert(Number.isInteger(trim)&&[16,8,0].every(shift=>((trim>>shift)&255)>=150))
      const {windows,ground}=p.observedWindows
      const checked=[...(windows??[]),...(ground??[])]
      assert(checked.length)
      for(const [l,r,a,c,posts,rails] of checked){
        const along=posts.length>0
        const at=along?posts[0]*.01:m.r[2]*.1+rails[0]*.01
        const cross=(along?c-a:r-l)*.01
        assert(Number.isFinite(at))
        planes.push({e,trim,bar:{along,at,cross}})
      }
    }
    const entry=p.observedWindows?.entry
    if(entry?.shaded){
      const {box,slots}=entry.shaded
      const verify=(reading,grade=0,line=e,top=2.73)=>measuredWindows(p,line,.1,top,()=>grade,true,true,reading)
      assert.equal(verify(layout.door?.observed)?.length,slots.length)
      assert.equal(verify({...entry}),undefined)
      assert.equal(verify(entry,1.3),undefined)
      assert.equal(verify(entry,0,{...e,x:e.x+.05}),undefined)
      assert.equal(verify(entry,0,e,box[4]*.01-.1),undefined)
      for(const slot of slots)records.push([e,[slot],slot])
    }
    if(p.observedWindows?.ground){
      const slots=p.observedWindows.ground
      records.push([e,slots])
      total.ground+=slots.length
      if(id===4072972){
        assert.deepEqual(slots.map(w=>w.slice(0,6)),[
          [64,157,318,375,[],[]],[322,470,275,366,[369,425],[]]])
        // The two apertures rule out the old inferred garage and
        // door. Leave the route centred on the projecting porch.
        assert(!layout.garage&&layout.door&&!layout.door.observed)
        assert(Math.hypot(layout.door.x-16675,layout.door.z-4482.15)<.08)
      }
      const high=Math.max(2.82,...slots.map(unit=>unit[3]*.01+.19))
      const verify=(line=e,grade=0)=>measuredWindows(p,line,.3,high,()=>grade,true,true)
      assert.equal(verify()?.length,slots.length)
      assert.equal(verify({...e,x:e.x+.1}),undefined)
      // A high sash can still clear the uphill grade at 1.5 m.
      // Check the actual sill clearance as well as the lower controls.
      if(slots[0][2]*.01<1.87)assert.equal(verify(e,1.5),undefined)
      assert.equal(verify(e,slots[0][2]*.01-.36),undefined)
      assert.equal(measuredWindows(p,e,slots[0][2]*.01-.04,high,()=>0,true,true),undefined)
      const centre=(slots[0][0]+slots[0][1])*.005-e.w*.5
      assert(windowBlocksEntry(walls,e,centre,1.1))
      assert(!windowBlocksEntry(walls,{...e,x:e.x+.1},centre,1.1))
      if(layout?.door){
        assert(!windowBlocksEntry(walls,layout.front,layout.door.t,1.628))
        const steps=stepPlan(world,m,layout)
        if(steps?.observed?.platform){
          // A low, post-free deck can extend underneath the window.
          assert(!steps.canopy)
          assert(slots.every(([,,sill])=>sill*.01>steps.y+.15))
          assert(!windowBlocksEntry(walls,layout.front,steps.x,steps.width))
        }else if(steps)assert(!windowBlocksEntry(walls,layout.front,(steps.l+steps.r)*.5,steps.r-steps.l-1e-5))
      }
      if(layout?.garage)assert(!windowBlocksEntry(walls,layout.front,layout.garage.t,layout.garage.w))
    }
    if(p.observedWindows?.interval){
      const q=p.observedWindows,slots=q.windows
      const estimate=q.companion??(q.under?[636,866,84,214,[762],[]]:null)
      const units=estimate?[...slots,estimate]:slots
      const head=Math.max(...slots.map(s=>s[3]))*.01
      const verify=(wall=p,line=e,top=head+.34)=>intervalWindows(wall,line,.18,top,()=>0,true)
      assert.equal(verify()?.windows.length,units.length)
      if(q.companion){
        const line=raw.find(([x,z])=>x===Math.round(10*e.x)&&z===Math.round(10*e.z))
        assert.deepEqual(photoSegment(line)[4],slots)
        const change=(i,t)=>verify({...p,observedWindows:{...q,
          companion:q.companion.map((x,j)=>j===i?t:x)}})
        assert.equal(change(0,q.companion[0]+1),undefined)
        assert.equal(change(2,q.companion[2]+3),undefined)
      }
      assert.equal(verify({...p,roomSalt:127}),undefined)
      assert.equal(verify(p,{...e,x:e.x+.05}),undefined)
      assert.equal(verify(p,e,head-.28),undefined)
      assert.equal(verify(p,e,head+1.65),undefined)
      const invalid={...q,interval:[q.interval[0],slots.at(-1)[1]-1]}
      assert.equal(verify({...p,observedWindows:invalid}),undefined)
      if(q.under){
        assert.equal(m.id,3747001)
        const line=raw.find(([x,z])=>x===Math.round(10*e.x)&&z===Math.round(10*e.z))
        assert.deepEqual(photoSegment(line)[4],slots)
        const run=verify(),[stair,high,lower]=run.windows
        assert.equal(run.upperOnly,false)
        assert.equal(stair.measuredFrame,0xd7d7cb)
        assert.equal(lower.measuredFrame,stair.measuredFrame)
        planes.push({e,trim:stair.measuredFrame,bar:{at:m.r[2]*.1+3.65,cross:.49}})
        planes.push({e,trim:lower.measuredFrame,bar:{along:true,at:7.62,cross:1.30}})
        assert.equal(high.measuredFrame,stair.measuredFrame)
        planes.push({e,trim:high.measuredFrame,bar:{along:true,at:10.34,cross:.46,jamb:true}})
        assert.equal(high.slats,41)
        assert.equal(stair.slats,undefined)
        assert.equal(intervalWindows(p,e,.18,head+.34,()=>.65,true),undefined)
        const change=(i,t)=>verify({...p,observedWindows:{...q,
          under:q.under.map((x,j)=>j===i?t:x)}})
        assert.equal(change(0,559),undefined)
        assert.equal(change(1,1063),undefined)
        assert.equal(change(2,869),undefined)
        assert.equal(change(3,263),undefined)
      }
      records.push([e,units,estimate])
    }else if(p.observedWindows?.windows){
      const {windows,companion,visible}=p.observedWindows
      if(id===4100186&&lines.indexOf(e)===0){
        assert.deepEqual(windows,[[187,436,374,489,[259,363],[]]])
        assert.equal(p.wallCourse,.145)
        assert(Math.hypot(layout.door.x-14797.456,layout.door.z-13369.616)<.01)
      }
      if(id===4100350){
        assert.deepEqual(windows,[[28,145,343,468,[88],[407]],[246,344,360,475,[],[]]])
        assert.deepEqual(companion,[483,679,364,478,[581],[]])
        assert.equal(trim,0xa79f8c)
        planes.push({e,trim,bar:{along:true,at:.88,cross:1.25}})
        planes.push({e,trim,bar:{along:true,at:5.81,cross:1.14}})
      }
      if(visible?.repeat&&windows[0]?.[7]){
        const lower=visible.repeat,line=raw.find(([x,z])=>x===Math.round(10*e.x)&&z===Math.round(10*e.z))
        assert.equal(m.id,4100351)
        assert(Math.hypot(layout.door.x-14868.224,layout.door.z-13353.356)<.01)
        assert.equal(trim,0xa4a8ab)
        planes.push({e,trim,bar:{along:true,at:2.5,cross:1.28}})
        planes.push({e,trim,bar:{at:m.r[2]*.1+.70,cross:2.12}})
        assert.deepEqual(photoSegment(line)[4],windows)
        assert(!p.observedWindows.ground&&!windowBlocksEntry(walls,e,0,e.w))
        assert.deepEqual(windows,[[167,379,349,477,[250,328],[],0,382]])
        assert.deepEqual(lower,[167,379,42,192,[250,328],[70]])
        assert.equal(measuredWindows(p,e,.327,2.79,()=>.08,true,true),undefined)
        records.push([e,[lower],lower])
      }
      if(visible?.repeat?.[6]){
        const lower=visible.repeat,line=raw.find(([x,z])=>x===Math.round(10*e.x)&&z===Math.round(10*e.z))
        assert.equal(m.id,4100198)
        assert(Math.hypot(layout.door.x-14847.5,layout.door.z-13389.25)<.01)
        assert.deepEqual(photoSegment(line)[4],windows)
        assert(!p.observedWindows.ground&&!windowBlocksEntry(walls,e,0,e.w))
        assert.equal(lower[6],6)
        assert.deepEqual(lower,[...windows[0].slice(0,2),92,209,...windows[0].slice(4)])
        assert.equal(measuredWindows(p,e,.08,2.61,()=>.78,true,true),undefined)
        records.push([e,[lower],lower])
      }
      const units=companion?[...windows,companion]:windows
      records.push([e,units,companion])
      const verify=(paint=p,line=e,high=5.2,ground=0)=>measuredWindows(paint,line,2.5,high,()=>ground,true)
      assert.equal(verify()?.length,units.length)
      if(companion){
        const line=raw.find(([x,z])=>x===Math.round(10*e.x)&&z===Math.round(10*e.z))
        assert.deepEqual(photoSegment(line)[4],windows.concat(p.observedWindows.ground||[]))
        const invalid=companion.slice()
        invalid[1]=Math.round(e.w*100)
        assert.equal(verify({...p,observedWindows:{...p.observedWindows,companion:invalid}}),undefined)
      }
      for(const [left,right,sill,head] of p.observedWindows.windows){
        if(head-sill>=55)continue
        const reject=slot=>verify({...p,observedWindows:{...p.observedWindows,windows:[slot]}})
        assert.equal(reject([left,left+65,sill,head,[],[]]),undefined)
        assert.equal(reject([left,right,sill,head,[(left+right)/2],[]]),undefined)
        assert.equal(reject([left,right,sill,head,[],[(sill+head)/2]]),undefined)
      }
      assert.equal(verify({...p,roomSalt:127}),undefined)
      assert.equal(verify(p,{...e,x:e.x+1}),undefined)
      assert.equal(verify(p,e,4),undefined)
      assert.equal(verify(p,e,5.2,3.75),undefined)
    }
    const parts=p.claddingBands??[{end:1,paint:p}]
    const baseY=m.r[2]*.1
    const paintRows=parts.flatMap(({paint,upper})=>upper?[
      {paint,top:baseY+upper.line},{paint:upper.paint,low:baseY+upper.line}
    ]:[{paint}])
    for(const {paint,low=-Infinity,top=Infinity} of paintRows){
      planes.push({e,paint,low,top})
      const cover=paint.wallCourse
      if(paint.material==='plaster')assert.equal(cover,0)
      if(!cover)continue
      total.measured++
      if(paint.material==='batten')assert(cover>=.1&&cover<=.23)
      else if(!paint.brick)assert.equal(boardCount(paint,3),Math.round(3/cover))
      else{
        const uv=veneerUV(paint,0,4,1,4)
        assert(Math.abs((uv[5]-uv[1])*cover-3*.086)<1e-9)
      }
    }
    for(const [index,{end,upper}] of parts.entries()){
      if(!upper)continue
      total.split++
      // A horizontal split can end at a vertical change of cladding.
      // Centre the aperture on this band and verify the others as well.
      const start=index?parts[index-1].end:0
      const centre=(start+end)*2-2,half=Math.min(.62,(end-start)*.83)
      const opening={l:centre-half,r:centre+half,a:upper.line-.24,c:upper.line+.72}
      let area=0,flashing=0
      const b={level:1,face(name,col,A,B,C,D,uv){
        const xs=[A[0],B[0],C[0],D[0]],ys=[A[1],B[1],C[1],D[1]]
        const l=Math.min(...xs),r=Math.max(...xs),a=Math.min(...ys),c=Math.max(...ys)
        assert(r<=opening.l||l>=opening.r||c<=opening.a||a>=opening.c)
        if(name==='paint'){flashing++;return}
        assert(l<r&&a<c)
        const pos=parts.findIndex(q=>q.end*4-2>=r-1e-7)
        assert(pos>=0&&(!pos||l>=parts[pos-1].end*4-2-1e-7))
        const {paint,upper:top}=parts[pos]
        assert(!top||c<=top.line||a>=top.line)
        const active=top&&a>=top.line?top.paint:paint
        assert.equal(col,active.body)
        if(name==='batten'&&active.wallCourse)
          assert(Math.abs((uv[2]-uv[0])*active.wallCourse/.135-(r-l))<1e-6)
        area+=(r-l)*(c-a)
      }}
      cutWall(b,e,p,-2,2,0,6,false,false,[opening],true)
      assert(flashing>0)
      assert(Math.abs(area-(24-2*half*.96))<1e-6)
    }
    if(parts.length>1){
      total.mixed++
      // An aperture across a material join is excluded on both surfaces.
      const at=(parts[0].end-.5)*e.w,opening={l:at-.27,r:at+.27,a:.75,c:2.1}
      let area=0
      const b={level:1,face:(name,colour,A,B,C)=>{
        const [l,a]=A,[r,c]=C
        assert(l<r&&a<c)
        assert(l>=opening.r||r<=opening.l||a>=opening.c||c<=opening.a)
        area+=(r-l)*(c-a)
      }}
      cutWall(b,e,p,-e.w/2,e.w/2,0,3,false,false,[opening],true)
      assert(Math.abs(area-3*e.w+.54*1.35)<1e-6)
    }
  }
  assert.deepEqual(base,before)
  // An upper setback belongs to the separately fitted roof ring.
  // It must never replace the finish on the lower front wall.
  const setbacks=walls.filter(q=>q.inset)
  for(const q of setbacks)assert.equal(sideFinish(walls,q,base),undefined)
  assert.equal(faces+setbacks.length,walls.length,id)
  total.homes++
  total.faces+=faces+setbacks.length
  total.gables+=gables
  for(const level of [0,1,2]){
    const batch=new District(world,m.x-30,m.z-30,60,level,1)
    const remaining=level<2&&trackWalls(batch,planes)
    const fins=[],screens=[]
    if(m.id===3746514&&level<2){
      const box=batch.box.bind(batch)
      batch.box=(x,y,z,w,h,d,...args)=>{
        if(d===.064&&h>1.7&&h<2.1)screens.push(Math.round(100*w))
        if(h===.016&&d===.063)fins.push(batch.worldPoint(x,y,z).y)
        return box(x,y,z,w,h,d,...args)
      }
    }
    withSeed(seed,()=>{
      const lines=edges(outline)
      if(!attachedHomes(batch,m,outline,lines,swatch))
        residence(batch,m,outline,lines,m.r[2]*.1,null,swatch)
    })
    if(remaining)assert.equal(remaining.size,0,`Measured cladding on ${m.id} at level ${level}`)
    if(level<2)checkLights(batch,m,records)
    const {parts}=batch.finish()
    if(m.id===3746514&&level<2){
      assert.deepEqual(screens.sort(),[31,40])
      assert.equal(fins.length,level?0:45)
      for(let i=1;i<fins.length;i++)if(i!==22)
        assert(Math.abs(fins[i-1]-fins[i]-.081)<.003)
    }
    if(m.id===3747001&&level<2){
      const {u}=parts.find(p=>p.id==='housePane')
      const pitch=[]
      for(let i=0;i<u.length;i+=8){
        const code=Math.floor((u[i]/2-1)/32768)
        if(code>33)pitch.push(code-10)
      }
      assert.deepEqual(pitch,[41])
    }
    assert(parts.length)
    for(const part of parts){
      assert(part.p.every(Number.isFinite)&&part.u.every(Number.isFinite))
      assert(part.i.every(k=>k<part.p.length/3))
    }
  }
  const data=m.r.slice(0,15)
  data[5]=swatch
  withSeed(seed,()=>{
    const p=finishes(m,period,swatch,true)
    data[9]=[p.body,p.salt,p.period==='villa'?11:p.brick?15:p.bungalow?13:12]
  })
  const city=blocks([[m.s.i,m.s.j,[data]]])
  streetPaint(city)
  total.direct+=shell(city)
}

for(const page of pages){
  const file=new URL('../Auckland-data/outlook/'+page+'.js',import.meta.url)
  const raw=gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
  total.packed+=shell(outlook(raw).city)
}
assert.equal(pale.size,0)
console.log(total)
assert(total.ground>=16)
assert(total.estimated>=16)
assert(total.mixed&&total.split&&total.measured&&total.windows&&total.mullions&&total.rails)
assert.equal(total.direct,total.faces-total.gables)
// The unbound row above still has a single wall. A registered change
// in eave height requires a matching finish on every active piece.
assert.equal(total.packed,total.direct+extra)

// node test/tint-volumes.mjs [holdout.json [prior checkout]]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {height,skyline,prior,raw} from './terrace-rays.mjs'
import {district} from './district.mjs'
import {corners,edges,openingHeight} from '../src/auckland/roofs.js'
import {bandSurvey,applyPerimeters} from '../src/auckland/architecture-band-plan.js'
import {fittedPages,fittedSpans} from '../src/auckland/architecture-tint-volumes-data.js'
import {outlook,blocks} from '../src/auckland/outlook-build.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'

const checks=process.argv[2]?JSON.parse(readFileSync(process.argv[2])):{}
const controls=JSON.parse(readFileSync(new URL('../scripts/auckland/tint-volumes.json',import.meta.url)))
const {world,area}=district()
const residual={old:[],walk:[],direct:[],packed:[]}
const summary=errors=>Object.fromEntries(Object.entries(errors).map(([k,v])=>{
  const a=v.filter(Number.isFinite).sort((x,y)=>x-y)
  return [k,[a.length,v.length-a.length,...[.5,.9].map(p=>a[Math.floor(p*a.length)]?.toFixed(3))]]
}))
// Project the actual glass triangles back onto their registered elevation.
// Compare all four jamb and sill limits, not just the size of the opening.
function glass(parts,b,e,base){
  const panes=[]
  for(const {id,p} of parts)if(id==='housePane'){
    for(let i=0;i<p.length;i+=12){
      const u=[],v=[],depth=[]
      for(let j=i;j<i+12;j+=3){
        const dx=b.ox+p[j]-e.x,dz=b.oz+p[j+2]-e.z
        u.push(e.nz*dx-e.nx*dz)
        v.push(p[j+1]-base)
        depth.push(dx*e.nx+dz*e.nz)
      }
      if(depth.every(z=>z>=-.27&&z<.026))panes.push([Math.min(...u),Math.max(...u),Math.min(...v),Math.max(...v)])
    }
  }
  return panes
}
let rays=0,walls=0,windows=0
for(const [key,page] of Object.entries(fittedPages)){
  const [i,j]=key.split('_').map(Number)
  const city=outlook(raw('outlook',key)).city
  const preview=blocks([[i,j,fittedSpans[key].slice(2).map(span=>span[3])]])
  const sheet=raw('sheets',key)
  const archive=JSON.parse(sheet.subarray(-sheet.readUInt32LE(16))).b
  for(const p of page.plans){
    const q=controls.find(v=>v.id===p.id)
    const original=archive.find(row=>row[0]===p.id)
    for(const fields of [p.original,p.coarse]){
      const sample=[p.id,original[1],...fields],full=[structuredClone(sample)]
      applyPerimeters(i,j,full)
      assert.deepEqual(full,[p.r])
      for(const slot of [1,3,12]){
        const stale=structuredClone(sample)
        if(slot===1)stale[1][0]++
        if(slot===3)stale[3]++
        if(slot===12)stale[12]=[80,1,9]
        const list=[structuredClone(stale)]
        applyPerimeters(i,j,list)
        assert.deepEqual(list,[stale])
      }
    }
    const [x,z,c,s]=q.base
    const at=(u,w)=>[x+c*u+s*w,z+s*u-c*w]
    area(x,z,144)
    const m=[...world.houses(x,z,48)].find(v=>v.id===q.id)
    assert.deepEqual(m.r,p.r)
    assert.equal(bandSurvey(m.r)?.stamp,p.stamp)
    const stale=structuredClone(m.r)
    stale[1][0]++
    assert(!bandSurvey(stale))
    const outline=corners(m.r[1],m.s),lines=edges(outline),wall=openingHeight(m,lines)
    assert.equal(q.path.length,lines.length)
    const packed=skyline(city,m.s,p.owner),direct=skyline(preview,m.s,p.owner)
    const baseline=process.argv[3]?await prior(key,p.id,world,process.argv[3]):null
    const errors={old:[],walk:[],direct:[],packed:[]}
    for(const level of [0,1,2]){
      const b=new District(world,m.x-.01,m.z-.01,.02,level,1)
      homes(b)
      const f=frontage(b,m),plan=stepPlan(world,m,f)
      assert(f.door&&plan,m.id)
      const site=frontagePlan(b,m)
      assert(site?.foot)
      if(q.capture.screened){
        assert(!f.garage&&!site.drive&&site.yard.garden.length===2)
        for(const path of site.paths){
          const {ax,az,bx,bz}=path
          for(let step=1;step<40;step++){
            const t=step/40
            assert(!world.blocked(ax+t*(bx-ax),az+t*(bz-az),.025),'Approach '+m.id)
          }
        }
      }
      const {parts}=b.finish()
      for(const part of parts)for(const data of [part.p,part.c,part.n,part.u])assert(data.every(Number.isFinite))
      for(const [i,face] of Object.entries({[q.panel]:q.capture,...q.capture.returns})){
        const panes=glass(parts,b,lines[i],m.r[2]*.1)
        for(const light of face.lights){
          assert(panes.some(row=>row.every((v,k)=>Math.abs(v-light[k])<.051)),
            'Missing light '+[p.id,i,light,level])
          windows++
        }
        if(face.brow){
          const [a,c]=face.brow
          assert(a>=face.door.head+.08&&c<=face.estimated[0][2]-.2)
          assert(panes.some(row=>Math.abs(row[3]-face.estimated[0][3])<.052))
        }
      }
      const roof=parts.filter(q=>q.id==='archIron'||q.id==='panTiles')
      assert(roof.length)
      for(const [index,e] of lines.entries()){
        const [a,d]=at(...q.path[index])
        assert(Math.hypot(a-e.x,d-e.z)<.071)
        const sample=(t,h)=>[e.x+e.nz*t+e.nx*h,e.z-e.nx*t+e.nz*h]
        for(let k=1;k<=7;k++){
          const t=e.w*k/8,[u,v]=sample(t,-.147)
          const expected=wall(u,v)+m.r[2]*.1
          const y=height(roof,u-b.ox,v-b.oz)
          const a=height(direct,u,v),d=height(packed,u,v)
          assert(Math.abs(y-expected)<.01&&Math.abs(a-expected)<.013&&Math.abs(d-expected)<.05,
            'Roof mismatch '+[p.id,index,t,level,u,v,expected,y,a,d])
          rays++
          if(t<.25||e.w-t<.25)continue
          assert(world.blocked(...sample(t,-.23),.09))
          assert(!world.blocked(...sample(t,.315),.07),'Wall contact '+[p.id,index,t])
          walls++
        }
      }
      if(!level)for(const [x,z,y] of checks[p.id]??[]){
        errors.walk.push(Math.abs(height(roof,x-b.ox,z-b.oz)-y))
        errors.direct.push(Math.abs(height(direct,x,z)-y))
        errors.packed.push(Math.abs(height(packed,x,z)-y))
        if(baseline)errors.old.push(Math.abs(baseline(x,z)-y))
      }
    }
    if(checks[p.id]){
      console.log(p.id,summary(errors))
      for(const [k,v] of Object.entries(errors))residual[k].push(...v)
    }
  }
}
assert.equal(windows,30)
console.log({rays,walls,windows},summary(residual))
if(process.argv[2]){
  for(const k of ['walk','direct','packed']){
    const row=residual[k].sort((a,b)=>a-b)
    assert(row.length>=730&&row.every(Number.isFinite))
    assert(row[Math.floor(row.length*.5)]<.05&&row[Math.floor(row.length*.9)]<.17)
  }
}

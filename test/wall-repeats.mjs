// node test/wall-repeats.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {wallRepeats} from '../src/auckland/architecture-wall-repeats-data.js'
import {fittedPanels,fittedTints} from '../src/auckland/architecture-band-plan.js'
import {sampledTones,panelFinish,intervalWindows,wallRepeat} from '../src/auckland/architecture-street-cladding.js'

const {world,area}=district()
const totals={faces:0,openings:0,posts:0,joints:0}
for(const profile of wallRepeats){
  const [id,stamp,[x,z,u,v,base],type,mm,phase,lights]=profile
  const raw=[...fittedTints,...fittedPanels].find(row=>row[0]===id)
  assert.equal(wallRepeat(raw),profile)
  assert.equal(raw[1],stamp)
  for(const index of [1,7,8,9,10])
    assert(!wallRepeat(raw.map((n,i)=>i===index?n+1:n)))
  const cx=(x+u)/20,cz=(z+v)/20
  area(cx,cz,165)
  const m=[...world.houses(cx,cz,55)].find(q=>q.id===id)
  assert.equal(m.r[2],base)
  const e=edges(corners(m.r[1],m.s)).find(q=>Math.abs(x*.1-q.x)+Math.abs(z*.1-q.z)<.001)
  const samples=sampledTones(m)
  const finish=panelFinish(samples,e,{},base)
  assert(finish)
  assert(!panelFinish(samples,{...e,x:e.u,z:e.v,u:e.x,v:e.z},{},base))
  assert(!panelFinish(samples,e,{mappedWall:true},base))
  assert(!panelFinish(samples,e,{observedWindows:{}},base))
  assert.equal(finish.wall.wallCourse,mm*.001)
  if(lights){
    const n=lights.levels.length+1
    const fit=(count,high)=>intervalWindows(finish.wall,e,.32,high,()=>0,true,count)
    assert(!fit(n-1,n*2.75))
    assert(!fit(n+1,n*2.75))
    assert(!fit(n,lights.levels.at(-1)[0][3]*.01-.1))
  }
  const expected=type==='s'?'plaster':type==='b'?'homeBrick':'siding'
  for(const level of [0,1]){
    const b=new District(world,m.x-.01,m.z-.01,.02,level,1)
    const face=b.face.bind(b)
    const quads=[],seams=new Set()
    let courses=0
    b.face=(name,col,...args)=>{
      if([expected,'housePane','paint'].includes(name)&&args[3]){
        const points=args.slice(0,4).map(p=>{
          const v=b.worldPoint(...p),dx=v.x-e.x,dz=v.z-e.z
          return [dx*e.nz-dz*e.nx,v.y-base*.1,dx*e.nx+dz*e.nz]
        })
        if(points.every(([t,,d])=>t>-.12&&t<e.w+.12&&d>=-.21&&d<.04)){
          const bounds=i=>[Math.min(...points.map(p=>p[i])),Math.max(...points.map(p=>p[i]))]
          const [l,r]=bounds(0),[a,c]=bounds(1),[d,f]=bounds(2)
          quads.push([name,l,r,a,c,d,f])
          const uv=args[4]
          if(name===expected&&uv&&r-l>.12&&d>-.005){
            if(type==='s'){
              if(Math.abs(c-a-.006*(1+level))<.0001&&f<=(level?.0001:-.0039)){
                const y=(a+c)*.5
                assert(Math.abs((y*1000-phase)/mm-Math.round((y*1000-phase)/mm))<1e-4)
                seams.add(Math.round(y*1000))
              }
              courses++
            }else if(type==='b'&&c-a>.21){
              assert(Math.abs((uv[5]-uv[1])/(c-a)-86/mm)<1e-5)
              courses++
            }else if(type==='w'&&c-a>.03&&Math.abs(uv[4]-uv[0])>.001){
              const cover=(c-a)/Math.abs(uv[4]-uv[0])/21
              if(Math.min(Math.abs(cover-mm*.001),Math.abs(cover*.721-mm*.001))<.006)courses++
            }
          }
        }
      }
      return face(name,col,...args)
    }
    homes(b)
    assert(courses>0,'No measured surface on '+id+' at level '+level)
    if(type==='s'){
      assert(seams.size>=18,'Missing joints on '+id)
      totals.joints+=seams.size
    }
    for(const [l,r,a,c,posts] of lights?.levels.flat()??[]){
      const exists=(name,left,right)=>quads.some(([n,x,u,y,t])=>n===name&&
        Math.abs(x-left)<.001&&Math.abs(u-right)<.001&&Math.abs(y-a*.01)<.06&&
        Math.abs(t-c*.01)<.12)
      assert(exists('housePane',l*.01-.01,r*.01+.01),'Lost pane on '+id+' at level '+level)
      for(const pos of posts){
        assert([.023,.031].some(t=>exists('paint',pos*.01-t,pos*.01+t)),
          'Lost post on '+id+' at '+pos+' cm')
        totals.posts++
      }
      totals.openings++
    }
    totals.faces++
  }
}
console.log(totals)
assert(totals.faces>=20&&totals.openings>=10&&totals.posts>=12&&totals.joints>=36)

// Evaluate the actual exported carriageways and the same vertical layer
// chooser used by WASD. No synthetic fixtures for these checks.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Freeways} from '../src/auckland/freeways.js'
import {Bridges} from '../src/auckland/bridges.js'
import {onHarbour,bridgePoint,level} from '../src/auckland/crossing.js'
const read=name=>gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/'+name+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const fw=new Freeways(read('freeways'))
const bridges=new Bridges(JSON.parse(read('bridges').toString()),fw)
const ways=new Set(Array.from(fw.index.values()).flat())
let count=0,distance=0,worst=0,grade=0,smallest=1e6,tunnels=0,links=0
for(const r of ways){
  let a=fw.station(r.first)
  let y=a.y+.052
  for(let i=1;i<r.count;i++){
    const b=fw.station(r.first+i)
    const d=b.len-a.len
    assert(d>.05&&d<10.27,`spacing at ${r.id} / ${i}`)
    const slope=Math.abs(b.y-a.y)/d
    grade=Math.max(grade,slope)
    const alignment=((b.z-a.z)*a.nx-(b.x-a.x)*a.nz)/d
    assert(alignment>.4,'Reversed carriageway at '+r.id+' / '+i)
    for(const k of [-1,1]){
      const u=k===1?a.left:-a.right,v=k===1?b.left:-b.right
      const dx=b.x-a.x+b.nx*v-a.nx*u,dz=b.z-a.z+b.nz*v-a.nz*u
      const forward=(dz*(a.nx+b.nx)-dx*(a.nz+b.nz))*.5
      smallest=Math.min(smallest,forward)
      assert(forward>.05,'Folded road edge at '+r.id+' / '+i)
    }
    const x=(a.x+b.x)*.5,z=(a.z+b.z)*.5,h=(a.y+b.y)*.5
    const g=h-(a.lift+b.lift)*.5
    const at=bridges.at(x,z,g,y)
    assert(at,'Missing route at '+r.id+' / '+i)
    worst=Math.max(worst,Math.abs(at.height-h))
    assert(Math.abs(at.height-h)<.73,'Changed deck at '+r.id+' / '+i)
    if(a.roof&&b.roof)tunnels++
    if(r.flags&16)links++
    y=at.height+.052
    distance+=d
    count++
    a=b
  }
}
for(const r of [-14.1,-10.23,-4.65,-1.59,1.59,4.65,10.23,14.1]){
  let prior=level(0,r)
  for(let s=0;s<=1597;s+=.75){
    const [x,z]=bridgePoint(s,r)
    const surface=bridges.at(x,z,-.38,prior)
    assert.equal(surface?.route.name,'Auckland Harbour Bridge','At '+s+' / '+r)
    assert(Math.abs(surface.height+.052-prior)<.07)
    prior=surface.height+.052
  }
}
assert(count>150000&&links>24000&&tunnels>1600)
assert(grade<.106)
assert(!onHarbour(-334,-2840))
console.log({routes:ways.size,count,links,tunnels,km:distance*.001,maxStepError:worst,maxGrade:grade,shortestEdge:smallest})


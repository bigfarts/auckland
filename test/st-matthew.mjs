import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {blocks} from '../src/auckland/outlook-build.js'
import {homes} from '../src/auckland/homes.js'
import {gothic} from '../src/auckland/architecture-church-parts.js'
import {stMatthew} from '../src/auckland/architecture-matthew.js'
import {matthewPoint,matthewSteps} from '../src/auckland/architecture-matthew-plan.js'
import {publicFloor} from '../src/auckland/architecture-public-walk.js'

// Both raised mouldings around each lancet should meet on the crown,
// including the narrow slits in the tower and the wide west window.
for(const level of [0,1])for(const [width,height] of [[.326,1.44],[1.545,2.815],[5.874,9.72]]){
  const crowns=new Map()
  const b={level,box(){},face(id,tint,...points){
    for(const p of points.slice(0,4))if(p&&p[2]>.045&&p[1]>height){
      const last=crowns.get(p[2])
      if(!last||p[1]>last[1])crowns.set(p[2],p)
    }
  }}
  gothic(b,1,0,0,width,height,1)
  assert.equal(crowns.size,2)
  for(const [x] of crowns.values())assert(Math.abs(x-1)<1e-6)
}

const {world,area}=district()
area(1019,-689,256)
const id=3972630
const {r}=[...world.houses(1019,-689,32,true)].find(m=>m.id===id)
assert(!stMatthew(null,[id,[1,2,3,4],371]))
assert(!stMatthew(null,[id+1,r[1],r[2]]))

// The central church lives in the city skyline. Read the published
// outline and pass its row through the actual skyline worker.
const path=new URL('../Auckland-data/skyline.js',import.meta.url)
const raw=gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))
const sky=JSON.parse(raw.toString()).skyline.find(([i,j])=>!i&&j===-1)
const row=sky[2].find(t=>t[0]===id)
const {position,owner,index}=blocks([[0,-1,[row]]])
assert(index.every(i=>i<position.length/3))
assert(owner.every((n,i)=>n===(i%2?-12:16)))
function key(x,y,z){return [x,y,z].map(t=>Math.round(t*32)).join(',')}
function points(p,x,z,set){
  assert(p.every(Number.isFinite))
  for(let k=0;k<p.length;k+=3)set.add(key(x+p[k],p[k+1],z+p[k+2]))
}
const controls=[
  [45.36,-.03,59.55],[.15,0,58.53],[13.31,-15.14,56.22],[39.07,10.27,54.7],
  [39.07,-10.34,54.7],[3.86,11.55,48.56],[44.78,-4.98,59.32],[.84,4.49,60.97]
]
// Four separate caps at the 2024 point-cloud peaks, no extra spire.
for(const s of [-1,1])for(const t of [-1,1])controls.push([13.26+s*3.246,11.68+t*3.239,77.94])
function confirm(set){
  for(const [u,v,y] of controls){
    const [x,z]=matthewPoint(u,v)
    assert(set.has(key(x,y,z)),'Missing profile control '+[u,v,y])
  }
}
const far=new Set()
points(position,0,0,far)
confirm(far)
const triangles=[]
for(const level of [0,1,2]){
  const b=new District(world,960,-720,60,level,1)
  assert(stMatthew(b,r))
  const data=b.finish(),set=new Set()
  let n=0
  let dressed=0,lights=0
  for(const {i,p,n:normal,u,id} of data.parts){
    if(id==='ashlar')for(let k=0;k<u.length;k+=2)if(u[k]>512){
      dressed++
      assert(u[k]<1024&&Math.abs(u[k+1]-p[1+3*k/2])<.002)
    }
    if(id==='cathedralGlass')for(let k=0;k<u.length;k+=2){
      lights++
      assert(u[k]>512&&u[k]<1024)
    }
    assert(u.every(Number.isFinite)&&i.every(t=>t<p.length/3))
    for(let t=0;t<p.length;t+=3){
      assert(Math.hypot(normal[t],normal[t+1],normal[t+2])>=124)
      assert(p[t+1]<77.95)
    }
    points(p,960,-720,set)
    n+=i.length/3
  }
  assert(dressed>360)
  if(level<2)assert(lights>240)
  confirm(set)
  triangles.push(n)
  for(const [l,a,t,d,y] of matthewSteps){
    const [x,z]=matthewPoint(l,t)
    assert(set.has(key(x,y,z)))
    assert.equal(publicFloor(...matthewPoint((l+a)/2,(t+d)/2),world),y)
  }
}
triangles.push(index.length/3)
assert(triangles.every((n,i)=>n<[34000,21000,7000,1200][i]))
const b=new District(world,960,-720,60,0,1)
homes(b)
const data=b.finish()
assert(data.parts.some(q=>q.id==='archSlate'))
assert(!data.parts.some(q=>q.id==='urbanGlass'||q.id==='retailGlass'))

const walker=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),
  gardenSteps:{at(){return -Infinity}}
})
let samples=0,rise=0
function walk(line){
  for(const path of [line,line.slice().reverse()]){
    let last=null
    for(let k=1;k<path.length;k++){
      const [u,v]=path[k-1],[a,c]=path[k]
      const count=Math.ceil(Math.hypot(a-u,c-v)*20)
      for(let j=0;j<=count;j++){
        const p=u+j*(a-u)/count,q=v+j*(c-v)/count
        const [x,z]=toVilla(...matthewPoint(p,q))
        const h=walker.floor(x,z,last)
        assert(!walker.blocked(x,z,last),'Blocked at '+[p,q,h+home.alt])
        if(last!=null)rise=Math.max(rise,Math.abs(h-last))
        last=h
        samples++
      }
    }
  }
}
for(const d of [-.27,0,.27]){
  walk([[18.6+d,19.88],[20.72+d,16.51],[20.72+d,13.48+d],[18.074,13.48+d]])
  for(const s of [-1,1])walk([[51.28,s*3.45+d],[47.19,s*3.45+d]])
}
walk([[.5,19.88],[48,19.88],[51.35,15],[51.35,-10]])
for(const [u,v] of [[13.26,11.68],[17,13.47],[20.93,4.5],[46.72,3.43],[47.18,0],[19.93,15.15]]){
  const [x,z]=toVilla(...matthewPoint(u,v))
  assert(walker.blocked(x,z),'Open wall '+[u,v])
}
assert(rise<.251,'Largest rise '+rise)
console.log('St Matthew-in-the-City',{triangles,samples,rise})

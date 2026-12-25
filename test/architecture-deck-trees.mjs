// Test the actual worker transform and each instanced crown mesh. Optional
// argument is the replay from scripts/auckland/lower-decks.py.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {treesIn} from '../src/auckland/forest.js'
import {treePacket} from '../src/auckland/vegetation-packet.js'
import {crown} from '../src/auckland/vegetation-growth.js'
import {within} from '../src/auckland/world.js'
import {lowerDeck} from '../src/auckland/architecture-lower-deck-plan.js'

const {area,world,get}=district()
area(1660,-1100,220)
const sheet=get('1_-1'),plan=lowerDeck(sheet.b.find(q=>q[0]===3973360))
const samples=process.argv[2]?JSON.parse(readFileSync(process.argv[2])).trees:null
const cache=new Map(),trees=[]
const roots=sheet.p.filter(([k,x,z])=>k===11&&x>4000&&x<4900&&z>660&&z<880)
  .map(([,x,z])=>[1200+x*.1,-1200+z*.1]).sort((a,b)=>a[0]-b[0])
assert.equal(roots.length,6)
const obstacles=[]
for(let x=1560;x<=1680;x+=60){
  const b=new District(world,x,-1140,60,0,1)
  treesIn(b)
  obstacles.push(...b.obstacles)
  for(const t of b.crowns){
    assert(![1157320505,1751861796,4258076912].includes(t.key))
    if(t.street==='Fort Street')trees.push({...t,x:t.x+b.ox,z:t.z+b.oz})
  }
}
assert.equal(trees.length,6)
trees.sort((a,b)=>a.x-b.x)
let vertices=0,peakError=0
for(const [i,t]of trees.entries()){
  const {x,z}=t,[x0,z0]=roots[i]
  assert(Math.hypot(x-x0,z-z0)<2.1)
  const [{form,data:a}]=treePacket([t],1)
  const walls=[...world.houses(x,z,7,true)].filter(m=>m.r[6]!==11&&m.r[6]!==13)
  const roads=[...world.segments(x,z,12)].filter(r=>r.k===7||r.k===8)
  let peak=0
  for(const level of [0,1,2])for(const [mesh,material]of crown(form,level,cache)){
    // Exclude the transparent outer margins of the leaf cards.
    const reach=material.startsWith('treeWood')?1:[.984,.941,.836][level]
    const p=mesh.attributes.position.array
    for(let j=0;j<p.length;j+=3){
      const u=p[j],v=p[j+1],k=p[j+2]
      const X=x+reach*(a[0]*u+a[4]*v+a[8]*k),Z=z+reach*(a[2]*u+a[6]*v+a[10]*k)
      const Y=a[13]+a[1]*u+a[5]*v+a[9]*k
      peak=Math.max(peak,Y)
      if(Y<t.y+.153)continue
      vertices++
      for(const e of plan.sides.slice(0,2)){
        const s=(X-e.x)*e.c+(Z-e.z)*e.s,d=(X-e.x)*e.s-(Z-e.z)*e.c
        if(s<0||s>e.w)continue
        assert(d>=0||d< -4,'parking screen')
        assert(d>=e.depth||d<0||Y<=7.27||Y>=7.61,'projecting awning')
      }
      for(const m of walls)assert(!within(m.r[1],X-m.s.x,Z-m.s.z,.1),'nearby building')
      if(Y<t.y+2.45)assert((world.roadAt(X,Z,3,r=>r.k===12)?.d??3)>.4,'walkway')
      if(Y<t.y+4.25)for(const r of roads){
        const dx=X-r.ax,dz=Z-r.az
        const along=Math.max(0,Math.min(r.len,dx*r.tx+dz*r.tz))
        assert(Math.hypot(dx-along*r.tx,dz-along*r.tz)>=r.half-.18,'traffic')
      }
    }
  }
  if(samples){
    const [a,b,n,top,rx,rz]=samples[i]
    assert(Math.hypot(a-x0,b-z0)<.01&&n>20)
    assert(Math.abs(rx-t.rx)<.26&&Math.abs(rz-t.rz)<.26)
    assert(Math.abs(peak-top)<.6)
    peakError+=Math.abs(peak-top)
  }
}
for(const [id]of plan.checks){
  const path=sheet.r.find(q=>q[0]===id)[7]
  for(let j=2;j<path.length;j+=2)for(let i=0;i<=64;i++){
    const t=i/64,x=1200+.05*(path[j-2]*(1-t)+path[j]*t),z=-1200+.05*(path[j-1]*(1-t)+path[j+1]*t)
    if(x<1600||x>1693)continue
    for(const [X,Z,w,d,yaw]of obstacles){
      const c=Math.cos(yaw),s=Math.sin(yaw),u=x-X,v=z-Z
      assert(Math.hypot(Math.max(0,Math.abs(u*c-v*s)-w),Math.max(0,Math.abs(u*s+v*c)-d))>.22)
    }
  }
}
console.log(trees.length,'street trees,',vertices,'clearance checks at three detail levels')
if(samples)console.log('Mean absolute crown top difference',peakError/trees.length)

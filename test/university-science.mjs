// node test/university-science.mjs
// A walk has to clear the actual artwork, handrails, glass and desks as
// well as the collision map. Use the real survey tile at all four LODs.
import assert from 'node:assert/strict'
import {Ray,Vector3} from '../vendor/three/three.module.js'
import {District} from '../src/auckland/batch.js'
import {district} from './district.mjs'
import {world as where,local} from '../src/auckland/university-science-parts.js'
import {scienceBuilding,scienceFloor,scienceBlocked,scienceArcade} from '../src/auckland/university-science.js'
import {campusFloor} from '../src/auckland/university-levels.js'

const {area,world}=district()
area(1726,-386,300)
const routes={
  hiwaNorth:[[-53,-125.94],[4,-125.94]],
  hiwaSouth:[[-52,-123.89],[4,-123.89]],
  weightRoom:[[.84,-72.14],[.84,-105.18]],
  pedestrianLane:[[3,-65.91],[-51.02,-65.96],[-51.02,-96.87],[-49.87,-132.82]],
  science301:[[.49,-59.02],[.49,-43.88]],
  princes:[[-124.63,-72.78],[-117.11,-73.16],[-106.32,-73.24]],
  upperWalk:[[-124.59,-96.48],[-119.54,-96.55],[-119.58,-94.42],[-117.03,-94.41],
    [-114.44,-94.37],[-112.21,-94.36],[-109.76,-94.32],[-98.53,-94.18],[-96.71,-94.18],
    [-93.9,-95.52],[-51.02,-96.92]],
  theatre:[[27.45,-75.27],[32.76,-75.27],[33.05,-59.16]],
  grafton:[local(1826.303,-397.39),local(1841.3,-398.75)],
  albert:[[-124.59,-96.48],[-124.67,-27.65],[-123.65,-22.49],[-119.47,-18.29],[-117.93,-17.24],[-114.85,-16.3]]
}
const blocks=[
  [3973038,96,101],[3973026,84,86],[3973030,84,86],
  [3973036,79,81],[3973034,62,64],[3973032,85,87],[3973028,77,79]
]
const solids=[]
const report=[]
for(const level of [0,1,2,3]){
  let triangles=0,labels=0,lamps=0
  for(const [id,min,max] of blocks){
    const b=new District(world,1200,-1200,1200,level,1)
    if(level===3)b.panel=(color,form,cols,rows,a,p,q,r)=>b.face('urbanGlass',color,a,p,q,r)
    assert(scienceBuilding(b,{id}))
    let high=-Infinity
    const tris=[]
    for(const [type,{p,i,n,u}] of b.batches){
      assert(p.every(Number.isFinite)&&u.every(Number.isFinite),type)
      for(let j=0;j<p.length;j+=3){
        assert(Math.abs(Math.hypot(n[j],n[j+1],n[j+2])-1)<.001,type)
        high=Math.max(high,p[j+1])
      }
      triangles+=i.length/3
      if(level!==0)continue
      const point=k=>new Vector3(p[3*k]+1200,p[3*k+1],p[3*k+2]-1200)
      for(let j=0;j<i.length;j+=3){
        const a=point(i[j]),d=point(i[j+1]),e=point(i[j+2])
        if(Math.min(a.y,d.y,e.y)>50.15)continue
        const low=a.clone().min(d).min(e).addScalar(-.191)
        const top=a.clone().max(d).max(e).addScalar(.191)
        tris.push({a,d,e,low,top,id,type})
      }
    }
    if(level===0)solids.push(...tris)
    // 405 omits the individual exhaust stacks at skyline resolution.
    const low=id===3973026&&level===3?81.65:min
    assert(high>=low&&high<=max,`unexpected roof height ${id} L${level} at ${high}`)
    labels+=b.labels.length
    lamps+=b.canopyLights?.length??0
  }
  report.push({level,triangles,labels,lamps})
}
assert(report[0].lamps>=56)
assert(report[0].labels>=20)
assert(report[0].triangles<124000)
assert(report[3].triangles<11000)
const probe=new Vector3(),ray=new Ray()
let checks=0
for(const [name,route] of Object.entries(routes)){
  for(const way of [route,route.slice().reverse()]){
    let previous=null
    for(let j=1;j<way.length;j++){
      const [a,b]=where(...way[j-1]),[c,d]=where(...way[j])
      const len=Math.hypot(a-c,b-d),count=Math.ceil(len/.071)
      const near=solids.filter(({low,top})=>low.x<Math.max(a,c)&&top.x>Math.min(a,c)&&low.z<Math.max(b,d)&&top.z>Math.min(b,d))
      for(let i=0;i<=count;i++){
        const x=a+(c-a)*i/count,z=b+(d-b)*i/count
        const y=scienceFloor(x,z,previous)??campusFloor(x,z,previous)??(world.terrain(x,z)+.132)
        const context=name+' at '+local(x,z).map(v=>v.toFixed(3))+' y='+y.toFixed(3)
        assert(!scienceBlocked(x,z),context)
        if(previous!==null)assert(Math.abs(previous-y)<.27,context+' after '+previous)
        previous=y
        for(const offset of [-.147,0,.147]){
          const u=x+offset*(d-b)/len,v=z-offset*(c-a)/len
          ray.origin.set(u,y+.209,v)
          ray.direction.set(0,1,0)
          for(const {id,type,a,d,e,low,top} of near){
            if(u>top.x||u<low.x||v>top.z||v<low.z||y+.177>top.y||y+1.849<low.y)continue
            if(ray.intersectTriangle(a,d,e,false,probe)&&probe.y<y+1.849)assert.fail(context+' '+id+' '+type+' at '+probe.y)
          }
          checks++
        }
      }
    }
  }
}
for(const [id,u,v] of [[3973028,-21,-125.94],[3973026,32.77,-75.31],[3973036,-115.31,-73.02]]){
  assert(scienceArcade(id,...where(u,v)))
}
for(const q of [[-20,-124.964],[-111.3,-58.2],[-112.24,-78.79],[44.63,-66.71],[-82.42,-99.3]]){
  assert(scienceBlocked(...where(...q)),String(q))
}
console.log(JSON.stringify({checks,report}))

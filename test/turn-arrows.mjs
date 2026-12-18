// node test/turn-arrows.mjs [--all]
// Exercise the same directed graph and affine transforms as the worker.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {streetNodes} from '../src/auckland/intersection.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {approaches,lanesAcross,markings} from '../src/auckland/streetscape-markings.js'
import {measuredApproach} from '../src/auckland/streetscape-control-survey.js'
import {surveyedTurns,turnCount,turnMask,turnPitch,turnShapes,separatorTail} from '../src/auckland/streetscape-arrows.js'
import {turnRows} from '../src/auckland/streetscape-arrows-data.js'

// The matching directions at Richardson Road come from opposite way
// orders and different lane counts. The north approach has a median.
const examples=new Map([[-606529182,94],[624898975,94],[-150285889,724],[618363244,5796],[612395892,94]])
const all=process.argv.includes('--all')
const {sheet,world}=district()
const pending=new Set(),keys=new Set()
for(let k=0;k<turnRows.length;k+=5){
  const id=turnRows[k]
  if(k)assert(id>turnRows[k-5])
  if(!all&&!examples.has(id))continue
  const x=turnRows[k+1]/10,z=turnRows[k+2]/10
  keys.add(Math.floor(x/1200)+'_'+Math.floor(z/1200))
  pending.add(id)
}
const count={arms:0,extra:0,glyphs:0,combined:0,probes:0,tiles:0}
let minimum=Infinity,margin=Infinity,setback=Infinity

function paint(b){
  const arrows=[],lines=[],stack=[],labels=[]
  let m=[1,0,0,1,0,0],path=[]
  const point=(x,y)=>[m[4]+x*m[0]+y*m[2],m[5]+x*m[1]+y*m[3]]
  const g={
    save(){stack.push(m)},restore(){m=stack.pop()},
    transform(a,b,c,d,x,y){
      m=[m[0]*a+m[2]*b,m[1]*a+m[3]*b,m[0]*c+m[2]*d,m[1]*c+m[3]*d,...point(x,y)]
    },
    scale(x,y){this.transform(x,0,0,y,0,0)},
    translate(x,y){this.transform(1,0,0,1,x,y)},
    rotate(t){this.transform(Math.cos(t),Math.sin(t),-Math.sin(t),Math.cos(t),0,0)},
    beginPath(){path=[]},moveTo(x,y){path.push([x,y])},lineTo(x,y){path.push([x,y])},
    fill(){
      if(this.fillStyle!=='#ff00ff'||!path.length)return
      const mask=turnShapes.findIndex(shape=>path.length===shape.length&&
        path.every(([x,y],i)=>x===shape[i][0]&&y===shape[i][1]))
      if(mask>0)arrows.push({mask,base:point(0,2.24)})
    },
    stroke(){
      if(this.strokeStyle==='#ff00ff'&&this.lineWidth===.112)
        lines.push([point(...path[0]),point(...path.at(-1))])
    },
    setLineDash(){},closePath(){},arc(){},
    fillRect(x,y,w,h){
      if(this.fillStyle==='#ffff00'&&h===8.698)labels.push({p:point(x+w*.5,y+h*.5),m,w,h})
    },
    fillText(){},measureText(){return {width:180}}
  }
  const {paint:draw,places}=markings(b)
  draw(g)
  assert.equal(stack.length,0)
  count.tiles++
  return {arrows,lines,places,labels}
}

const rank=k=>parseInt(k)*128+parseInt(k.split('_')[1])
const near=([x,z],[u,v])=>Math.hypot(x-u,z-v)<.001
const cycle=r=>!(r.flags&6)&&r.k===11
const issues=[]
for(const key of [...keys].sort((a,b)=>rank(a)-rank(b))){
  const nodes=[...streetNodes(sheet(key))].filter(j=>j.gate&&j.branch)
  for(const a of approaches([],nodes)){
    const {e,j,length,distance,axis}=a,id=e.reverse?-e.id:e.id
    if(!pending.has(id))continue
    const code=surveyedTurns(e)
    if(!code)continue
    pending.delete(id)
    assert(!measuredApproach(j,e)&&length>11.3)
    if(examples.has(id))assert.equal(code,examples.get(id))
    assert.equal(surveyedTurns({...e,b:{x:j.x+1,z:j.z}}),0)
    assert.equal(surveyedTurns({...e,width:e.width+.1}),0)
    const road=lanesAcross(e.width,e.n,e.flags,e.name,e.id)
    const n=turnCount(code),lane=turnPitch(road,n),inside=road.single?n*lane*.5:-road.median
    const extra=n>(road.single?road.count:road.count*.5)
    assert(Number.isInteger(n)&&n>=1&&n<=6&&lane>=2.8)
    const mid=axis.at(distance+6.31),point=(p,u,v=0)=>[p.x-u*p.tz-v*p.tx,p.z+u*p.tx-v*p.tz]
    count.arms++
    if(extra)count.extra++
    const emitted=[]
    for(const level of examples.has(id)?[0,1,2]:[1]){
      const b=new District(world,120*Math.floor(mid.x/120),120*Math.floor(mid.z/120),120,level,1)
      emitted.push(paint(b))
    }
    function crossing(x,z,thick){
      for(const c of emitted[0].places){
        const s=Math.abs((x-c.x)*c.tz-(z-c.z)*c.tx)-c.half
        const t=Math.abs((x-c.x)*c.tx+(z-c.z)*c.tz)-c.width/2-(c.kind==='zebra'?1.83:.063)
        const d=Math.max(s,t)-thick
        if(d<.14)issues.push([id,'walkway',x,z,d])
        setback=Math.min(setback,d)
      }
    }
    const u0=-road.left+.17,u1=road.single?-u0:-road.median
    for(let i=0;i<=180;i++)crossing(...point(axis.at(distance),u0+(u1-u0)*i/180),e.flags&128?.162:.225)
    function clear(x,z,thick=0){
      crossing(x,z,thick)
      for(const {p:[u,v],m:[a,b,c,d],w,h} of emitted[0].labels){
        const l=(x-u)*a+(z-v)*b,t=(x-u)*c+(z-v)*d
        if(Math.abs(l)<w*.5+.07&&Math.abs(t)<h*.5+.07)issues.push([id,'transit',x,z])
      }
      const gap=-sealDistance(world,x,z,.7)
      minimum=Math.min(minimum,gap)
      if(gap<.25)issues.push([id,'kerb',x,z,gap])
      if(world.roadAt(x,z,.1,cycle))issues.push([id,'cycle',x,z])
      if(world.blocked(x,z,.1))issues.push([id,'wall',x,z])
      count.probes++
    }
    for(let i=0;i<n;i++){
      const u=inside-lane*(i+.5),mask=turnMask(code,i)
      for(const p of emitted){
        const hit=p.arrows.filter(q=>near(q.base,point(mid,u)))
        assert.deepEqual(hit.map(q=>q.mask),mask?[mask]:[],id+' lane '+i)
      }
      if(mask){
        count.glyphs++
        if(mask&(mask-1))count.combined++
        const shape=turnShapes[mask]
        for(let k=0;k<shape.length;k++){
          const [x0,y0]=shape[k],[x1,y1]=shape[(k+1)%shape.length]
          const steps=Math.ceil(Math.hypot(x1-x0,y1-y0)/.09)
          for(let s=0;s<steps;s++){
            const v=y0+(y1-y0)*s/steps-2.24
            const [x,z]=point(mid,u+x0+(x1-x0)*s/steps,v)
            const p=axis.at(distance+6.31+v)
            margin=Math.min(margin,lane*.5-Math.abs((z-p.z)*p.tx-(x-p.x)*p.tz-u))
            clear(x,z)
          }
        }
      }
      if(extra&&i>0){
        const tail=separatorTail(road,n,lane,i),shift=tail-i*lane
        if(i<n-1&&n===3)assert(Math.abs(tail-i*road.pitch)<.001)
        const separator=d=>point(axis.at(distance+d),inside-lane*i-shift*Math.max(0,(d-10)/5))
        for(let j=0;j<=150;j++)clear(...separator(j*.1),.056)
        for(const p of emitted)
          assert(p.lines.some(([h,t])=>near(h,separator(0))&&near(t,separator(15))))
      }
    }
  }
}
console.log({...count,minimum,margin,setback,misses:pending.size,issues:issues.length})
if(issues.length)console.log([...new Set(issues.map(a=>a.slice(0,2).join('_')))].slice(0,40))
assert(count.arms>=examples.size&&minimum>.25&&margin>.15&&setback>.14)
assert.deepEqual([...pending],[])
assert.equal(issues.length,0)

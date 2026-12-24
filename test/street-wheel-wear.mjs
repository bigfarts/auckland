// node test/street-wheel-wear.mjs
import assert from 'node:assert/strict'
import {finishSources} from './wgsl-finish.mjs'
import {weatherLayer} from '../src/auckland/streetscape-weather.js'

// A single pass per coat prevents overlapping same-class
// segments from darkening a junction or the shared area of two sheets.
const strokes=[],groups=[]
class Canvas{
  getContext(){return this}
  fillRect(){}
  setTransform(){}
  beginPath(){this.count=0;this.points=[]}
  moveTo(x,z){this.points.push([x,z])}
  lineTo(x,z){this.moveTo(x,z);this.count++}
  stroke(){
    groups.push({colour:this.strokeStyle,points:this.points})
    strokes.push([this.lineWidth,this.globalAlpha,this.count])
  }
  translate(){} transform(){} rotate(){} closePath(){} fill(){}
  save(){} restore(){} drawImage(){}
}
const canvas=globalThis.OffscreenCanvas
globalThis.OffscreenCanvas=Canvas
const street={id:101,x:0,z:0,k:7,flags:128,w:8.5,lanes:2,speed:50,p:[0,90,2200,90]}
const main={...street,id:201,k:4}
function layers(items,level=0,tile,details=false){
  strokes.length=groups.length=0
  const region={at:()=>tile}
  const draw=weatherLayer({size:120,ox:0,oz:0,cx:60,cz:60,level,region},items,[])
  if(details)draw(new Canvas())
  assert.deepEqual(strokes.slice(0,4).map(a=>a[1]),[.116,.184,.318,.586])
  return strokes.slice(4)
}
try{
  const base=layers([main]),light=layers([street])
  assert.deepEqual(base,[[1.217,.093,4],[.786,.126,4],[.393,.166,4]])
  assert.deepEqual(light,base.map(([w,a,n])=>[w,.22*a,n]))
  assert.deepEqual(layers([street],1),light)
  assert.deepEqual(layers([street,main]),base.concat(light))
  assert.deepEqual(layers([main,street,street]),base.concat(light.map(([w,a,n])=>[w,a,2*n])))
  for(const other of [{speed:80},{flags:0},{flags:144},{k:5}]){
    assert.deepEqual(layers([{...street,...other}]),base)
  }
  for(const flags of [130,192,961])assert.deepEqual(layers([{...street,flags}]),[])
  assert.deepEqual(layers([{...street,flags:132}]),[])

  // The terminal span crosses short segments. Trim both directions,
  // leave the source untouched and ignore a nearby unrelated marker.
  const road={...street,p:[0,90,75,90,2100,90,2200,90]}
  const tile={x:0,z:0,p:[[8,0,45],[8,1100,45]]}
  const reverse={...road,p:[2200,90,2100,90,75,90,0,90]}
  for(const way of [road,reverse])for(const level of [0,1]){
    assert.deepEqual(layers([way],level,tile),light)
    const xs=groups[4].points.map(q=>q[0])
    assert.deepEqual([Math.min(...xs),Math.max(...xs)],[11.5,98.5])
  }
  assert.deepEqual(road.p,[0,90,75,90,2100,90,2200,90])
  assert.deepEqual(layers([{...street,p:[0,90,204,90]}],0,tile),[])
  assert.deepEqual(layers([street],0,{...tile,p:[[8,0,47],[7,1100,45]]}),light)
  assert.equal(groups[4].points[0][0],0)

  // Collect the actual codes from the slow coats and the detail pass.
  const roads=Array.from({length:12},(_,i)=>({...main,id:main.id+i}))
  // Removing a 10 m terminal segment leaves only 6 m of approach.
  // The last surviving point is an endpoint, not another seam origin.
  const short=roads.map(r=>({...r,p:[0,90,150,90,350,90]}))
  layers(short,0,{...tile,p:[[8,175,45]]},true)
  assert.equal(groups.length,7)
  layers(roads,0,undefined,true)
  const tar=new Set([groups[0].colour,...groups.slice(7).map(g=>g.colour)])
  const wheel=groups[4].colour
  assert.equal(tar.size,2)
  const rgb=hex=>hex.slice(1).match(/../g).map(x=>parseInt(x,16))
  const mix=(a,b,t)=>a.map((v,i)=>Math.round(v*(1-t)+b[i]*t))
  const neutral=[255,0,0]
  const excess=([r,g])=>r+g-255
  const peak=base.reduce((c,[,alpha])=>mix(c,rgb(wheel),alpha),neutral)
  assert(excess(peak)<-10&&excess(peak)>-17)
  for(const hex of tar){
    const code=rgb(hex)
    assert.equal(code[2],0)
    assert.equal(excess(code),0)
    for(let i=0;i<=255;i++){
      const film=mix(neutral,code,i/255)
      assert(Math.abs(excess(film))<=1)
      for(const coat of [film,mix(peak,code,i/255)]){
        assert.equal(coat[2],0)
        for(const alpha of [.3,.5,.91,1]){
          const white=mix(coat,[255,0,255],alpha)
          const yellow=mix(coat,[255,255,255],alpha)
          assert.equal(white[2],yellow[2])
          assert(excess(white)/white[2]<.24)
          assert(excess(yellow)/yellow[2]>.74)
          assert(excess(yellow)-yellow[2]<2)
        }
      }
    }
  }
  for(const {fragment} of finishSources('Auckland roads')){
    assert.match(fragment,/let excess = ids.y - \(1f - ids.x\)/)
    assert.match(fragment,/let tyre = clamp\(-excess, 0f, 0.064f\)/)
    assert.match(fragment,/let swept = clamp\(\(tyre - 0.004f\)/)
  }
}finally{
  if(canvas)globalThis.OffscreenCanvas=canvas
  else delete globalThis.OffscreenCanvas
}
console.log('Wheel wear verified on residential and arterial seal at both levels')

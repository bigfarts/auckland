// node test/street-wheel-wear.mjs
import assert from 'node:assert/strict'
import {weatherLayer} from '../src/auckland/streetscape-weather.js'

// Record only the slow-varying mask. The final details and actual canvas
// are unchanged. A single pass per coat prevents overlapping same-class
// segments from darkening a junction or the shared area of two sheets.
const strokes=[]
class Canvas{
  getContext(){return this}
  fillRect(){}
  setTransform(){}
  beginPath(){this.count=0}
  moveTo(){}
  lineTo(){this.count++}
  stroke(){strokes.push([this.lineWidth,this.globalAlpha,this.count])}
}
const canvas=globalThis.OffscreenCanvas
globalThis.OffscreenCanvas=Canvas
const street={id:101,x:0,z:0,k:7,flags:128,w:8.5,lanes:2,speed:50,p:[0,90,2200,90]}
const main={...street,id:201,k:4}
function layers(items,level=0){
  strokes.length=0
  weatherLayer({size:120,ox:0,oz:0,cx:60,cz:60,level,region:{}},items,[])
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
  for(const other of [{speed:80},{flags:0},{flags:144},{flags:192},{k:5}]){
    assert.deepEqual(layers([{...street,...other}]),base)
  }
  assert.deepEqual(layers([{...street,flags:130}]),[])
  assert.deepEqual(layers([{...street,flags:132}]),[])
}finally{
  if(canvas)globalThis.OffscreenCanvas=canvas
  else delete globalThis.OffscreenCanvas
}
console.log('Wheel wear verified on residential and arterial seal at both levels')

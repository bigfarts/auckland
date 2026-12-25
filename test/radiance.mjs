import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {unpackSky} from '../src/skylight.js'
import {orientSky} from '../src/auckland/sky-transport.js'
import * as T from '../vendor/three/three.module.js'
import {Radiance} from '../src/auckland/radiance.js'
import {regionalSun} from '../src/auckland/daylight.js'
import {parameters,solarVector,skySamples,relight} from '../src/auckland/sky-samples.js'

// Feed an idealised synchronous worker the same paths with and without
// a velocity prediction. A turn or immediate stop must leave the eye
// inside the original update threshold, even at a grid boundary.
function route(options,lookAhead){
  const light=Object.create(Radiance.prototype)
  const colour={value:new T.Vector3(1,1,1)}
  Object.assign(light,{options,worker:{},id:0,
    uniforms:{solarFlux:colour,diffuseFlux:colour,weatherMode:{value:0},nightLevel:{value:0}},
    run(){
      this.centre=this.active.centre
      this.source=this.active.source
      this.active.done()
      this.active=null
    }})
  let x=-174.77,z=2992.41
  for(let j=0;j<16;j++){
    const dx=Math.cos(j*Math.PI/8),dz=Math.sin(j*Math.PI/8)
    const lead=lookAhead?(j%2?20:78):0
    for(let i=0;i<126;i++){
      x+=dx;z+=dz
      light.update(x,z,15,false,dx*lead,dz*lead)
      const {centre,id}=light
      assert(Math.max(Math.abs(x-centre.x),Math.abs(z-centre.z))<8.2)
      light.update(x,z,15)
      assert.equal(light.id,id)
    }
  }
  return light.id
}
for(const option of parameters)assert(route(option,true)<route(option,false))

// Non-depth-writing glazing should change RGB only. At 29.6% opacity
// over a leaf (.6875), ordinary source-over produces .78 in alpha and
// accidentally selects the self-lit surface pass.
for(const premultipliedAlpha of [true,false]){
  const glass=new T.MeshPhongMaterial({transparent:true,depthWrite:false,premultipliedAlpha})
  regionalSun(glass,{})
  assert.equal(glass.blending,T.CustomBlending)
  assert.equal(glass.blendSrc,premultipliedAlpha?T.OneFactor:T.SrcAlphaFactor)
  assert.equal(glass.blendDst,T.OneMinusSrcAlphaFactor)
  assert.equal(glass.blendSrcAlpha,T.ZeroFactor)
  assert.equal(glass.blendDstAlpha,T.OneFactor)
}
for(const options of [{transparent:false},{transparent:true,depthWrite:true},
  {transparent:true,depthWrite:false,blending:T.AdditiveBlending}]){
  const finish=new T.MeshLambertMaterial(options)
  regionalSun(finish,{})
  assert.equal(finish.blending,options.blending??T.NormalBlending)
}
const file=path=>readFile(new URL('../public/assets/'+path,import.meta.url))
const sky={image:{data:unpackSky(gunzipSync(await file('daylight.bin')),4096,2048,true),width:2048,height:1024}}
const wasm=await file('light/diffuse.wasm')
for(const quality of process.argv.includes('--all')?[0,1,2]:[1]){
  const {instance:{exports:q}}=await WebAssembly.instantiate(wasm)
  const {n,h,first,last,below,ratio}=parameters[quality]
  const rays=skySamples(sky,first,last)
  const a=q.prepare(n,h,ratio,below),count=n*n*h
  new Float32Array(q.memory.buffer,a,rays.length).set(rays)
  const grid=l=>new Uint32Array(q.memory.buffer,q.geometry(l),count)
  const fine=grid(0),coarse=grid(1)
  fine.fill(0xff15181b,0,n*n*below);coarse.fill(0xff15181b,0,n*n*below)
  const at=(x,z,y)=>n/2+x+(n/2+z+(below+y)*n)*n
  const bake=(...source)=>{
    const t=performance.now()
    const start=source.length?q.solve_lit(first,last,...source):q.solve(first,last,...solarVector)
    const pixels=new Uint8Array(q.memory.buffer,start,count*16)
    const ms=Math.round(performance.now()-t)
    return (x,z,y,level=0)=>{
      const i=(at(x,z,y)+level*count*2)*4
      const [r,g,b,direct]=pixels.subarray(i,i+4)
      const [mx,mz,my,sky]=pixels.subarray(i+count*4,i+count*4+4)
      return {r,g,b,direct,mx,mz,my,sky,ms}
    }
  }
  const open=bake()(0,0,2)
  assert.ok(open.sky>120&&open.sky<137)
  assert.equal(open.direct,255)
  assert.ok(open.my>120)
  // A red screen should remove incident blue and reflect more red into
  // the observer, a dark enclosure should block most of the sky.
  for(let z=-11;z<=11;z++)for(let y=0;y<14;y++)fine[at(-2,z,y)]=0xfd0505ba
  const wall=bake()(0,0,2)
  assert.ok(wall.r>wall.b&&wall.b<open.b)
  for(let x=-10;x<=10;x++)for(let z=-10;z<=10;z++)fine[at(x,z,7)]=0xfd181818
  const closed=bake()(0,0,2)
  assert.ok(closed.sky<open.sky*.5&&closed.direct===0&&closed.g<open.g*.7)
  fine.fill(0);coarse.fill(0)
  // No colour, sky fraction or direct sun may bleed through a closed
  // box, including the air immediately touching any of its six faces.
  for(let y=1;y<=5;y++)for(let z=-2;z<=2;z++)for(let x=-2;x<=2;x++){
    if(Math.max(Math.abs(x),Math.abs(z),Math.abs(y-3))===2)fine[at(x,z,y)]=0xfd000000
  }
  const shell=bake(0,0,1,1,1,1,1,1,1)
  for(let y=2;y<=4;y++)for(let z=-1;z<=1;z++)for(let x=-1;x<=1;x++){
    const {r,g,b,direct,sky}=shell(x,z,y)
    assert.equal(r+g+b+direct+sky,0,'Light crossed a closed wall')
  }
  assert.equal(shell(0,0,6).direct,255)
  assert(shell(0,0,6).sky>75)
  fine.fill(0)
  for(let x=-10;x<=10;x++)for(let z=-10;z<=10;z++)coarse[at(x,z,8)]=0xfd181818
  // Geometry outside the inner grid must cast down into the inner samples.
  assert.ok(bake()(0,0,1).direct<15)
  // At very low elevations the lateral slab should block both signs
  // of either major axis. The oblique direction also checks plane order.
  fine.fill(0);coarse.fill(0)
  const sunlight=[1,1,1,1,1,1]
  const source=[.84,.43,.16,...sunlight,.15,0]
  const observed=new Float32Array(q.memory.buffer,a,rays.length)
  // DiffuseFlux affects the three channels differently. Preserve
  // transmitted luminance in the coarse and fine grids independently.
  const flux=[1.554,1.632,1.753]
  const energy=rgb=>.2126*flux[0]*rgb[0]+.7152*flux[1]*rgb[1]+.0722*flux[2]*rgb[2]
  for(const [start,end] of [[0,first],[first,first+last]]){
    const total=table=>{
      const rgb=[0,0,0]
      for(let i=start;i<end;i++)if(table[6*i+2]>0){
        for(let j=0;j<3;j++)rgb[j]+=table[6*i+3+j]
      }
      return rgb
    }
    const original=total(rays)
    for(const [cover,night] of [[.15,0],[.259,0],[.426,0],[.933,0],[1,1]]){
      orientSky(observed,rays,first,last,[.13,-.23,.964,1,1,1,...flux,cover,night])
      const cast=total(observed)
      assert.ok(Math.abs(energy(cast)-energy(original))<1e-4)
      if(cover===.933){
        assert.ok(cast[0]>original[0]&&cast[2]<original[2])
        assert.ok(cast[2]/cast[1]>1.16&&cast[2]/cast[1]<1.29)
      }else{
        for(let ch=0;ch<3;ch++)assert.ok(Math.abs(cast[ch]-original[ch])<1e-4)
      }
    }
  }
  const survey=[...solarVector,...sunlight,-1,0]
  assert.equal(relight(source,source),false)
  assert.equal(relight(survey,source),true)
  orientSky(observed,rays,first,last,survey)
  assert.deepEqual(observed,rays)
  for(const [dx,dz] of [[1,.38],[-1,-.27],[-.26,1],[.2,-1]]){
    fine.fill(0)
    const side=Math.abs(dx)>Math.abs(dz)
    for(const depth of [4,5])for(let j=-6;j<=6;j++)for(let y=0;y<=8;y++){
      const x=side?depth*Math.sign(dx):j,z=side?j:depth*Math.sign(dz)
      fine[at(x,z,y)]=0xfde0e0e0
    }
    assert.ok(bake(dx,dz,.061,...sunlight)(0,0,1).direct<4)
    const lit=bake(-dx,-dz,.061,...sunlight)(0,0,1)
    assert.equal(lit.direct,255)
    const blue=bake(-dx,-dz,.061,0,0,1,1,1,1)(0,0,1)
    assert.ok(blue.r<lit.r&&blue.b>=lit.b-1)
  }
  console.log('Quality',quality,Math.round(q.memory.buffer.byteLength/1048576),'MiB')
  console.table({open,wall,closed})
}

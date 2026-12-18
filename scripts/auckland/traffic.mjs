// Create the moving and street-parked LODs from the same CC BY shells
// as the close walk. Run after scripts/import-fleet.mjs.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {MeshoptSimplifier as opt} from 'three/addons/libs/meshopt_simplifier.module.js'
import * as T from 'three'
import {reshapeDoors,coachwork} from '../../src/coachwork.js'
import {curvedGlazing} from '../../src/glass.js'
import {trimInserts} from '../../src/interior.js'
import {runningGear} from '../../src/rims.js'
import {wingMirrors} from '../../src/mirrors.js'
import {cabin} from '../../src/cars.js'
import {driver} from './drivers.mjs'
const dir='public/assets/fleet/'
const input=gunzipSync(readFileSync(dir+'bodies.bin'))
const header=input.readUInt32LE(0),start=4+Math.ceil(header/4)*4+input.byteOffset
const records=JSON.parse(input.toString('utf8',4,4+header))
// Keep only the seven metric profiles at runtime. The full source mesh
// and the cabin generators are build inputs, never a separate scene.
writeFileSync('src/auckland/chassis.json',JSON.stringify(records.map(({parts,...spec})=>spec))+'\n')
const f=(type,[pos,n])=>new type(input.buffer,start+pos,n)
const parts=[],sheets=[]
let offset=0
function append(a){
  const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength),index=offset
  offset+=b.byteLength
  parts.push(b)
  if(offset%4){parts.push(Buffer.alloc(4-offset%4));offset+=4-offset%4}
  return [index,a.length]
}
function assembly(info,stage){
  const position=[],normal=[],uv=[],channel=[],indices=[],metal=[]
  const spans=[]
  let glass,body
  const limits=[[13000,1290,910],[1760,234,187],[368,90,50],[104,34,14]]
  for(const [k,name] of ['body','glass','lights'].entries()){
    const data=info.parts[name]
    const pos=f(Float32Array,data.pos),nor=f(Float32Array,data.normal),coords=f(Float32Array,data.uv)
    let index=f(Uint16Array,data.index)
    if(stage<2&&k<2){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.BufferAttribute(pos,3))
      g.setAttribute('normal',new T.BufferAttribute(nor,3))
      g.setAttribute('uv',new T.BufferAttribute(coords,2))
      g.setIndex(new T.BufferAttribute(index,1))
      if(k===1)glass=curvedGlazing(g)
      else{
        body=g
        if(!stage)index=reshapeDoors(g,info).index.array
      }
    }
    const goal=3*limits[stage][k]
    if(index.length>goal){
      const flags=stage>=2?['Prune','Permissive']:stage>0?['RegularizeLight','Permissive']:[]
      const [simple]=opt.simplify(index,pos,3,goal,stage===1?.029:.125,flags)
      index=simple
    }
    if(stage<2&&k===1)spans.push(indices.length,index.length)
    const pairs=new Map()
    for(const item of index){
      if(!pairs.has(item)){
        pairs.set(item,position.length/3)
        position.push(...pos.subarray(item*3,item*3+3))
        normal.push(...nor.subarray(item*3,item*3+3))
        uv.push(coords[2*item],coords[2*item+1])
        channel.push(k)
        metal.push(255)
      }
      indices.push(pairs.get(item))
    }
  }
  function mesh(g,id,shade=255){
    const origin=position.length/3
    for(let j=0;j<g.index.count;j++)indices.push(origin+g.index.getX(j))
    for(let j=0;j<g.attributes.position.count;j++){
      const p=new T.Vector3().fromBufferAttribute(g.attributes.position,j)
      const n=new T.Vector3().fromBufferAttribute(g.attributes.normal,j)
      position.push(p.x,Math.max(.003,p.y),p.z)
      normal.push(n.x,n.y,n.z)
      uv.push(g.attributes.uv.getX(j),g.attributes.uv.getY(j))
      channel.push(id)
      metal.push(shade)
    }
  }
  const box=(x,y,z,w,h,d,k,shade)=>mesh(new T.BoxGeometry(w,h,d).translate(x,y,z),k,shade)
  function component(g,kind,budget){
    const attrs=g.attributes
    let order=g.index.array
    if(order.length>budget*3){
      const [reduced]=opt.simplify(order,attrs.position.array,3,budget*3,.07,['Permissive','Prune'])
      order=reduced
    }
    const remap=new Map()
    for(const i of order){
      if(!remap.has(i)){
        remap.set(i,position.length/3)
        const p=attrs.position,n=attrs.normal,c=attrs.color
        position.push(p.getX(i),Math.max(.003,p.getY(i)),p.getZ(i))
        normal.push(n.getX(i),n.getY(i),n.getZ(i))
        uv.push(0,0)
        const colour=c?.getY(i)??1
        channel.push(kind===9&&colour>.706?5:kind)
        metal.push(Math.round(Math.min(1,Math.sqrt(colour))*255))
      }
      indices.push(remap.get(i))
    }
  }
  if(stage<2){
    const mat=Object.fromEntries(['cloth','trim','alloy','tyre'].map(k=>[k,new T.MeshBasicMaterial({side:T.DoubleSide})]))
    component(cabin(mat,info,glass).geometry,8,stage?291:2440)
    driver(info,mesh,!!stage)
    if(!stage){
      component(trimInserts(glass,mat.cloth).geometry,8,1643)
      const trim=coachwork(mat,body,{...info,glass},0xffffff)
      if(trim)component(trim.geometry,9,2318)
      for(const item of wingMirrors(mat.trim,info,0xffffff)){
        component(item.geometry,item.name==='Wing mirror'?16:9,668)
      }
      const style=[2,5,4,3,1,0,6][records.indexOf(info)]
      for(const wheel of runningGear(mat,info,style).children){
        const rubber=wheel.material===mat.tyre
        component(wheel.geometry,rubber?11:12,rubber?3992:6144)
      }
    }
  }
  if(stage)for(const z of info.axles)for(const s of [-1,1]){
    const width=Math.min(.255,info.radius*.653)
    const track=info.track*s
    const tyre=info.radius
    const quality=[32,14,9,6][stage]
    const disk=(r,w,x,kind,light=255)=>{
      const g=new T.CylinderGeometry(r,r,w,quality).rotateZ(-Math.PI*.5)
      const depth=track+x*s
      g.translate(depth,tyre,z)
      const a=g.attributes.uv
      for(let j=0;j<a.count;j++){
        const p=new T.Vector3().fromBufferAttribute(g.attributes.position,j)
        a.setXY(j,(p.z-z)/tyre,(p.y-tyre)/tyre)
      }
      mesh(g,kind,light)
    }
    disk(tyre,width,0,7)
    if(stage<2){
      disk(tyre*.648,.048,width*.448,4,240)
      disk(tyre*.56,.012,width*.555,4,79)
    }
  }
  box(0,info.height*.306,0,info.track*1.71,info.height*.211,info.length*.838,3)
  if(stage===1){
    for(const side of [-1,1]){
      const x=(info.track+.16)*side,y=info.height*.612,z=info.length*.205
      box(x,y,z,.223,.116,.137,5)
    }
  }
  if(stage===0){
    const part=info.parts.body
    const surface=new T.BufferGeometry()
    surface.setAttribute('position',new T.BufferAttribute(f(Float32Array,part.pos),3))
    surface.setIndex(new T.BufferAttribute(f(Uint16Array,part.index),1))
    const m=new T.Mesh(surface,new T.MeshBasicMaterial({side:T.DoubleSide}))
    const ix=records.indexOf(info)
    for(const s of [-1,1]){
      const h=s>0?[.52,.474,.54,.663,.52,.53,.66][ix]:[.712,.744,.747,.956,.73,.96,.72][ix]
      const z=[]
      for(const x of [-.18,0,.18])for(const y of [h-.039,h+.041]){
        const cast=new T.Raycaster(new T.Vector3(x,y,5*s),new T.Vector3(0,0,-s))
        const hit=cast.intersectObject(m,false)[0]
        if(hit)z.push(s*hit.point.z)
      }
      if(z.length){
        const at=s*Math.max(...z)
        box(0,h,at+.009*s,.386,.148,.026,3)
        const tag=new T.PlaneGeometry(.359,.125).rotateY(s<0?Math.PI:0).translate(0,h,at+.023*s)
        mesh(tag,6)
      }
    }
  }
  // Keep glass in a separate draw range. The instance matrix and all
  // vertex attributes can be shared by the shell and the paired panes.
  if(spans.length){
    const glass=indices.splice(spans[0],spans[1])
    spans[0]=indices.length
    indices.push(...glass)
  }
  const n=position.length/3
  const count=indices.length/3
  if(n>=65535)throw Error('index overflow')
  const p=Int16Array.from(position,x=>Math.round(x*9500))
  const norm=Int8Array.from(normal,x=>Math.round(Math.max(-1,Math.min(1,x))*127))
  const coord=Uint16Array.from(uv,x=>T.DataUtils.toHalfFloat(x))
  return {spans,p:append(p),n:append(norm),uv:append(coord),part:append(Uint8Array.from(channel)),
    albedo:append(Uint8Array.from(metal)),indices:append(Uint16Array.from(indices)),count}
}
await opt.ready
for(const car of records){
  const tiers=[0,1,2,3].map(k=>assembly(car,k))
  console.log(car.f,tiers.map(a=>a.count))
  sheets.push(tiers)
}
const json=Buffer.from(JSON.stringify(sheets)),h=Buffer.alloc(4+Math.ceil(json.length/4)*4)
h.writeUInt32LE(json.length)
json.copy(h,4)
writeFileSync(dir+'commuters.bin',gzipSync(Buffer.concat([h,...parts]),{level:9}))

// CPU-side builders run in a dedicated worker. Each chunk uses local
// metre coordinates, even on the outer islands 100 km from the origin.
import * as T from '../../vendor/three/three.core.js'
import {Build,V} from '../mesh.js'
import {clamp} from './world-math.js'
const scales={bark:2.4,plaster:2,rock:2,brick:3,siding:2.4,roof:.615,road:4.65,path:2.8,aggregate:2.45,tidalConcrete:1.614}
const materials=new Proxy({compact:true},{
  get(cache,key){
    if(!(key in cache))cache[key]={userData:{tile:scales[key]||1}}
    return cache[key]
  }
})

export class District extends Build{
  constructor(world,x,z,size,level,quality){
    super(null,materials)
    // Streamed geometry has no baked index offsets. Keep legacy cap
    // counts on other builds, including the harbour light field.
    this.trimCapSeams=true
    this.ox=x;this.oz=z;this.size=size
    this.cx=x+size/2;this.cz=z+size/2
    this.level=level;this.quality=quality
    this.region=world
    this.m.makeTranslation(-x,0,-z)
    this.labels=[];this.cars=[];this.crowns=[];this.decor=[];this.parts=[]
    this.obstacles=[]
  }
  ground(x,z){
    const h=this.region.terrain(x,z)
    return this.region.motorways?.cut(x,z,h)??h
  }
  covers(x,z){return x>=this.ox&&z>=this.oz&&x<this.ox+this.size&&z<this.oz+this.size}
  hit(x,z,w,d,angle=0){
    const at=this.worldPoint(x,0,z),e=this.m.elements
    this.obstacles.push([at.x,at.z,w*.5,d*.5,angle+Math.atan2(e[8],e[0])])
  }
  worldPoint(x,y,z){const p=V(x,y,z).applyMatrix4(this.m);p.x+=this.ox;p.z+=this.oz;return p}
  // Build.world is a transformation helper. In this worker, use local()
  // for coordinates after placement and ground() for the elevation.
  local(x,y,z){return V(x,y,z).applyMatrix4(this.m)}
  label(text,x,y,z,w,h,colour=0xffffff,bg=0x195935,mode='street',rise=0){
    const p=this.local(x,y,z),e=this.m.elements
    const row=[text,p.x,p.y,p.z,Math.atan2(e[8],e[0]),w,h,colour,bg,mode]
    if(rise)row.push(rise)
    this.labels.push(row)
  }
  line(ax,ay,az,bx,by,bz,width,depth,col,id='paint'){
    const x=bx-ax,y=by-ay,z=bz-az
    const span=Math.hypot(x,y,z)
    if(span<.001)return
    this.at((ax+bx)/2,(ay+by)/2,(az+bz)/2,Math.atan2(-z,x),()=>{
      this.box(0,0,0,span,width,depth,col,id)
    },0,Math.asin(clamp(y/span,-1,1)))
  }
  flush(){
    for(const [id,b] of this.batches){
      if(!b.i.length)continue
      const count=b.p.length
      const n=new Int8Array(count),c=new Uint16Array(count)
      for(let j=0;j<count;j++){
        n[j]=Math.round(b.n[j]*127)
        c[j]=T.DataUtils.toHalfFloat(b.c[j])
      }
      this.parts.push({id,ramps:b.ramps?Uint32Array.from(b.ramps):null,
        chain:b.chain?Float32Array.from(b.chain):null,lining:b.lining?Float32Array.from(b.lining):null,kerbs:b.kerbs?Float32Array.from(b.kerbs):null,p:Float32Array.from(b.p),n,c,u:Float32Array.from(b.u),
        i:count>65535*3?Uint32Array.from(b.i):Uint16Array.from(b.i)})
    }
    this.batches.clear()
  }
  finish(){
    this.flush()
    return {parts:this.parts,trees:this.crowns,cars:this.cars,labels:this.labels,canopyLights:this.canopyLights,
      gardenSteps:this.gardenSteps,
      solids:this.obstacles,decor:this.decor,x:this.ox,z:this.oz,size:this.size,level:this.level}
  }
}

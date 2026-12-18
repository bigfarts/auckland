import {home} from './archive.js'
import {navigationLamps} from './quay-ferries.js'
import {ferryLayout,kind} from './night-lamps-data.js'

const east=Math.cos(home.angle),north=Math.sin(home.angle)
const signal={red:kind.portSide,green:kind.starboard,mast:kind.masthead,stern:kind.stern}

// The passenger vessel survey uses +X to starboard and -Z towards the
// bow. Keep the four lens positions on precisely the same crossbeams
// as the model. Beam sectors are evaluated against each eye in GLSL.
function layout(f){
  const local={...f,x:0,z:0,c:1,s:0,r:0,y:0}
  const running=navigationLamps(local).map(([x,z,y,colour])=>
    [x,y,z,1,0,-1,signal[colour],.5])
  return {running,cabin:ferryLayout(local)}
}

// Append to the existing canopy and light-core batches. Only the small
// moving ends of their two instance buffers change during each crossing.
function queue(){
  return {data:new Float32Array(512),size:0}
}
function append(q,entries,x,y,z,c,s){
  if(q.size+8*entries.length>q.data.length){
    const grown=new Float32Array(q.data.length*2+8*entries.length)
    grown.set(q.data)
    q.data=grown
  }
  let i=q.size
  const a=q.data
  for(const [u,v,w,h,nx,nz,type,salt] of entries){
    a[i++]=x+c*u-s*w
    a[i++]=y+v
    a[i++]=z+s*u+c*w
    a[i++]=h
    a[i++]=c*nx-s*nz
    a[i++]=s*nx+c*nz
    a[i++]=type
    a[i++]=salt
  }
  q.size=i
}

export function ferryOptics(quality,reach){
  const cache=new WeakMap(),cabin=queue(),running=queue()
  const near=[218,357,482][quality]**2,far=(reach+45)**2
  const result={cabin,running}
  return (vessels,eye)=>{
    cabin.size=running.size=0
    if(!vessels)return result
    for(const {model:f,berthed,path} of vessels){
      if(!f)continue
      const u=f.x-home.x,v=f.z-home.z
      const x=east*u-north*v,z=north*u+east*v,y=f.y-home.alt
      const d=(x-eye.x)**2+(y-eye.y)**2+(z-eye.z)**2
      if(d>far||berthed&&d>near)continue
      // The route retains its hull while the simulation supplies a
      // fresh position and wave height on every tick.
      const key=path?.f??f
      let rows=cache.get(key)
      if(!rows){
        rows=layout(f)
        cache.set(key,rows)
      }
      const c=east*f.c-north*f.s,s=north*f.c+east*f.s
      if(d<near)append(cabin,rows.cabin,x,y,z,c,s)
      if(!berthed)append(running,rows.running,x,y,z,c,s)
    }
    return result
  }
}

import {tracks} from './streetscape-tracks-data.js'

// The quay needs just the measured rail lines to seat wagons. Decoding
// them requires no station geometry, grade models or road network.
const mix=(a,b,t)=>a+(b-a)*t
export function trackIndex(s){
  if(!s)return null
  if(s.trackIndex!==undefined)return s.trackIndex
  return s.trackIndex=decodeTrack(s,0,true)
}

// The skyline worker needs the measured centre lines only. Its first
// pass searches neighbouring sheets for bridge spans without indexing
// every level track in an unused 20 m grid.
export function trackSections(s,required=0){
  return decodeTrack(s,required,false)?.sections
}
function decodeTrack(s,required,indexed){
  const value=tracks[s.i+'_'+s.j]
  if(!value)return null
  const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(value):Uint8Array.from(atob(value),c=>c.charCodeAt(0))
  const data=new DataView(bytes.buffer)
  const grid=indexed?new Map():null,sections=[]
  let off=0
  while(off<bytes.length){
    const id=data.getUint32(off,true),mask=data.getUint8(off+4)
    const count=data.getUint16(off+5,true)
    let u=data.getUint32(off+7,true)*.001
    off+=11
    if(required&&!(mask&required)){off+=8*count;continue}
    let a
    for(let i=0;i<count;i++,off+=8){
      const x=s.x+data.getInt16(off,true)*.05,z=s.z+data.getInt16(off+2,true)*.05
      const y=data.getInt16(off+4,true)*.01,r=data.getInt16(off+6,true)*.0001
      const b={x,z,y,nx:Math.cos(r),nz:Math.sin(r),u}
      if(a){
        const dx=x-a.x,dz=z-a.z,len=Math.hypot(dx,dz)
        if(len<.021)continue
        b.u=u+=len
        const e={id,mask,a,b,dx,dz,len,scale:1/(len*len)}
        sections.push(e)
        if(grid)for(let i=Math.floor((Math.min(x,a.x)-7)/20);i<=Math.floor((Math.max(x,a.x)+7)/20);i++){
          for(let j=Math.floor((Math.min(z,a.z)-7)/20);j<=Math.floor((Math.max(z,a.z)+7)/20);j++){
            const k=i*32768+j
            if(!grid.has(k))grid.set(k,[])
            grid.get(k).push(e)
          }
        }
      }
      a=b
    }
  }
  return {grid,sections}
}

export function trackPoint({a,b},t){
  const nx=mix(a.nx,b.nx,t),nz=mix(a.nz,b.nz,t)
  const f=1/Math.max(.2,Math.hypot(nx,nz))
  return {x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),y:mix(a.y,b.y,t),u:mix(a.u,b.u,t),nx:nx*f,nz:nz*f}
}

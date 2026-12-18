// Inward-moving pedestrian gates. The worker draws each leaf once
// inside its normal street batches. Remember only their vertex ranges.
// There is no object, texture, material or draw call per moving gate.
import {Matrix4,Vector3} from '../../vendor/three/three.module.js'
import {toRegion,home} from './archive.js'

export function mountYard(region,group,data){
  const walks=data.decor.filter(row=>row.kind==='gardenGate')
  if(!walks.length)return
  const lookup=new Map()
  for(const node of group.children){
    const geometry=node.geometry
    if(geometry?.attributes?.position)lookup.set(geometry.attributes.position.array,geometry)
  }
  const active=region.yardGates??=new Set()
  const items=[]
  for(const row of walks){
    const {x,z,tx,tz,rise,pin,pintle}=row
    const parts=[]
    for(const [name,start,end] of row.ranges){
      const part=data.parts.find((v,i)=>i>=row.offset&&v.id===name)
      const g=part&&lookup.get(part.p)
      if(g&&part.p.length>=end)parts.push({g,start,end})
    }
    if(parts.length!==row.ranges.length||!parts.length)continue
    const axis=new Vector3(-tz*rise,1,tx*rise).normalize()
    const pivot=new Vector3(x+tx*pin-tz*pintle-data.x,row.y,z+tz*pin+tx*pintle-data.z)
    items.push({row,parts,pivot,axis,f:0,hold:0})
  }
  active.add(items)
  group.addEventListener('removed',()=>active.delete(items))
}

// Transform the leaf from its original high-precision positions every
// time. Repeated incremental rotations would shrink the packed normals.
// Rotating both about the measured hinge line allows the latch end of
// a gate to rise a few centimetres where the path climbs behind it.
const turn=new Matrix4(),point=new Vector3()
function dirty(attribute,start,count){
  // An off-screen closing movement may be culled for several frames.
  if(!attribute.updateRanges.some(r=>r.start===start&&r.count===count))
    attribute.addUpdateRange(start,count)
  attribute.needsUpdate=true
}
const pack=v=>Math.max(-127,Math.min(127,Math.round(v)))
export function moveLeaf(entry,f){
  const {row,parts,pivot,axis}=entry
  turn.makeRotationAxis(axis,-1.558*row.hinge*f*f*(3-2*f))
  for(const part of parts){
    const {g,start,end}=part,{position,normal}=g.attributes
    // Allocate the saved strip only if the walker actually uses it.
    if(!part.base){
      part.base=position.array.slice(start,end)
      part.direction=normal.array.slice(start,end)
      if(!g.userData.gateRadius){
        if(!g.boundingSphere)g.computeBoundingSphere()
        g.boundingSphere.radius+=1.98
        g.userData.gateRadius=true
      }
    }
    if(f>0){
      const p=position.array,n=normal.array
      for(let i=start;i<end;i+=3){
        point.fromArray(part.base,i-start).sub(pivot).applyMatrix4(turn).add(pivot)
        point.toArray(p,i)
        point.fromArray(part.direction,i-start).applyMatrix4(turn)
        n[i]=pack(point.x)
        n[i+1]=pack(point.y)
        n[i+2]=pack(point.z)
      }
    }else{
      position.array.set(part.base,start)
      normal.array.set(part.direction,start)
      part.base=part.direction=null
    }
    dirty(position,start,end-start)
    dirty(normal,start,end-start)
  }
  entry.f=f
}

export function walkGates(region,dt){
  if(!region?.yardGates?.size||!dt)return false
  const eye=region.view.camera.position
  const [x,z]=toRegion(eye.x,eye.z)
  const y=eye.y+home.alt-1.67
  const before=region.gateEye
  region.gateEye={x,z}
  const du=before?x-before.x:0,dv=before?z-before.z:0
  const time=Math.min(.116,Math.max(0,dt))
  let animate=false,shadow=false
  for(const lot of region.yardGates)for(const entry of lot){
    const {row:r,f}=entry
    const dx=x-r.x,dz=z-r.z
    if(!f&&(Math.abs(dx)>3||Math.abs(dz)>3))continue
    const u=dx*r.tx+dz*r.tz,v=dz*r.tx-dx*r.tz
    let target=false,lower=0
    if(!region.airborne&&Math.abs(y-r.y)<2.41&&Math.abs(u)<(f?.894:.59)&&v> -2.57&&v<1.55){
      const across=dv*r.tx-du*r.tz
      // Avoid opening a gate simply because a pedestrian is walking
      // past it on the pavement. Start a swing on a direct approach.
      const direct=Math.abs(across)>.58*Math.hypot(du,dv)
      if(f>0||direct&&across*v<0||v<.326&&v> -1.428){
        target=true
        entry.hold=.615
        // If a visitor arrives in an opening mid-step, move the leaf
        // ahead of the eye before drawing any of its intermediate poses.
        lower=Math.max(0,1-Math.max(v-.27,-1.39-v,0)/.91)
      }
    }
    if(!target&&entry.hold>0){
      entry.hold=Math.max(0,entry.hold-time)
      target=entry.hold>0
      animate=true
    }
    const next=target?Math.min(1,Math.max(lower,f+time*2.04)):Math.max(0,f-time*1.265)
    if(next===f)continue
    moveLeaf(entry,next)
    animate=true
    if(next===0||next===1)shadow=true
  }
  if(shadow)region.view.refreshSun?.()
  return animate
}

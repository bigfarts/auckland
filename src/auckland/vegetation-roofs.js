// Each pair of adjacent supports bounds a corner of a crown section.
// Reuse the already shipped half-metre profiles at all three distances.
// No tree or building meshes need to be constructed for this test.
import {corners,edges,openingHeight,housePeak} from './roofs.js'
import {surveyedEaves} from './architecture-eaves.js'
import {recoverRoof} from './architecture-recovery.js'
import {within} from './world.js'

const hulls=new WeakMap(),roofs=new WeakMap()
function hull(data){
  let points=hulls.get(data)
  if(points)return points
  points=new Float32Array(data.length*2)
  const step=Math.PI/8,c=Math.cos(step),s=Math.sin(step)
  for(let i=0;i<data.length;i++){
    const u=data[i]/32,v=(data[(i&~15)+((i+1)&15)]/32-u*c)/s
    const a=step*(i&15),x=Math.cos(a),z=Math.sin(a)
    points[2*i]=x*u-z*v
    points[2*i+1]=z*u+x*v
  }
  hulls.set(data,points)
  return points
}

// Evaluate a pitch only after a tip has entered its plan. Match the
// dwelling's corrected eave and the height limit for steep shed gables.
function roof(m){
  let height=roofs.get(m)
  if(!height){
    const outline=corners(m.r[1],m.s),lines=edges(outline)
    if(lines.length<3)return
    const r=surveyedEaves(m.s,recoverRoof(m.r))
    const peak=housePeak(r,outline,lines)
    const surface=openingHeight(r===m.r?m:{...m,r},lines)
    height=(x,z)=>r[2]*.1+Math.min(peak,surface(x,z))
    roofs.set(m,height)
  }
  return height
}

// An L-shaped house has returns on the tree side of the nearest wall.
// In that case measure from the last crossing of the actual outline on
// the ray to this branch. Ring coordinates use local decimetres.
function returnDepth(t,house,u,v){
  const ring=house.r[1],x=(t.x-house.s.x)*10,z=(t.z-house.s.z)*10
  let last=0
  for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
    const a=ring[j]-x,b=ring[j+1]-z
    const dx=ring[i]-ring[j],dz=ring[i+1]-ring[j+1]
    const det=u*dz-v*dx
    if(Math.abs(det)<1e-6)continue
    const f=(a*v-b*u)/det
    if(f<0||f>1)continue
    const cut=(a*dz-b*dx)*.1/det
    if(cut<1&&cut>last)last=cut
  }
  return last?Math.hypot(u,v)*(1-last):0
}

// Accumulate the worst penetration in each half-metre slice of the
// scaffold. A branch in front of a gable or above a pitch is free.
export function roofOverlap(t,axes,data,houses,limit=Infinity){
  const points=hull(data)
  let cost=0,worst=0
  for(const e of houses){
    const {house:m,x,z,room}=e
    for(let j=0;j<=e.high;j++){
      const h=(j+.5)*.5,y=t.y+.055+axes[5]*h
      let deep=0
      for(let i=j*32;i<(j+1)*32;i+=2){
        const u=axes[0]*points[i]+axes[4]*h+axes[8]*points[i+1]
        const v=axes[2]*points[i]+axes[6]*h+axes[10]*points[i+1]
        const a=t.x+u,b=t.z+v
        if(a<m.a+deep||a>m.c-deep||b<m.b+deep||b>m.d-deep)continue
        const gap=u*x+v*z-room
        if(gap<=deep&&(gap>0||m.r[1].length<=8))continue
        if(!within(m.r[1],a-m.s.x,b-m.s.z,.1))continue
        const surface=roof(m)
        if(!surface)continue
        const overlap=surface(a,b)-y+.135
        if(overlap<=deep)continue
        const depth=Math.min(overlap,gap>0?gap:returnDepth(t,m,u,v))
        if(depth<=deep)continue
        deep=depth
        if(depth>worst&&limit===Infinity){
          worst=depth
          const d=gap>0?1:Math.hypot(u,v)
          houses.nx=gap>0?x:u/d
          houses.nz=gap>0?z:v/d
        }
      }
      cost+=deep*deep
      if(cost>=limit)return cost
    }
  }
  return cost
}

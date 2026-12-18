import * as T from '../vendor/three/three.module.js'
import {V,PI,Build} from './mesh.js'
import {seat,rearMirror,bulkhead} from './interior.js'

// Shared cabin geometry is assembled once for each measured chassis in
// scripts/auckland/traffic.mjs and instanced throughout the walk.
export function cabin(mat,info,glass){
  const group=new T.Group(),b=new Build(group,mat)
  const h=info.height,level=h*.53
  const van=info.f==='multivan'
  const front=info.axles[1]+(info.service?.43:0)
  const seatZ=info.service?.782:van?.5:.105
  const dark=0x222325
  b.box(0,level-.037,0,1.52,.091,info.length*.73,dark,'cloth')
  b.box(0,level+.04,front-.542,1.512,.153,.448,0x2a2e31,'cloth')
  for(const x of [-.385,.385]){
    for(const rear of [false,true]){
      if(rear&&(info.f==='pickup'||info.service))continue
      const z=seatZ-(rear?.868:0)
      seat(b,x,level,z,h)
    }
  }
  const centre=V(-.39,level+.162,front-.841)
  for(let i=0;i<22;i++){
    const p=j=>centre.clone().add(V(Math.cos(j*PI/11)*.166,Math.sin(j*PI/11)*.144,Math.sin(j*PI/11)*.073))
    b.pipe(p(i),p(i+1),.018,0x252728,'cloth',.018,5,false)
  }
  b.box(centre.x,centre.y,centre.z,.155,.087,.103,dark,'cloth')
  for(const angle of [0,PI,-PI*.5]){
    b.pipe(centre,centre.clone().add(V(.157*Math.cos(angle),.135*Math.sin(angle),.061*Math.sin(angle))),
      .022,dark,'cloth',.013,6)
  }
  b.pipe(centre,centre.clone().add(V(0,-.076,.351)),.046,dark,'cloth',.081,8)
  rearMirror(b,info,glass)
  if(info.service)bulkhead(b)
  b.flush('Cabin')
  return group.children[0]
}

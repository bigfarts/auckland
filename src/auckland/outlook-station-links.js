// Reuse the same openings, lift boxes and transforms as the walkable
// station. At 300 m the copper bridge screens and angled stair roofs
// read clearly, but individual pickets, signs and luminaires do not.
import {shellDoors,southernLinks} from './station-drury-access.js'

const mid=(a,b)=>(a+b)*.5
const roof=0x797a80,steel=0x6d7175,copper=0x73402d

function bridge(g,d){
  const {l,r,a,b,y}=d,w=r-l,x=mid(l,r)
  const doors=shellDoors(d)
  for(const side of ['l','r']){
    const u=d[side]
    let start=a
    for(const [i,j] of [...doors[side],[b,b]]){
      const n=Math.max(1,Math.ceil((i-start)/7.435))
      for(let k=0;k<n;k++){
        const p=start+(i-start)*k/n,q=start+(i-start)*(k+1)/n
        if(q-p<.048||!g.owns(u,mid(p,q)))continue
        g.panel(copper,[u,y,p],[u,y,q],[u,y+2.69,q],[u,y+2.69,p])
      }
      start=Math.max(start,j)
    }
  }
  for(const z of [a,b])if((z!==a||!doors.a)&&g.owns(x,z))
    g.panel(copper,[l,y,z],[r,y,z],[r,y+2.69,z],[l,y+2.69,z])

  const count=Math.round((b-a)/3.724),span=(b-a)/count
  for(let j=0;j<count;j++){
    const z=a+span*(j+.5)
    if(!g.owns(x,z))continue
    g.box(x,y-.387,z,w+.222,.774,span,0x797a78)
    g.box(x,y+2.935,z,w+.329,.706,span,roof)
  }
}

function stair(g,d,[u,v,h,z,w]){
  const target=u<d.l?d.l:d.r,span=Math.hypot(u-target,v-z)
  const tx=(target-u)/span,tz=(z-v)/span,slope=(d.y-h)/span
  const point=(t,y,k=0)=>[u+t*tx-k*tz,y,v+t*tz+k*tx]
  const n=Math.ceil(span/4.943)
  for(let j=0;j<n;j++){
    const l=j*span/n,r=(j+1)*span/n,t=mid(l,r)
    if(!g.owns(u+tx*t,v+tz*t))continue
    const low=h+slope*l,high=h+slope*r
    g.line(...point(l,low+2.935),...point(r,high+2.935),.668,w+.513,roof)
    for(const k of [-1,1]){
      const a=k*(w*.5+.139)
      g.panel(0x736a60,point(l,h-.662,a),point(r,h-.662,a),point(r,high+.13,a),point(l,low+.13,a))
      g.line(...point(l,low+.115,a),...point(r,high+.115,a),.25,.16,0xb2aea3)
    }
  }
  if(g.owns(u,v))g.line(...point(-1.597,h+2.935),...point(0,h+2.935),.668,w+.513,roof)
}

function lift(g,d,[u,v,h,w,depth]){
  if(!g.owns(u,v))return
  const top=d.y+3.75
  g.block(u,h,v,depth+.17,top-h,w+.17,0x958b7d,steel)
  const face=u<d.l?u+depth*.5:u-depth*.5,edge=u<d.l?d.l:d.r
  if(Math.abs(edge-u)-depth*.5>.29){
    g.line(face,d.y+2.98,v,edge,d.y+2.98,v,.467,w+.228,roof)
    for(const z of [v-w*.5,v+w*.5])
      g.panel(0x73838a,[face,d.y,z],[edge,d.y,z],[edge,d.y+2.78,z],[face,d.y+2.78,z])
  }
}

function gate(g,d,[x,z,y,side,yaw,lanes]){
  if(!g.owns(x,z))return
  const w=(d.name==='Drury'&&side<0?5:lanes)*1.036+4.365
  const c=Math.cos(yaw)*side,s=Math.sin(yaw)*side
  const at=(u,h,v)=>[x+c*u+s*v,y+h,z-s*u+c*v]
  g.line(...at(0,3.545,-3.409),...at(0,3.545,3.409),.328,w+.631,steel)
  for(const i of [-1,1])for(const v of [-1.787,1.787]){
    const u=i*(w*.5-.149)
    g.line(...at(u,-.1,v),...at(u,3.46,v),.218,.238,0x3b4146)
  }
  g.panel(0x334159,at(-w*.5,0,0),at(w*.5,0,0),at(w*.5,.964,0),at(-w*.5,.964,0))
}

export function southernOutlook(g,s){
  if(s.order!==0)return
  const d=southernLinks.find(q=>q.name===s.name)
  if(!d)return
  bridge(g,d)
  for(const row of d.stairs)stair(g,d,row)
  for(const row of d.lifts)lift(g,d,row)
  for(const row of d.gates)gate(g,d,row)
}

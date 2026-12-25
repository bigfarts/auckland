import {frame} from './architecture-frame.js'
import {annexSite,barrelAxis,barrelTop,monoTop} from './architecture-annex-plan.js'

const steel=0x858f94,pale=0xb4babe,dark=0x5c676c,aluminium=0xc7cccb
const low=2.43

function workshop(f,p){
  const deck=[[-67.05,-25.15],[-67.05,-15.62],[-43.52,-15.62],[-43.52,-24.76]]
  const roof=deck.map(([x,z])=>[x,monoTop(x,z),z])
  const underside=roof.map(([x,y,z])=>[x,y-.13,z])
  f.face(p.tone,roof[1],roof[2],roof[3],roof[0],27)
  f.face(dark,underside[0],underside[3],underside[2],underside[1],25)
  const wall=p.trace.map(([x,z])=>[x,monoTop(x,z)-.13,z])
  const foot=wall.map(([x,,z])=>[x,low,z])
  for(let k=0;k<4;k++){
    const j=(k+1)%4
    f.face(steel,underside[k],underside[j],roof[j],roof[k],25)
    // The northern return abuts the Eastport Service Centre.
    if(k!==0)f.face(0x949da0,foot[j],foot[k],wall[k],wall[j],25)
  }
  const z=-16.86
  f.box(-55.33,9.81,-15.63,23.55,.19,.19,dark,steel,true)
  // Shutter details are illustrative. The southern apron is open
  // beneath the 1.24 m eave, including at the downpipes.
  for(const x of [-63.56,-58.12,-52.68,-47.24]){
    f.face(0x636f75,[x-2.31,2.93,z+.022],[x+2.31,2.93,z+.022],
      [x+2.31,8.62,z+.022],[x-2.31,8.62,z+.022],25)
    if(f.far)continue
    f.box(x,8.53,z+.081,4.84,.28,.19,steel,aluminium,true)
    for(const a of [x-2.32,x+2.32])f.box(a,3.15,z+.041,.11,5.43,.14,pale)
    if(f.coarse)continue
    for(let h=3.63;h<8.46;h+=.397){
      f.face(steel,[x-2.26,h,z+.032],[x+2.26,h,z+.032],
        [x+2.26,h+.023,z+.032],[x-2.26,h+.023,z+.032],25)
    }
  }
  if(f.far)return
  for(const x of [-66.48,-44.32]){
    f.line([x,3.14,z+.083],[x,9.65,z+.083],.11,pale)
    f.line([x,9.65,z+.083],[x,9.91,-15.64],.11,pale)
  }
}

function vault(f,p){
  const l=17.33,r=34.61,entry=19.6
  const n=f.far?16:f.coarse?24:48
  const point=(x,t,y=barrelTop(x,t))=>[x,y,barrelAxis(x)+t]
  const z=k=>11.8815*Math.sin((k*2/n-1)*Math.asin(10.09/11.8815))
  // A 2.27 m setback under the western arch is clear at grade. Close
  // only its head, the rear wall and the narrow returns of the skirt.
  for(let k=0;k<n;k++){
    const a=z(k),d=z(k+1)
    f.face(p.tone,point(l,d),point(r,d),point(r,a),point(l,a))
    f.face(0xced1cc,point(r,d,low),point(r,a,low),point(r,a),point(r,d))
    f.face(p.tone,point(l,a,7.59),point(l,d,7.59),point(l,d),point(l,a))
    if(!f.coarse)f.line(point(l,a),point(l,d),.083,aluminium)
  }
  const skirt=(x,t)=>point(x,t,7.59)
  f.face(0x929b9f,skirt(l,-9.89),skirt(entry,-9.89),skirt(entry,9.89),skirt(l,9.89),25)
  const top=p.trace.map(([x,v])=>[x,Math.abs(v-barrelAxis(x))>10?barrelTop(x,v-barrelAxis(x)):7.59,v])
  for(let k=0;k<8;k++){
    if(k===1)continue
    const j=(k+1)%8
    const foot=k=>[top[k][0],low,top[k][2]]
    f.face(k===5?0xa2abae:0xc3c9c6,foot(j),foot(k),top[k],top[j],25)
  }
  for(const t of [-10.09,10.09]){
    f.line(point(l,t),point(r,t),.14,steel)
    f.line(point(l,t,3.14),point(l,t),.171,pale)
  }
  f.line(skirt(l,-10.09),skirt(l,10.09),.14,steel)
  if(f.far)return
  // Steel stiles and a jointed closure behind the lip of the vault.
  for(let k=-4;k<=4;k++){
    const t=k*2.43
    f.line(point(entry-.033,t,3.16),point(entry-.033,t,7.57),.084,pale)
    if(!f.coarse)f.line(point(l-.018,t,7.66),point(l-.018,t,barrelTop(l,t)-.055),.042,0xd4d8d4)
  }
  f.line(point(entry-.044,-9.88,3.64),point(entry-.044,9.88,3.64),.113,dark)
  if(f.coarse)return
  for(const t of [-10.107,10.107]){
    for(let j=1;j<7;j++){
      const x=l+(r-l)*j/7
      f.line(point(x,t,3.1),point(x,t,7.8),.067,aluminium)
    }
    f.line(point(l,t,3.72),point(r,t,3.72),.123,steel)
  }
}

export function terminalAnnex(b,m){
  const p=annexSite.unit(m.r)
  if(!p)return false
  const f=frame(b,annexSite.axis,0)
  if(b.level===1)f.coarse=true
  if(p.barrel)vault(f,p)
  else workshop(f,p)
  return true
}

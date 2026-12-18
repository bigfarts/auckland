// Garden strips attached to the public building model. The hedges
// follow the walking terrain. The bulbs sit inside the brick planters
// and use their own level soil, above the sloped forecourt.
import {hash,jitterSeed} from './world.js'

// Remuera Library, west and east wing. Start/end x,z followed by
// height and planted width. Raised beds provide soil elevation too.
const remuera=[
  [4440.295,2794.357,4432.472,2793.671,1.58,1.19],
  [4421.730,2791.940,4413.714,2791.237,1.48,1.21],
  [4440.215,2789.207,4433.831,2788.647,.41,1.27,82.226,true],
  [4422.072,2787.616,4416.140,2787.095,.41,1.27,82.281,true]
]
function row(site,[ax,az,bx,bz,h,width,soil,bulbs=false]){
  const b=site.block
  const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz)
  const yaw=Math.atan2(-dz,dx),raised=soil!==undefined
  const n=Math.ceil(length/(bulbs?.437:.851)),pitch=length/n
  for(let j=0;j<(bulbs?2:1);j++)for(let i=0;i<n;i++){
    const key=hash(i,j,hash(ax,az,36971))
    const r=jitterSeed(key)
    const t=(i+.5+(bulbs?(j-.5)*.36+r(-.083,.083):0))/n
    const q=bulbs?((j-.5)*.381+r(-.052,.052))*width:0
    const x=ax+dx*t+dz*q/length,z=az+dz*t-dx*q/length
    if(!b.covers(x,z))continue
    const radius=width*(bulbs?r(.232,.271):r(.438,.452))
    const end=raised&&!bulbs&&(i===0||i===n-1)
    b.crowns.push({x:x-b.ox,z:z-b.oz,y:raised?soil-.132:site.elevation(x,z),
      form:bulbs?(key%9?'iris':'lily'):'hedge',
      h:h*(bulbs?r(.98,1.176):raised?r(1.048,1.144):r(1.028,1.054)),
      rx:bulbs?radius:(end?.514:.639)*pitch,rz:radius,
      dx:0,dz:0,yaw:bulbs?r(0,6.283):yaw,light:bulbs?r(6.6,9.6):r(4.37,5.49),
      hue:bulbs?[.932,1.074,.814]:[.693,.771,.714],deck:raised,key})
  }
}

// Birkenhead Library. The planter follows the plan of the timber screen.
// Taller tufts correspond to first returns along the entry elevation.
function birkenhead(site){
  const b=site.block,c=-.663855,s=.7478613,soil=76.292
  const world=(u,v)=>[-1998+c*u-s*v,-4887.35+s*u+c*v]
  row(site,[...world(-18.93,.946),...world(-17.74,.946),.84,.84,soil])
  row(site,[...world(-3.86,1.39),...world(18.704,1.39),.84,1.21,soil])
  const yaw=Math.atan2(-s,c)
  for(const [u,v,form,h,rx,rz] of [
    [-2.964,1.348,'kawakawa',1.519,.778,.531],
    [-1.776,1.497,'kawakawa',1.281,.853,.447],
    [.319,1.44,'nikauYoung',2.912,1.289,1.061],
    [1.204,1.301,'kawakawa',1.379,.927,.485],
    [3.913,1.438,'flax',1.132,.784,.436],
    [6.662,1.492,'ti',3.672,.918,.749],
    [8.379,1.391,'kawakawa',1.221,.784,.493],
    [12.216,1.422,'ti',4.658,1.076,.761],
    [17.253,1.431,'flax',1.458,.829,.494],
    [17.977,1.304,'kawakawa',1.223,.584,.389]
  ]){
    const [x,z]=world(u,v)
    if(!b.covers(x,z))continue
    const key=hash(x,z,13549)
    b.crowns.push({x:x-b.ox,z:z-b.oz,y:soil-.132,deck:true,
      key,form,h,rx,rz,dx:0,dz:0,yaw:yaw+(key&1?Math.PI:0),
      light:6.37+key%7*.399,hue:[.842,.931,.858]})
  }
}

export function civicBeds(site){
  const b=site.block
  if(b.level===2)return
  if(Math.abs(b.cx-4427)<b.size*.5+14&&Math.abs(b.cz-2791)<b.size*.5+5)
    for(const bed of remuera)row(site,bed)
  if(Math.abs(b.cx+1999)<b.size*.5+14&&Math.abs(b.cz+4888)<b.size*.5+16)
    birkenhead(site)
}

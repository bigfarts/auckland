// Te Rito Road. See scripts/auckland/terrace-courts.md. Adapted from
// KartaView 3315465, 25 November 2020, contributor 40982 and Grab,
// CC BY-SA 4.0. Letterbox centres and top levels from 2024 Auckland
// Part 1 laser returns, BA31 2832. Coordinates in the measured wall axes.
import {hash} from './world-math.js'

// [plan stamp, door, left post, right post, letter wall, top, gate, parcel]
const rows=new Map([
  [-827802897, [133450076, 7.19, 1.49, 8.35, 6.25,24.25, 7.32]],
  [-1123767390,[329099551,11.59, 8.35,12.84,10.67,24.31,11.74,-2921534332557]],
  [-1123767389,[1692116517,16.10,12.84,17.32,15.20,24.33,16.26,-2920963907047]],
  [-1123767388,[1419742248,20.62,17.32,21.87,19.66,24.39,20.73,-2920393481537]],
  [-1123767387,[603614349,24.38,21.87,30.72,24.71,24.44,25.77,-2919781112987]]
])
const A=.3836508744924009,B=.923478211167549
const xy=(u,v)=>[-8708.7+A*u-B*v,-6757.4+B*u+A*v]
function local(e,u,v){
  const [x,z]=xy(u,v)
  return [(x-e.cx)*e.nz-(z-e.cz)*e.nx,(x-e.cx)*e.nx+(z-e.cz)*e.nz]
}

export function gatedCourt(group,s){
  const data=rows.get(group.id)
  if(!data||data[0]!==group.stamp)return
  const [,door,left,right,pier,top,entry,parcel]=data
  const {e,base}=s
  if(Math.abs(local(e,door,0)[0]-s.x)>.12||A*e.nz-B*e.nx<.999)return
  const first=!parcel,last=right>30
  const [x,z]=local(e,pier,2.47)
  const wall={x,z,y:top-base,width:.839,depth:.494}
  const panels=[]
  function panel(a,d,c,f,level,close){
    const [x,z]=local(e,a,d),[u,v]=local(e,c,f)
    panels.push({x,z,u,v,y:level-base,close,side:d!==f})
  }
  // Low black uprights on the inner yards. The two ends are screened
  // with close boards. Leave the paths open where gates are uncertain.
  panel(left,2.38,pier-.411,2.38,top-.045,first)
  if(!first)panel(left,2.38,left,last?-.46:-.57,top-.045,false)
  if(last){
    panel(26.39,2.38,right,2.38,24.47,true)
    panel(right,2.38,30.41,-2.45,24.47,false)
  }
  const gate={left,right,pier,entry,door,parcel,panels,last}
  s.court={gate,wall}
}

// Only replace an unmeasured parcel divider if its original endpoints
// still match and the corresponding registered court is installed.
const sideVectors=new Map([...rows.values()].slice(1).map(q=>[q[7],q[3]>30?[39,-17]:[36,-15]]))
export function gatePartition(paths,key,p){
  const v=sideVectors.get(key)
  return v&&Math.round((p.bx-p.ax)*20)===v[0]&&Math.round((p.bz-p.az)*20)===v[1]&&
    paths.some(q=>q.gateParcel===key)
}

export function gateAccess(q){
  const s=q.unit.steps
  const {gate:{entry,door,parcel,last}}=s.court
  const {e,x}=s,d=s.depth+s.count*s.run
  const X=e.cx+e.nz*x+e.nx*d,Z=e.cz-e.nx*x+e.nz*d
  q.entry={x:X,z:Z,y:s.base+s.y-s.count*s.rise,width:s.width,turn:0,
    depth:(X-q.x)*q.nx+(Z-q.z)*q.nz}
  const [bx,bz]=xy(entry,4.82)
  const [ax,az]=last?xy(entry,1.24):[e.cx+e.nz*x,e.cz-e.nx*x]
  q.foot={ax,az,bx,bz,half:.54,drive:false,gateParcel:parcel}
  q.paths.push(q.foot)
  // The corner link is behind a projecting room. Its path must turn
  // behind the last letterbox before returning to the doorway.
  if(last){
    const [u,v]=xy(door,1.24)
    const inner={half:.527,drive:false,joined:true,porch:true,entryPath:q.foot}
    q.paths.push({...inner,ax,az,bx:u,bz:v},
      {...inner,ax:u,az:v,bx:e.cx+e.nz*x,bz:e.cz-e.nx*x})
  }
  return q
}

export function gatePaving(gate,emit){
  const a=gate.left-.052,c=gate.right+.052
  if(!gate.parcel)emit(...xy(-.29,2.35),...xy(a,2.35),...xy(a,4.82),...xy(-.29,4.82))
  emit(...xy(a,2.35),...xy(c,2.35),...xy(c,4.82),...xy(a,4.82))
  return true
}

export function gateScreens(b,s,grade){
  const {panels,pier,left,last}=s.court.gate
  for(const {x,z,u,v,y,close,side} of panels){
    const w=Math.hypot(u-x,v-z)
    const low=Math.min(grade(x,z),grade(u,v))+.177
    b.at(x,0,z,Math.atan2(z-v,u-x),()=>{
      const count=Math.ceil(w/1.76)
      const timber=close?0x4e473f:0x393634
      // The return shares its first post with the street panel.
      for(let i=side?1:0;i<=count;i++){
        const h=y-low+.288
        b.box(w*i/count,y+.041-h*.5,0,.096,h,.096,timber)
      }
      b.hit(w*.5,0,w+.089,.103)
      for(const h of [y-.102,low+.085])b.box(w*.5,h,-.018,w,.062,.047,timber)
      if(b.level&&close)b.box(w*.5,(low+y)*.5,0,w,y-low,.043,timber)
      else{
        const n=Math.ceil(w/(close?.147:b.level?.269:.131))
        for(let i=0;i<n;i++){
          const a=w*(i+.5)/n,h=y-low
          const tone=close&&i%7===1?0x584d42:timber
          b.box(a,y-h*.5,.021,close?w/n-.011:.042,h,.031,tone)
        }
      }
    })
  }
  if(b.level||!b.crowns)return
  function plant(u,i){
    const key=hash(s.e.cx,s.e.cz,137+i)
    const [x,z]=local(s.e,u,1.57+(key%5)*.064)
    const pt=b.local(x,grade(x,z)+.112,z)
    const r=.314+.027*(key%5)
    b.crowns.push({x:pt.x,z:pt.z,y:pt.y,key,form:'hebe',h:.567+(key%9)*.032,
      rx:r,rz:r*.969,light:6.56+(key%5)*.255,dx:0,dz:0,hue:[.883,.922,.782]})
  }
  const n=Math.floor((pier-left-.438)/.592)
  for(let i=0;i<n;i++)plant(left+(pier-left-.438)*(i+.5)/n,i)
  if(last)for(let i=0;i<3;i++)plant(29.11+i*.53,i+n)
}

// Both front bays open into the long room on the downhill return.
// The glass and interior belong to the same building batch. At the
// coarser levels the distant office needs only its usual room shader.
import {contact,counter,finishUV,ink} from './architecture-showroom-room.js'
import {axis} from './architecture-party-plan.js'

const wood=0xc28e54,ash=0xa16d43,china=0xeae9e2,steel=0x494d50
const floor=0xbcbab3,finish='archAisle',top=2.656
const left=v=>1.497+.124*v

function shell(b){
  // Close to the inside of the reveals. The main door is recessed
  // further from the southern boundary than the west corner pane.
  const r=9.71,d=24.59
  const a=[left(.072),.072],c=[4.618,.072],e=[4.618,.271],f=[r,.271]
  const rear=x=>[x,25.022-.05134*x]
  const g=rear(r+.042*d),k=rear(4.618),m=rear(left(24.79))
  const p=([x,v],y=0)=>[x,y,-v]
  const wall=(u,v,tone,lo=0,hi=top)=>{
    b.face(finish,tone,p(u,lo),p(v,lo),p(v,hi),p(u,hi),finishUV(40,2,hi-lo),[.57,.57,.89,.89])
  }
  for(const [l,h,j,q]of [[a,c,k,m],[e,f,g,k]]){
    const w=h[0]-l[0]
    b.face(finish,floor,p(l),p(h),p(j),p(q),finishUV(1,w,d),[1,.885,.739,.81])
    b.face(finish,china,p(q,top),p(j,top),p(h,top),p(l,top),finishUV(3,w,d))
  }
  wall(a,c,steel,-.519,0)
  wall(e,f,steel,-.364,0)
  wall(g,f,0xc3bfb7)
  wall(m,g,ash,0,top)
  wall(f,[9.71,0],steel)
  wall([4.04,.072],[4.75,.271],china)
  counter(b,4.396,top/2,-.306,.712,top,.441,china)
  // The pale beam crosses both black piers, with overhead tracks
  // running the length of the glazed wall.
  for(const v of [7.84,15.59]){
    counter(b,4.39+.061*v,1.264,-v,.454,2.528,.503,ink)
    const w=r-left(v)+.041*v
    counter(b,left(v)+w/2,2.577,-v,w,.16,.341,china)
  }
  counter(b,7.79,2.593,-12.2,.315,.108,23.59,china)
  for(const v of [2.65,6.06,10.17,14.12,18.47,21.51]){
    for(const x of [left(v)+.87,7.396]){
      const y=2.522,t=.076,h=.041
      b.face(finish,0xffeace,[x-t,y,-v-h],[x+t,y,-v-h],
        [x+t,y,-v+h],[x-t,y,-v+h],finishUV(5,.152,.082))
      if(!b.level)b.box(x,y+.057,-v,.164,.112,.09,steel)
    }
  }
}

function pedestal(b,x,v,tone,yaw){
  b.at(x,0,-v,yaw,()=>{
    contact(b,0,0,.387,.218,floor)
    counter(b,0,.751,0,.717,.032,.713,tone)
    b.pipe([0,.017,0],[0,.735,0],.046,ink,'paint',.038,6,false)
    b.pipe([0,0,0],[0,.039,0],.212,ink,'paint',.186,10)
    for(const sign of [-1,1]){
      const t=sign*.542
      counter(b,t,.444,0,.382,.048,.406,tone===wood?ash:steel)
      counter(b,sign*.753,.746,0,.032,.173,.402,tone===wood?ash:steel)
      for(const k of [-1,1]){
        const z=k*.179
        b.line(sign*.77,0,z,sign*.748,.708,z,.022,.02,ink)
        b.line(sign*.329,0,z,sign*.403,.43,z,.022,.02,ink)
      }
    }
  })
}

function windowBar(b){
  // Follow the actual skew of the long glass return.
  b.at(left(5.26)+.319,0,-5.26,-Math.atan(.124),()=>{
    counter(b,0,1.038,0,.487,.048,4.281,wood)
    for(const z of [-1.97,0,1.97])b.box(.126,.507,z,.034,1.014,.042,ink)
    for(const z of [-1.654,-.808,.064,.844,1.636]){
      const x=.594
      b.pipe([x,.697,z],[x,.753,z],.171,ash,'paint',.175,10)
      for(const i of [-1,1])for(const j of [-1,1])
        b.line(x+i*.163,0,z+j*.161,x+i*.092,.697,z+j*.093,.034,.034,wood)
    }
  })
}

// The pots sit against the glass. Bend each blade out from a branch
// and taper the ends to keep the silhouette open at eye height.
function pot(b,x,v,scale){
  const z=-v,h=.453*scale,r=.221*scale
  b.pipe([x,0,z],[x,h,z],r*.813,0x879797,'paint',r,18)
  b.pipe([x,h,z],[x,h+.006,z],r*.931,0x413530,'paint',r*.931,13)
  if(!b.level)for(let i=0;i<38;i++){
    const p=(a,y,k)=>[x+r*k*Math.cos(a),y,z+r*k*Math.sin(a)],a=i*Math.PI/19
    b.face('paint',0x697d79,p(a+.039,0,.814),p(a,0,.814),p(a,h,1.006),p(a+.039,h,1.006))
  }
  for(let j=0;j<3;j++){
    const k=(j-1)*.118*scale,high=[1.132,1.437,.962][j]*scale
    const stem=t=>[x+.033+k*t,h+high*t,z-k*.7*t]
    b.pipe(stem(0),stem(1),.016,0x917356,'paint',.006,6,false)
    for(let i=0;i<9;i+=b.level?2:1){
      const a=i*2.398+j*1.292+v,dx=Math.cos(a),dz=Math.sin(a)
      const [u,y,w]=stem(.424+.072*i)
      const l=(.243+.053*Math.sin(3*a)+.012*j)*scale
      const q=.082-.019*Math.cos(4*a)
      const tilt=.029*Math.sin(a*3)
      const tint=[0x5d7738,0x82904a,0x537437,0x768e41,0x4f652a][(i+j)%5]
      const p=(t,side)=>{
        const edge=Math.sin(Math.PI*t),s=side*q*edge
        return [u+dx*l*t-dz*s,y+.106*edge+t*(.019*i-.092)+edge*side*tilt,w+dz*l*t+dx*s]
      }
      const n=b.level?3:6
      let left=p(0,0),right=left
      for(let t=1;t<=n;t++){
        const a=p(t/n,-1),c=p(t/n,1)
        const strip=t===1?[left,a,c]:t===n?[left,a,right]:[left,a,c,right]
        b.face('paint',tint,...strip)
        b.face('paint',tint,...strip.reverse())
        left=a;right=c
      }
    }
  }
}

function service(b){
  // Brushed case, raised cup rail and serving ledge.
  counter(b,8.493,1.256,-11.647,.604,.407,1.179,steel)
  counter(b,8.46,1.436,-11.647,.676,.067,1.212,china)
  counter(b,8.21,1.217,-11.647,.073,.319,1.244,ink)
  for(const v of [10.489,13.039]){
    b.pipe([8.584,1.052,-v],[8.584,1.341,-v],.123,ink,'paint',.085,8)
    b.pipe([8.584,1.341,-v],[8.584,1.571,-v],.085,0x5d4f46,'paint',.164,8)
  }
  if(b.level)return
  for(const v of [9.758,12.414,14.061]){
    b.pipe([8.284,1.051,-v],[8.284,1.266,-v],.06,china,'paint',.078,7)
    for(const h of [1.183,1.222,1.261])
      b.pipe([8.284,h,-v],[8.284,h+.014,-v],.08,0xc7bbb1,'paint',.08,7,false)
  }
  for(const x of [4.59,6.748]){
    b.line(x,top,-4.191,x,2.073,-4.191,.013,.013,ink)
    b.pipe([x,1.962,-4.191],[x,2.13,-4.191],.048,ink,'paint',.032,7)
    b.pipe([x,1.872,-4.191],[x,1.981,-4.191],.043,china,'archLantern',.049,7)
  }
  b.box(5.669,2.082,-4.191,2.157,.028,.033,ink)
}

function fittings(b){
  // Timber service bar and perpendicular end with a light tiled front.
  contact(b,8.311,-12.061,1.121,10.49,floor)
  counter(b,8.311,.513,-12.061,1.112,.981,10.492,0xd4cfc2)
  counter(b,8.311,1.017,-12.061,1.297,.068,10.61,wood)
  counter(b,8.814,.952,-6.909,2.115,.094,.65,china)
  counter(b,9.284,.435,-6.918,.961,.877,.612,china)
  service(b)
  // The continuous panel and low bench are visible from the lane.
  counter(b,7.47,1.228,-24.284,5.86,2.445,.292,ash)
  counter(b,7.47,.309,-23.883,5.86,.328,.587,ink)
  if(!b.level)for(let i=1;i<9;i++)
    b.box(4.54+i*.651,1.449,-24.127,.016,1.959,.013,0x6a4f36)
  counter(b,5.641,.749,-4.191,2.859,.079,1.131,china)
  for(const x of [4.466,6.791])b.box(x,.372,-4.191,.055,.74,1.02,ink)
  for(const [x,v,tone,angle]of [[3.021,1.419,wood,.052],[5.51,1.394,ink,.117],
    [3.868,9.772,ink,1.436],[4.584,12.1,wood,.162],[4.78,17.255,wood,1.454],[5.409,20.368,ink,.024]])
    pedestal(b,x,v,tone,angle)
  windowBar(b)
  pot(b,2.038,.664,1.042)
  pot(b,3.088,7.823,.925)
}

export function cornerCafe(b){
  if(b.level>1)return
  const [x,z,theta]=axis
  // Leave room for the 132 mm walking surface above sampled terrain.
  b.at(x,22.534,z,-theta,()=>{
    shell(b)
    fittings(b)
  })
}

import {frame} from './architecture-frame.js'
import {binStairs,loadingHouse} from './architecture-silo-steel.js'
import {siloSurvey} from './architecture-silo-plan.js'
import {grainBin} from './architecture-grain.js'
import {cementDome} from './architecture-dome.js'

const tau=2*Math.PI
const steel=0x989c98,rail=0x777e7d,galv=0xbcc0ba,warm=0xe1ded3,offWhite=0xe2e3df
const polar=(a,h,r)=>[Math.cos(a)*r,h,-Math.sin(a)*r]

// Use smooth horizontal normals right up to the seams. The cone and
// shallow bottom hopper have separate hard lips and actual tapered faces.
export function vessel(b,p,twin=false){
  const {x,z,r,lip,peak,neck,start,end}=p
  const f=frame(b,[x,z,0],0)
  const port=p.port
  const n=f.far?(port?18:14):f.coarse?22:r>3?40:32
  const foot=twin?12.62:p.lift
  const body=port?warm:offWhite
  const lower=neck??r
  const top=neck?end:lip
  const tip=twin?lip+.31:peak
  for(let j=0;j<n;j++){
    const a=j*tau/n,g=(j+1)*tau/n
    const at=(u,y,d)=>[x+Math.cos(u)*d,y,z-Math.sin(u)*d]
    const L=(y,d=r)=>at(a,y,d),R=(y,d=r)=>at(g,y,d)
    const normal=t=>({x:Math.cos(t),y:0,z:-Math.sin(t)})
    const A=normal(a),B=normal(g)
    const strip=(y,t,c,u=r,v=u,dim=1,lit=1)=>{
      const l=L(y,u),k=R(y,u),h=R(t,v),d=L(t,v)
      if(f.far)f.face(c,[l[0]-x,y,l[2]-z],[k[0]-x,y,k[2]-z],[h[0]-x,t,h[2]-z],[d[0]-x,t,d[2]-z],25)
      else b.face(twin?'plaster':'metal',c,l,k,h,d,null,[dim,dim,lit,lit],u===v?[A,B,B,A]:null)
    }
    if(!twin){
      strip(foot-Math.min(3.05,(foot-p.base)*.37),foot,0xb5b5ab,.43,r,.59,.76)
    }
    strip(foot,lip,body,r,r,twin?.84:.72,.975)
    if(neck){
      strip(lip,start,0xc4c1b8,r,neck)
      strip(start,end,body,neck,neck,.76,.976)
    }
    f.face(twin?0xadac9f:0xd6d6ce,polar(a,top,lower),polar(g,top,lower),[0,tip,0],null,25)
    if(f.far)continue
    // Rolled rims and horizontal field joints. The thin plate breaks
    // below the headhouse are less pronounced than on the metal bins.
    strip(lip-.107,lip+.022,steel,r+.025,r+.045)
    if(neck)strip(end-.09,end+.018,steel,neck+.022,neck+.035)
    if(!twin)strip(foot-.16,foot+.087,rail,r+.044)
    if(f.coarse)continue
    const steps=twin?18:neck?4:Math.round((lip-foot)/2.45)
    for(let k=1;k<steps;k++){
      const y=foot+(lip-foot)*k/steps
      strip(y-(neck?.072:.027),y+.026,twin?0xc8c6bd:neck?0x8e918c:0xb1b2ac,r+.017)
    }
    if(!twin&&j%(n/8)===0){
      f.line(polar(a,top+.018,lower),polar(a,tip+.018,.04),.044,galv)
    }
  }
  if(twin)return
  if(!f.far){
    b.pipe([x,tip-.062,z],[x,tip+.19,z],.212,steel,'metal',.212,10)
    b.pipe([x,tip+.162,z],[x,tip+.244,z],.289,galv,'metal',.289,10)
  }
  if(port)crown(f,r,lip)
}

function crown(f,r,h){
  if(f.coarse)return
  for(let j=0;j<36;j++){
    const a=tau*j/36,b=tau*(j+1)/36
    for(const y of [h+.54,h+1.01])f.line(polar(a,y,r),polar(b,y,r),.043,steel)
    if(j%2===0)f.line(polar(a,h-.072,r),polar(a,h+1.035,r),.046,rail)
  }
}

function legs(b,p){
  const {x,z,lift:h,r,angle,base}=p
  const f=frame(b,[x,z,angle],0)
  const port=p.port
  const a=port?r-.22:r*.581
  const c=port?.32:.181
  const boot=Math.min(3.05,(h-base)*.37)
  const bottom=h-boot
  for(const v of [-a,a]){
    for(const u of [-a,a]){
      f.line([u,base-.91,v],[u,h+.03,v],c,steel)
      if(!f.far){
        f.box(u,base-.53,v,c+.273,.717,c+.273,0xa39f91)
        f.box(u,base+.187,v,c+.187,.071,c+.187,rail)
      }
    }
    f.line([-a,h-.253,v],[a,h-.253,v],c+.111,rail,c)
    f.line([v,h-.253,-a],[v,h-.253,a],c+.111,rail,c)
    if(f.far)continue
    // Side-only bracing, leaving the central loading axis accessible.
    // The broad encounter shape below it includes the four bearing pads.
    const half=(base+h)*.5
    for(const u of [-a,a]){
      f.line([u,base+.204,v],[0,half,v],c*.437,steel)
      f.line([u,h-.218,v],[0,half,v],c*.437,steel)
      if(!f.coarse)f.line([u,h-1.355,v],[u,h-.307,v*.54],c*.55,galv)
    }
    f.line([-a,half,v],[a,half,v],c*.49,rail)
    b.at(x,0,z,-angle,()=>b.hit(0,v,2*a+c+.27,c+.23))
    if(!f.coarse){
      const side=Math.sign(v),offset=side*(r+.104),u=-.11
      f.line([u,h-.413,offset],[u,p.lip+.02,offset],.123,steel)
      f.line([u,h-.413,offset],[u,h-.413,v],.123,steel)
      for(let y=h;y<p.lip;y+=3.4)f.line([u,y,side*(r-.02)],[u,y,offset],.095,rail)
      f.line([u,p.lip+.02,offset],[u,p.lip+.02,side*(r-.1)],.123,steel)
    }
  }
  if(!f.far){
    f.box(0,bottom-.235,0,.71,.284,.71,rail)
    f.box(0,bottom-.322,0,.503,.118,.457,steel)
    if(port){
      const h0=bottom+.062
      f.line([-a,h0,-a],[a,h0,-a],.22,rail)
      f.line([-a,h0,a],[a,h0,a],.22,rail)
      f.line([-a,h0,-a],[-a,h0,a],.22,rail)
      f.line([a,h0,-a],[a,h0,a],.22,rail)
    }
  }
}

// Eaves, crest and long walls meet on the same seam. Local u is the
// common axis through the two circular drums, +u to the north.
function gable(f,l,r,y,w,lip,peak,col,roof){
  f.box((l+r)*.5,y,0,r-l,lip-y,2*w,col,roof)
  f.face(col,[l,lip,-w],[l,lip,w],[l,peak,0])
  f.face(col,[r,lip,w],[r,lip,-w],[r,peak,0])
  for(const side of [-1,1]){
    const a=side===1?l:r,c=side===1?r:l,z=w*side
    f.face(roof,[a,lip,z],[c,lip,z],[c,peak,0],[a,peak,0],27)
    if(!f.far)f.line([l,lip,z],[r,lip,z],.124,steel)
  }
}

function headhouse(b,p){
  const f=frame(b,[p.x,p.z,p.angle],0)
  const y=p.base-.8
  // The upper envelope includes the west overhang above the service lane.
  f.box(-.03,y,.30,17.7,6.16-y,11.76,0xb4b0a4)
  gable(f,-8.88,8.82,6.16,6.18,13.13,14.64,0xd9d7ce,0xbda175)
  f.box(-11.67,y,0,5.58,10.06-y,6.24,0xb5b1a6)
  f.face(0xbda175,[-14.46,10.06,3.12],[-8.88,13.04,3.12],[-8.88,13.04,-3.12],[-14.46,10.06,-3.12],27)
  f.face(0xc3c0b4,[-14.46,10.06,3.12],[-8.88,10.06,3.12],[-8.88,13.04,3.12])
  f.face(0xc3c0b4,[-8.88,10.06,-3.12],[-14.46,10.06,-3.12],[-8.88,13.04,-3.12])
  vessel(b,p.mate,true)
  vessel(b,p.twin,true)
  gable(f,-8.86,-1.02,36.8,2.81,42.35,p.twin.peak,warm,0xd2cec1)
  gable(f,-1.02,9.08,36.8,2.81,40.04,p.mate.peak,warm,0xc5c2b7)
  f.box(0,36.68,0,10.21,.40,8.96,steel,galv)
  binStairs(b,p.mate,true)
  if(f.far)return
  loadingHouse(b,p,f)
  for(const q of [p.mate,p.twin])crown(frame(b,[q.x,q.z,0],0),q.r,q.lip)
  for(const v of [-1,1]){
    for(const u of [-5,4.29]){
      f.box(u,38.53,v*2.83,.95,.73,.088,0x536367)
      f.box(u,38.44,v*2.88,.087,.861,.05,galv)
    }
    for(const u of [-.15,.16])f.line([u,13.9,v*3.89],[u,36.91,v*3.89],.179,galv)
  }
}

function bridge(f,a,b,w){
  const dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz)
  const point=(t,d,h)=>[a[0]+dx*t-d*dz/length,a[1]+(b[1]-a[1])*t+h,a[2]+dz*t+d*dx/length]
  f.line(a,b,.207,rail,w)
  if(f.far)return
  const n=Math.ceil(length/1.6)
  for(const d of [-w*.48,w*.48]){
    for(let j=0;j<=n;j++)f.line(point(j/n,d,.03),point(j/n,d,1.06),.049,rail)
    for(const h of [.53,1.03])f.line(point(0,d,h),point(1,d,h),.05,steel)
  }
}

function transfer(b){
  const f=frame(b,[3000,8450,0],0)
  bridge(f,[40.85,28.08,23.15],[43.31,28.08,16.65],1.18)
  f.line([40.68,31.84,23.43],[43.40,31.84,16.31],.322,galv,.712)
  for(const point of [[40.9,28.13,23.17],[43.2,28.13,16.62]]){
    f.line(point,[42.07,33.17,19.93],.172,galv)
  }
  bridge(f,[29.97,28.42,9.94],[27.17,28.42,17.75],1.84)
  f.line([29.74,29.83,9.9],[26.6,29.83,18.6],.302,galv,.69)
  bridge(f,[37.4,28.74,24.38],[26.89,28.51,18.13],1.08)
  f.line([36.78,28.36,27.95],[25.85,28.34,28.08],.236,galv)
  // Sloped transfer gallery from the bins to the stepped east shed.
  const A=[37.86,19.43,21.61],B=[69.16,15.69,18.92]
  f.line(A,B,.555,0xd7d5cd,.913)
  f.line([37.86,18.79,21.61],[69.16,15.05,18.92],.201,rail,1.29)
  for(const [x,z,h] of [[49.91,20.39,17.5],[60.12,19.54,16.24]]){
    for(const side of [-1,1]){
      const u=z+1.05*side
      f.line([x,2.34,u],[x,h,z+.532*side],.27,steel)
      if(!f.far)b.hit(x,u,.421,.478)
      if(!f.coarse)for(let y=3.5;y<h-2.4;y+=2.34){
        const w=.95-.44*(y-3.5)/(h-3.5)
        f.line([x,y,z+w*side],[x,y+2.34,z-(w-.093)*side],.103,rail)
      }
    }
    if(!f.far)b.hit(x,z,.228,2.1)
  }
  if(f.coarse)return
  for(const d of [-.63,.63]){
    f.line([A[0],A[1]+.18,A[2]+d],[B[0],B[1]+.18,B[2]+d],.108,steel)
    f.line([A[0],A[1]-.61,A[2]+d],[B[0],B[1]-.61,B[2]+d],.108,rail)
  }
  for(let j=0;j<19;j++){
    const t=j/19,x=A[0]+31.3*t,y=19.43-3.74*t,z=21.61-2.69*t
    for(const d of [-.607,.607])f.line([x,y-.656,z+d],[x+1.655,y-.022,z+d-.142],.071,steel)
  }
}

export function siloStructure(b,m){
  const p=siloSurvey(m.r)
  if(!p)return false
  if(p.dome)return cementDome(b,p)
  if(p.grounded)return grainBin(b,p,m.id)
  if(p.mate)headhouse(b,p)
  else{
    vessel(b,p)
    legs(b,p)
    if(m.id===3932392){binStairs(b,p);transfer(b)}
  }
  return true
}

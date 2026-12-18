// Covered access to Pier 4. One fixed landing, a rolling truss and
// a separate high boarding platform on the floating pontoon.
// https://www.flickr.com/photos/155985502@N05/44058890661
import {p4,rampLevel,bowLevel,pierPiles,gangwayLights,kioskRail} from './quay-pier-access.js'
import {heritageFence} from './quay-kiosk.js'

const silver=0xbfc4c4,rail=0xa5aeb1,steel=0x778487,dark=0x414747
const rubber=0x202326,pile=0x2c2b2b,white=0xe3e5df,warning=0xe5b739
const point=(x,d,y)=>[x,y,-d]

function platform(b,l,r,start,end,height,base,colour){
  const y=height(start),h=height(end)
  const a=[l,y,-start],p=[r,y,-start],q=[r,h,-end],t=[l,h,-end]
  const down=([x,y,z])=>[x,base(y),z],s=[.79,.76,.979,.978]
  if(b.level){
    b.face('landing',colour,a,p,q,t,[l,start,r,start,r,end,l,end])
    for(const [x,z] of [[a,p],[p,q],[q,t],[t,a]])
      b.face('harbourPile',0x777873,down(x),down(z),z,x,null,s)
    b.face('paint',dark,...[t,q,p,a].map(down))
  }else{
    for(const x of [l+.051,r-.051])b.line(x,y+.003,-start,x,h+.003,-end,.006,.095,warning)
  }
}
function safetyRail(b,a,p){
  const [x,y,z]=a,[u,h,v]=p
  const n=Math.ceil(Math.hypot(x-u,z-v)/1.963)
  if(b.level){
    b.line(x,y+1.063,z,u,h+1.063,v,.063,.061,silver)
    b.line(x,y+.083,z,u,h+.083,v,.134,.046,steel)
    for(let j=0;j<=n;j++){
      const s=j/n
      b.box(x+s*(u-x),y+s*(h-y)+.517,z+s*(v-z),.058,1.108,.059,steel)
    }
  }else{
    for(const k of [.308,.495,.682,.863])b.line(x,y+k,z,u,h+k,v,.02,.018,rail)
  }
}
function fixedEnd(b){
  const {axis,half,hinge,shore}=p4
  const l=axis-half,r=axis+half
  platform(b,l,r,-.43,hinge,()=>shore,y=>y-.344,0xafa99a)
  for(const x of [l+.046,r-.046]){
    safetyRail(b,[x,shore,.066],[x,shore,-hinge])
    if(b.level){
      b.pipe([x,-1.26,-hinge+.42],[x,shore-.274,-hinge+.42],.202,pile,'harbourPile',.202,8)
      b.box(x,shore-.208,-hinge+.108,.234,.398,.594,steel)
    }else{
      b.pipe([x-.18,shore-.111,-hinge],[x+.18,shore-.111,-hinge],.098,rail,'paint',.098,10)
      for(const k of [-1,1])b.pipe([x+k*.18,shore-.111,-hinge],[x+k*.222,shore-.111,-hinge],.064,dark)
    }
  }
  if(b.level){
    b.box(axis,shore-.412,-hinge+.42,2.97,.265,.496,steel)
    b.box(axis,shore+.008,-hinge,2.59,.017,.351,silver)
    return
  }
  for(const s of [-1,1])b.at(axis+s*.976,shore,-2.33,s<0?Math.PI:0,()=>{
    b.box(0,.041,0,.218,.082,.292,dark)
    b.box(0,.606,0,.179,1.134,.209,0xe8af09)
    b.box(0,.612,0,.124,1.136,.218,0xf9c12f)
    b.box(0,1.066,.111,.172,.217,.042,0x25333a)
    b.pipe([0,1.046,.128],[0,1.046,.142],.06,0xb4bfc2,'paint',.06,14)
    b.box(0,1.047,.151,.081,.059,.021,0x43777c)
    b.box(0,1.134,.14,.109,.014,.022,0x75bc9e)
    b.box(0,1.175,0,.192,.051,.214,0x222a31)
  })
  b.box(r-.197,shore+1.544,-2.627,.418,.732,.053,0x1d252d)
  b.box(r-.197,shore+.77,-2.659,.036,1.518,.037,0x454d55)
  b.face('pierSign',0xffffff,[r-.399,shore+1.187,-2.597],[r+.006,shore+1.187,-2.597],
    [r+.006,shore+1.902,-2.597],[r-.399,shore+1.902,-2.597],
    [.001,.001,.999,.001,.999,.249,.001,.249])
}

// Braces meet at the sill and roof beams. The handrail is on the
// pedestrian side of the translucent upper wind screens.
function truss(b,x,side){
  const {hinge,roller}=p4
  const n=16,pitch=(roller-hinge)/n
  const pt=(d,y,u=0)=>point(x+u*side,d,rampLevel(d)+y)
  const along=(y,u,w,h,col,id)=>b.line(...pt(hinge,y,u),...pt(roller,y,u),h,w,col,id)
  if(b.level){
    along(-.078,0,.144,.294,silver)
    along(2.267,0,.143,.162,silver)
    along(1.099,-.104,.076,.059,steel)
    for(const [h,v,id,col] of [[.079,.984,'paint',0x9eaaa9],[1.044,2.241,'pierGlass',0x9baeb7]]){
      b.face(id,col,pt(hinge,h,-.057),pt(roller,h,-.057),pt(roller,v,-.057),pt(hinge,v,-.057),
        null,[.67,.67,.945,.945])
    }
  }else{
    along(.977,-.118,.043,.042,silver)
    along(.284,-.108,.039,.039,steel)
    along(.042,-.144,.139,.092,rail)
    for(let j=1;j<=7;j++)along(.093+j*.099,.018,.047,.017,0x829292)
  }
  for(let j=0;j<=n;j++){
    const d=hinge+j*pitch
    if(b.level){
      if(j===0||j===n)b.line(...pt(d,-.076),...pt(d,2.267),.106,.136,silver)
      if(j===n)break
      const a=pt(d,.029),p=pt(d+pitch*.5,2.228),q=pt(d+pitch,.029)
      b.line(...a,...p,.114,.131,rail)
      b.line(...p,...q,.114,.131,rail)
    }else{
      b.line(...pt(d,.047,-.133),...pt(d,1.118,-.133),.059,.048,steel)
      if(j<n){
        const t=d+pitch*.5
        b.line(...pt(t,.077,-.119),...pt(t,2.21,-.119),.045,.039,steel)
        for(const [j,h] of [[0,.077],[.5,2.188]])
          b.box(x+side*.073,rampLevel(d+pitch*j)+h,-d-pitch*j,.027,.163,.214,silver)
      }
    }
  }
}
function canopy(b){
  const {axis,hinge,roller}=p4
  const l=hinge+.697,r=roller+.296
  const p=(i,d,y=0)=>point(axis+1.614*i,d,rampLevel(d)+2.628-.27*Math.abs(i)+y)
  for(const s of [-1,1]){
    if(b.level){
      b.face('membrane',0xadbaba,p(0,l),p(s,l),p(s,r),p(0,r),null,[.984,.838,.838,.984])
      b.line(...p(s,l),...p(s,r),.139,.12,white)
    }else{
      b.line(...p(s*.493,l,-.037),...p(s*.493,r,-.037),.062,.051,rail)
    }
  }
  if(b.level)b.line(...p(0,l),...p(0,r),.093,.092,silver)
  for(let j=0;j<=32;j++){
    if(b.level!==(j===0||j===32?1:0))continue
    const d=l+(r-l)*j/32
    for(const s of [-1,1])b.line(...p(0,d,-.018),...p(s,d,-.018),
      b.level?.205:.117,b.level?.131:.065,b.level?silver:white)
  }
  if(!b.level)for(let j=0;j<gangwayLights.length;j++){
    const y=gangwayLights[j][2],d=6.52+j*4.013
    b.box(axis,y+.059,-d,.144,.092,1.114,steel)
    b.box(axis,y,-d,.118,.036,1.06,0xf1efe8)
  }
}
function gangway(b){
  const {axis,half,hinge,roller,bridge}=p4
  platform(b,axis-half,axis+half,hinge,roller,rampLevel,y=>y-.203,0x878a86)
  for(const s of [-1,1])truss(b,axis+s*(half-.039),s)
  canopy(b)
  if(!b.level){
    b.box(axis,bridge+.006,-roller,2.636,.018,.376,0xadada5)
    for(const s of [-1,1])b.box(axis,bridge+.016,-roller+s*.166,2.594,.005,.041,warning)
    for(let i=0;i<19;i++){
      const d=hinge+.211+i*.911
      b.line(axis-1.365,rampLevel(d)-.237,-d,axis+1.365,rampLevel(d)-.237,-d,.093,.111,dark)
    }
  }
}

function bollard(b,x,d,y){
  if(!b.level){
    b.box(x,y+.034,-d,.326,.068,.589,steel)
    b.box(x,y+.074,-d,.281,.041,.547,dark)
  }
  if(b.level){
    for(const t of [-.141,.141]){
      b.pipe([x,y,-d+t],[x,y+.282,-d+t],.082,0x383c3d,'paint',.089,7)
      b.pipe([x,y+.27,-d+t],[x,y+.306,-d+t],.111,0x3a4041,'paint',.112,7)
    }
  }
}
function pontoon(b){
  const {l,rh,mid,width,root,rise,end,head,low,high}=p4
  const a=mid-width*.5,c=mid+width*.5
  if(b.level){
    platform(b,l,rh,root,head,()=>low,()=>-.39,0xacaaa0)
    platform(b,l,rh,head,end,()=>high,()=>-.39,0x777a79)
    platform(b,a,c,rise,head,bowLevel,y=>y-.118,0x8c918a)
    for(const [x,d] of pierPiles){
      const h=4.163+(d<20?-.134:d>end?.157:0)
      b.pipe([x,-1.16,-d],[x,h,-d],.313,pile,'harbourPile',.313,12,false)
      b.pipe([x,h-.304,-d],[x,h,-d],.324,white,'paint',.324,12,false)
      b.pipe([x,h,-d],[x,h+.482,-d],.326,0xf0efeb,'paint',.021,12)
      if(d<root||d>end)continue
      const y=d>head?high:low
      b.pipe([x,y-.018,-d],[x,y+.177,-d],.427,dark,'paint',.427,10)
      b.pipe([x,y+.158,-d],[x,y+.209,-d],.446,steel,'paint',.446,10)
    }
    for(const [x,s] of [[l,-1],[rh,1]]){
      for(const [from,to,y] of [[root,head,low],[head,end,high]]){
        b.box(x+s*.023,y-.186,-(from+to)*.5,.178,.271,to-from+.072,0x595448,'harbourPile')
        b.box(x+s*.032,y-.053,-(from+to)*.5,.172,.117,to-from+.082,0x85765d,'harbourPile')
      }
      for(let d=root+.15;d<end;d+=2.796){
        const y=d>head?high:low
        b.box(x+.143*s,y*.5-.041,-d,.183,y+.276,.194,rubber,'harbourPile')
        b.box(x+.162*s,y+.069,-d,.139,.199,.184,0x3e4447)
      }
      for(const d of [root+.477,30.25,39.967,44.31,end-.417])bollard(b,x-s*.297,d,d>head?high:low)
    }
  }else{
    for(const [x,s] of [[l,-1],[rh,1]]){
      for(const [from,to,y] of [[root,head,low],[head,end,high]]){
        b.box(x-s*.136,y+.003,-(from+to)*.5,.078,.006,to-from-.062,warning)
        b.box(x-s*.031,y+.017,-(from+to)*.5,.086,.043,to-from-.002,steel)
      }
      for(const d of [root+.477,30.25,39.967,44.31,end-.417])bollard(b,x-s*.297,d,d>head?high:low)
      for(const d of [root+.73,28.83,34.46,40.66,46.86]){
        const y=d>head?high:low
        b.box(x-s*.579,y+.006,-d,.246,.012,.329,steel)
        b.box(x-s*.579,y+.013,-d,.204,.007,.285,0xafb3af)
      }
    }
    for(let i=0;i<14;i++){
      const h=rise+i*(head-rise)/14
      b.box(mid,bowLevel(h)+.008,-h,width-.126,.011,.026,0x969d9a)
    }
  }
  for(const [v,x] of [[a,l],[c,rh]]){
    safetyRail(b,point(v,rise,low),point(v,head,high))
    safetyRail(b,point(v,head,high),point(x,head,high))
    safetyRail(b,point(x,root+.025,low),point(x===l?p4.axis-p4.half:p4.axis+p4.half,root+.025,low))
  }
  safetyRail(b,point(l+.051,end-.082,high),point(rh-.051,end-.082,high))
}

export function pierFour(b){
  const {x,z,r}=p4
  b.at(x,0,z,-r,()=>{
    fixedEnd(b)
    gangway(b)
    pontoon(b)
  })
  heritageFence(b,kioskRail,(x,z)=>3.257+.00394*(x-kioskRail[0]),true)
}

import {stations,groundPoint} from './station-index.js'
import {owns} from './station-metro-kit.js'
import {lift} from './station-frames.js'
import {sign,assistance} from './station-furniture.js'
import {stationStrip} from './night-lamps-strips.js'
import {stationLetters,ticketGates} from './station-entrance-details.js'
import {shellDoors,southernLinks} from './station-drury-access.js'
import {canopyDetails,entryColumn,openFoyer,westernEquipment} from './station-franklin-gates.js'
import {westCourt} from './station-paerata-court.js'

const ink=0x272b34,blue=0x172942,steel=0x616569,silver=0xb7b9b7,steelGrey=0x939999
const warm=0xc8b8a5,roof=0x969796,white=0xe2dfd6,orange=0xf35c19,copper=0xab5b37
const mid=(a,b)=>(a+b)*.5,pi=Math.PI

// A 0.6 m solid skirt excludes rain splash below the copper screens.
// Posts frame shorter leaves at the lift and stair junctions.
function leaves(b,x,z,y,length,yaw,main=false){
  if(length<.048)return
  b.at(x,y,z,yaw,()=>{
    const n=Math.max(1,Math.round(length/1.039)),c=length*.5
    b.box(c,.079,0,length,.147,.194,steel,'metal')
    b.box(c,.418,0,length,.553,.077,0x9e5235,'metal')
    b.box(c,2.679,0,length,.109,.106,copper,'metal')
    b.face('stationCopper',0xbc6f45,[0,.678,0],[length,.678,0],[length,2.719,0],[0,2.719,0],
      [0,0,length/4.11,0,length/4.11,1,0,1])
    for(let j=0;j<=n;j++){
      const u=length*j/n
      b.box(u,1.398,0,.043,2.623,.095,0x904827,'metal')
      if(!(j%4)||j===n){
        b.box(u,1.431,(main?1:-1)*.087,.13,2.839,.126,ink,'metal')
      }
      if(!b.level){
        for(const h of [.265,.613,1.36,2.46]){
          b.box(u,h,0,.057,.019,.11,silver,'metal')
        }
      }
    }
  })
}
function bridge(b,s,d){
  const {l,r,a,b:c,y}=d,w=r-l,x=mid(l,r),doors=shellDoors(d)
  // Split at door jambs so the side panel never closes a passage.
  for(const side of ['l','r']){
    const u=d[side],openings=doors[side]
    let start=a
    for(const [i,j] of [...openings,[c,c]]){
      const n=Math.max(1,Math.ceil((i-start)/7.435))
      for(let k=0;k<n;k++){
        const p=start+(i-start)*k/n,q=start+(i-start)*(k+1)/n
        if(owns(b,s,u,mid(p,q)))leaves(b,u,p,y,q-p,-pi*.5,side==='r')
      }
      start=Math.max(start,j)
    }
  }
  for(const z of [a,c])if((z!==a||!doors.a)&&owns(b,s,x,z)){
    leaves(b,l,z,y,w,0,z===a)
    b.box(x,y+2.91,z,w+.214,.691,.174,roof,'metal')
  }
  const count=Math.round((c-a)/3.724)
  for(let j=0;j<count;j++){
    const span=(c-a)/count,z=a+span*(j+.5)
    if(!owns(b,s,x,z))continue
    b.box(x,y-.524,z,w+.219,.499,span,0xb4b5af,'pierFace',.538)
    b.box(x,y+3.07,z,w+.329,.334,span,roof,'metal')
    b.box(x,y+2.788,z,w+.081,.237,span,white,'paint')
    for(let u of [l,r]){
      b.box(u,y+2.941,z,.273,.696,span,steelGrey,'metal')
      b.box(u,y-.307,z,.211,.627,span,0x878886,'metal')
      b.box(u,y-.629,z,.274,.064,span,0xb9b8b2,'metal')
      if(!b.level){
        b.box(u,y+2.962,z-span*.5,.279,.683,.016,steel,'metal')
        b.box(u+(u===l?.696:-.696),y+2.666,z,.012,.014,span,0xc3c1b8)
        b.box(u,y+2.616,z,.277,.079,span,ink,'metal')
      }
    }
    if(b.level<2){
      b.box(x,y+2.663,z-span*.5,w-.104,.014,.018,0xbebcb4)
      b.pipe([x,y+2.669,z],[x,y+2.624,z],.137,steel,'metal',.115,12)
      stationStrip(b,x,y+2.612,z,.134,.021,.126,0xfff1d9,y,true)
      if(!b.level){
        b.box(x,y-.776,z-span*.5,w+.196,.108,.158,steelGrey,'metal')
        for(let i=-1;i<=1;i++)b.box(x+i*w*.377,y+3.249,z,.048,.063,span,0xb3b6b7,'metal')
      }
    }
  }
  for(let i=0;i<d.stairs.length;i++){
    const [u,,,v]=d.stairs[i],left=u<l
    const edge=left?l:r
    if(!owns(b,s,edge,v))continue
    b.at(edge+(left?.18:-.18),y+2.332,v,left?pi*.5:-pi*.5,()=>{
      b.box(0,0,0,2.098,.395,.106,blue,'metal')
      sign(b,'name','Platform '+(i+1),0,0,0,.056,1.957,.371)
      for(const k of [-1,1])b.box(k*.88,.261,0,.042,.211,.043,ink,'metal')
    })
  }
  // A broad marker on both track faces is visible from the street
  // and down the platform, above the wire rather than on the parapet.
  for(let i=0;i<2;i++){
    const v=d.name==='Drury'?(i?-8.8:-2.27):(i?-19.15:-12.11)
    for(const u of [l,r])if(owns(b,s,u,v)){
      b.at(u+(u===l?-.208:.208),y+.703,v,u===l?-pi*.5:pi*.5,()=>{
        b.box(0,0,0,1.227,1.158,.119,blue,'metal')
        sign(b,'number','',i+1,0,0,.061,1.14,1.091)
        if(b.level<2)b.box(0,.601,-.05,1.284,.082,.217,ink,'metal')
      })
    }
  }
  if(d.name==='Paerata'){
    for(const z of [-33.12,-43.51]){
      if(!owns(b,s,x,z))continue
      const ground=b.ground(...groundPoint(s,x,z))
      const h=y-ground-.603
      b.box(x,y-.897,z,w-.214,.376,.651,0x958f87,'pierFace')
      if(h>.1)b.box(x,ground+h*.5-.198,z,.841,h+.446,.921,0xaca69a,'pierFace',.52)
    }
  }
}

// Sloping zinc standing-seam covers and the triangular ribbed infill
// below each stair. The galvanised rails and treads come from flights().
function stair(b,s,d,row){
  const [u,v,h,z,width]=row,target=u<d.l?d.l:d.r
  const span=Math.hypot(u-target,v-z),rise=d.y-h,half=width*.5+.139
  const tx=(target-u)/span,tz=(z-v)/span,slope=rise/span
  const ownsAt=t=>owns(b,s,u+tx*t,v+tz*t)
  const n=Math.ceil(span/4.943),run=span/n
  b.at(u,h,v,-Math.atan2(tz,tx),()=>{
    for(let j=0;j<n;j++){
      const l=j*run,r=l+run,x=mid(l,r)
      if(!ownsAt(x))continue
      const low=slope*l,high=slope*r,y=slope*x
      const beam=(z,h,t,w,col)=>b.line(l,low+h,z,r,high+h,z,t,w,col,'metal')
      beam(0,3.064,.325,2*half+.235,roof)
      beam(0,2.857,.102,2*half,white)
      if(b.level<2){
        for(let k=-5;k<=5;k++)beam(k*.24,3.252,.057,.048,0xb2b2ad)
        b.box(x,y+2.763,0,.182,.18,1.098,ink,'metal')
        stationStrip(b,x,y+2.661,0,.126,.032,.985,0xffefd8,h+y)
      }
      for(let side of [-1,1]){
        const depth=side*half
        beam(depth,2.93,.703,.166,steelGrey)
        beam(depth,2.63,.097,.178,ink)
        beam(depth,.127,.305,.117,silver)
        beam(depth,-.117,.423,.138,warm)
        const a=[l,-.662,depth],c=[r,-.662,depth],e=[r,high+.13,depth],g=[l,low+.13,depth]
        if(side<0)b.face('metal',0x988d7e,g,e,c,a)
        else b.face('metal',0x988d7e,a,c,e,g)
        if(b.level>1)continue
        const m=b.level?13:32
        for(let k=0;k<m;k++){
          const t=l+run*(k+.5)/m
          const level=t*slope-.119
          b.box(t,level*.5-.206,depth+side*.029,.061,level+.49,.072,0xb3a99e,'metal')
        }
        const p=l+.411
        b.box(p,p*slope+1.328,depth,.213,2.914,.223,ink,'metal')
        b.box(p,p*slope+2.477,depth,.243,.182,.271,steel,'metal')
        if(!b.level){
          b.box(l,low+2.896,depth,.016,.674,.179,steel,'metal')
          b.box(p,p*slope+.388,depth,.24,.337,.254,steelGrey,'metal')
        }
      }
    }
    if(ownsAt(-.74)){
      b.box(-.763,3.066,0,1.736,.325,half*2+.234,roof,'metal')
      b.box(-.763,2.835,0,1.726,.145,half*2+.175,white,'paint')
      for(const side of [-1,1])b.box(-.76,2.927,side*half,1.689,.672,.167,steelGrey,'metal')
      b.box(-1.597,2.929,0,.16,.673,half*2+.162,steelGrey,'metal')
      b.at(-1.218,2.346,0,-pi*.5,()=>{
        if(d.name==='Paerata'&&v> -14){
          b.box(0,0,0,2.821,.508,.167,blue,'metal')
          sign(b,'franklin','stairs',2,0,0,.086,2.804,.497)
        }else{
          b.box(0,0,0,2.194,.472,.167,blue,'metal')
          sign(b,'name','↑   Platforms',0,0,0,.086,2.079,.455)
        }
        for(const side of [-1,1])b.box(side*.944,.344,0,.037,.242,.041,ink,'metal')
      })
    }
  })
}

function tower(b,s,d,row){
  const [x,z,base,w,depth]=row
  if(!owns(b,s,x,z))return
  const left=x<d.l,yaw=left?pi*.5:-pi*.5
  lift(b,x,z,base,d.y,yaw,{color:0xada598,w,d:depth})
  const h=d.y-base+3.657
  b.at(x,base,z,yaw,()=>{
    for(let i=0;i<4;i++)b.at(0,0,0,i*pi*.5,()=>{
      const outer=(i%2?w:depth)*.5+.071,across=i%2?depth:w
      if(i!==0){
        b.box(0,h*.5-.073,outer,across+.08,h+.327,.146,warm,'metal')
        if(b.level<2){
          const m=b.level?8:19
          for(let k=0;k<m;k++)
            b.box((k+.5-m*.5)*across/m,h*.5,outer+.076,.034,h,.048,0xc8c3b7,'metal')
          b.box(0,2.159,outer+.086,across+.166,.031,.055,0x716b64,'metal')
        }
      }
      b.box(0,h-.277,outer,across+.173,.67,.168,warm,'metal')
      b.box(0,h+.036,outer,across+.236,.114,.193,steelGrey,'metal')
      b.box(across*.5,h*.5,outer,.107,h,.133,0xaba79b,'metal')
    })
    b.box(0,h+.041,0,w+.165,.112,depth+.152,0x8d9090,'metal')
    if(b.level<2)b.box(0,h+.142,0,w*.58,.133,depth*.273,steel,'metal')
    const passage=Math.abs((left?d.l:d.r)-x)-depth*.5
    if(passage>.29){
      const z=depth*.5+passage*.5
      b.box(0,d.y-base+2.979,z,w+.228,.467,passage+.204,roof,'metal')
      for(let side of [-1,1]){
        b.box(side*w*.5,d.y-base+1.714,z,.057,1.913,passage,0xa8bccb,'screenGlass')
        b.box(side*w*.5,d.y-base-.18,z,.117,.439,passage,steelGrey,'metal')
      }
    }
  })
}

function modernGate(b,s,d,row){
  const [x,z,y,side,yaw,lanes,closed]=row
  if(!owns(b,s,x,z))return
  const w=lanes*1.036+4.365,half=w*.5
  b.at(x,y,z,(side<0?pi:0)+yaw,()=>{
    b.box(0,3.608,0,w+.631,.202,6.818,steelGrey,'metal')
    b.box(0,3.461,0,w+.284,.139,6.53,white,'metal')
    b.box(0,3.283,0,w+.217,.135,.238,ink,'metal')
    // Both new entrances have free-standing white letters on a single
    // sill, with a round projecting rail badge at its left-hand end.
    const paerata=s.name==='Paerata'
    const len=paerata?2.659:2.087,left=-len*.5-.174,right=.407+len*.457
    stationLetters(b,s.title,.379,4.165,3.046,0,len,.827,false)
    sign(b,'badge','',0,left-.018,4.167,3.17,.939,.939)
    b.pipe([left,4.167,3.026],[left,4.167,3.162],.411,steel,'metal',.411,b.level?12:32)
    b.box((left+right)*.5,3.94,3.067,right-left,.065,.077,steel,'metal')
    for(const u of paerata?[left+.047,.085,right-.222]:[left+.111,right-.265]){
      b.box(u,3.814,3.068,.052,.261,.067,steel,'metal')
    }
    for(let i of [-1,1]){
      b.box(i*half,3.367,0,.134,.093,6.586,ink,'metal')
      b.box(0,3.369,i*3.141,w,.091,.14,ink,'metal')
      for(let j of [-1,1]){
        const u=i*(half-.149),v=j*1.787
        if(j>0&&paerata&&!closed){
          entryColumn(b,i<0?-2.892:u,v)
          continue
        }
        b.box(u,1.667,v,.184,3.369,.173,0x452b25,'metal')
        if(b.level<2){
          for(let k=0;k<7;k++){
            const h=k*.451+.163
            for(let n of [-1,1]){
              b.line(u+n*.067,h+.121,v+.091,u,h,v+.091,.021,.012,white)
              b.line(u+n*.067,h+.121,v+.091,u,h+.239,v+.091,.021,.012,white)
            }
          }
          b.box(u,.084,v,.282,.158,.274,steel,'metal')
        }
      }
      for(let j of [-1,0,1]){
        const u=j*(half-.988),v=i*2.456
        b.box(u,3.349,v,1.311,.123,.232,ink,'metal')
        if(b.level<2)stationStrip(b,u,3.275,v,1.269,.051,.171,0xfff3dc,y)
      }
    }
    canopyDetails(b,half)
    if(closed){westernEquipment(b);return}
    if(s.name==='Paerata'){openFoyer(b);return}
    ticketGates(b,0,0,0,0,lanes,true)
    const u=lanes*.518+1.037
    b.at(-u,0,.289,0,()=>assistance(b))
    b.box(-u+.655,.931,.272,.413,1.826,.645,0x1469a2,'metal')
    b.box(-u+.655,1.812,.272,.428,.107,.685,0xf6c518)
    b.box(u,1.112,-.515,1.576,2.232,1.783,blue,'metal')
    b.box(u,1.562,.39,1.382,.959,.081,0x294251,'metal')
    b.box(u,1.074,.478,1.512,.105,.361,silver,'metal')
    if(b.level<2){
      b.box(u,1.565,.451,.077,.983,.063,silver,'metal')
      b.box(u,1.557,.455,1.402,.059,.065,silver,'metal')
      b.box(u,2.072,.411,1.563,.058,.147,white)
      b.box(half+.144,.919,1.667,.246,1.834,.261,orange,'metal')
      sign(b,'help','',0,half+.143,.792,1.803,.219,1.372)
      sign(b,'helpHead','',0,half+.143,1.645,1.803,.234,.237)
    }
    for(let i of [-1,1]){
      b.box(i*1.67,2.993,0,.068,.538,.078,steel,'metal')
    }
    b.box(0,2.592,.329,5.225,.467,.731,blue,'metal')
    sign(b,'name','↑   Platforms       ↑   Trains',0,0,2.593,.699,4.843,.422)
    b.at(0,2.593,-.042,pi,()=>{
      sign(b,'name','↑   Way out',0,0,0,0,4.61,.423)
    })
    if(b.level>1)return
    const bollard=side>0?4.987:4.673
    for(let j=-2;j<=2;j++){
      const u=j*1.623+(side>0?.017:.817)
      b.pipe([u,-.163,bollard],[u,.872,bollard],.074,silver,'metal',.074,b.level?6:10)
      b.pipe([u,.783,bollard],[u,.821,bollard],.079,0xe8b924,'paint',.078,b.level?6:10)
      if(!b.level)b.box(u,.039,bollard,.208,.078,.201,steel,'metal')
    }
  })
}

export function southernExtension(b){
  for(const d of southernLinks){
    const s=stations.get(d.name)[0]
    if(Math.abs(b.cx-s.x)>b.size*.5+112||Math.abs(b.cz-s.z)>b.size*.5+112)continue
    b.at(s.x,0,s.z,s.yaw,()=>{
      bridge(b,s,d)
      if(s.name==='Paerata')westCourt(b,s)
      for(const row of d.stairs)stair(b,s,d,row)
      for(const row of d.lifts)tower(b,s,d,row)
      for(const row of d.gates)modernGate(b,s,d,row)
    })
  }
}

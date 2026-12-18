// Maungawhau, Puhi Huia Road. Surveyed envelope and walk heights in the
// matching plan. Screen rhythm, lime pods, dark steel, fixtures and material
// contrast from the architect's project photographs by Hanson and Daughters.
// https://www.ltdarch.co.nz/commercial/maungawhau
import {shade} from '../mesh.js'
import {groundAt} from './streetscape-height.js'
import {visitorWC as p,visitorWorld,visitorPanels,visitorRails} from './architecture-public-puhi-plan.js'

const ink=0x292d32,rim=0x373d43,wood=0x8b705e,metal='lookoutRail'
const {west,east,north,south,level}=p
const grade=(b,x,z)=>groundAt(b,...visitorWorld(x,z))+.132

function walk(b){
  for(const [a,d,e,deck] of visitorPanels){
    const uv=([u,,v])=>deck?[v,u]:[u*.384,v*.384]
    b.face(deck?'tihiDeck':'kerb',deck?wood:0xbab8ae,a,d,e,null,[...uv(a),...uv(d),...uv(e)])
  }
  for(const [a,d,timber,flip] of visitorRails){
    const [x,y,z]=a,[u,h,v]=d
    const t=timber?.266:1.229
    const dx=u-x,dy=h-y,dz=v-z
    const span=Math.hypot(dx,dz)
    const face=[[x,y-t,z],[u,h-t,v],d,a]
    b.face(timber?'lookoutDeck':'aggregate',timber?0x6a5143:0xa8a69b,...(flip?face.reverse():face))
    if(timber)b.line(x,y-.237,z,u,h-.237,v,.064,.139,ink,metal)
    const n=Math.max(1,Math.round(span/(timber?1.532:1.385)))
    for(let i=0;i<=n;i++){
      const f=i/n,g=x+f*dx,j=y+f*dy,k=z+f*dz
      if(i<n||!timber)b.line(g,j-.115,k,g,j+1.079,k,.044,.044,ink,metal)
      if(b.level===0){
        b.box(g,j+.015,k,.117,.031,.127,rim,metal)
        if(i<n&&timber){
          const count=Math.ceil(span/n/.117)
          for(let l=1;l<count;l++){
            const q=(i+l/count)/n
            b.line(x+q*dx,y+.124,z+q*dz,x+q*dx,y+1.049,z+q*dz,.017,.018,ink,metal)
          }
        }
      }
    }
    for(const j of [1.067,.134])b.line(x,y+j,z,u,h+j,v,j>1?.057:.029,j>1?.062:.033,ink,metal)
    if(!timber&&b.level<2){
      b.line(x,y+.847,z,u,h+.847,v,.038,.049,0x45494b,metal)
      b.line(x,y+.253,z,u,h+.253,v,.022,.022,rim,metal)
    }
  }
  // A short timber apron and bearer beneath the prefabricated cubicles.
  b.box(5.931,level-.165,.002,10.643,.288,3.057,0x574a40,'lookoutDeck')
  for(let i=0;i<6;i++){
    const u=west+.096+(east-west-.192)*i/5
    b.box(u,level-.294,south-.995,.172,.174,2.473,ink,metal)
    for(const v of [north+.179,south-.112,1.315]){
      if(v>0&&u<.68)continue
      b.line(u,grade(b,u,v)-.318,v,u,level-.244,v,.174,.176,ink,metal)
    }
  }
  if(b.level)return
  for(const x of [1.98,5.424,9.177]){
    b.box(x,level+.003,-2.43,.559,.006,.497,0x4f4138,'lookoutDeck')
    b.box(x,level+.007,-2.43,.542,.006,.478,wood,'tihiDeck')
    b.box(x-.207,level+.013,-2.43,.016,.006,.082,ink,metal)
  }
}

function approach(b){
  const left=-5.779,right=.529,z=-4.96,h=.526
  const point=(t,s)=>{
    const v=s+Math.max(0,-5.427-t)*.739*(1-(s-z)/h)
    return [t,grade(b,t,v)+.019,v]
  }
  for(let i=0;i<16;i++){
    const u=left+(right-left)*i/16,d=u+(right-left)/16
    b.face('aggregate',0xd7d5c7,point(u,z),point(u,z+h),point(d,z+h),point(d,z))
    const A=point(u,z+h),D=point(d,z+h)
    b.face('aggregate',0xbdbbaa,[u,A[1]-.211,A[2]],[d,D[1]-.211,D[2]],D,A)
    if(!i||i===15){
      const t=i?d:u,l=point(t,z),r=point(t,z+h)
      const face=[[t,l[1]-.204,l[2]],[t,r[1]-.204,r[2]],r,l]
      b.face('aggregate',0xbdbbaa,...(i?face.reverse():face))
    }
  }
  for(const x of p.posts){
    const v=p.kerb,y=grade(b,x,v)
    b.box(x,y+.197,v,.146,.879,.152,0xac906b,'lookoutDeck',.54)
    b.box(x,y+.639,v,.139,.009,.144,0xba9e76,'lookoutDeck')
    if(!b.level)for(const d of [-1,1])b.box(x,y+.536,v+d*.077,.013,.013,.008,0x675b46,metal)
  }
}

function lattice(b){
  const width=east-west,lo=140.616,top=143.761,front=north-.094,back=south+.119
  for(const u of [west,west+width*.333,west+width*.667,east]){
    b.line(u,top,front,u,top,back,.089,.089,ink,metal)
    if(u===west||u===east)b.line(u,top,back,u,level-.256,back,.085,.085,ink,metal)
    b.line(u,grade(b,u,front)-.367,front,u,top,front,.077,.077,ink,metal)
  }
  for(const v of [front,(front+back)*.5,back])b.line(west,top,v,east,top,v,.069,.072,ink,metal)
  b.line(west,lo+.041,front,east,lo+.041,front,.071,.069,ink,metal)
  // The diagonal sets are on opposite faces of the steel frame. Their
  // alternating spacing leaves two open diamonds and folds onto the roof.
  const sets=[[.018,.214,12,.237],[.269,.501,8,-.241],[.481,.735,15,.245],[.683,.987,10,-.241]]
  for(const [left,right,num,dx] of sets){
    for(let i=0;i<num;i++){
      const bottom=east-width*(left+i*(right-left)/(num-1)),upper=bottom-dx*width
      const v=front-(dx>0?.111:.063)
      const timber=shade(0xcdb394,.949+.102*((i*17+29)%13)/13)
      b.line(bottom,lo,v,upper,top+.062,v,.087,.036,timber,'lookoutDeck')
      if(b.level<2){
        const slope=(upper-bottom)/(top+.062-lo)
        const h=top+(dx>0?.114:.065)
        const dist=Math.min(back-v,slope>0?(east-upper)/slope:(west-upper)/slope)
        if(dist>.091)b.line(upper,h,v,upper+dist*slope,h,v+dist,.036,.089,timber,'lookoutDeck')
        if(!b.level)for(const f of [.023,.983]){
          const x=bottom+f*(upper-bottom),y=lo+f*(top+.062-lo)
          b.face(metal,0x746755,[x-.006,y-.006,v-.021],[x-.006,y+.006,v-.021],
            [x+.006,y+.006,v-.021],[x+.006,y-.006,v-.021])
        }
      }
    }
  }
}

function symbol(b,accessible){
  const r=accessible?.14:.082
  const card=0xbbbfbe
  b.box(0,1.651,.036,r*2,.186,.007,card,metal)
  function inkLine(x,y,u,v,w){
    b.line(x,y,.043,u,v,.043,w,.004,0x242a2e,'paint')
  }
  const at=accessible?-.073:0
  b.box(at,1.697,.043,.069,.042,.004,ink)
  inkLine(at-.039,1.666,at+.039,1.666,.008)
  inkLine(at-.031,1.657,at-.012,1.622,.013)
  inkLine(at+.031,1.657,at+.012,1.622,.013)
  b.box(at,1.636,.042,.042,.043,.003,ink)
  b.box(at,1.606,.042,.044,.012,.003,ink)
  if(accessible){
    inkLine(0,1.593,0,1.709,.003)
    b.box(.049,1.708,.043,.017,.017,.004,ink)
    inkLine(.048,1.693,.058,1.646,.01)
    inkLine(.057,1.646,.087,1.646,.008)
    inkLine(.087,1.646,.103,1.616,.009)
    inkLine(.051,1.669,.079,1.669,.007)
    for(let i=0;i<8;i++){
      const f=2.223+i*.46
      inkLine(.053+.028*Math.cos(f),1.633+.028*Math.sin(f),
        .053+.028*Math.cos(f+.46),1.633+.028*Math.sin(f+.46),.007)
    }
  }
}

function cubicles(b){
  const front=-1.472,rear=1.464,a=.675,d=11.182,h=143.422,mid=(a+d)*.5
  b.box(mid,(h+level)*.5,0,d-a,h-level,2.918,0x738463,'plaster')
  const panels=[a,4.136,7.66,d]
  for(let i=0;i<3;i++){
    const l=panels[i],w=panels[i+1]-l
    b.box(l+w*.5,level+1.128,front,w-.014,2.24,.071,i===1?0x9dba66:0x96b464,'paint')
    b.box(l+.042,level+1.127,front-.049,.075,2.272,.044,rim,metal)
  }
  for(const x of [a,d]){
    b.box(x,level+1.159,0,.053,2.328,2.99,0x454c47,'metal')
    b.box(x,level+1.122,-.947,.061,2.241,.649,0x8bac54,'paint')
  }
  const top=143.598
  const vents=[[a,4.079],[4.118,6.381],[6.427,8.737],[8.779,d]]
  for(let i=0;i<vents.length;i++){
    const [l,r]=vents[i]
    for(const s of [-1,1]){
      const v=s*1.493
      const A=[l,h,v],D=[l,top,0],E=[r,top,0],B=[r,h,v]
      if(s<0)b.face('archIron',0x8a9393,A,D,E,B)
      else b.face('archIron',0x777f7f,B,E,D,A)
      const len=i===0?r-l-.397:r-l-.989
      const u=(l+r-len)*.5,w=u+len
      const y=top-.51*(top-h)/1.493+.031
      if(s<0)b.face('metal',0xdde0dc,[u,y,-.51],[u,top+.031,0],[w,top+.031,0],[w,y,-.51])
      else b.face('metal',0xdde0dc,[w,y,.51],[w,top+.031,0],[u,top+.031,0],[u,y,.51])
      b.box((l+r)*.5,h-.029,v,r-l,.111,.109,ink,metal)
    }
    b.box((l+r)*.5,top+.027,0,r-l,.043,.067,0xaeb4b4,metal)
    if(i>0)b.box(l-.018,h-.101,0,.047,.18,2.973,ink,metal)
  }
  for(const [i,x] of [1.312,2.419,3.529,5.061,6.715,8.265,9.384,10.495].entries()){
    const access=i===3||i===4,w=access?1.023:.891
    const panel=access?0x939790:0x34383b
    b.at(x,level,front-.057,Math.PI,()=>{
      b.box(0,1.087,-.017,w+.128,2.173,.044,panel,'metal')
      b.box(0,1.045,.003,w+.025,2.086,.025,0x29282a,'paint')
      b.box(0,1.041,.022,w,2.056,.022,0xdedfdc,'paint')
      if(b.level)return
      symbol(b,access)
      const u=(w*.5-.112)*(i%2===0?1:-1)
      b.box(u,.986,.038,.097,.142,.031,0x8c989e,'metal')
      b.box(u,.962,.076,.105,.018,.076,0xb9bdbd,'metal')
      b.box(u,.851,.042,.027,.035,.022,ink,metal)
      b.box(u,.851,.056,.014,.011,.008,0xc4c8c8,'metal')
      for(const t of [.19,1.105,1.919])b.box(-Math.sign(u)*(w*.5+.01),t,.041,.012,.091,.017,0x7d888e,'metal')
    })
  }
  if(b.level<2){
    for(const x of [4.176,7.62]){
      const z=front-.091
      b.pipe([x,143.146,z],[x,143.146,z-.074],.152,rim,metal,.152,16)
      b.pipe([x,143.146,z-.075],[x,143.146,z-.107],.137,0xe8eae6,'archLantern',.125,20)
      const lens=b.worldPoint(x,143.146,z-.109)
      ;(b.canopyLights??=[]).push([lens.x,lens.z,lens.y,lens.y-level,p.yaw+Math.PI,.88,6])
    }
    b.pipe([d+.073,h,rear],[d+.073,level-.19,rear],.047,0x424847,metal)
  }
}

export function puhiFacilities(b){
  b.at(p.x,0,p.z,p.yaw,()=>{
    approach(b)
    walk(b)
    lattice(b)
    cubicles(b)
  })
  return true
}

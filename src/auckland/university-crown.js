// ClockTower lantern, modelled from the 2024 Auckland survey and
// Lippincott's stone tracery in the University's ClockTower archive.
// All elevations below are survey levels in metres, not storey counts.
import {bay,centre,pale,cap,cut,dress,reveal,deep,iron,lead,roof,roofedge} from './university-clock-plan.js'

const pi=Math.PI
const [cx,cz]=centre
const charcoal=0x333137
const sandstone=0xd7cab3

function ring(x,z,y,r,n,phase=Math.PI/8){
  return Array.from({length:n},(_,i)=>{
    const a=phase+i*2*pi/n
    return [x+r*Math.cos(a),y,z+r*Math.sin(a)]
  })
}
function taper(f,x,z,a,h,r,s,col,n=4,cover=false){
  const theta=pi/n
  const low=ring(x,z,a,r,n,theta),top=ring(x,z,h,s,n,theta)
  // Clockwise in plan leaves outward-facing normals.
  f.shell(low.reverse(),top.reverse(),col,cover?col:null)
}

// The finials are carved with clusters of upright leaves. Each leaf
// meets its shaft with a flared foot and a pale cut edge.
export function pinnacle(f,x,z,y,h,r,main=false){
  const n=main?8:4
  if(f.far&&!main){
    taper(f,x,z,y,y+h,r*1.18,.031,dress)
    return
  }
  const heel=y+h*.11,tip=y+h*.978
  taper(f,x,z,y,heel,r*1.214,r*.928,cut,n)
  taper(f,x,z,heel,tip,r*.987,r*.561,pale,n)
  taper(f,x,z,tip,y+h,r*.732,r*.491,cap,n,true)
  if(f.coarse)return
  taper(f,x,z,tip-h*.049,tip,r*.57,r*.933,cut,n)
  const bands=main?4:h>1.7?3:2
  for(let i=0;i<bands;i++){
    const t=(i+.597)/bands,base=y+h*t
    const w=r*(1.539-.361*t)
    if(!f.detail&&!main){
      taper(f,x,z,base,base+h*.058,w*.65,w,dress)
      continue
    }
    for(let k=0;k<4;k++){
      const phi=k*pi*.5
      const c=Math.cos(phi),s=Math.sin(phi)
      const p=(a,q,t)=>[x+c*a-s*q,t,z+s*a+c*q]
      const l=p(w*.281,-w*.334,base-h*.041),a=p(w*.281,w*.334,base-h*.041)
      const h1=p(w*1.143,w*.391,base+h*.049),h2=p(w*1.143,-w*.391,base+h*.049)
      const peak=p(w*.998,0,base+h*.083)
      f.face(dress,a,l,h2,h1)
      f.face(cap,h1,h2,peak)
      f.face(reveal,a,h1,peak)
      f.face(reveal,h2,l,peak)
      f.face(cut,l,a,peak)
    }
  }
}

function leaf(f,x,y,d,w,rise,sign,rib,col){
  const a=x+w*sign,h=y+rise
  if(f.coarse){
    f.rod([[x,y],[a,h]],rib*1.38,d,col)
    return
  }
  // Each fern branch has its own sunlit arris, including the returned
  // edge next to the deep, shaded aperture.
  const count=f.detail?3:1
  const station=t=>{
    const u=x+sign*w*(1-(1-t)**1.277)
    const v=y+rise*(t*.711+t*t*.289)
    const thickness=rib*(1.162-.354*t)*.627
    const offset=(rise<0?-1:1)*(1-t)*thickness*.858
    return [[u+offset*sign,v-thickness,d-.024],[u,v,d+.049],[u-offset*sign,v+thickness,d-.027]]
  }
  let last=station(0)
  for(let j=1;j<=count;j++){
    const next=station(j/count)
    const [a,b]=sign>0?[last,next]:[next,last]
    f.face(reveal,a[0],b[0],b[1],a[1])
    f.face(col,a[1],b[1],b[2],a[2])
    last=next
  }
}

function quatrefoil(f,x,y,d,r){
  const size=f.coarse?4:8
  for(let j=0;j<size;j++){
    const t=j*2*pi/size
    const p=(w,h)=>[x+Math.cos(t)*w-Math.sin(t)*h,y+Math.sin(t)*w+Math.cos(t)*h,d]
    const a=p(.098*r,0),u=p(.54*r,-.217*r),v=p(.54*r,.217*r),q=p(.921*r,0)
    f.face(cut,a,u,q,v)
    if(!f.coarse){
      f.line(a,q,.124*r,cap,.119*r)
      f.face(cap,u,[q[0],q[1],d+.038],p(r,.221*r),v)
    }
  }
}

function dial(f,y,r,d){
  const a=f.xyz(-r,y-r,d),c=f.xyz(r,y-r,d)
  const e=f.xyz(r,y+r,d),g=f.xyz(-r,y+r,d)
  const glass=0xf3f5f3
  if(f.far)f.b.panel(glass,26,1,1,a,c,e,g)
  else f.b.face('oldArtsDial',glass,a,c,e,g,[0,0,1,0,1,1,0,1])
  const n=f.far?8:f.coarse?16:32
  for(let j=0;j<n;j++){
    const p=(phi,size,z)=>[Math.cos(phi)*size,y+Math.sin(phi)*size,z]
    const t=j*pi*2/n,w=(j+1)*pi*2/n
    const outer=f.far?r*1.21:r*1.135
    f.face(cut,p(t,r*.986,d+.023),p(t,outer,d+.103),p(w,outer,d+.103),p(w,r*.986,d+.023))
    if(!f.coarse)f.face(pale,p(t,outer,d+.103),p(t,outer+.068,d+.053),p(w,outer+.068,d+.053),p(w,outer,d+.103))
  }
}

function crownFace(f,clock){
  const half=1.441,front=.076
  f.plane(dress,-half,half,56.44,66.516,0)
  f.insert(0,72.744,half*2,12.848,-.164,charcoal)
  if(!f.far)for(const s of [-1,1]){
    f.face(reveal,[s*half,66.28,-.173],[s*half,66.28,.115],[s*half,79.194,.115],[s*half,79.194,-.173])
  }
  for(const s of [-1,1]){
    const x=s*1.393
    const post=s*.714
    f.post(x,56.814,78.592,.209,.192,pale,-.172)
    f.post(post,66.269,77.613,.173,.115,dress,-.165)
    if(!f.far){
      f.insert(post,64.68,.262,2.781,.033,iron)
      f.post(post-.112,63.201,66.383,.072,.091,pale)
      f.post(post+.112,63.201,66.383,.072,.091,pale)
      f.post(s*.763,66.432,76.704,.049,.155,cap)
      f.string(post-.21,post+.21,69.211,69.342,.233,dress)
    }
    const peak=clock?79.79:79.518
    const outline=f.coarse?[[0,peak],[s*1.474,78.481]]:
      [[0,peak],[s*.31,peak-.394],[s*.89,78.932],[s*1.23,78.766],[s*1.481,78.481]]
    f.rod(outline,.204,.177,cap,.314)
    f.rod([[0,70.674],[post,69.847]],.166,.114,dress,.198)
    f.rod([[post,76.646],[s*1.321,77.488]],.196,.148,pale,.171)
    // A split ponga motif rises continuously into the clock support.
    for(let i=0;i<(f.far?4:7);i++){
      const y=71.48+i*(f.far?1.188:.743)
      leaf(f,0,y,.136,.68,-.729,s,.186,cap)
      if(!f.far)leaf(f,post,y-.421,.173,.649,-.665,s,.209,pale)
    }
    if(!f.coarse){
      leaf(f,0,76.337,.14,.687,-.728,s,.185,dress)
      leaf(f,post,76.412,.14,.625,-.727,s,.173,pale)
      f.post(s*1.289,69.302,76.64,.086,.314,dress,.123)
      f.string(x-.152,x+.152,69.178,69.389,.344,cap,.083)
      f.insert(s*1.023,67.778,.29,2.472,-.11,0x211f25)
    }
  }
  f.post(0,70.557,76.626,.147,.194,pale,front)
  if(!f.far){
    for(const v of [60.894,63.037,66.259])
      f.string(-half-.04,half+.04,v,v+.135,.244,dress,-.043)
    f.insert(0,67.803,1.167,2.644,-.132,0x322e36)
    if(!f.coarse){
      for(const u of [-.985,-.375,.375,.985])
        f.post(u,66.459,70.592,.064,-.089,0x5a5554,-.159)
      f.string(-1.33,1.33,68.514,68.581,-.063,0x514d48,-.148)
    }
  }
  if(clock)dial(f,77.441,1.16,.21)
  else{
    quatrefoil(f,0,77.588,.134,1.084)
    for(const s of [-1,1]){
      f.rod([[0,76.286],[s*1.157,76.879],[s*1.218,77.953],[0,79.097]],.146,.141,pale,.176)
    }
  }
}

function lantern(f){
  const n=8,r=3.479,h=r/Math.cos(pi/8)
  for(let k=0;k<n;k++){
    const t=k*2*pi/n
    crownFace(bay(f.b,cx-Math.sin(t)*r,cz+Math.cos(t)*r,t),k%2===0)
    const a=t+pi/8
    const x=cx+h*Math.cos(a),z=cz+h*Math.sin(a)
    pinnacle(f,x,z,78.289,3.893,.284)
    if(!f.far)pinnacle(f,cx-Math.sin(t)*r,cz+Math.cos(t)*r,79.491,1.665,.161)
  }
  // Survey rings show tiles narrowing to radius 0.86 m above 81 m.
  // The stone at the very tip is supported on an open eight-post cupola.
  taper(f,cx,cz,78.361,79.498,3.73,3.188,roofedge,n)
  taper(f,cx,cz,79.468,80.487,3.233,2.102,roof,n)
  taper(f,cx,cz,80.473,81.142,2.136,.786,roof,n)
  taper(f,cx,cz,81.126,81.293,.821,.867,cut,n,true)
  taper(f,cx,cz,81.295,82.197,.413,.426,0x493e36,n,true)
  taper(f,cx,cz,82.193,82.356,.787,.922,pale,n)
  taper(f,cx,cz,82.35,82.756,.971,.776,cut,n,true)
  if(!f.far)for(let k=0;k<n;k++){
    const a=k*2*pi/n+pi/8,dx=Math.cos(a),dz=Math.sin(a)
    const p=(r,y)=>[cx+r*dx,y,cz+r*dz]
    f.line(p(3.198,79.498),p(2.128,80.491),.071,lead)
    f.line(p(2.128,80.491),p(.779,81.153),.069,lead)
    f.line(p(.674,81.197),p(.674,82.227),.178,dress)
  }
  pinnacle(f,cx,cz,82.729,3.948,.376,true)
}

function smallerTower(f,x,z){
  const r=2.067,h=r/Math.cos(pi/8)
  const b=f.b
  for(let k=0;k<8;k++){
    const t=k*pi*.25+pi/8,co=Math.cos(t),si=Math.sin(t)
    const u=x-r*si,v=z+r*co
    const a=bay(b,u,v,t)
    const w=.859,d=.093
    a.plane(dress,-w,w,56.486,63.619,0)
    a.post(w,56.467,63.421,.136,d,pale)
    a.insert(0,59.871,.817,3.002,.026,0x3b3736)
    a.stone(iron,[[-.407,61.341],[.407,61.341],[0,61.757]],.026)
    if(!f.coarse){
      a.post(-.453,58.317,61.419,.113,.087,cap)
      a.post(.453,58.317,61.419,.113,.087,cap)
      for(const y of [58.247,59.733,60.448]){
        a.string(-.461,.461,y,y+.078,.099,y<59?dress:lead)
      }
    }
    for(const s of [-1,1]){
      a.stone(pale,[[0,63.588],[s*w,63.588],[0,64.419]],.043)
      a.rod([[0,64.416],[s*w,63.672]],.139,.154,pale,.219)
      if(!f.far)for(let i=0;i<3;i++){
        leaf(a,0,61.662+i*.557,.183,.534,-.436,s,.121,cap)
        a.stone(deep,[[0,61.695+i*.557],[s*.43,61.376+i*.557],[s*.397,61.567+i*.557],[0,61.904+i*.557]],.046)
      }
    }
    // The shafts of the four smaller lanterns stand clear of the drum.
    if(!f.far)a.string(-w,w,57.379,57.552,.173,cut)
    if(k%2===0)pinnacle(f,u,v,64.18,1.362,.157)
  }
  const low=ring(x,z,63.55,h,8,0).reverse()
  const high=ring(x,z,64.962,.49,8,0).reverse()
  f.shell(low,high,sandstone,dress)
  pinnacle(f,x,z,64.922,2.687,.243)
}

export function crown(b){
  const f=bay(b)
  for(const sx of [-1,1])for(const sz of [-1,1])
    smallerTower(f,cx+sx*4.159,cz+sz*4.147)
  lantern(f)
}

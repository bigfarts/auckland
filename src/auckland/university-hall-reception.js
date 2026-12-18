// Waipārūrū Hall, Whitaker Place. The width of the entrance, concrete
// piers and canopy use the measured facade. Interior depth, metal valance,
// mailboxes and curved timber desk are estimates from reception photos.
// https://legacy.sculptform.com/project/waiparuru-hall/
// https://wam.studio/work/waiparuru-hall
import {shade} from '../mesh.js'
import {displayGlass,panel,counter,illuminated} from './architecture-showroom-room.js'

const ash=0xd0aa7c,oak=0xb58c62,smoke=0x363839,concrete=0x999893
const black=0x1d2022,silver=0xc0c1bc,orange=0xf27a29,blue=0x1e4788
const pale=0xe9dfc4,white=0xe6e5df
const fitting='archAisle'

// Equal-angle segments leave the side return tangent to the bend. The
// perforated metal above the counter follows the same plan at a setback.
function corner(b,left,right,z,r,back,draw){
  const c=right-r,d=z-r
  let x=left,v=z
  function edge(u,w){
    if(Math.abs(u-x)+Math.abs(w-v)>.0001)draw(x,v,u,w)
    x=u;v=w
  }
  edge(c,z)
  const n=b.level?6:13
  for(let j=1;j<=n;j++){
    const a=j*Math.PI*.5/n
    edge(c+Math.sin(a)*r,d+Math.cos(a)*r)
  }
  edge(right,back)
}

function panelEdge(b,x,v,u,w,h,t,colour,mat=fitting){
  b.face(mat,colour,[x,h,v],[u,h,w],[u,t,w],[x,t,v],null,[.627,.627,.947,.947])
}
function canopy(b){
  corner(b,7.34,12.317,-3.167,1.542,-6.94,(x,v,u,w)=>{
    // Set the perforated sheet away from a charcoal inner frame.
    const length=Math.hypot(u-x,w-v)
    const a=.032*(w-v)/length,c=-.032*(u-x)/length
    panelEdge(b,x+a,v+c,u+a,w+c,2.417,3.517,0xa2a3a0)
    const span=length*1.308
    b.face('archScreen',white,[x,2.406,v],[u,2.406,w],[u,3.542,w],[x,3.542,v],
      [0,0,span,0,span,1.499,0,1.499])
    b.line(x,2.408,v,u,2.408,w,.017,.026,silver,'metal')
    b.line(x,3.537,v,u,3.537,w,.013,.025,silver,'metal')
  })
  counter(b,9.277,2.431,-4.36,3.857,.079,2.291,smoke)
  for(const x of [7.88,9.14,10.527,11.363]){
    b.pipe([x,3.529,-3.54],[x,4.406,-3.54],.019,smoke,'metal',.019,5,false)
    b.disc(x,2.394,-3.576,.079,pale,'archLantern',10)
  }
}

function fins(b,x1,x2,z,a,h){
  const w=x2-x1
  const n=Math.max(1,Math.round(w/.058))
  const dx=w/n
  counter(b,(x1+x2)*.5,(h+a)*.5,z-.041,w,h-a,.069,smoke)
  if(b.level)return panel(b,(x1+x2)*.5,(h+a)*.5,z+.067,w,h-a,oak)
  for(let k=0;k<n;k++){
    const x=x1+k*dx,c=shade(ash,.926+.105*Math.sin(k*.672))
    const left=x+.008,right=x+dx-.008
    panelEdge(b,left,z+.051,right,z+.051,a,h,c)
    panelEdge(b,left,z,left,z+.051,a,h,shade(c,.444))
    panelEdge(b,right,z+.051,right,z,a,h,shade(c,.616))
  }
}

function workWall(b){
  const left=7.164,right=11.372,z=-5.87
  const top=3.313
  fins(b,left,8.861,z,.09,top)
  fins(b,10.027,right,z,.09,top)
  counter(b,9.448,1.214,z-.121,1.243,2.444,.232,black)
  panel(b,9.375,1.02,z-.002,.846,1.969,0x4b4d4c)
  panel(b,9.398,1.911,z+.011,.461,.071,silver)
  counter(b,9.692,.948,z+.038,.039,.42,.057,silver)
  // Rounded return continues alongside the student corridor.
  corner(b,right,right+.576,z+.032,.576,-8.33,(x,v,u,w)=>{
    const len=Math.hypot(u-x,w-v),m=Math.max(1,Math.round(len/.059))
    panelEdge(b,x,v,u,w,0,top,b.level?oak:smoke)
    if(!b.level)for(let i=0;i<m;i++){
      const pt=t=>[x+(u-x)*t+.027*(v-w)/len,v+(w-v)*t+.027*(u-x)/len]
      panelEdge(b,...pt((i+.129)/m),...pt((i+.867)/m),.117,top,ash)
    }
  })
  counter(b,9.337,.072,z+.074,4.203,.133,.139,smoke)
  counter(b,10.717,1.683,z+.093,.984,.582,.062,black)
  illuminated(b,10.717,1.683,z+.125,.946,.544,blue)
  for(let i=0;i<5;i++)panel(b,10.684,1.801-.057*i,z+.13,i===0?.592:.717,i===0?.034:.013,pale)
}

function desktop(b){
  const x=9.369,z=-3.476
  counter(b,x,.894,z,.316,.044,.209,smoke)
  counter(b,x,1.097,z-.036,.059,.384,.071,black)
  counter(b,x,1.231,z-.07,.642,.383,.061,0x53575c)
  counter(b,x,1.207,z-.033,.244,.224,.068,smoke)
  panel(b,x,1.226,z+.021,.114,.032,silver)
  for(let k=0;k<3;k++){
    const t=10.147+.207*k
    counter(b,t,.923,z+.061,.173,.084,.132,black)
    panel(b,t,1.063,z+.078,.164,.243,k===1?blue:white)
    panel(b,t,1.124,z+.081,.142,.042,k===1?white:blue)
  }
  counter(b,8.87,.962,z+.071,.179,.147,.156,silver)
  panel(b,8.87,.989,z+.153,.135,.083,black)
  // Leafy plant on the desk.
  const t=10.932
  b.pipe([t,.867,z],[t,1.023,z],.096,white,fitting,.149,11)
  for(let k=0;k<14;k++){
    const theta=2.4*k,c=Math.cos(theta),s=Math.sin(theta)
    const pt=(d,v,h)=>[t+c*d-s*v,h,z+s*d+c*v]
    const u=.174+.04*(k%4),l=1.484-.114*(k%5)
    b.face('paint',k%3?0x506637:0x314728,pt(.062,0,.986),pt(.145,.043,1.151),
      pt(u,0,l),pt(.135,-.038,1.154),null,[.408,.856,.916,.724])
  }
}

function desk(b){
  const z=-3.106,a=7.521,r=12.148
  // Ring of plinth brackets picked out in orange under a floating counter.
  const pts=[[7.742,-3.217],[8.903,-3.217],[10.142,-3.217],[11.192,-3.24],
    [11.903,-3.881],[12.039,-4.735],[12.039,-5.392]]
  for(const [x,v] of pts)counter(b,x,.107,v,.159,.222,.136,orange)
  counter(b,9.034,.424,z-.51,2.959,.439,.714,shade(ash,.58))
  corner(b,a,r,z,1.271,-5.534,(x,v,u,w)=>{
    panelEdge(b,x,v,u,w,.207,.797,0xdeb882)
    panelEdge(b,x,v,u,w,.797,.858,0xd49053)
    panelEdge(b,x,v,u,w,.854,.868,0xedc18d)
    const width=.631/Math.hypot(u-x,w-v)
    const dx=(w-v)*width,dz=(x-u)*width
    b.face(fitting,0xc79558,[x,.867,v],[u,.867,w],[u+dx,.867,w+dz],[x+dx,.867,v+dz])
    panelEdge(b,u+dx,w+dz,x+dx,v+dz,.207,.852,oak)
  })
  if(!b.level)desktop(b)
}

function mailroom(b){
  // Pale timber cubbies and lockers beside the central joinery wall.
  const l=.181,r=6.964,z=-3.568,y=.331
  counter(b,(l+r)*.5,y+.968,z-.206,r-l,1.963,.417,0x966e47)
  counter(b,(l+r)*.5,y+1.985,z-.087,r-l+.106,.177,.821,ash)
  const count=16,dx=(r-l)/count
  for(let k=0;k<count;k++){
    const t=l+dx*(k+.5)
    panel(b,t,y+.434,z+.022,dx-.011,.866,ash)
    if(b.level)continue
    panel(b,t+.143,y+.511,z+.026,.026,.448,black)
    panel(b,t-.117,y+.718,z+.026,.085,.097,smoke)
    counter(b,t-dx*.5,y+1.382,z+.119,.021,1.097,.285,ash)
    for(let i=0;i<3;i++){
      panel(b,t,y+.904+.353*i,z+.27,dx,.031,ash)
      if((i+k)%3===1)panel(b,t,y+1.051+.353*i,z+.073,.21,.16,k%3?pale:smoke)
    }
  }
  fins(b,l,r,z,y+2.065,3.657)
}

function ceiling(b,w){
  counter(b,w*.5,4.598,-4.179,w,.306,8.395,0x515456)
  for(const x of [2.157,5.903,9.787,13.706]){
    counter(b,x,4.071,-4.283,.322,.294,8.362,0x85878b)
    if(b.level)continue
    for(const z of [-1.296,-3.144,-5.223,-7.656]){
      counter(b,x,4.067,z,.358,.342,.044,smoke)
      b.pipe([x+.342,4.423,z],[x+.342,3.809,z],.014,black,'metal',.014,5,false)
      b.pipe([x+.342,3.649,z],[x+.342,3.817,z],.088,black,'paint',.088,8,true)
      b.pipe([x+.342,3.643,z],[x+.342,3.653,z],.071,pale,'archLantern',.071,9,true)
    }
  }
  if(b.level)return
  for(const z of [-2.021,-5.487,-8.118]){
    b.pipe([.027,4.227,z],[w-.036,4.227,z],.102,silver,'metal',.102,10,true)
    b.pipe([.027,4.118,z-.184],[w-.036,4.118,z-.184],.024,smoke,'metal',.024,6,false)
    for(let i=0;i<5;i++)b.pipe([1.563+3.261*i,4.227,z],[1.609+3.261*i,4.227,z],.112,smoke,'metal',.112,6,false)
  }
}

function endWall(b,w){
  counter(b,w*.5,2.276,-8.446,w,4.591,.117,0x797671)
  const x=14.355
  counter(b,x,1.597,-8.278,4.268,3.219,.243,black)
  for(let j=0;j<3;j++){
    const u=x+1.376*(j-1)
    panel(b,u,1.582,-8.141,1.288,3.096,0x4c5155)
    panel(b,u,1.516,-8.098,1.194,2.801,0x797e7d)
    panel(b,u+.026,1.47,-8.088,.017,2.863,smoke)
    panel(b,u,2.971,-8.085,.372,.121,black)
    illuminated(b,u,2.987,-8.081,.066,.049,orange)
  }
  counter(b,w-.079,2.284,-4.177,.117,4.629,8.589,concrete)
  counter(b,.057,2.284,-4.215,.113,4.629,8.567,concrete)
  for(const x of [7.021,15.939]){
    counter(b,x,2.316,-3.146,.421,4.708,.492,concrete)
    if(!b.level){
      panel(b,x,1.677,-2.889,.177,.264,blue)
      panel(b,x,1.721,-2.885,.093,.089,pale)
      panel(b,x,1.634,-2.885,.124,.041,pale)
    }
  }
}

function slab(b,w){
  function portion(l,r,f,d,a,h,col,mode){
    const t=-128*mode
    b.face(fitting,col,[l,a,f],[r,a,f],[r,h,d],[l,h,d],[t,0,t+l-r,0,t+l-r,f-d,t,f-d])
  }
  portion(0,w,.026,-1.535,.044,.124,0xb3afa5,1)
  portion(0,7.268,-1.535,-3.071,.124,.377,0x918d89,2)
  portion(0,7.268,-3.071,-8.57,.377,.663,0x918d89,2)
  portion(7.268,w,-1.535,-2.48,.124,.126,0xbbafa4,1)
  portion(7.268,12.381,-2.48,-8.57,.126,.128,0x928477,2)
  portion(12.381,w,-2.48,-8.57,.126,.128,0xa5a29b,1)
  panelEdge(b,7.268,-1.535,7.268,-8.5,-.271,.691,smoke)
  counter(b,7.203,.328,-4.541,.213,.523,5.983,smoke)
  for(let j=0;j<4;j++){
    const x=12.354+j*.516
    const slope=(.124-.044)/1.561
    const point=(x,v)=>[x,.051+(.026-v)*slope,v]
    b.face(fitting,orange,point(x,-.69),point(x+.193,-.69),
      point(x+.793,-1.519),point(x+.60,-1.519))
  }
}

function entrance(b,w,h){
  const centre=w-4.045,l=centre-1.681,r=centre+1.681
  displayGlass(b,.059,w-.078,.081,h-.114,.024)
  for(const [u,v,n]of [[0,l,7],[r,w,2]]){
    for(let j=0;j<=n;j++){
      const x=u+(v-u)*j/n
      b.box(x,h*.5,.097,.076,h,.152,smoke)
    }
    panel(b,(u+v)*.5,1.136,.043,v-u-.053,.027,0xcec8b6)
  }
  for(const x of [l,centre,r]){
    if(x!==centre){b.box(x,1.421,.128,.056,2.836,.147,black);continue}
    for(const sign of [-1,1]){
      const a=x+sign*.145
      b.box(a,1.148,.248,.038,.824,.043,silver,'metal')
      for(const y of [.778,1.532])b.box(a,y,.166,.038,.036,.196,smoke)
    }
  }
  b.box(centre,2.703,.122,r-l,.171,.204,black)
  b.box(w*.5,2.829,.108,w,.107,.184,smoke)
  b.box(w*.5,.087,.081,w,.177,.165,smoke)
  b.box(w*.5,3.384,.069,w,.094,.172,smoke)
  for(let j=0;j<5;j++)b.box(centre+(j-2)*.544,1.017,.035,.029,.044,.008,pale)
}

export function hallReception(b,e,base,top){
  b.at(e.x,base,e.z,e.yaw,()=>{
    const {w}=e
    slab(b,w)
    entrance(b,w,top-base)
    endWall(b,w)
    ceiling(b,w)
    mailroom(b)
    b.at(0,.129,0,0,()=>{
      workWall(b)
      canopy(b)
      desk(b)
    })
  })
}

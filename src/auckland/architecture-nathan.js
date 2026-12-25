// Nathan Residences. Surveyed massing, interpreted openings and materials.
// Coordinates along each wall are read left to right from the street.
import {frame} from './architecture-frame.js'
import {facade} from './architecture-survey-wall.js'
import {axis,point,plinth,attic,casings,deck,cap,screen,nathanPlan} from './architecture-nathan-plan.js'
import {nathanBeds} from './architecture-nathan-grounds.js'

const stone=0xe0d9ca,limestone=0xeee8db,bronze=0x665950,metal=0x313337,lead=0x535252
const foundation=59.14,first=67.04,second=70.62,top=77.78
const floors=[foundation,first,second,deck,top,cap]

// Centres and clear widths in metres. Parnell Road and Maunsell Road
// use separate measured rhythms on each side of the terrace setback.
const front=[[2.11,1.38],[6.05,3.84],[10.15,1.46],[13.68,1.36],[17.19,1.43],[20.92,1.56]]
const east=[[2.8,1.44],[7.21,3.34],[10.91,1.44],[13.82,1.38],[17.86,3.79],
  [21.79,1.37],[25.53,1.37],[28.58,1.4],[32.86,1.52]]
const upperFront=[[2,1.39],[8.13,3.54],[12.26,1.38],[15.27,1.38],[18.82,1.37]]
const upperEast=[[2.76,4.92],[7.41,1.42],[10.43,1.42],[14.64,1.42],
  [17.84,1.41],[21.96,1.41],[24.96,1.41],[29.49,4.77]]
const garden=[[1.98,1.36],[5.31,1.42],[8.11,1.39],[13.45,4.18],[18.16,1.38],
  [21.44,1.38],[25.78,4.02],[30.44,1.38],[33.49,1.38],[37.79,3.76]]
const lane=[[2.2,1.38],[6.57,3.92],[10.73,1.42],[14.19,1.42],[18.24,3.61],[21.93,1.39]]
const inner=[[1.99,1.32],[5.98,3.1],[9.83,1.35]]
const rear=Array.from({length:16},(_,i)=>[2.18+i*4.11,i%4===2?3.19:1.53])
const low=[lane,garden,inner,front,east,rear]

function wall(b,path,k,panels){
  const [x,z]=point(...path[k]),[a,d]=point(...path[(k+1)%path.length])
  const w=Math.hypot(a-x,d-z)
  const e={x,z,w,nx:(z-d)/w,nz:(a-x)/w}
  return facade(b,e,{kind:3,frame:metal,trim:metal,body:panels?bronze:stone,base:63.45,
    material:panels?'batten':'archBlock',course:.426,salt:31+k*72})
}

// The iron rails are seen across the lower window as well as against
// the glass door behind it. Keep the same sill and soffit on all tiers.
function guard(w,l,r,y,z,planter=false){
  if(r-l<.08)return
  w.band(l,r,y+1.027,y+1.095,z+.024,z-.04,metal,false)
  const n=Math.ceil((r-l)/(w.far?1.64:w.close?.145:.48))
  for(let j=0;j<=n;j++){
    const u=l+.025+(r-l-.05)*j/n
    const t=j%n?.012:.023
    w.fill(u-t,u+t,y,y+1.052,z,metal,'paint')
  }
  if(!planter)return
  w.band(l+.12,r-.12,y+.057,y+.43,z+.259,z-.28,lead)
  w.band(l+.15,r-.15,y+.41,y+.65,z+.233,z-.192,0x50602c)
  if(!w.close)return
  for(let j=0;j<16;j++){
    const u=l+.16+j*(r-l-.32)/16
    w.fill(u,u+(r-l-.32)/16,y+.443,y+.63+.077*Math.sin(j*3.8+l),z+.238,
      [0x526337,0x576a35,0x435727][j%3],'plaster')
  }
}

function row(w,k,level,units){
  const {b,e}=w,a=floors[level],h=floors[level+1]
  const street=level===0
  let clear=0
  for(const [j,[x,width]] of units.entries()){
    const l=x-width*.5,r=x+width*.5
    if(l<clear||r>e.w-.08)continue
    w.fill(clear,l,a,h)
    const entry=street&&(k===4&&x>24&&x<30||k===1&&x>5&&x<11)
    const vehicle=street&&k===5&&x>19&&x<26
    const balcony=!street&&width>2.9
    const y=vehicle?60.45:entry?k===1?63.473:63.41:street?63.59:a+(balcony?.116:.34)
    const head=street?66.56:h-(level===2?1.09:.58)
    const seed=w.p.salt+j+level*19
    w.window(l,r,a,head,{sill:y,top:h,room:true,alcove:vehicle,door:entry,
      depth:vehicle?1.23:entry?.94:balcony?1.67:.204,seed,
      lights:entry?3:Math.ceil(width/1.36),meeting:street?.79:.243})
    if(balcony){
      w.band(l+.02,r-.02,y-.169,y+.006,.072,-.13,limestone)
      guard(w,l,r,y,.015,level<=2)
    }
    if(entry&&!w.far){
      w.band(l-.07,r+.07,y-.164,y,.044,-1,lead)
      w.band(l-.15,r+.15,head-.09,head+.042,.156,-.168,bronze)
    }
    if(!street&&!w.far)w.band(l-.083,r+.083,head+.018,head+.067,.091,-.03,level===4?metal:limestone,false)
    if(street&&b.level<2&&!vehicle){
      const pier=Math.min(.84,(l-clear)*.91)
      if(pier>.42)w.fill(l-pier,l,61.3,first,.013,limestone,'batten')
    }
    clear=r
  }
  w.fill(clear,e.w,a,h)
}

function facadeRows(b,k){
  const wallLow=wall(b,plinth,k,false)
  const ground=k===4?[...east.slice(0,6),[27.12,5.31],east.at(-1)]:
    k===3?[...front.slice(0,3),[15.42,5.16],front.at(-1)]:
    k===1?[garden[0],[7.47,4.2],...garden.slice(3)]:
    k===5?[...rear.slice(0,5),[22.88,5.81],...rear.slice(7)]:low[k]
  row(wallLow,k,0,ground)
  for(let j=1;j<=2;j++)row(wallLow,k,j,low[k])
  const w=wallLow.e.w
  wallLow.band(0,w,deck-.153,deck,.048,-.008,limestone,false)
  // The front porch and rear hood are short shelves with measured
  // limits. Neither reaches the public footpath or caps the driveway.
  if(k===1||k===5){
    const l=k===1?5.08:48.73,r=k===1?9.81:54.65
    const h=k===1?66.79:67.02
    wallLow.band(l,r,h-.185,h,k===1?2.38:3.26,-.01,metal)
  }
  const middle=wall(b,attic,k,false),penthouse=wall(b,attic,k,true)
  const upper=k===3?upperFront:k===4?upperEast:
    low[k].map(([x,width])=>[x*middle.e.w/w,width*middle.e.w/w])
  row(middle,k,3,upper)
  row(penthouse,k,4,upper)
  if(k!==1&&k!==5)guard(wallLow,.078,w-.078,deck,-.164)
  middle.band(0,middle.e.w,top-.126,top,.068,-.01,limestone,false)
  penthouse.band(0,middle.e.w,cap-.107,cap,.042,-.01,lead,false)
}

function roof(f,path,y,colour){
  const [left,,[notch,south],,[right,front],[,back]]=path
  const flat=(l,t,r,b)=>f.face(colour,[l,y,t],[l,y,b],[r,y,b],[r,y,t])
  flat(left[0],back,right,south)
  flat(notch,south,right,front)
}

export function nathanResidences(b,r){
  if(!nathanPlan(r))return false
  const f=frame(b,axis,0)
  nathanBeds(b)
  for(let k=0;k<6;k++)facadeRows(b,k)
  roof(f,plinth,deck,0xb6b6af)
  roof(f,attic,cap,0x535b5e)
  for(const [l,t,r,d] of casings){
    f.box((l+r)/2,cap,(t+d)/2,r-l,.51,d-t,0xa7a5a0,0xa8a69f)
    f.box(r-.82,cap+.51,(t+d)/2,1.41,screen-cap-.51,d-t-.36,lead,0x84878a)
    f.box((l+r)/2-1.02,cap+.51,d-.92,r-l-2.4,screen-cap-.51,1.31,lead,0x84878a)
  }
  return true
}

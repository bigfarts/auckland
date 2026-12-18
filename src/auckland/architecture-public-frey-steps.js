// Freyberg Place, Auckland. Cast concrete shifted and folded around
// planters, linked by short flights and the inset black stone rill.
import {ShapeUtils,Vector2} from '../../vendor/three/three.module.js'
import {shade} from '../mesh.js'
import {freyPosts} from './night-lamps-frey.js'
import {frey,freySlabs,freyBeds,freyRun,freyLevel,freyFalls,freyWidth} from './architecture-public-frey-plan.js'

const cast=0xc7c4b9,white=0xd9d6ca,grey=0x8a8980,black=0x262c30,wood=0x99603c,ash=0xb5885b
const soil=0x715443,steel=0x757d7a
const yAt=([x,z],y)=>[x,y,z]
const pathUV=points=>points.flatMap(([x,,z])=>[x/2.8,z/2.8])
const vector=([x,z])=>new Vector2(x,z)

function top(b,ring,y,col,id='kerb'){
  const faces=ShapeUtils.triangulateShape(ring.map(vector),[])
  for(const [a,c,d] of faces){
    const p=[ring[a],ring[d],ring[c]].map(pt=>yAt(pt,y))
    b.face(id,col,...p,null,pathUV(p))
  }
}
function wall(b,a,c,low,high,col,id='kerb'){
  const span=Math.hypot(c[0]-a[0],c[1]-a[1])/2.8
  const h=(high-low)/2.8
  b.face(id,col,yAt(a,low),yAt(a,high),yAt(c,high),yAt(c,low),
    [0,0,0,h,span,h,span,0],[.638,.947,1.015,.771])
}
function side(b,l,r,y,depth,width,high,c,id='metal'){
  const [x,z]=l,dx=r[0]-x,dz=r[1]-z
  const w=Math.hypot(dx,dz)
  b.at(x,y,z,Math.atan2(-dz,dx),()=>b.box(w*.5,0,depth,w,high,width,c,id))
}
function terrace(b,s,i){
  const {ring,y,kind}=s,far=b.level>1
  const tint=shade(kind==='ledge'?white:cast,.963+(i*17%31)*.0027)
  const bottom=Math.max(frey.base-1.184,y-2.167)
  top(b,ring,y,tint)
  for(let j=0;j<ring.length;j++){
    const l=ring[j],r=ring[(j+1)%ring.length]
    if(!far||j===0||kind==='landing')wall(b,l,r,bottom,y,0xbdbab3)
    if(!j&&!b.level&&kind!=='landing'){
      const [x,z]=l,dx=r[0]-x,dz=r[1]-z,w=Math.hypot(dx,dz)
      // Flush edge strip, with restrained anti-skate studs on the
      // long seating ledges. Keep the outer edges clear for walking.
      b.at(x,y,z,Math.atan2(-dz,dx),()=>{
        b.face('paint',0xe2dfd2,[0,.002,.047],[w,.002,.047],[w,.002,0],[0,.002,0])
        if(kind!=='ledge'||w<2.13)return
        const n=Math.max(1,Math.round(w/.835))
        for(let k=0;k<n;k++){
          const a=(k+.5)*w/n
          b.box(a,.006,.054,.041,.013,.124,steel,'metal')
          b.box(a,-.019,-.001,.041,.044,.013,steel,'metal')
        }
      })
    }
  }
}
function offset(ring,amount){
  const edge=(a,b)=>{
    const dx=b[0]-a[0],dz=b[1]-a[1],w=Math.hypot(dx,dz)
    return [-dz/w,dx/w]
  }
  return ring.map((a,i)=>{
    const p=edge(ring[(i+ring.length-1)%ring.length],a),q=edge(a,ring[(i+1)%ring.length])
    const d=amount/Math.max(.379,1+p[0]*q[0]+p[1]*q[1])
    return [a[0]+d*(p[0]+q[0]),a[1]+d*(p[1]+q[1])]
  })
}
function well(b,bed){
  const {ring,y}=bed,inner=offset(ring,.159)
  top(b,inner,bed.soil,soil,'aggregate')
  for(let i=0;i<ring.length;i++){
    const j=(i+1)%ring.length
    wall(b,ring[i],ring[j],y-1.82,y,grey)
    wall(b,inner[j],inner[i],bed.soil-.036,y,cast)
    const p=[ring[i],inner[i],inner[j],ring[j]].map(a=>yAt(a,y))
    b.face('kerb',white,...p,pathUV(p))
  }
  if(b.level>1)return
  if(bed.name==='lower-nikau'){
    const [a,c]=ring
    side(b,a,c,frey.base+.091,-.057,.047,.039,0xffeacb,'archLantern')
    side(b,a,c,frey.base+.141,-.043,.068,.061,cast,'kerb')
  }
}
function water(b){
  const w=freyWidth
  const face=(s,t,y)=>yAt(freyRun(s,t),y)
  const strip=(l,r,a,c,y,col,id)=>{
    b.face(id,col,face(l,a,y),face(l,c,y),face(r,c,y),face(r,a,y),
      [l,a,l,c,r,c,r,a])
  }
  const lift=.019
  const run=.138
  let last=0
  for(const [i,d] of freyFalls.entries()){
    const y=freyLevel(i*3)+lift
    strip(0,w,last,d+.01,y,0x4b6963,'cityRill')
    // Slot diffuser on the first wet riser. The bulbs stay below eye
    // level, projecting into the shallow tray rather than the sky.
    if(b.level<2)side(b,freyRun(.022,d-.021),freyRun(w-.022,d-.021),
      y+.012,-.001,.042,.024,0xccecff,'archLantern')
    for(let j=0;j<6;j++){
      const t=d+j*run,a=y+j*frey.rise*.5,c=a+frey.rise*.5
      b.face('stationCascade',black,face(0,t,a-.015),face(0,t,c),face(w,t,c),face(w,t,a-.015),
        [0,a,0,c,w,c,w,a])
      strip(0,w,t,t+run,c,0x283b3d,'cityRill')
    }
    last=d+run*6
  }
  strip(0,w,last,6.617,freyLevel(12)+lift,0x395551,'cityRill')
  wall(b,freyRun(0,0),freyRun(w,0),frey.base-.63,frey.base+lift,black)
  if(b.level<2){
    side(b,freyRun(0,0),freyRun(w,0),frey.base+lift,.006,.044,.018,steel)
    for(let i=0;i<37;i++){
      const t=(i+.5)*w/37
      side(b,freyRun(t-.008,-.076),freyRun(t+.008,-.076),frey.base+lift,-.002,.119,.023,steel)
    }
  }
}
function bench(b,x,z,y,w,angle=0){
  b.at(x,y,z,angle,()=>{
    b.box(0,.177,.025,w-.11,.324,.459,0x494948,'metal')
    const n=b.level?1:Math.ceil(w/.082)
    for(let i=0;i<n;i++){
      const dx=(i+.5)*w/n-w*.5
      const c=i%4===1?ash:wood
      b.box(dx,.403,0,w/n-.007,.115,.57,c,'paint',.711)
      if(!b.level)b.box(dx,.218,-.249,w/n-.007,.35,.069,c,'paint',.681)
    }
    b.hit(0,0,w,.556)
  })
}
function edgeSeats(b){
  // Bench returns face the lower square. Surveyed pavement grade varies
  // by more than a metre at the High Street end of the square.
  bench(b,-7.962,10.016,12.942,3.461,.257)
  if(!b.level){
    const q=freyBeds.find(p=>p.name==='square')
    const [l,r]=q.ring
    const a=Math.atan2(l[1]-r[1],r[0]-l[0])
    b.at((l[0]+r[0])*.5,q.y-.141,(l[1]+r[1])*.5,a+Math.PI,
      ()=>b.label('FREYBERG PLACE',0,0,.017,2.28,.166,0xb88047,0x8a8980,'vinyl'))
  }
}
export function freySteps(b){
  if(b.level<3)freyPosts(b)
  for(const [i,s] of freySlabs.entries())if(s.kind!=='bed')terrace(b,s,i)
  for(const bed of freyBeds)well(b,bed)
  water(b)
  if(b.level<2)edgeSeats(b)
}

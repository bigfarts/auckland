// Freyberg Place, Auckland. Cast concrete shifted and folded around
// planters, linked by short flights and the inset black stone rill.
import {ShapeUtils,Vector2} from '../../vendor/three/three.module.js'
import {shade} from '../mesh.js'
import {freyPosts} from './night-lamps-frey.js'
import {frey,freySlabs,freyBeds,freyRun,freyLevel,freyFalls,freyWidth} from './architecture-public-frey-plan.js'

const cast=0xe1e2df,white=0xe9ebe8,grey=0xc8cac7,black=0x1c2224,wood=0x99603c,ash=0xb5885b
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
    if(!far||j===0||kind==='landing')wall(b,l,r,bottom,y,0xd3d5d2)
    if(!j&&!b.level&&kind!=='landing'){
      const [x,z]=l,dx=r[0]-x,dz=r[1]-z,w=Math.hypot(dx,dz)
      // Flush edge strip, with restrained anti-skate studs on the
      // long seating ledges. Keep the outer edges clear for walking.
      b.at(x,y,z,Math.atan2(-dz,dx),()=>{
        b.face('paint',0xdbdcd5,[0,-.011,-.003],[0,.002,.008],[w,.002,.008],[w,-.011,-.003])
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
  const strip=(a,c,y,col=black)=>{
    if(c<=a)return
    b.face('cityRill',col,face(0,a,y),face(0,c,y),face(w,c,y),face(w,a,y),
      [0,a-c,0,0,w,0,w,a-c])
  }
  const lift=.019,run=.207,fall=frey.rise*.75
  let last=0
  for(const [i,d] of freyFalls.entries()){
    const y=freyLevel(i*3)+lift
    strip(last,d-.048,y,0x222b2b)
    // Slot diffuser on the first wet riser. The bulbs stay below eye
    // level, projecting into the shallow tray rather than the sky.
    if(b.level<2)side(b,freyRun(.022,d-.021),freyRun(w-.022,d-.021),
      y+.012,-.001,.042,.024,0xccecff,'archLantern')
    for(let j=0;j<4;j++){
      // Free fall from a rounded black basalt edge. Forward travel
      // grows with time, drop with its square. Negative u tags the
      // upright water sheet, v is the phase from impact to crest.
      const t=d+j*run,a=y+j*fall,c=a+fall
      const n=b.level>1?1:3
      for(let k=0;k<n;k++){
        const f0=1-k/n,f1=1-(k+1)/n
        const base=(i*4+j)*2
        const l=t-f0*.048,r=t-f1*.048
        const A=c-f0*f0*fall,B=c-f1*f1*fall
        const u=base+1-f0,v=base+1-f1
        b.face('cityRill',black,face(0,l,A),face(0,r,B),face(w,r,B),face(w,l,A),
          [-1,u,-1,v,-1-w,v,-1-w,u])
      }
      if(j<3)strip(t,t+run-.048,c)
    }
    last=d+run*3
  }
  strip(last,6.617,freyLevel(12)+lift)
  wall(b,freyRun(0,0),freyRun(w,0),frey.base-.63,frey.base+lift,black)
  wall(b,freyRun(0,6.617),freyRun(w,6.617),freyLevel(12),freyLevel(15),grey)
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
  bench(b,-8.043,9.734,12.925,3.461,.257)
  const q=freyBeds.find(p=>p.name==='high-street')
  for(const i of [2,3]){
    const [a,c]=q.ring[i],[d,e]=q.ring[i+1]
    const angle=Math.atan2(c-e,d-a)+Math.PI
    const w=Math.hypot(d-a,e-c)
    b.at((a+d)*.5,0,(c+e)*.5,angle,()=>{
      bench(b,0,.272,12.727,w-.227)
      if(i===3&&!b.level)b.label('FREYBERG PLACE',0,q.y-.164,.014,
        2.719,.273,0xc3884f,grey,'vinyl')
    })
  }
  for(const x of [-31.612,-28.267]){
    b.box(x,12.944,-.597,.727,.602,.74,white,'kerb',.668)
    b.hit(x,-.597,.727,.74)
  }
  bench(b,-29.9395,-.597,12.791,2.625)
  if(!b.level){
    for(const x of [-6.836,-6.029,-5.222])bikeRack(b,x,4.681,12.839)
  }
}
function bikeRack(b,x,z,y){
  b.at(x,y,z,Math.PI*.5,()=>{
    for(const d of [-1,1])b.pipe([d*.359,-.129,0],[d*.359,.564,0],.031,steel,'metal',.031,7,false)
    for(let i=0;i<9;i++){
      const p=j=>[Math.cos(j*Math.PI/9)*.359,.564+Math.sin(j*Math.PI/9)*.359,0]
      b.pipe(p(i),p(i+1),.031,steel,'metal',.031,7,false)
    }
    b.hit(0,0,.786,.067)
  })
}
export function freySteps(b){
  if(b.level<3)freyPosts(b)
  for(const [i,s] of freySlabs.entries())if(s.kind!=='bed')terrace(b,s,i)
  for(const bed of freyBeds)well(b,bed)
  water(b)
  if(b.level<2)edgeSeats(b)
}

// Low service building along the Courthouse Lane boundary. The level
// roof at 18.41 m follows the returns above the sloping paving.
export function squareStore(b){
  b.at(frey.x,0,frey.z,-Math.atan2(frey.s,frey.c),()=>{
    b.at(-.868,0,38.591,Math.atan2(-3.076,3.664)+Math.PI,()=>{
      b.box(0,16.365,0,4.807,3.875,3.058,0xb3b0a2,'plaster',.628)
      b.box(0,18.351,0,4.984,.117,3.174,steel,'metal')
      b.box(0,18.148,0,4.887,.291,3.135,0x9a9d98,'kerb')
      if(b.level>1)return
      for(const d of [-1,1]){
        const x=.929*d-.041
        b.box(x,16.934,1.546,1.834,2.086,.062,0x525856,'metal')
        b.box(x,16.934,1.573,1.728,1.983,.045,0x797e79,'metal')
        if(!b.level)for(let i=0;i<11;i++)b.box(x,17.933-i*.042,1.61,1.639,.033,.044,0x646867,'metal')
      }
    })
  })
  return true
}

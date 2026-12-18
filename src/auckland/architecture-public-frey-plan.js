// Freyberg Place. Local x runs across the square from High Street to
// O’Connell, z uphill towards the old courthouse. BA32_1000_3604 2024
// airborne returns, orthophoto, Isthmus' site plan and as-built photos.
// https://isthmus.co.nz/project/freyberg-place/
// https://landezine-award.com/freyberg-place/
// https://www.stevenslawson.co.nz/projects/ellenmelvillecentre/
export const frey={
  x:1548.4,z:-968.42,c:.975859040617109,s:.21840131145635394,
  hall:3973022,wing:3973296,store:-1343150740,base:12.839,rise:.1558,upper:16.644,
  face:-3.212,entry:-2.074,posts:[-23.462,-19.222,-14.982,-10.742],
  lip:3.592,front:3.045,back:-10.419,corner:-5.384
}
const {x:X,z:Z,c:C,s:S,base,rise}=frey
export const freyPoint=(x,z)=>[X+C*x-S*z,Z+S*x+C*z]
export const freyLocal=(x,z)=>[C*(x-X)+S*(z-Z),C*(z-Z)-S*(x-X)]
export function nearFrey(x,z,pad=0){
  return x>1500-pad&&x<1559+pad&&z> -993-pad&&z< -927+pad
}
export const freyLevel=i=>base+i*rise
export const freyFrame=[X,Z,Math.atan2(S,C)]
const plane=[frey.hall,freyFrame,[
  [-25.61,-10.69,-8.583,3.658,frey.upper-.417,21.587],
  [-25.61,-10.69,-8.583,-8.619,10.773,frey.upper],
  [-25.65,-8.619,-23.459,frey.face,10.771,frey.upper],
  [-23.49,-8.619,-20.916,-5.163,10.771,frey.upper],
  [-10.744,-8.619,-8.583,frey.face,10.771,frey.upper],
  [-13.267,-8.619,-10.744,-5.163,10.771,frey.upper],
  [-8.583,-10.231,-5.343,-1.848,10.771,19.892]
]]
export const melvilleVolumes=[plane,[frey.wing,freyFrame,[
  [-37.518,-10.637,-25.61,-3.104,10.187,19.927]
]], [frey.store,freyFrame,[
  [[[-3.734,38.259],[.023,41.312],[1.95,38.934],[-1.71,35.859]],14.687,18.412]
]]]

// The cascade and the diagonal run of seating share a straight lip.
// Stair goings are in this local frame, not distances along a street.
export const freyRun=(s,t)=>[-22.12+.87683*s+.48080053*t,18.704-.48080053*s+.87683*t]
export const freyFalls=[.951,2.584,4.214,5.762]
export const freyWidth=2.734
const treads=[0,.345,.69,1.035,1.817,2.162,2.507,2.852,3.197,4.026,4.371,4.716,5.061,5.406,5.751,6.617]
const A=i=>freyRun(-2.397,treads[i]),W=i=>freyRun(0,treads[i]),P=i=>freyRun(freyWidth,treads[i])

// Each polygon supplies the mesh, the physical foot level, and the
// recess in the triangulated survey. Keep the concrete benches distinct
// from the low flights that link their ends.
export const freySlabs=[],freyBeds=[]
const mix=(a,b,t)=>a+(b-a)*t
function trace(knots){
  return i=>{
    for(let k=1;k<knots.length;k++){
      const [l,a,b]=knots[k-1],[r,c,d]=knots[k]
      if(i<=r)return [mix(a,c,(i-l)/(r-l)),mix(b,d,(i-l)/(r-l))]
    }
  }
}
function bounds(ring){
  const u=ring.map(p=>p[0]),v=ring.map(p=>p[1])
  return {x0:Math.min(...u),x1:Math.max(...u),z0:Math.min(...v),z1:Math.max(...v)}
}
function slab(level,ring,kind='step',bottom=level-1){
  freySlabs.push({ring,kind,level,y:freyLevel(level),low:freyLevel(bottom),...bounds(ring)})
}
function garden(name,level,ring,soil=freyLevel(level)-.065){
  const bed={name,level,y:freyLevel(level),soil,ring,...bounds(ring)}
  freyBeds.push(bed)
  slab(level,ring,'bed',Math.max(-3,level-4))
}
function steps(left,right,first=0,last=15,levels=1,kind='step'){
  for(let i=first;i<last;i+=levels){
    const k=Math.min(i+levels,last)
    slab(k,[left(i),right(i),right(k),left(k)],kind,i)
  }
}
const west=trace([[0,-35.361,25.182],[8,-34.243,28.122],[15,-33.081,30.682]])
const elbow=trace([[0,-30.839,24.161],[9,-29.257,27.114],[15,-28.324,29.401]])
// Long folded seat ledges with shorter flights at both ends.
steps(west,elbow)
steps(elbow,A,0,15,3,'ledge')
steps(A,W)

// Lower flights turn around the palms. From the last turn the main
// walk reaches the same stone landing as the diagonal flight.
const knee=trace([[0,-13.297,17.103],[3,-13.035,18.259],[6,-13.944,19.912],
  [9,-13.721,21.146],[12,-13.124,22.846],[15,-12.447,24.489]])
const fold=trace([[0,-12.096,15.732],[3,-11.621,17.077],[6,-12.146,19.245],
  [9,-11.608,20.838],[12,-11.284,22.768],[15,-10.276,24.329]])
const east=trace([[0,-9.124,16.587],[6,-9.588,19.513],[12,-9.471,22.536],[15,-9.031,24.831]])
steps(knee,fold)
steps(fold,east,0,15,3,'ledge')
slab(15,[P(12),knee(12),knee(15),P(15)],'landing',9.4)
const north=[-24.863,28.635],corner=[-17.028,26.746],tip=[-9.151,27.959]
const upperL=[-16.713,26.407],upperR=[-11.823,27.378]
slab(15,[elbow(15),A(15),north,[-28.444,30.164]],'landing',12)
slab(15,[A(15),W(15),corner,north],'landing',12)
slab(15,[W(15),P(15),upperL,corner],'landing',12)
slab(15,[P(15),knee(15),upperR,upperL],'landing',12)
slab(15,[knee(15),fold(15),east(15),tip,upperR],'landing',12)

// The upper flight turns slightly west. Survey returns over the middle
// two metres rise from 15.2 to 17.45 by z=31.4, followed by a broad
// landing before the three shallow rises at the palm-lined boundary.
const high=(p,shift)=>i=>[p[0]+shift*(i-15),p[1]+(i-15)*.315+(i>=30?2.493:0)]
const highLeft=high(upperL,-.043),highRight=high(upperR,.02)
slab(15,[corner,upperL,highLeft(16)],'landing',12)
steps(highLeft,highRight,15,33)
// Low concrete returns retain the planted slope on both sides. Keep
// the first turning tread clear beside the diagonal flight.
const cheek=(edge,w)=>i=>{
  const [x,z]=edge(i)
  return [x+w,z+.19*w]
}
steps(cheek(highLeft,-.398),highLeft,17,29,3,'ledge')
steps(highRight,cheek(highRight,.347),15,30,3,'ledge')
slab(33,[highLeft(33),highRight(33),[-10.916,36.115],[-17.99,36.108]],'landing',30)

// The planted wells leave a full concrete rim for the perimeter drain
// and a strip of clear walking surface on either side of the cascade.
garden('lower-nikau',3,[P(0),knee(0),knee(3),knee(6),P(6)])
garden('upper-nikau',9.4,[P(6),knee(6),knee(9),knee(12),P(12)])
garden('east',11.3,[[-8.902,21.554],[-6.471,21.079],[-5.447,24.173],[-7.017,27.115],[-8.621,26.737]])
garden('east-low',6,[[-9.131,18.61],[-6.117,17.93],[-5.842,20.703],[-9.123,21.203]])
garden('square',2.6,[[-9.816,10.594],[-6.132,9.656],[-5.324,12.341],[-7.166,14.76],[-8.863,13.629]])
garden('upper',19,[[-22.31,28.319],[-17.584,27.409],[-17.784,30.378],[-22.178,30.138]])
garden('top',23,[[-25.754,29.628],[-22.54,28.838],[-22.682,30.534],[-18.394,30.792],[-19.526,32.173],[-25.17,32.415]])
garden('high-street',4.67,[[-37.911,10.3],[-35.26,8.721],[-31.652,9.53],
  [-30.775,11.82],[-32.063,14.6],[-36.891,15.34],[-38.117,13.85]],12.912)

function contains(ring,x,z){
  let inside=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[i],p=ring[j]
    if((a[1]>z)!==(p[1]>z)&&x<(p[0]-a[0])*(z-a[1])/(p[1]-a[1])+a[0])inside=!inside
  }
  return inside
}
function within(q,x,z){
  return x>=q.x0&&x<=q.x1&&z>=q.z0&&z<=q.z1&&contains(q.ring,x,z)
}
const pond=[W(0),P(0),P(15),W(15)]
const boundsPond=bounds(pond)
const bins=new Map()
for(const p of freySlabs){
  for(let i=Math.floor(p.x0/3);i<=Math.floor(p.x1/3);i++)
    for(let j=Math.floor(p.z0/3);j<=Math.floor(p.z1/3);j++){
      const key=i*32+j
      if(!bins.has(key))bins.set(key,[])
      bins.get(key).unshift(p)
    }
}
export function freySlab(x,z){
  const list=bins.get(Math.floor(x/3)*32+Math.floor(z/3))
  if(list)for(const q of list)if(within(q,x,z))return q
}
function distance(x,z,ring,r){
  if(contains(ring,x,z))return true
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [u,v]=ring[j],[a,b]=ring[i],dx=a-u,dz=b-v
    const t=Math.min(1,Math.max(0,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz)))
    if((x-u-dx*t)**2+(z-v-dz*t)**2<r*r)return true
  }
  return false
}
export function melvilleBlocked(x,z,r){
  if(x> -37.53-r&&x< -23.336+r&&z> -10.727-r&&z< -3.107+r)return true
  if(x> -23.485-r&&x< -10.715+r&&z> -10.727-r&&z< -8.619+r)return true
  if(x> -23.485-r&&x< -10.715+r&&z< -5.163+r&&z> -8.631&&(x< -20.916+r||x> -13.267-r))return true
  if(x> -10.751-r&&x< -5.324+r&&z> -10.371-r&&z< -1.832+r)return true
  if(z>frey.face-r&&z<.264+r&&(Math.abs(x+23.403)<r+.238||Math.abs(x+10.803)<r+.238))return true
  for(const t of frey.posts)if(Math.abs(x-t)<r+.197&&(Math.abs(z-frey.front)<r+.197||Math.abs(z-frey.face)<r+.197))return true
  return false
}
export function freyBlocked(X,Z,r){
  const [x,z]=freyLocal(X,Z)
  if(z<5.2)return melvilleBlocked(x,z,r)
  if(x>boundsPond.x0-r&&x<boundsPond.x1+r&&z>boundsPond.z0-r&&z<boundsPond.z1+r&&distance(x,z,pond,r))return true
  for(const b of freyBeds)
    if(x>b.x0-r&&x<b.x1+r&&z>b.z0-r&&z<b.z1+r&&distance(x,z,b.ring,r))return true
  return false
}
export function freyFloor(X,Z,world){
  const [x,z]=freyLocal(X,Z)
  if(x>=-25.701&&x<=-8.492&&z> -8.677&&z<=3.797)return base
  const s=freySlab(x,z)
  if(s)return s.y
  if(world&&inPlaza(x,z))return world.terrain(X,Z)+.132
}

// The granite floor is continuous with the O'Connell Street approach
// and the paved end of Chancery Street. Stop before the High St kerb.
export const freySquare=[
  [-39.188,-2.145],[-31.715,-4.384],[-22.476,-5.343],[-8.61,-4.069],
  [-4.921,-1.784],[4.891,-1.784],[4.78,.621],[11.47,-1.57],
  [13.129,4.709],[7.321,7.034],[3.871,9.461],[1.926,15.878],
  [-2.376,16.344],[-2.336,21.666],[-38.936,19.805]
]
function inPlaza(x,z){
  return x> -39.3&&x<13.4&&z> -5.45&&z<22&&contains(freySquare,x,z)
}
export function inFreyberg(X,Z,r=0){
  if(!nearFrey(X,Z,r))return false
  const [x,z]=freyLocal(X,Z)
  return inPlaza(x,z)||r>0&&distance(x,z,freySquare,r)
}

// Lower the smoothed ground survey directly under the stepped strip.
// A small clearance at neighbouring sample points prevents a diagonal
// terrain triangle from emerging through the riser on the lower side.
const gradeBins=new Map()
for(const q of [...freySlabs,{...boundsPond,ring:pond,y:base}]){
  for(let i=Math.floor((q.x0-1.314)/3);i<=Math.floor((q.x1+1.314)/3);i++)
    for(let j=Math.floor((q.z0-1.314)/3);j<=Math.floor((q.z1+1.314)/3);j++){
      const key=i*32+j
      if(!gradeBins.has(key))gradeBins.set(key,[])
      gradeBins.get(key).push(q)
    }
}
export function freyGrade(X,Z,raw){
  const [x,z]=freyLocal(X,Z)
  if(x< -36.8||x> -3.978||z< -10.381||z>36.862)return raw
  let y=raw
  const w=Math.max(0,Math.min(1,(x+33.184)/3.2,(-4.946-x)/2.804,(z+10.361)/1.322,(19.483-z)/6.72))
  if(w>0){
    const plane=base-.132-.00473*Math.max(0,z-3.31)-.01277*Math.max(0,-25.971-x)
    y=mix(y,plane,w)
    // The interior floor is a poured slab. Recess the ground wearing
    // surface below it and feather the edge under the sliding track.
    const cut=Math.max(0,Math.min(1,(x+23.614)*2.217,(-10.591-x)*2.217,(.371-z)*1.478))
    y-=.071*cut*w
  }
  if(z>8.27&&z<36.862){
    const list=gradeBins.get(Math.floor(x/3)*32+Math.floor(z/3))
    if(list)for(const p of list){
      if(x<p.x0-1.314||x>p.x1+1.314||z<p.z0-1.314||z>p.z1+1.314)continue
      // The lowest tray starts only 19 mm proud of the apron. Its
      // adjacent foot slab must finish flush, not a full riser below.
      const cut=p.y-(p.ring===pond?.14:.296)
      if(y>cut&&distance(x,z,p.ring,1.204))y=cut
    }
    if(x> -18.53&&x< -10.42&&z>35.406){
      const fade=Math.min(1,(z-35.406)/.688)
      y=mix(y,mix(freyLevel(33)-.143,raw,Math.max(0,(z-36.094)/.768)),fade)
    }
  }
  return y
}

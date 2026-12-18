// Campbell House and UniLodge. Local u runs up Lorne toward Mayoral
// Drive, v runs into the site. Registered on the historic brick edge,
// the 1,939 m² cadastral boundary and the Mayoral footpath. Metres.
// https://www.ashtonmitchell.com/project/unilodge-auckland-central/
// https://architecturenow.co.nz/articles/student-rooming/
const along=Math.hypot(20.7,46.1)
export const campbell={
  id:3972549,x:1351.9,z:-462.6,c:20.7/along,s:46.1/along,
  threshold:26.97,lip:1.27,front:4.26,doorL:54.85,doorR:56.62
}
export function campbellPoint(u,v){
  const {x,z,c,s}=campbell
  return [x+c*u+s*v,z+s*u-c*v]
}
export function campbellLocal(x,z){
  const p=campbell,dx=x-p.x,dz=z-p.z
  return [p.c*dx+p.s*dz,p.s*dx-p.c*dz]
}

// Public steps 1460689702. The two endpoints define the actual stair
// axis, which differs from both the lobby glass and the opposite wall.
export const campbellSteps={
  x:1385.15,z:-402.55,span:Math.hypot(2.55,1.55),half:2.46,
  bottom:27.383,top:28.812,count:9,apron:-1.18,landing:4.13,rails:[-2.34,0,2.34]
}
export function stepPoint(u,v){
  const p=campbellSteps,c=2.55/p.span,s=1.55/p.span
  return [p.x+c*u+s*v,p.z+s*u-c*v]
}
export function stepLocal(x,z){
  const p=campbellSteps,c=2.55/p.span,s=1.55/p.span,dx=x-p.x,dz=z-p.z
  return [c*dx+s*dz,s*dx-c*dz]
}

export function stepHeight(n){
  const p=campbellSteps
  return p.bottom+(p.top-p.bottom)*n/p.count
}

export function nearCampbell(x,z,pad=0){
  return x>=1371-pad&&x<=1394+pad&&z>=-423-pad&&z<=-395+pad
}

function inside(u,v){
  return u>=50.41&&u<63.66&&v>=4.26&&v<13.86&&(u<60.99||v>=6.99)
}
export function campbellAccess(x,z,r){
  // Part of the survey polygon represents the earlier excavation.
  // Open the old west return where the new accessible lobby stands.
  const [u,v]=campbellLocal(x,z)
  return u>=50.41+r&&u<63.66&&v<13.86
}

export function campbellStepFloor(x,z){
  const p=campbellSteps
  const [a,d]=stepLocal(x,z)
  if(a>=p.apron&&a<p.landing&&Math.abs(d)<p.half){
    if(a<0)return p.bottom
    return stepHeight(Math.min(p.count,1+Math.floor(a*p.count/p.span)))
  }
  return null
}

export function campbellFloor(x,z){
  const [u,v]=campbellLocal(x,z)
  if(inside(u,v))return campbell.threshold+.022
  if(u>=50.42&&u<=60.99&&v>=1.269&&v<4.26)return campbell.threshold+.014
  return null
}

export function campbellStepBlocked(x,z,r){
  const p=campbellSteps,[a,d]=stepLocal(x,z)
  if(a>-.48-r&&a<p.span+.48+r){
    if(Math.abs(d)>p.half-.18-r&&Math.abs(d)<p.half+.09+r)return true
    if(Math.abs(d)<.043+r)return true
  }
  return false
}

export const lobbyPots=[
  [50.927,9.522,.271,.525,0x9e9a85,.682],
  [51.039,10.11,.214,.364,0x8e7561,.742],
  [54.43,12.145,.384,.494,0x918877,1.346]
]

export function campbellBlocked(x,z,r){
  const [u,v]=campbellLocal(x,z)
  if(Math.hypot(u-66.88,v-3.614)<.317+r)return true
  const overlap=(a,b,c,d)=>u>a-r&&u<b+r&&v>c-r&&v<d+r
  // Glazed doors are open at the centre. The two side returns are
  // solid, including the reception hatch and doors to the private wing.
  if(overlap(50.41,campbell.doorL,4.184,4.384)||
    overlap(campbell.doorR,61.07,4.178,4.355)||
    overlap(50.307,50.573,4.261,13.859)||
    overlap(60.919,61.09,4.26,6.998)||
    overlap(60.919,63.683,6.916,7.134)||
    overlap(63.537,63.725,6.91,13.93)||
    overlap(50.402,63.729,12.81,13.937))return true
  // Glazed returns and the seating area stay clear of the entry.
  for(const [a,d,w] of lobbyPots)if(Math.hypot(u-a,v-d)<w+r)return true
  if(overlap(59.802,60.605,7.738,10.046)||
    overlap(59.181,63.587,10.58,12.818))return true
  if(overlap(50.398,60.115,1.179,1.375)||
    overlap(50.409,52.403,1.273,3.894)||
    overlap(61.24,63.373,3.748,4.26)||
    overlap(61.205,63.414,4.231,7.16))return true
  return false
}

export function campbellCut(x,z,r){
  return Math.abs(x-1383)<r+10&&Math.abs(z+412)<r+10
}
export function openCampbell(g){
  const p=campbell
  g.save()
  g.transform(p.c,p.s,p.s,-p.c,p.x,p.z)
  g.clearRect(50.291,4.133,10.705,9.614)
  // Recesses behind the hatch and the glazed staff door.
  g.clearRect(48.678,10.266,1.78,2.052)
  g.clearRect(60.875,6.998,2.797,6.749)
  g.restore()
}

// The mapped benches are now the built-in timber seats beside the
// planter. Placement can move a loose bin or cycle stand along the
// same frontage, but not onto a landing or across the shop doors.
export function campbellKeepClear(x,z,r){
  if(!nearCampbell(x,z,r))return false
  const [a,d]=stepLocal(x,z)
  if(a>campbellSteps.apron-r&&a<campbellSteps.landing+.27+r&&Math.abs(d)<campbellSteps.half+.07+r)return true
  const [u,v]=campbellLocal(x,z)
  return u>50.05-r&&u<64.12+r&&v>1.19-r&&v<14.29+r
}

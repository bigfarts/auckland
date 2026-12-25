// Service area beside Ostend Domain. See scripts/auckland/ostend-store.md.
import {frame} from './architecture-frame.js'
import {facade} from './architecture-survey-wall.js'
import {flutes} from './architecture-container.js'
import {tankBody} from './architecture-tanks.js'

// The centre section is lower and much brighter. Carry each surveyed
// plane all the way to both eaves and return the painted edge there.
const bays=[
  [-3.87,-1.59,4.619,-.00947,.03946,[0xb6977c,0xc1a486,0xb48666,0x9a6f56]],
  [-1.59,1.79,4.603,.01756,.03366,[0xe2ddd4,0xe7e5dc,0xe9e9df,0xe2dfd6]],
  [1.79,3.87,4.727,-.00303,.03412,[0x97745f,0xb18e74,0xbb9d84,0xa7826d]]
]
// Nine cross sections of eight samples. Relative lightness in
// linear percent, measured inside the end sheets clear of shadows.
const ends=[
  [128,149,166,115,71,78,57,33,151,153,159,123,74,89,67,29,
    120,124,135,115,58,77,86,28,150,87,127,119,63,91,79,24,
    140,137,137,112,61,82,83,28,112,72,126,108,61,80,65,26,
    122,81,79,102,75,89,62,30,152,173,154,124,111,104,94,34,
    105,163,146,155,140,172,138,40],
  [32,87,105,159,77,80,51,46,42,106,100,122,79,83,70,88,
    31,74,69,149,95,91,72,75,33,93,50,85,99,99,100,77,
    74,66,56,90,105,70,86,109,47,61,60,176,81,75,119,129,
    53,114,94,184,124,135,149,156,135,112,118,158,136,140,139,139,
    79,138,130,142,145,163,161,133]
]
const top=4.434,frameTone=0x655c55
function serviceBox(b,axis){
  const f=frame(b,axis,0)
  const [x,z,yaw]=axis,c=Math.cos(yaw),s=Math.sin(yaw)
  const point=(u,v)=>[x+c*u-s*v,z+s*u+c*v]
  const wall=(a,t,d,h,body)=>{
    const [x,z]=point(a,t),[X,Z]=point(d,h),w=Math.hypot(X-x,Z-z)
    const side=facade(b,{x,z,w,nx:(z-Z)/w,nz:(X-x)/w},
      {body,material:'metal',base:2.3})
    side.fill(0,w,1.64,2.264,0,0x4f524e)
    flutes(side,0,w,2.264,top)
    if(!f.coarse){
      side.band(0,w,2.25,2.315,.058,-.018,frameTone)
      // Close the openings left by the projecting flutes.
      side.band(0,w,top-.036,top+.036,.054,-.018,frameTone)
    }
  }
  const t=-1.42,d=1.42
  for(const [l,r,y,du,dv,tones] of bays){
    const lip=(a,b)=>[a,y+du*a+dv*b,b]
    if(l!==-1.59&&!f.far){
      const gain=ends[l<0?0:1]
      // Keep the normal and rib coordinates continuous across the grid.
      const vertex=k=>{
        const a=l+(r-l)*(k%8)/7,v=t+(d-t)*Math.floor(k/8)/8
        const [X,Z]=point(a,v)
        return {p:[X,lip(a,v)[1],Z],uv:[v/.615,a/.615],value:gain[k]*.01}
      }
      const samples=gain.map((v,k)=>vertex(k))
      for(let j=0;j<8;j++)for(let h=0;h<7;h++){
        const k=j*8+h
        const cell=[samples[k],samples[k+8],samples[k+9],samples[k+1]]
        b.face('roof',l<0?0xa1795c:0xa67f68,...cell.map(q=>q.p),cell.flatMap(q=>q.uv),cell.map(q=>q.value))
      }
    }else for(let j=0;j<tones.length;j++){
      const a=l+(r-l)*j/tones.length,g=l+(r-l)*(j+1)/tones.length
      f.face(tones[j],lip(a,t),lip(a,d),lip(g,d),lip(g,t),27)
    }
    // The vertical faces below each step belong to a single bay.
    const body=l===-1.59?0x8a8980:0x77726c
    wall(l,d,r,d,body)
    wall(r,t,l,t,body)
    f.face(frameTone,[l,top,d],[r,top,d],lip(r,d),lip(l,d),25)
    f.face(frameTone,[r,top,t],[l,top,t],lip(l,t),lip(r,t),25)
    // Omit the two buried end faces of the lower centre bay.
    if(l!==-1.59){
      f.face(frameTone,[l,top,t],[l,top,d],lip(l,d),lip(l,t),25)
      f.face(frameTone,[r,top,d],[r,top,t],lip(r,t),lip(r,d),25)
    }
  }
  wall(-3.87,t,-3.87,d,0x696861)
  wall(3.87,d,3.87,t,0x696861)
  if(!f.coarse)for(const u of [-3.87,-1.59,1.79,3.87])
    for(const v of [t,d])f.box(u,2.245,v,.096,top-2.245,.096,frameTone)
}

export function ostendService(b,q){
  if(q.tanks)for(const tank of q.tanks)tankBody(b,tank)
  else serviceBox(b,q.axis)
  return true
}

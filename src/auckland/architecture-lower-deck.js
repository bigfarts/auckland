// Lower terraces attach to the signed host at both viewing distances.
// In these frames U advances along a street and positive V is indoors.
import {frame} from './architecture-frame.js'
import {edges,roof} from './roofs.js'

const ivory=0xd3cdb9,edge=0xd7dad7,beam=0xaaa99e,concrete=0x92918b
const alloy=0xa5adae,steel=0x4e595e,reveal=0x737878

function wall(f,l,r,y,h,v,col,material){
  f.face(col,[r,y,v],[l,y,v],[l,h,v],[r,h,v],material)
}
function opening(f,l,r,y,h,v){
  f.face(reveal,[l,y,v],[l,y,0],[l,h,0],[l,h,v])
  f.face(reveal,[r,y,0],[r,y,v],[r,h,v],[r,h,0])
  f.face(reveal,[l,h,0],[r,h,0],[r,h,v],[l,h,v])
}
function strike(b,e,l,r,v){
  if(b.level===3||r-l<.04)return
  const {x,z,c,s,theta}=e,u=(l+r)*.5
  b.hit(x+u*c-(v+.14)*s,z+u*s+(v+.14)*c,r-l,.3,-theta)
}

function access(b,e,f,canopy){
  const wallTop=canopy-.24
  let start=0
  function panel(a,d){
    if(d-a<.04)return
    wall(f,a,d,1.75,wallTop,0,beam,22)
    strike(b,e,a,d,0)
    if(f.coarse)return
    wall(f,a,d,1.78,3.91,-.042,steel)
    const bays=Math.max(1,Math.round((d-a)/1.44))
    for(let k=1;k<bays;k++){
      const u=a+(d-a)*k/bays
      f.box(u,3.91,-.008,.023,wallTop-3.91,.023,reveal)
    }
    for(const y of [3.92,5.68,6.88])wall(f,a,d,y,y+.027,-.022,reveal)
  }
  for(const [l,r,v,foot]of e.doors){
    panel(start,l)
    const h=foot?6.44:6.84,w=r-l,c=(l+r)*.5
    wall(f,l,r,h,wallTop,0,beam)
    opening(f,l,r,1.7,h,v)
    strike(b,e,l,r,v)
    // Join both returns to the backstop. A walking camera can move
    // sideways as well as straight towards the screen.
    if(!f.far)for(const u of [l,r]){
      b.hit(e.x+u*e.c-.5*v*e.s,e.z+u*e.s+.5*v*e.c,.125,v,-e.theta)
    }
    if(foot){
      f.glass(0x49616c,0,2,1,[r,3.33,v],[l,3.33,v],[l,h,v],[r,h,v])
      if(!f.far)f.box(c,3.27,v-.033,.069,h-3.27,.071,alloy)
    }else{
      // The covered interior is not surveyed. Finish behind the opening
      // with a recessed industrial screen rather than creating a route.
      // Back the perforations so they never expose a remote office
      // elevation or the interpolated ground behind the gate.
      wall(f,l-.037,r+.037,1.7,h+.03,v+.055,0x292f31)
      wall(f,l,r,1.7,h,v,steel,26)
      if(!f.coarse)for(let y=3.55;y<h-.08;y+=.183)wall(f,l,r,y,y+.029,v-.021,steel)
    }
    if(!f.far){
      for(const u of [l,r])f.box(u,2.7,-.018,.138,h-2.7,.185,alloy)
      f.box(c,h-.011,.098,w,.116,.384,steel)
      if(!foot)for(const u of [l+.46,r-.46])f.box(u,3.02,v*.67,.115,.26,v*.71,concrete)
    }
    start=r
  }
  panel(start,e.w)
}

function rail(f,l,r,floor,top,open){
  const w=r-l,c=(l+r)*.5,a=floor+.091,h=top-.43
  if(!open){
    wall(f,l,r,floor,top,.728,0x394348)
    if(f.coarse){
      wall(f,l,r,floor,floor+.26,.02,beam)
    }else{
      f.box(c,floor-.046,.325,w,.19,.81,beam)
      f.box(c,h,.333,w,.43,.74,beam,concrete,true)
      for(const x of [l,r])f.box(x,floor,.314,.097,top-floor,.788,alloy)
      f.box(c,floor,.154,.058,top-floor,.056,alloy)
    }
  }
  // Open rails sit proud of the dark inner bays. A few wide courses
  // span the taller upper opening. Subdivide only in the street mesh.
  const rows=open?4:top-floor>4?5:3
  for(let j=0;j<rows;j++){
    const y=a+(j+.313)*(open?.24:(h-a)/rows)
    const shade=j%2?0xb36a56:0xc0c6c4
    if(f.coarse)wall(f,l,r,y,y+.084,-.103,shade)
    else f.box(c,y,-.123,w,.071,.142,shade,edge,true)
  }
  if(open&&!f.far)for(const x of [l+w*.25,c,l+w*.75])f.box(x,floor,-.021,.065,1.147,.064,alloy)
}

function frontage(b,e,f,p){
  const {w,depth,bays}=e
  access(b,e,f,p.awning)
  f.box(w*.5,p.awning-.24,-depth*.5+.053,w,.24,depth+.167,concrete,beam,true)
  if(!f.far){
    f.box(w*.5,p.awning-.126,-depth-.031,w,.143,.075,alloy)
    const n=Math.round(w/2.16)
    for(let i=0;i<n;i++){
      const u=(i+.5)*w/n
      f.box(u,p.awning-.308,-depth*.5,.071,.068,depth-.064,steel)
    }
  }
  let start=0
  function pier(l,r){
    if(r-l<.03)return
    const u=(l+r)*.5
    wall(f,l,r,p.awning,p.floor,0,ivory,22)
    f.box(u,p.floor-.02,.203,r-l,p.beam-p.floor-.43,.516,ivory)
    if(f.coarse)return
    for(const y of [10.14,13.14,16.16,18.49]){
      wall(f,l,r,y-.023,y+.012,-.014,concrete)
      wall(f,l,r,y+.317,y+.34,-.014,concrete)
    }
    for(const x of [l+.1,r-.1])f.box(x,p.awning,-.062,.132,p.floor-p.awning,.159,edge)
  }
  for(const [l,r]of bays){
    pier(start,l)
    for(let i=1;i<p.levels.length;i++)rail(f,l,r,p.levels[i-1],p.levels[i],false)
    rail(f,l,r,p.floor,p.beam,true)
    start=r
  }
  pier(start,w)
  f.box(w*.5,p.beam-.49,.188,w,.49,.818,beam,concrete,true)
  f.box(w*.5,p.floor-.191,-.092,w,.193,.363,edge)
  if(!f.far)f.box(w*.5,p.beam-.683,.066,w,.197,.434,ivory)
}

export function drawLowerDeck(b,p){
  const cont=p.ring.slice().reverse()
  roof(b,cont,[],edges(cont),p.floor,p.floor,0,0x93948c,false,'archDeck')
  for(const [i,e] of p.sides.entries()){
    // The upper attached wall already closes the inner edge. A second
    // coincident face would shimmer above the pavement at low angles.
    if(p.attached.includes(i))continue
    const f=frame(b,[e.x,e.z,e.theta],0)
    if(e.bays){
      frontage(b,e,f,p)
      continue
    }
    wall(f,0,e.w,1.73,p.floor,0,concrete)
    strike(b,e,0,e.w,0)
    if(p.returns.includes(i)){
      // Narrow end beams reach the party wall on either side.
      f.box(e.w*.5,p.beam-.49,.192,e.w,.49,.78,beam)
      f.box(e.w*.5,p.floor,.187,e.w,1.102,.421,concrete)
      for(const u of [.245,e.w-.245])f.box(u,p.floor,.192,.49,p.beam-p.floor-.49,.562,beam)
    }
  }
}

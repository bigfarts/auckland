// Street-side strips do not define an entrance. Keep the existing
// threshold, walks, planting and fence survey on the other elevation.
// Along and inward metres use the fitted base of the same wall record.
import {laneStamp,structureStamp} from './architecture-plan-stamp.js'
import {bandSurvey} from './architecture-band-plan.js'
import {corners} from './architecture-rings.js'

// KartaView contributor 40982 and Grab, 3590517, frames 281–287,
// 22 August 2020. CC BY-SA 4.0. Laser controls in berm-profiles.md.
const bronze=[1.098,.338,.827]
const strips=new Map([
  // Shelduck Way. KartaView 3595337 frames 64–66 and BA31_2735.
  // This is the long return of the house, away from the entry.
  [3747001,{sheet:[-7,-6],stamp:20524655,way:1230448574,lane:82125776,edge:6,
    garden:[[.05,-1.786,3.15,-1.737,1.945,1.40],
      [3.15,-1.737,9.70,-1.560,1.774,1.29],
      [9.70,-1.560,13.17,-1.478,1.694,1.27]]}],
  // 3592545 frames 117–121 and the 2024 screen trace in linked-steps.md.
  [3703824,{sheet:[-8,-1],stamp:3779850655,way:472597425,lane:2542916460,screen:true}],
  [3743973,{sheet:[-7,-2],stamp:2054509639,way:88605589,lane:3414556168,
    garden:[[-6.57,-2.067,-1.41,-2.798,1.564,.991,bronze],
      [-1.41,-2.798,4.406,-2.873,1.573,1.101,bronze],
      [4.406,-2.873,9.705,-2.827,1.446,1.066,bronze]]}],
  [3744333,{sheet:[-7,-2],stamp:3005462103,way:88605589,lane:3414556168,
    walls:[[4.576,.713,17.824,.453,'timber',1.986,0xa8a397,
      {lattice:[.318,.073,.024],bays:7}],
      [17.824,.453,19.285,1.19,'timber',1.846,0xa09a8e,{flush:true}],
      [18.984,.47,23.622,.427,'sleeper',.438,0x908673,{flush:true}]],
    garden:[[19.533,.943,23.421,.942,2.772,1.497],
      [17.776,-.388,9.922,-.462,1.493,1.18],
      [9.922,-.462,4.508,-.474,1.628,1.303],
      [4.508,-.474,-2.589,-.519,1.47,1.251],
      [-2.589,-.53,-3.25,4.417,1.451,1.198]],
    stone:[[17.84,.376,17.86,-1.367,4.52,-1.373,-1.87,-1.394,-2.94,-1.211,
      -3.296,-.736,-3.606,.578,-3.89,3.99,-2.52,4.05,-1.85,.279,4.52,.589]]}]
])
const registrations=new WeakMap()
export function sideBed(m){
  const q=strips.get(m.id)
  if(!q)return
  if(registrations.has(m))return registrations.get(m)
  const [i,j]=q.sheet
  if(m.s.i!==i||m.s.j!==j||structureStamp(m.r)!==q.stamp)return
  const p=bandSurvey(m.r)
  const lane=m.s.r.find(r=>r[0]===q.way)
  if(!lane||laneStamp(lane)!==q.lane)return
  let base=p?.sections.base
  // An unmodified survey ring can supply a directed edge without
  // requiring a separate building model. Keep the same inward sign.
  if(q.edge!=null){
    const ring=corners(m.r[1],m.s)
    if(!ring[q.edge])return
    const [x,z]=ring[q.edge],[u,v]=ring[(q.edge+1)%ring.length]
    const w=Math.hypot(u-x,v-z)
    if(w<.068)return
    base=[x,z,(u-x)/w,(v-z)/w]
  }
  if(!base)return
  const [x,z,c,s]=base
  const walls=(q.walls??[]).map(([a,h,d,k,kind,height,col,boards])=>({
    ax:x+c*a+s*h,az:z+s*a-c*h,bx:x+c*d+s*k,bz:z+s*d-c*k,kind,height,col,boards
  }))
  const record={base,walls,garden:q.garden,stone:q.stone,edge:q.edge}
  if(q.screen){
    const deck=p?.sections.screenDeck
    if(!deck)return
    const {trace,low,top,bays,colour,floor}=deck,y=m.r[2]*.1
    for(let i=0;i<bays.length;i++){
      const [a,h]=trace[i],[d,k]=trace[i+1]
      walls.push({ax:x+c*a+s*h,az:z+s*a-c*h,bx:x+c*d+s*k,bz:z+s*d-c*k,
        kind:'slat',height:top-low,col:colour,
        boards:{pitch:.106,open:.103,flush:true,bays:bays[i],datum:y+low}})
    }
    record.floor={trace,y:y+floor,colour}
  }
  registrations.set(m,record)
  return record
}

// The verge gravel sits below the shrubs. Keep it out of accessPaths so
// it does not erase the plants or force a crossing in the adjacent kerb.
const sheets=new Set(Array.from(strips.values(),q=>q.sheet[0]*1024+q.sheet[1]))
export function gravelBeds(g,b,pad,grit){
  const reach=b.size*.5+pad+32
  for(const s of b.region.near(b.cx,b.cz,reach)){
    if(!sheets.has(s.i*1024+s.j))continue
    for(const m of b.region.houses(b.cx,b.cz,reach)){
      if(m.s!==s||!strips.has(m.id))continue
      const plot=sideBed(m)
      if(!plot?.stone)continue
      const [x,z,c,d]=plot.base
      g.save()
      g.transform(c,d,d,-c,x,z)
      g.fillStyle=grit
      g.beginPath()
      for(const p of plot.stone){
        g.moveTo(p[0],p[1])
        for(let k=2;k<p.length;k+=2)g.lineTo(p[k],p[k+1])
        g.closePath()
      }
      g.fill()
      g.restore()
    }
  }
}

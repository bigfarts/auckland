// The signed centre sits between two pitches at different levels.
// See scripts/auckland/hockey-centre.md for survey and ground checks.
import {hockeyCentreID,hockeyAxis,isHockeyCentre} from './architecture-hockey-centre-plan.js'
import {shedCourt} from './architecture-hockey-shed-plan.js'
import {laneStamp} from './architecture-plan-stamp.js'

const stamps=[2076351788,638680709,1289327171]
const checked=new WeakMap()
function active(s){
  if(s?.i!==-4||s.j!==-11)return false
  if(!checked.has(s)){
    const r=s.b?.find(q=>q[0]===hockeyCentreID)
    checked.set(s,isHockeyCentre(r)&&stamps.every((stamp,j)=>{
      const path=s.r?.find(q=>q[0]===1228324234+j)
      return path&&laneStamp(path)===stamp
    }))
  }
  return checked.get(s)
}
const [X,Z,a]=hockeyAxis,c=Math.cos(a),d=Math.sin(a)
const ease=t=>Math.max(0,Math.min(1,t))
export const thresholds=[
  [-50.02,-48.16,31.91,32.93,6],[-40.14,-38.10,32.93,34.09,7]
]

// Fit the three open landings. Hold the interpolated subgrade under
// the short risers on both ground grids. The walking surface adds
// the ordinary 132 mm path lift beyond those explicit treads.
export function hockeyGrade(s,x,z,base){
  const u=c*(x-X)+d*(z-Z),v=c*(z-Z)-d*(x-X)
  const w=ease(Math.min((u+38.03)/1.83,(-17.75-u)/1.8,(v+52.29)/1.22,(-33.16-v)/1.84))
  if(w<=0||!active(s))return base
  let grade=thresholds[0][2]
  for(const [start,end,low,high] of thresholds){
    const t=ease((v-start-.321)/(end-start-.134))
    grade+=(high-low)*t
  }
  return base+w*(grade-.132-base)
}

// Trace the edge of the light concrete from the two sideline aprons
// through the north entrance. The green approach is a narrow strip of
// artificial turf. Keep the photographed ground in the overview.
const court=[
  -66.87,-36.81,-63.34,-36.36,-47.4,-36.64,-35.5,-37.91,
  -35.63,-55.44,-33.72,-56.83,60.49,-56.84,60.33,-46.04,
  53.67,-46.12,50.21,-50.21,46.1,-50.26,46.12,-51.01,
  -19.38,-51.01,-19.38,-35.54,47.76,-35.54,47.57,-31.82,
  -52.55,-31.82,-53.4,-34.29,-67.28,-34.14
]

// Widen at the surveyed service shed. Keep the unaltered sideline
// mask if the footprint or either turn changes.
const expanded=[
  ...court.slice(0,14),68.91,-57.88,72.63,-57.18,72.39,-51.85,
  77.65,-51.85,77.9,-41.03,65.57,-40.95,65.57,-43.07,
  54.37,-43.07,54.37,-46.05,...court.slice(16)
]

export function hockeyApron(g,tone,b,pad=0,s=null){
  if(!s){
    const r=b.size*.5+pad
    if(Math.abs(b.cx+3669)>r+26||Math.abs(b.cz+12341)>r+77)return
  }
  const page=s??b.region.at(X,Z)
  if(!active(page))return
  const surface=shedCourt(page)?expanded:court
  g.save()
  g.transform(c,d,-d,c,X-(s?.x??0),Z-(s?.z??0))
  g.fillStyle=tone
  g.beginPath()
  g.moveTo(surface[0],surface[1])
  for(let i=2;i<surface.length;i+=2)g.lineTo(surface[i],surface[i+1])
  g.closePath()
  g.fill()
  if(!s){
    g.fillStyle='rgb(23,201,237)'
    g.fillRect(-67.41,-43.19,31.86,3.03)
  }
  g.restore()
}

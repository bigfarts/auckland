// The paved walk in the Rose Road photographs continues up to the glass,
// down both returns of the lobby and to the shutter. Keep the kerb cut,
// hard surface and the three measured trees on the registered survey axes.
import {domusID,domusPlan,domusAxes,domusPoint} from './architecture-domus-plan.js'

const points=[[-.23,.6],[12.89,.6],[12.89,1.6],[17.89,1.6],[17.89,.6],
  [30.34,.6],[30.34,5.97],[36.16,5.97],[36.16,.6],[36.76,.6],
  [36.76,-4.13],[-.23,-4.01]].map(q=>domusPoint(...q))
const [cx,cz,theta]=domusAxes
const approach={stalls:[],pads:[{points,entrance:domusID,cx,cz,
  nx:-Math.sin(theta),nz:Math.cos(theta),left:-.23,back:-4.13,width:36.99,depth:10.1}]}

export function domusCourt(r){
  if(r&&domusPlan(r))return approach
}

const [ax,az]=domusPoint(33.26,.68),[bx,bz]=domusPoint(33.26,-4.19)
const opening={ax,az,bx,bz,half:2.681}
export function domusCut(r){
  if(r&&domusPlan(r))return opening
}

const pad=[domusID,-1,[...points,points[0]].flatMap(([x,z])=>
  [Math.round((x+1200)*10),Math.round(z*10)]),[]]
export function domusAprons(s,sites){
  return s.i===-1&&s.j===0&&s.b?.some(domusPlan)?sites.concat([pad]):sites
}

// The berm begins beyond the west wall. The return cloud resolves three
// separate clusters but not the exact stems. Keep the roots between the
// mapped footway and kerb, with the larger tree nearest the building.
const crowns=[[-11.94,-2.78,3.72,1.91,1.55],[-8.07,-2.41,3.43,1.77,1.26],
  [-3.57,-2.29,4.79,2.03,1.45]]
export function domusPlants(b,pot){
  if(Math.abs(b.cx+259)>b.size*.5+5||Math.abs(b.cz-180)>b.size*.5+2)return
  if(!b.region.at(cx,cz)?.b?.some(domusPlan))return
  for(const [u,v,h,w,d] of crowns){
    const p=domusPoint(u,v)
    if(!b.covers(...p))continue
    pot(b,p,b.ground(...p),'verge',h,w,[1.083,1.029,1.082],-theta,d)
  }
}

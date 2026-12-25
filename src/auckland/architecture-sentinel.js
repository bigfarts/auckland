import {frame} from './architecture-frame.js'
import {towerWall,apartmentBay} from './architecture-tower-wall.js'
import {firstSlab,slabRise,ledge,sentinel,towerHalf} from './architecture-takapuna-plan.js'
import {sentinelCrown} from './architecture-sentinel-roof.js'
import {sentinelDeck} from './architecture-sentinel-deck.js'

const pier=0xe9e6df,joinery=0x9aaba9,tint=0x3a626a
// The south and east bays are visible in the architect's low view.
// Continue the four-bay spacing measured on the two return elevations.
// Recess order away from the front corner is inferred.
const recessed=[[0,0,-1,0],[1,0,0,-1],[0,-1,0,0],[1,0,0,-1]]
function elevation(b,A,B,side){
  const w=towerWall(b,sentinel,A,B,pier,joinery)
  const width=w.e.w
  w.fill(0,width,25.57,firstSlab+.229)
  for(let k=0;k<=4;k++){
    const x=width*k/4,d=k===0||k===4?.772:.426
    w.fill(Math.max(0,x-d),Math.min(width,x+d),firstSlab+.229,ledge-.129)
    if(k===4)continue
    const l=x+d,r=x+width/4-(k===3?.772:.426),m=(l+r)*.5
    for(let j=0;j<25;j++){
      const y=firstSlab+j*slabRise,a=y+.229,t=y+slabRise-.326
      const z=j===24?ledge-.129:y+slabRise+.229
      w.fill(l,r,t,z)
      const key=side*137+k*31+j
      const pocket=recessed[side][k]
      if(!pocket||b.level>1){
        apartmentBay(w,l,r,a,t,4,key,.202,tint)
        continue
      }
      const left=pocket<0
      apartmentBay(w,l,m,a,t,2,key,left?1.675:.214,tint,left)
      apartmentBay(w,m,r,a,t,2,key+113,left?.214:1.675,tint,!left)
    }
  }
}

export function sentinelTower(b,r){
  if(!sentinel.unit(r))return false
  const f=frame(b,sentinel.axis,0),d=towerHalf
  const corners=[[-d,d],[d,d],[d,-d],[-d,-d]]
  for(const [i,p] of corners.entries())elevation(b,p,corners[(i+1)%4],i)
  sentinelDeck(b,f)
  sentinelCrown(b,f)
  return true
}

import {platformAt} from './station-index.js'
import {stationBlocked} from './station-walk.js'
import {lynnLocal,nearLynn} from './streetscape-lynn.js'
import {platform,platformEnds,lynnFloor,lynnBlocked} from './streetscape-lynn-levels.js'

// The retractable tread has to bridge a different gap at each door on
// a curved platform. Stop the outer edge short of the closest point on
// the coping, testing the two corners as well as the centre.
export function stepTravel(matrix,door,side){
  const m=matrix.elements
  const dx=m[0]*side,dz=m[2]*side
  let reach=.374
  for(const t of [-.724,0,.724]){
    const d=door+t
    const x=m[12]+m[8]*d,y=m[13]+m[9]*d+.752,z=m[14]+m[10]*d
    const px=x+2.107*dx,pz=z+2.107*dz
    const p=platformAt(px,pz,y)
    let dot,v,a,b
    if(p){
      dot=dz*p.strip.tx-dx*p.strip.tz
      v=p.v;a=p.a;b=p.b
    }else if(nearLynn(px,pz)){
      const [u,w]=lynnLocal(px,pz)
      const q=platform(u)
      dot=(w-lynnLocal(x,z)[1])/2.107
      v=w;a=q.s;b=q.n
    }else return .163
    if(Math.abs(dot)<.843)return .163
    const gap=2.107+((dot>0?a:b)-v)/dot
    reach=Math.min(reach,gap-1.357)
  }
  return Math.max(.068,reach)
}

export function platformFace(x,y,z){
  const at=platformAt(x,z,y)
  if(at&&Math.abs(y-at.y)<.69){
    const s=at.strip
    const number=s.low&&s.high?(at.v-at.a<at.b-at.v?s.low:s.high):s.low||s.high
    return {name:s.name,number:String(number),y:at.y}
  }
  if(!nearLynn(x,z))return null
  const [u,v]=lynnLocal(x,z)
  if(u<platformEnds[0]||u>platformEnds.at(-1))return null
  const p=platform(u)
  if(v<p.s||v>p.n||Math.abs(p.y-y)>.66)return null
  const floor=lynnFloor(x,z,y)
  if(floor==null||Math.abs(floor-p.y)>.1)return null
  return {name:'New Lynn',number:p.n-v<v-p.s?'1':'2',y:floor}
}

const offsets=[2.932,2.683,2.464,3.119,2.188,2.016,3.276]
const along=[0,-.489,.489,-1.194,1.194,-1.93,1.93]
// Alight onto the walking surface. Sample *along* a real platform so
// curves, furniture, crossing grades and island layouts can vary.
export function landing(table,state,chain){
  const {route,side,stop}=state
  const code=table.labels[stop]
  if(!code)return null
  const [name,number]=code
  for(const dz of along){
    const p=route.point(state.s+chain+dz)
    for(const offset of offsets){
      const x=p.x+side*p.tz*offset,z=p.z-side*p.tx*offset
      const face=platformFace(x,p.y+1.078,z)
      if(!face||face.number!==number||!matches(table,face,stop))continue
      const blocked=name==='New Lynn'?lynnBlocked(x,z,face.y):stationBlocked(x,z,face.y)
      if(blocked)continue
      return {x,z,y:face.y,name,number,tx:p.tx,tz:p.tz}
    }
  }
  return null
}

export function matches(table,face,code){
  if(!face||face.number!==table.labels[code]?.[1])return false
  return table.codes(face.name)?.includes(code)
}

// A regional train continues past the end of the Auckland survey.
// Complete rides on the last mapped platform, not on an empty landscape.
export const lastCall=route=>route.calls.length-(route.leave?2:1)
export function doors(cars){
  return cars.flatMap(car=>car.doors.map(z=>({car,offset:car.offset+z*car.sign})))
}

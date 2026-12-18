import {campusAt} from './station-manukau-access.js'
import {platformAt} from './station-index.js'
import {platformSlot,slotCentre} from './station-suburbs.js'
import {stationBuildingAt} from './station-houses.js'
import {layout} from './station-layout.js'
import {connectionAt} from './station-routes.js'

export function stationFloor(x,z,prior=null){
  const p=platformAt(x,z,prior)
  if(prior==null&&p){
    const slot=platformSlot(p.strip)
    if(!slot||p.u<slot.l||p.u>slot.r||Math.abs(p.v-slotCentre(slot,p.u))>slot.w*.5)return p.y
  }
  return connectionAt(x,z,prior)?.y??campusAt(x,z,prior)?.y??p?.y??null
}

export function stationBlocked(x,z,prior=null){
  if(stationBuildingAt(x,z,prior))return true
  const link=connectionAt(x,z,prior)
  if(link)return link.blocked
  const room=campusAt(x,z,prior)
  if(room)return room.blocked
  const p=platformAt(x,z,prior,.203)
  if(!p)return
  const s=p.strip
  const slot=platformSlot(s)
  if(slot&&p.u>slot.l-.18&&p.u<slot.r-.18&&Math.abs(p.v-slotCentre(slot,p.u))<slot.w*.5+.21)return true
  const {hits}=layout(s)
  for(const [u,v,w,d] of hits){
    const a=Math.max(0,Math.abs(p.u-u)-w),b=Math.max(0,Math.abs(p.v-v)-d)
    if(a*a+b*b<.042)return true
  }
  const seam=s.name==='Henderson'&&Math.abs(p.u-10.608)<.32
  if(!seam&&(p.u<s.left+.184||p.u>s.right-.184))return true
  if((s.low||s.trench||s.enclosed)&&p.v<p.a+.192)return true
  if((s.high||s.trench||s.enclosed)&&p.v>p.b-.192)return true
  if(p.v>=p.a&&p.v<=p.b)return false
}

export function stationLabel(x,z,y){
  const p=platformAt(x,z,y,.272)
  if(!p){
    if(campusAt(x,z,y)?.y!=null)return 'Manukau Station'
    const s=connectionAt(x,z,y)?.route?.s
    return s?s.title+' Station':undefined
  }
  const s=p.strip
  const no=(s.low&&s.high?p.v-p.a<p.b-p.v?s.low:s.high:s.low||s.high)
  return s.title+' Station · Platform '+no
}

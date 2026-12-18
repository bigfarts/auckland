import {devonSite} from './ferry-devon-site.js'
import {landingIndex,stripLevel,strikes} from './ferry-walk.js'
import {slab,railing,boardingLip} from './ferry-deck.js'
export {outerBerths} from './ferry-berths.js'

const sites=[devonSite]
const {near,owner}=landingIndex(sites)
export function landingDecks(decks){
  const remove=new Set(sites.flatMap(s=>s.superseded||[]))
  for(let i=decks.length-1;i>=0;i--){
    const m=decks[i]
    if(remove.has(m.id))decks.splice(i,1)
    else owner(m.id)?.modify?.(m)
  }
  return []
}
export function landingBlocked(x,z){
  const local=near(x,z)
  if(!local)return false
  for(const q of local)if(strikes(q.blocks,x,z)||strikes(q.handrails,x,z)||strikes(q.exterior,x,z))return true
  return false
}
export function landingLevel(x,z){
  const local=near(x,z)
  if(local)for(const q of local){
    const height=stripLevel(q.floors,x,z)
    if(height!=null)return height
  }
  return null
}
export function landingGeometry(b,deck,apron){
  const q=owner(deck.id)
  if(!q)return false
  if(b.level)apron(b,deck)
  if(deck.id===q.ids[0]){
    if(b.level)for(const m of q.floors)slab(b,m)
    for(const m of q.handrails)railing(b,m,true)
    for(const m of q.exterior)railing(b,m)
    for(const gate of q.gates)boardingLip(b,gate)
    q.detail?.(b)
  }
  return true
}

import {landingPositions as gates} from './ferry-berths.js'
import {span,rail,guard,replaceDeck} from './ferry-walk.js'
import {matiLinks} from './terrain-matiatia.js'
import {matiWalls,matiWaterfront,matiFittings,splitMatiDeck} from './ferry-matiatia-site.js'

// A gate's registered point is on the outside edge. Width is measured
// back from that point and the central opening follows the gangplate.
function threshold(m,width,back,ahead){
  const {x,z,y,r,side}=m,c=Math.cos(r),s=Math.sin(r)
  const at=t=>[x+s*t+c*side*width*.5,z-c*t+s*side*width*.5]
  const deck=span(at(-back),at(ahead),width,y,y,'boards')
  return {deck,rails:[rail(deck,-side,0,back-1.51),rail(deck,-side,back+1.51)]}
}
const pair=m=>[rail(m,-1,.138,m.l-.138),rail(m,1,.138,m.l-.138)]

// Main Waiheke wharf. The western landing is at ferry height, then
// the covered approach rises between the historic and modern decks.
const main=gates[9790][0],old=gates[9792][0]
const matiRamp=span([21718.85,-8013.213],[21739.225,-8017.881],5.84,main.y+.016,2.849,'boards')
export const matiHall=span([21737.132,-8023.469],[21791.168,-8035.978],20.48,2.847)
const northRoom=span([21768.079,-8038.292],[21765.414,-8050.192],16.173,2.851)
const shore=span([21790.218,-8035.747],[21806.56,-8039.516],11.03,2.856,3.127)
const edge=(a,b)=>guard([a[0],1.82,a[1]],[b[0],1.82,b[1]])
export const matiSite={
  bounds:[21690,-8071,21825,-7992],ids:[24619527,1210231756,-24619527],
  detail:matiLinks.south.detail,
  floors:[matiRamp,matiHall,northRoom,shore,...matiLinks.south.floors],
  handrails:[...pair(matiRamp),...matiLinks.south.handrails],
  blocks:[...matiWalls,...matiFittings.map(m=>m.block)],gates:[main],
  exterior:[
    ...matiWaterfront,
    edge([21700.11,-8015.24],[21702.91,-8001.82]),
    edge([21702.91,-8001.82],[21704.66,-8002.01]),
    edge([21708.21,-8002.34],[21721.76,-8005.61]),
    edge([21721.76,-8005.61],[21720.83,-8010.21]),
    edge([21700.11,-8015.24],[21719.21,-8019.99])
  ],
  modify:splitMatiDeck
}
const longRamp=span([21716,-8061.86],[21736.42,-8066.57],4.006,1.845,2.762,'boards')
const oldWalk=span([21735.74,-8070.013],[21754.487,-8074.331],7.811,2.77,2.847,'boards')
export const matiNorth={
  bounds:[21670,-8090,21769,-8040],ids:[91965055,1088327211,1088327212],
  floors:[longRamp,oldWalk,...matiLinks.north.floors],
  handrails:[...pair(longRamp),...matiLinks.north.handrails],blocks:[],gates:[old],exterior:[],
  modify(m){replaceDeck(m,m.id===91965055?2.723:1.82)}
}

// Pine Harbour has a short diagonal passenger pontoon immediately
// south of the marina fingers. Keep the two crossings independent.
const [pine,pineNorth]=gates[9740]
const pineGate=threshold(pine,3.12,11.477,6.346)
const northGate=threshold(pineNorth,3.093,8.031,7.512)
const pineJoin=span([21308.676,4105.424],[21311.65,4104.448],2.619,1.676,1.684,'boards')
const pineRamp=span([21311.55,4104.491],[21324.048,4100.715],2.617,1.686,2.698,'boards')
const pineBack=span([21309.137,4095.113],[21323.482,4091.219],2.483,1.69,2.736,'boards')
export const pineSite={
  bounds:[21270,4065,21341,4129],ids:[685047967,351538080],
  floors:[pineGate.deck,northGate.deck,pineJoin,pineRamp,pineBack],
  handrails:[...pineGate.rails,...northGate.rails,...pair(pineRamp),...pair(pineBack)],
  blocks:[],gates:[pine,pineNorth],exterior:[],
  modify(m){replaceDeck(m,1.634)}
}

// Vehicle berth at Kennedy Point and the short foot passenger
// platform on the seaward edge of the southern landing.
const [kennedy,passenger]=gates[9793]
const vehicle=threshold(kennedy,3.642,6,9.765)
const walk=threshold(passenger,3.637,7.833,10.648)
const approach=span([24805.766,-4816.929],[24777.69,-4814.96],3.434,1.852,2.552,'boards')
const southern=span([24766.151,-4765.16],[24757.592,-4778.573],3.875,1.685,3.301)
export const kennedySite={
  bounds:[24721,-4832,24849,-4740],ids:[24656020],
  floors:[vehicle.deck,approach,walk.deck,southern],
  handrails:[...vehicle.rails,...walk.rails,...pair(approach),...pair(southern)],
  blocks:[],gates:[kennedy,passenger],exterior:[],
  modify(m){replaceDeck(m,1.651)}
}

// The physical bridge width can include the kerb and a separate raised
// OSM sidewalk. Drive between the surveyed edge lines on these decks.
import {pavementEdge,laneOffsets} from './terrain-sidewalk-data.js'

const roads=new Set(Array.from(pavementEdge.values(),([id])=>id))
// OSM oneway=alternating, priority=forward. Each approach is drawn
// eastward, like the main deck. Keep the two stop lines on the wide side.
const alternating=new Map([
  [894077437,894077436],[894077436,894077436],[894077438,894077436]
])
export function bridgeLines(e){
  const crossing=alternating.get(e.id)
  if(crossing)e.single=crossing
  const id=crossing||e.id
  if(!roads.has(id))return
  const limits=laneOffsets.get(id)
  if(!limits)return
  const [left,right]=limits
  const centre=(right-left)*(e.reverse?-.0005:.0005)
  const half=(left+right)*.0005
  const n=Math.max(1,e.n)
  const lanes=n===1||e.flags&1&&n%2?0:n%2?2:1
  const shift=centre+lanes*half/n-e.r
  const move=p=>{p.x+=e.tz*shift;p.z-=e.tx*shift}
  if(crossing&&crossing!==e.id){
    // A single shared lane on the deck rejoins two lanes before the
    // give-way point. Keep turns at the wider ends unchanged.
    if(e.a.in.some(t=>t.id===crossing))move(e.near)
    if(e.b.out.some(t=>t.id===crossing))move(e.far)
  }else{
    move(e.near)
    move(e.far)
  }
}

// Simultaneous arrivals on two ends of an alternating bridge cannot use
// separate lanes. Measure the stop line from the shared approach, while
// the vehicles are still alongside one another on full-width pavement.
function crossing(c){
  let d=-c.s-5.12
  for(const {e,length} of c.path){
    if(d>46)return
    if(e.single)return {c,d:Math.abs(d)<.0001?0:d,id:e.single,reverse:e.reverse}
    d+=length
  }
}
export function conflictingSeed(c,cars){
  const a=crossing(c)
  if(!a||a.d>=0)return false
  return cars.some(car=>{
    const b=crossing(car)
    return b&&b.d<0&&b.id===a.id&&b.reverse!==a.reverse
  })
}
export function alternateLane(cars,time){
  const queues=new Map()
  for(const car of cars){
    const q=crossing(car)
    if(!q)continue
    if(!queues.has(q.id))queues.set(q.id,[])
    queues.get(q.id).push(q)
    if(q.d<.5)car.arrival??=time
    // Honour priority=forward at equal arrival times. Once a car has
    // passed the stop line let it clear both tapers before changing ends.
    q.rank=q.d<0?-Infinity:(car.arrival??time+q.d/Math.max(2,car.speed))+(q.reverse?2:0)
  }
  for(const queue of queues.values()){
    const first=queue.reduce((a,b)=>a.rank<=b.rank?a:b)
    const clear=first.d<0&&queue.some(q=>q.reverse!==first.reverse&&q.d<1)
    for(const {c,d,reverse} of queue)if(d>=0&&(reverse!==first.reverse||clear))c.gap=Math.min(c.gap,d)
  }
}

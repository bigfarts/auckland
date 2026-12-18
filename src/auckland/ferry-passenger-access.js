// Passenger ferry decks are laid out in the same coordinates as the
// lower boarding plate. u is positive to starboard. d grows toward the
// bow. Both the rendered stair opening and the walking plane use these
// measurements, even when the next wharf is on the other side.
export function houseSizes({h,w,fore,big,id}){
  const roof=h+.142,span=w-.324,high=big?2.243:2.102
  const nose=fore-(big?2.011:id==='pier4w'?.912:1.419)
  const tail=nose-(big?8.379:id==='pier4w'?4.75:3.914)
  const deck=big?(id==='north'?8.167:7.446):id==='queensN'?5.424:id==='pier4e'?7.516:4.783
  return {roof,span,high,nose,tail,deck}
}

export function promenade(f){
  const {span,roof,high,tail,deck}=houseSizes(f)
  const {big,w,gate}=f
  const mid=roof+.016,top=mid+high
  const lamp=f.h-.357
  const stairs=[],chairs=[],lights=[]
  // The short boat has a transverse flight aft of the gate. On the
  // longer boats, the steps run forward alongside the port bulwark.
  const across=gate<4.04||f.id==='queensN'
  const x=across?2.016:1.337-w
  const bow=f.id==='queensN'
  const from=bow?-.356:across?.158:1.749,to=bow?-2.18:across?-2.021:gate<5?3.813:5.153
  const half=across?.504:.548
  stairs.push({x,from,to,across,half,base:0,head:mid,n:big?15:13})
  if(big)stairs.push({x:3.081,from:5.912,to:2.753,across:false,half:.531,base:mid,head:top,n:13})
  // Seat blocks leave a continuous aisle, landings at both ends of
  // each flight, and clear access to the upper passenger saloon.
  function row(level,u,d,n,inside=false){chairs.push({level,u,d,n,inside})}
  const count=Math.max(1,Math.floor((tail-deck-1.384)/1.068))
  const pitch=(tail-deck-1.34)/count
  const bank=Math.floor((span-1.17)/.486)
  for(let i=0;i<count;i++){
    const d=deck+.698+(i+.5)*pitch
    for(const s of [-1,1])row(1,s*(span-.446-bank*.243),d,bank,true)
    if(!(i%2))lights.push(d)
  }
  for(const s of [-1,1]){
    if(big){
      for(let j=0;j<4;j++)row(1,s*1.541,2.366+j*.939,3)
      for(let j=0;j<4;j++)row(2,s*1.567,3.484+j*.937,3)
      for(let j=0;j<8;j++)row(2,s*1.953,8.504+j*.919,5)
    }else if(across){
      row(1,s*1.152,3.164,2)
      if(s>0)row(1,1.694,2.143,2)
    }else{
      const width=w>4?3:2
      const u=s*(width===3?1.352:1.038)
      for(const d of [2.137,3.127])row(1,u,d,width)
      if(deck>6.5)for(const d of (gate<5?[5.347,6.36]:[4.117,5.107]))row(1,u,d,width)
    }
  }
  const aftLights=across?(f.aft>3.64?[3.273]:[]):big?[2.411,5.016]:[2.686]
  return {stairs,mid,top,deck,tail,span,chairs,lights,lamp,aftLights}
}

const connected=(i,deck)=>deck===i||deck===i+1
const slope=(q,u,d)=>((q.across?u:d)-q.from)/(q.to-q.from)
const distance=(q,u,d)=>Math.abs((q.across?d:u)-q.x)

export function passengerLevel({decks:p,y},u,d,deck){
  for(const [i,q] of p.stairs.entries()){
    if(!connected(i,deck)||distance(q,u,d)>q.half)continue
    const t=slope(q,u,d)
    if(t>=0&&t<=1)return {deck:t<.5?i:i+1,y:y+q.base+(q.head-q.base)*t}
  }
  return {deck,y:y+(deck===2?p.top:deck?p.mid:0)}
}

export function passengerBlocked({decks:p},u,d,deck){
  for(const [i,q] of p.stairs.entries()){
    if(!connected(i,deck))continue
    const x=distance(q,u,d),t=slope(q,u,d)
    const over=.185/Math.abs(q.to-q.from)
    if(x>q.half+.183||t< -over||t>1+over)continue
    if(x>q.half-.206)return true
    return deck===i?t>1-over:t<over
  }
  // Let the existing cabin, flare and boarding rules handle all
  // other positions below the first flight.
  if(!deck)return
  const v=Math.abs(u)
  if(v>p.span-.26)return true
  if(deck===1){
    if(d<1.531||d>p.tail-.487)return true
    if(Math.abs(d-p.deck)<.309&&v>.468)return true
    if(d>p.deck-.729&&v>p.span-.461)return true
  }else{
    if(d<1.912||d>p.tail-.794)return true
    if(v>p.span-.758&&d<5.869&&d>2.594)return true
    if(v>p.span-.617&&d>6.338&&d<10.273)return true
  }
  for(const q of p.chairs)if(q.level===deck&&Math.abs(d-q.d)<.552&&Math.abs(u-q.u)<q.n*.243+.211)return true
  return false
}

// Split the slab into four connected pieces around its stairwell.
export function aroundFlight(q,l,r,a,d,slab){
  const lo=Math.min(q.from,q.to),hi=Math.max(q.from,q.to)
  const x=q.across?lo:q.x-q.half,u=q.across?hi:q.x+q.half
  const m=q.across?q.x-q.half:lo,n=q.across?q.x+q.half:hi
  slab(l,r,a,m)
  slab(l,x,m,n)
  slab(u,r,m,n)
  slab(l,r,n,d)
}

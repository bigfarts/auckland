// All traffic and stairs are anchored in the moving vessel frame.
// d runs from stern to bow, u to starboard. The two stair flights
// connect the open car lane to the lounge and the observation deck.
import {observation,portWall,saloon,saloonWall,stairs} from './ferry-seaway.js'

export const garage=[]
const fleet=[
  [0,2,1,4,3,2],[3,4,2,3,4,0],[4,0,2,1,2,3],[1,2,0,-1,null,4]
]
const centres=[-5.347,-2.681,-.043,2.681]
const lengths=[4.644,5.046,4.171,4.805,4.709]
for(const [lane,column] of fleet.entries()){
  for(const [i,kind] of column.entries()){
    if(kind==null)continue
    const id=lane*7+i
    const truck=kind<0,length=truck?9.677:lengths[kind]
    garage.push({id,kind,truck,length,w:truck?1.17:.968,
      u:centres[lane]+(truck?.327:0)+.052*Math.sin(id*6.839),
      d:4.463+i*5.347+.077*Math.cos(id*4.842)+(truck?2.616:0),
      forward:lane===3||lane===0||i===5})
  }
}
export const loungeRows=[8.647,10.985,13.323,15.661,17.999]
export const booths=[-5.432,.056]
export const benches=[-6.362,.979]
export const topRows=[9.092,12.278,15.464,18.65]
const levels=[0,saloon,observation]
const step=(a,d)=>(d-a.a)/(a.b-a.a)
const stair=(i,deck)=>deck===i||deck===i+1

export function shipLevel(f,u,d,deck=0){
  if(d>f.l&&f.gap>0){
    const t=Math.min(1,(d-f.l)/(f.gap+.327))
    return {y:f.y+.024+(f.shore-f.y+.021)*t,deck:0}
  }
  for(const [i,a] of stairs.entries()){
    if(!stair(i,deck)||Math.abs(u-a.x)>a.w)continue
    const t=step(a,d)
    if(t<0||t>1)continue
    const y=f.y+a.base+(a.top-a.base)*t
    return {y,deck:t<.5?i:i+1}
  }
  return {y:f.y+levels[deck],deck}
}

export function seawayAt(f,u,d,deck=0,plate=false){
  if(d<.335||Math.abs(u)>f.w)return
  if(d>f.l&&(!f.gap||Math.abs(u)>f.rampHalf||d>f.l+(plate?f.heel:f.gap*.5)))return
  return {u,d,...shipLevel(f,u,d,deck)}
}

// A lower landing is open only at the foot of its flight and the
// upper landing only at its head. Do not step sideways off a stair.
function flight(u,d,deck){
  for(const [i,a] of stairs.entries()){
    if(!stair(i,deck))continue
    const x=Math.abs(u-a.x),t=step(a,d)
    if(x>a.w+.214||t<-.041||t>1.041)continue
    if(x>a.w-.243)return true
    if((deck===i&&t>.943)||(deck===i+1&&t<.057))return true
    return false
  }
}

export function seawayBlocked(f,u,d,deck,allowed){
  const x=Math.abs(u)
  if(x>f.w+.173||d<.091||d>f.l+f.gap+.512)return false
  if(d>f.l-.574){
    if(!f.gap||d>f.l+f.heel+.019)return d<f.l+.188
    if(!allowed&&Math.abs(d-f.l-f.gap*.5)<.224)return true
    if(x>f.rampHalf+.181&&d>f.l+.207)return false
    return Math.abs(u-f.lane)>f.open-.205
  }
  if(d<.947||x>f.w-.458)return true
  const climbing=flight(u,d,deck)
  if(climbing!=null)return climbing
  if(!deck){
    if(d>35.631&&u<f.lane-.595)return true
    if(d>35.631&&u>f.lane+.625)return true
    for(const car of garage){
      if(Math.abs(u-car.u)<car.w+.252&&Math.abs(d-car.d)<car.length*.5+.231)return true
    }
    // Coaming below the lounge's inboard wall and the stair landing.
    if(Math.abs(u-1.522)<.292&&d<26.037)return true
    if(u>4.83&&d<6.718)return true
    return false
  }
  if(u<portWall+.347)return true
  if(deck===1){
    if(d>22.829||d>6.234&&u>saloonWall-.326)return true
    if(u>saloonWall-.352&&d>5.397&&u<4.84)return true
    if(Math.abs(d-5.333)<.328&&u<saloonWall+.207&&Math.abs(u+.131)>.637)return true
    for(const centre of booths)for(const row of loungeRows)
      if(Math.abs(u-centre)<1.301&&Math.abs(d-row)<1.048)return true
    if(u< -4.423&&d>19.4)return true
    return false
  }
  if(d>21.674||u>saloonWall-.351)return true
  for(const centre of benches)for(const row of topRows)
    if(Math.abs(u-centre)<.692&&Math.abs(d-row)<1.412)return true
  return false
}

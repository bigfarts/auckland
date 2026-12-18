// Passenger catamarans berthed at the time of the LINZ BA32 3503/4
// aerial survey. The layout is a snapshot, not a timetable. Positions
// refer to the stern centre, d increases towards the bow, u to starboard.
// The hull form and openings are approximations from local examples.
// https://q-west.com/wp-content/uploads/2019/04/Torea-1.pdf
// https://q-west.com/wp-content/uploads/2019/04/Korora.pdf
// https://www.flickr.com/photos/155985502@N05/44058890661
import {promenade,passengerBlocked,passengerLevel} from './ferry-passenger-access.js'
import {pathBounds,within} from './world-math.js'
import {outerBerths} from './ferry-berths.js'
import {seawayNavigation} from './ferry-seaway.js'
import {p4,pierPoint} from './quay-pier-access.js'
import {northDatum,northGate,northRun} from './quay-inner-levels.js'

export const ferryPoint=({x,z,c,s},u,d)=>[x+u*c+d*s,z+u*s-d*c]
export const ferryLocal=({x,z,c,s},a,b)=>[(a-x)*c+(b-z)*s,(a-x)*s-(b-z)*c]

export function berthed(id,[x,z],r,l,beam,y,gate,side,gap,aft,fore,shore=1.5){
  const c=Math.cos(r),s=Math.sin(r),w=beam*.5
  const big=l>=30,open=big?.867:.725
  const heel=gap+(big?.45:.327),sill=big?.479:.291
  const f={id,x,z,r,c,s,l,w,y,gate,side,gap,aft,fore,shore,open,heel,sill,big,
    aisle:big?.785:.704,h:big?2.42:2.253,lamp:big?2.303:2.14}
  f.decks=promenade(f)
  return f
}
// The nose and the notched stern are at different ends of these two
// Queens Wharf floats. Line up the slip plate with a gap in the rail.
function sawtooth(id,x,z,dx,dz,t,len,beam,y,gap,gate,aft,fore){
  const r=Math.atan2(-dx,dz),a=Math.cos(r)*(beam*.5+gap),b=Math.sin(r)*(beam*.5+gap)
  return berthed(id,[x+dx*t-a,z+dz*t-b],r,len,beam,y,gate,1,gap,aft,fore)
}
function northBerth(){
  // Leave room for the row of rubbing piles beside the bow.
  const v=7.137,r=northRun.angle-.02623,gap=1.656
  const [a,,b]=northRun.point(-northRun.half,northGate,0)
  const x=a-Math.cos(r)*(4.75+gap)-Math.sin(r)*v
  const z=b-Math.sin(r)*(4.75+gap)+Math.cos(r)*v
  return berthed('north',[x,z],r,34.9,9.5,2.451,v,1,gap,8.63,30.82,northDatum)
}
function innerBerth(){
  // Intersect a normal from the side door with the outer edge of the
  // L pontoon. It lies at an angle of 8 degrees to the vessel.
  const f=berthed('west',[1492.473,-1538.86],-.1141,31.76,9.216,2.129,10.34,1,0,11.673,27.89)
  const [x,z]=ferryPoint(f,f.w,f.gate)
  f.gap=((1498.3-x)*20.4-(-1558-z)*5.3)/(20.4*f.c-5.3*f.s)
  f.heel+=f.gap
  return f
}
export const ferries=[
  berthed('pier4w',pierPoint(-6.761,29.337),p4.r+Math.PI,20.523,6.572,1.612,
    3.284,-1,6.761-3.286+p4.l,4.58,17.214),
  berthed('pier4e',pierPoint(7.708,44.906),p4.r+Math.PI,19.642,6.88,1.671,
    6.879,1,7.708-3.44-p4.rh,8.01,16.28),
  innerBerth(),northBerth(),
  sawtooth('queensN',1629,-1778.6,-.642735,.766088,23.468,17.799,6.444,1.596,.479,15.872,3.137,14.331),
  sawtooth('queensS',1608.4,-1719.2,-.579819,.814745,34.636,25.934,8.348,1.736,.492,3.226,5.072,22.21)
]

const taper=(f,d)=>f.w*.205*Math.max(0,(d-f.l+3.181)/3.181)**2
export const edgeAt=(f,d)=>f.w-taper(f,d)
export const cabinLight=(f,s)=>[...ferryPoint(f,f.side*(f.w-.344),f.gate+s*.514),
  f.y+f.lamp,Math.PI*.5*f.side-f.r,f.lamp]
export const ferryLights=ferries.flatMap(f=>[-1,1].map(s=>cabinLight(f,s)))
export function passengerDecks(){
  return ferries.map((f,voyage)=>{
    const {side:k,w,l,open,gate:g}=f
    const p=(u,d)=>ferryPoint(f,u*k,d)
    const ring=[...p(-w,.33),...p(w,.33),...p(w,g-open),
      ...p(w+f.heel,g-open),...p(w+f.heel,g+open),
      ...p(edgeAt(f,g+open),g+open)]
    for(const s of [1,-1])for(let i=0;i<=6;i++){
      const d=l-3.181+(s>0?i:6-i)*3.181/6
      if(s>0&&d<=g+open)continue
      ring.push(...p(edgeAt(f,d)*s,d))
    }
    return {id:'Ferry '+f.id,kind:0,voyage,y:f.y,ring,holes:[],...pathBounds(ring)}
  })
}
export function berthLabel(surfaces,x,z){
  if(x<1402||x>1632||z< -1784||z> -1534)return
  for(const m of surfaces){
    if(x<m.a||x>m.c||z<m.b||z>m.d||!within(m.ring,x,z))continue
    const id=ferries[m.voyage].id
    const berth=id.startsWith('pier4')?'Pier 4':id.startsWith('queens')?'Queens Wharf':'Downtown Ferry Terminal'
    return 'Ferry · '+berth
  }
}


// The six moored vessels stay in the wharf index. At each stair,
// half-height is the switch between connected levels. A new arrival
// with no previous walking height starts on the main boarding deck.
function deckUnder(f,h){
  if(h==null)return 0
  const z=h-f.y,p=f.decks
  return z<p.mid*.5?0:f.big&&z>(p.mid+p.top)*.5?2:1
}
// A hinged lip rests on the pontoon. Its slope is constant between the
// two bearings, including when the outer edge is not square to the boat.
export function plateLevel(f,a){
  const t=Math.min(1,Math.max(0,(a+f.sill)/(f.heel+f.sill)))
  return f.y+.021+(f.shore+.035-f.y-.021)*t
}
export function ferryLevel(i,x,z,h=null){
  const f=ferries[i],[u,d]=ferryLocal(f,x,z)
  if(Math.abs(d-f.gate)<=f.open&&f.side*u>f.w-f.sill)return plateLevel(f,f.side*u-f.w)
  return h==null?f.y:passengerLevel(f,u,d,deckUnder(f,h)).y
}

// A berth stays as surveyed until a connecting stop is available.
export function scheduled(f){
  switch(f.id){
    case 'north':return !!outerBerths[9740]
    case 'west':return !!outerBerths[9790]
    case 'pier4e':return !!outerBerths[9792]
    case 'pier4w':return !!(outerBerths[9792]||outerBerths[9760])
    default:return false
  }
}
export function ferryBlocked(x,z,operating=false,h=null){
  if(x<1402||x>1632||z< -1784||z> -1534)return false
  for(const f of ferries){
    if(operating&&scheduled(f))continue
    if(Math.abs(x-f.x)>41||Math.abs(z-f.z)>41)continue
    const [u,d]=ferryLocal(f,x,z),v=Math.abs(u),a=f.side*u-f.w
    if(d<.133||d>f.l+.227||v>edgeAt(f,d)+.21&&a<0||a>f.heel+.026)continue
    const blocked=passengerBlocked(f,u,d,deckUnder(f,h))
    if(blocked!=null){if(blocked)return true;continue}
    const t=Math.abs(d-f.gate)
    if(a>-.461&&t<=f.open+.143){
      if(t>f.open-.224)return true
      continue
    }
    if(v>edgeAt(f,d)+.196)continue
    if(d<1.071||d>f.l-.367||v>edgeAt(f,d)-.346)return true
    if(d>f.aft-.206&&d<f.fore+.206&&v>f.aisle-.204)return true
  }
  return false
}

// Mounted lens centres shared by the dynamic deck model and night pass.
export function navigationLamps(f){
  if(f.vehicle)return seawayNavigation.map(([u,d,h,colour])=>[...ferryPoint(f,u,d),f.y+h,colour])
  const y=f.y+f.h+.142+(f.big?2.243:2.102)
  const d=f.fore-(f.big?2.011:f.id==='pier4w'?.912:1.419)-(f.big?3.844:2.62)
  const side=(s,colour)=>[...ferryPoint(f,s*.679,d-.417),y+1.374,colour]
  return [side(-1,'red'),side(1,'green'),
    [...ferryPoint(f,0,d-1.064),y+3.213,'mast'],
    [...ferryPoint(f,0,1.12),f.y+f.h+.135,'stern']]
}

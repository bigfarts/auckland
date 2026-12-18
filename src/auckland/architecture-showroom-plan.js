// A glazed bank and its two returns share one projection, even when
// the glass and main building shell stream from different street tiles.
// Fit the display area to the available measured floor, with a short rise
// behind the threshold for a raised product plinth on a sloping site.
import {within} from './world.js'
import {displayGrid} from './architecture-shop-entry.js'

export function showroomKind(name='',detail=''){
  if(/\b(?:bedpost|beds? r us|bedding|mattress(?:es)?)\b/i.test(name)||/^(?:bed|mattress)$/.test(detail))return 'beds'
  if(/furniture|la.z.boy|early settler|home by farmers|harvey norman/i.test(name)||/furniture|interior_decoration/.test(detail))return 'living'
  if(/pb tech|noel leeming|jb hi.fi|computer|electronics/i.test(name)||/electronics|computer|mobile_phone/.test(detail))return 'electrical'
  if(/naturally organic|fruit (?:mart|world)|produce/i.test(name)||detail==='greengrocer')return 'market'
  if(/grocery|supermarket|da hua|woolworths|pak.nsave|countdown|new world/i.test(name)||/supermarket/.test(detail))return 'grocery'
  if(/lighting|lamps/i.test(name)||detail==='lighting')return 'lighting'
  if(/resene|hardware|repco|paint/i.test(name)||/hardware|doityourself|car_parts|paint/.test(detail))return 'hardware'
  if(/chemists?|pharmacy/i.test(name)||/pharmacy|chemist/.test(detail))return 'pharmacy'
  if(/spotlight|feltex|carpets?|briscoes/i.test(name)||/fabric|carpet|curtain|houseware/.test(detail))return 'fabric'
  if(/\b(?:jd|.+ shoes|rebel sport|footwear|foot locker)\b/i.test(name)||detail==='shoes')return 'shoes'
  if(/north beach|kathmandu|cotton on|farmers|outdoor|ballentynes|macpac|workwear|hallensteins|mountain warehouse/i.test(name)||/fashion|clothes|outdoor|sports/.test(detail))return 'apparel'
  if(/baby|animates|toyworld|crackerjack|the warehouse|look sharp|hospice shop|gifts/i.test(name)||/gift|toy|department_store|variety_store/.test(detail))return 'general'
}

export function sidePlates(u,left,right){
  const w=right-left,n=Math.ceil(w/5.976),banks=[]
  const glass=!/Briscoes|Rebel Sport|Lighting Direct|Crackerjack|Repco/.test(u.name)
  for(let j=0;j<n;j++){
    const a=left+w*j/n,d=left+w*(j+1)/n
    const t=(a+d)*.5,plate=glass&&d-a>1.13&&(n<3||Math.abs(u.t-t)<9.61)
    banks.push({a,d,t,plate})
  }
  return banks
}

// Widths of side display areas must agree in all three mesh levels and
// in the shell worker. Never expose an aperture across an exterior corner.
const cache=new WeakMap()
export function showroom(b,u,layout){
  if(cache.has(u))return cache.get(u)
  const kind=showroomKind(u.name)
  const room=kind&&u.main.door&&fitRoom(b,u,layout,kind)
  cache.set(u,room)
  return room
}

function fitRoom(b,u,layout,kind){
  const {main,e}=u,{left,right,span}=displayGrid(main,true,u.seed)
  const door=left+span*(main.entry+.5)
  const base=main.grade+.149,top=u.head-.087
  if(top-base<2.251)return
  const l=main.t-main.w*.5,r=main.t+main.w*.5
  const path=layout.walls.flatMap(q=>[q.x,q.z])
  const lift=(a,c,d)=>{
    let h=0
    const columns=Math.ceil((c-a)/.769),steps=Math.ceil(d/.983)
    for(let i=0;i<=columns;i++){
      const t=a+(c-a)*i/columns,x=e.cx+e.nz*t,z=e.cz-e.nx*t
      for(let j=0;j<=steps;j++){
        const v=.13+(d-.13)*j/steps
        const u=x-e.nx*v,w=z-e.nz*v
        if((!j||j===steps||!i||i===columns)&&!within(path,u,w))return Infinity
        h=Math.max(h,b.ground(u,w)-base+.048)
        if(h>.159)return Infinity
      }
    }
    return h
  }
  let a=l+.063,c=r-.063
  for(const depth of [6.237,4.491,3.427]){
    let rise=lift(a,c,depth)
    if(!Number.isFinite(rise))continue
    for(const {a:s,d,plate}of sidePlates(u,u.l,l).reverse()){
      const y=plate?lift(s+.085,d,depth):Infinity
      if(!Number.isFinite(y))break
      a=s+.036
      rise=Math.max(rise,y)
    }
    for(const {a:s,d,plate}of sidePlates(u,r,u.r)){
      const y=plate?lift(s,d-.083,depth):Infinity
      if(!Number.isFinite(y))break
      c=d-.035
      rise=Math.max(rise,y)
    }
    const y=base+rise+.018
    return {left:a,right:c,base,y,top,depth,door,span,kind,seed:u.seed}
  }
}

export function physicalBank(room,a,d){
  return room&&room.left<=a+.065&&room.right>=d-.065
}

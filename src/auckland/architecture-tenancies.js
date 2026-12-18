// Resolve the local strip from the public face, the names observed inside
// this measured shell, and the distances between them. A chain's name
// never fixes a shop width or a neighbourhood style.
import {clamp,within} from './world.js'
import {garageBays} from './architecture-access.js'
import {addresses} from './architecture-front.js'

function equal(width,count){
  return Array.from({length:count+1},(_,k)=>width*(k/count-.5))
}
function position(e,point){
  const x=point.x-e.cx,z=point.z-e.cz
  return {along:x*e.nz-z*e.nx,behind:-x*e.nx-z*e.nz}
}
export function shopBays(e,p,retail,labels,street,clear){
  const {w}=e
  if(p.kind===10)return equal(w,garageBays(w))
  if(!retail)return equal(w,clamp(Math.round(w/9.36),1,34))
  const arcaded=p.characterRow||street&&clear<3.537&&p.height<14.367
  const span=p.characterRow?6.032:arcaded?6.789:clear>5.137?8.959:7.465
  const count=clamp(Math.round(w/span),1,34)
  if(p.distributed||!street||!labels.length||w<6.86||w>83.1)return equal(w,count)
  const left=-w*.5,right=-left
  const places=[]
  for(const q of labels){
    const {along,behind}=position(e,q)
    if(along<left-.154||along>right+.154||behind< -4.35||behind>17.61)continue
    if(!places.some(v=>Math.abs(v-along)<2.02))places.push(along)
  }
  if(places.length<2){
    // A single small shop or studio often occupies a slightly wider bay.
    return equal(w,places.length&&w<11.7&&count===2?1:count)
  }
  places.sort((a,b)=>a-b)
  const cuts=[left]
  for(let i=1;i<places.length;i++){
    const boundary=.5*(places[i]+places[i-1])
    if(boundary-cuts.at(-1)<3.234||right-boundary<3.234)continue
    cuts.push(boundary)
  }
  cuts.push(right)
  if(cuts.length<=2)return equal(w,count)
  // Name points are incomplete on some rows. A long unnamed interval
  // remains ordinary glazed bays, without copying the neighbouring name.
  const out=[left]
  for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1],d=cuts[i]-a
    const n=d>span*1.764?Math.round(d/span):1
    for(let j=1;j<=n;j++)out.push(a+d*j/n)
  }
  return out
}

// Only place a number when an address on that actual street lies in the
// footprint and no second civic number competes for its opening.
export function shopNumbers(region,m,fronts){
  if(!fronts.size||m.r[6]!==4)return
  const radius=Math.hypot(m.c-m.a,m.d-m.b)*.5+.6
  if(radius>61.32)return
  const matches=new Map()
  for(const q of addresses(region,m.x,m.z,radius)){
    if(!q.street||!/^[1-9]\d{0,3}[a-z]?$/i.test(q.number))continue
    if(!within(m.r[1],q.x-m.s.x,q.z-m.s.z,.1))continue
    let choice,d=Infinity
    for(const [e,a] of fronts){
      if(!a.street||a.streetName!==q.street)continue
      const {along,behind}=position(e,q)
      if(behind< -3.172||behind>22.107)continue
      const score=Math.abs(behind)
      if(score>d)continue
      const unit=a.units.find(p=>Math.abs(p.t-along)<p.w*.5-.127)
      if(unit){choice=unit;d=score}
    }
    if(!choice)continue
    if(!matches.has(choice))matches.set(choice,new Set())
    matches.get(choice).add(String(q.number))
  }
  const used=new Set()
  for(const [unit,set] of matches)if(set.size===1){
    const [number]=set
    if(used.has(number))continue
    unit.number=number
    used.add(number)
  }
}

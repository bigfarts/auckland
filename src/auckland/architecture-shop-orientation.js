// A POI is often several metres inside its building. Distance alone
// can put the name on a rear delivery lane, a blank party wall, or
// the opposite side of a covered corner. Keep explicit addresses and
// real pavement approaches ahead of geometric tie breaks.
import {publicShell} from './architecture-public-data.js'
import {addresses} from './architecture-front.js'
import {insideArcade} from './architecture-walk.js'
import {within} from './world.js'
import {markedStreet} from './architecture-shop-street.js'

const normal=s=>s?.toLowerCase().replace(/[^a-z0-9]/g,'')||''

function mainRoad(region,m,labels){
  const radius=.5*Math.hypot(m.c-m.a,m.d-m.b)+.6
  const roads=new Set(),numbers=new Set()
  for(const p of addresses(region,m.x,m.z,radius)){
    if(!p.street||!within(m.r[1],p.x-m.s.x,p.z-m.s.z,.1))continue
    roads.add(normal(p.street))
    if(roads.size>1)return ''
    numbers.add(p.number)
  }
  // A single address for an entire shopping court need not be the
  // entrance of each unit. Preserve those independently mapped faces.
  if(!roads.size||labels.length>1&&numbers.size<2)return ''
  return roads.values().next().value
}

function approach(world,e,u,a){
  const signed=a.street&&a.streetName
  const length=signed?Math.min(8.6,a.clear+.47):5.78
  let blocked=false
  for(const d of [1.329,3.233,5.743,8.466]){
    if(d>length)break
    const x=u.x+e.nx*d,z=u.z+e.nz*d
    if(world.blocked(x,z,.137,t=>t.r[6]!==11&&!insideArcade(t,x,z,.137,world))){
      blocked=true
      break
    }
  }
  return {e,street:signed?normal(signed):'',blocked}
}

function priority(candidate,aim,route,original){
  const {unit:u,label}=candidate
  const {e,street,blocked}=route
  const along=(label.x-u.x)*e.nz-(label.z-u.z)*e.nx
  const depth=(u.x-label.x)*e.nx+(u.z-label.z)*e.nz
  const shared=street&&aim.street===street
  let cost=candidate.score
  if(u.access===false)cost+=19.3
  if(blocked)cost+=12.31
  if(original===u&&!blocked&&u.access!==false){
    // A verified address on an open frontage should not be evicted by
    // a neighbouring shop whose location is less certain.
    if(shared)cost-=aim.confirmed?33.084:7.172
    else cost-=street?2.289:.549
  }
  if(depth< -3.3)cost+=5.6
  if(shared&&Math.abs(along)<Math.max(12.53,u.w*1.34)&&depth> -4.061){
    cost-=aim.confirmed?12.61:5.342
    cost+=Math.abs(along)*.473
    if(u.number&&aim.number)cost+=parseInt(u.number,10)===aim.number?-5.934:1.968
  }
  return cost
}

export function orientShops(b,m,p,fronts,labels,candidates){
  if(!candidates.length||p.kind!==4&&p.kind!==5||p.suite||p.special||p.hall||p.distributed||
      Math.max(m.c-m.a,m.d-m.b)>95.6)return
  if(publicShell(m.r))return
  const original=originalBays(candidates)
  const routes=new Map()
  for(const [e,a] of fronts){
    const row=a.units.map(u=>approach(b.region,e,u,a))
    for(let i=0;i<row.length;i++)routes.set(a.units[i],row[i])
    // Do not add an anonymous row of shop doors in a trapped recess.
    a.rear=row.every((q,i)=>q.blocked||!q.street&&a.units[i].access===false)
  }
  const aims=new Map()
  let inferred
  for(const label of labels){
    const q=markedStreet(label)
    if(q?.food)label.food=q.food
    if(!q?.street)inferred??=mainRoad(b.region,m,labels)
    const street=normal(q?.street)||inferred||''
    aims.set(label,{street,confirmed:!!q?.street,number:q?.number,level:q?.level||0})
  }
  for(const candidate of candidates){
    const {unit,label}=candidate
    const aim=aims.get(label)
    candidate.score=priority(candidate,aim,routes.get(unit),original.get(label))
    candidate.civic=aim.number
    candidate.level=aim.level
  }
  return arrange(candidates)
}

// Select bays as a group. Greedy assignment can strand the last shop
// around the corner even though its neighbour has two plausible doors.
// Shortest augmenting paths for a rectangular assignment. The extra
// columns admit a missing point when a block has fewer doors than tenants.
function arrange(candidates){
  const ground=candidates.filter(q=>!q.level)
  const labels=[...new Set(ground.map(q=>q.label))]
  if(labels.length<2)return candidates
  const slots=[...new Set(ground.map(q=>q.unit))]
  const n=labels.length,m=slots.length+n
  const table=Array.from({length:n},()=>Array(slots.length))
  for(const q of ground)table[labels.indexOf(q.label)][slots.indexOf(q.unit)]=q
  const rows=new Float64Array(n+1),cols=new Float64Array(m+1)
  const owners=new Uint16Array(m+1),previous=new Uint16Array(m+1)
  const best=new Float64Array(m+1),visited=new Uint8Array(m+1)
  for(let i=1;i<=n;i++){
    owners[0]=i
    best.fill(Infinity)
    visited.fill(0)
    let slot=0
    do{
      visited[slot]=1
      const row=owners[slot]
      let amount=Infinity,next=0
      for(let k=1;k<=m;k++){
        if(visited[k])continue
        const cost=k>slots.length?93:(table[row-1][k-1]?.score??1e4)
        const delta=cost-rows[row]-cols[k]
        if(delta<best[k]){best[k]=delta;previous[k]=slot}
        if(best[k]<amount){amount=best[k];next=k}
      }
      for(let k=0;k<=m;k++){
        if(visited[k]){rows[owners[k]]+=amount;cols[k]-=amount}
        else best[k]-=amount
      }
      slot=next
    }while(owners[slot]!==0)
    do{
      owners[slot]=owners[previous[slot]]
      slot=previous[slot]
    }while(slot)
  }
  const result=candidates.filter(q=>q.level)
  for(let j=1;j<=slots.length;j++){
    const row=owners[j]
    if(row)result.push(table[row-1][j-1])
  }
  return result
}

function originalBays(candidates){
  const choices=new Map(),filled=new Set()
  for(const q of candidates){
    if(choices.has(q.label)||filled.has(q.unit))continue
    choices.set(q.label,q.unit)
    filled.add(q.unit)
  }
  return choices
}

export function streetDirectory(unit,label,level){
  if(unit.access===false)return false
  // A mapped upper tenant shares a doorway. Never give it a second
  // ground-level display just because an end wall is still available.
  const names=unit.above??=[]
  if(names.length>=3)return false
  names.push({...label,level})
  return true
}

// Compact wayfinding beneath a verandah. A low lintel instead takes
// a flat directory on the inside of the first window beside the door.
export function directories(b,u,base,head,depth,left,right,entry,count){
  const {above,t,w}=u
  if(!above?.length||b.level===2)return
  const n=above.length,h=.054+.197*n
  const hung=depth>1.074&&head-base>2.18+h&&w>2.707
  const span=(right-left)/count
  const width=Math.min(hung?w*.529:span-.197,1.846)
  const x=hung?t+w*.191:left+(entry===count-1?.5:count-.5)*span
  const y=hung?head-.068:base+.966
  const z=hung?depth*.264:.125
  const bg=0x253034,fg=0xf6f1e1,steel=0x6a6c6c
  if(hung)for(const k of [-1,1])b.box(x+k*width*.321,y+.04,z,.026,.084,.028,steel)
  b.box(x,y-h*.5,z,width,h,.046,bg,'paint',.761)
  for(let i=0;i<n;i++){
    const q=above[i],v=y-.123-i*.197
    const edge=x-width*.5
    const level='L'+q.level
    const size=Math.min(.263,width*.237)
    b.face('paint',fg,[edge+.023,v-.082,z+.025],[edge+size,v-.082,z+.025],
      [edge+size,v+.082,z+.025],[edge+.023,v+.082,z+.025])
    b.label(level,edge+.5*(.023+size),v,z+.029,size-.039,.142,bg,fg,'shopfront')
    b.label(q.name,x+.5*size,v,z+.027,width-size-.055,.151,fg,bg,'shopfront')
  }
}

// Prefer the mapped service type. Names are only cues when a public
// food service point has no usable cuisine tag in the source extract.
export function diningStock(label){
  if(!label)return 0
  const name=label.name||'',kind=label.detail||''
  // A language in a salon or grocer's name is not a food service.
  if(kind&&!/^(?:bar|pub|nightclub|tea|beverages|restaurant|cafe|fast_food|food_court|ice_cream|coffee|food)$/.test(kind)){
    if(kind==='building'&&/^(?:kfc|mcdonald'?s|burgerfuel|burger king|pizza hut)$/i.test(name))return 29
    return 0
  }
  const food=label.food||0
  if(food)return 24+food
  if(kind==='pub'||kind==='bar'||kind==='nightclub')return 25
  if(/^(?:tea|ice_cream|beverages)$/.test(kind)||/\b(?:yo[ -]?gost|bubble tea|boba|yi fang|milk tea|gelato|ice cream|tea house)\b/i.test(name))return 28
  if(/\b(?:sushi|ramen|izakaya|bento|japanese)\b/i.test(name))return 27
  if(/\b(?:kfc|mcdonald'?s|burgerfuel|burger king|pizza|burgers?|fish.bar|chargrill)\b/i.test(name))return 29
  if(/\b(?:dumplings?|steamboat|wok|indian|noodles?|thai|chinese|korean|malaysian|viet(?:namese)?)\b/i.test(name))return 26
  if(label.k===1&&/\b(?:tavern|brewery|cocktail bar|taproom|wine bar)\b/i.test(name))return 25
  return 0
}

// A registered enclosure can span two independent pitch registrations.
// The short breaks between measured runs are retained as walkable gaps.
import {courtWire} from './streetscape-wire-data.js'
import {courts,courtPosition} from './streetscape-courts.js'
import {meshSpan} from './streetscape-mesh-fence.js'
import {groundAt} from './streetscape-height.js'

const sites=new Map(courtWire.flatMap(s=>s.hosts.map(([id])=>[id,s])))
const route=r=>!(r.flags&6)&&(r.k<=17||r.k===21)

function matches(q,[id,x,z,l,w,turn,kind,ends]){
  if(!q||q.id!==id||Math.round(q.x*40)!==x||Math.round(q.z*40)!==z||
    q.kind!==kind||Math.round(q.length*100)!==l||Math.round(q.width*100)!==w||
    (Math.round(Math.atan2(q.tz,q.tx)*32768/Math.PI)&65535)!==turn)return false
  return [q.right,q.front,q.left,q.back].every((d,i)=>
    Math.round((d-(i%2?w:l)*.005)/.32)===(ends>>(4*i)&15))
}

export function* enclosureParts(b,q){
  const site=sites.get(q.id)
  if(!site)return
  const group=site.hosts.map(([id])=>q.id===id?q:
    [...courts(b.region,q.x,q.z,24)].find(t=>t.id===id))
  if(!site.hosts.every((r,i)=>matches(group[i],r)))return
  const {tx,tz}=group[0]
  const at={tx,tz,x:group.reduce((s,t)=>s+t.x,0)/group.length,
    z:group.reduce((s,t)=>s+t.z,0)/group.length}
  function owns(x,z){
    if(!b.covers(x,z))return false
    const range=p=>(p.x-x)**2+(p.z-z)**2
    return group.reduce((p,t)=>range(t)<range(p)?t:p)===q
  }
  const [y,du,dv]=site.grade
  const grade=(u,v)=>y*.01+du*u+dv*v
  const clear=(x,z)=>!b.region.roadAt(x,z,.19,route)&&!b.region.blocked(x,z,.19)
  const yaw=Math.atan2(-tz,tx)
  for(const [along,normal,height,row,sharedEnds] of site.rails){
    const d=normal*.01
    const pos=t=>along?courtPosition(at,t,d):courtPosition(at,d,t)
    const a=row[0]*.01,c=row.at(-1)*.01
    if(!owns(...pos((a+c)*.5)))continue
    const n=Math.ceil((c-a)/.33)
    let safe=true
    for(let i=0;i<=n;i++)if(!clear(...pos(a+(c-a)*i/n))){safe=false;break}
    if(!safe)continue
    const [x,z]=pos(0)
    yield {q,enclosure:{x,z,yaw:along?yaw:yaw-Math.PI/2,height:height*.01,sharedEnds,
      posts:row.map(v=>v*.01),pos,base:t=>along?grade(t,d):grade(d,t)}}
  }
  for(const [a,c,h] of site.masts){
    const u=a*.01,v=c*.01,[x,z]=courtPosition(at,u,v)
    if(owns(x,z)&&clear(x,z))yield {q,enclosure:{x,z,yaw:v<0?yaw:yaw+Math.PI,head:grade(u,v)+h*.01}}
  }
}

export function buildEnclosure(b,r,lift){
  // Use the lower of both terrain levels for support in a streamed
  // transition. The playing plane limits the rise near a bank or hedge.
  const other=Object.assign(Object.create(b),{level:b.level?0:1})
  const support=(x,z)=>Math.min(groundAt(b,x,z),groundAt(other,x,z))
  const {x,z,yaw,posts}=r
  b.at(x,lift,z,yaw,()=>{
    if(posts){
      const ground=t=>Math.min(r.base(t),support(...r.pos(t)))
      meshSpan(b,{ground,posts,sharedEnds:r.sharedEnds},posts[0],posts.at(-1),r.height,true)
    }else floodlight(b,support(x,z),r.head)
  })
}

// The observed envelope supports a small crossbar. Aim the unlit
// fittings into the pitch. Switching times and lamp type are unknown.
function floodlight(b,y,h){
  const zinc=0x929995,steel=0x515958,id=b.level===2?'far':'metal'
  b.pipe([0,y-.22,0],[0,h-.29,0],.118,zinc,id,.067,b.level?6:9)
  b.box(0,h-.29,0,1.07,.061,.076,steel,id)
  if(!b.level){
    b.pipe([0,y-.11,0],[0,y+.52,0],.146,steel,id,.126,9)
    b.box(0,y+.05,0,.394,.178,.394,0x848479,'kerb')
  }
  for(const side of [-1,1]){
    const a=side*.284
    b.box(a,h-.177,0,.066,.222,.081,steel,id)
    b.at(a,h-.074,.03,0,()=>{
      b.box(0,0,0,.472,.39,.21,steel,id)
      if(b.level<2)b.box(0,0,.105,.411,.335,.027,0xc2c6c6,'paint')
    },.61)
  }
  b.hit(0,0,.284,.284)
}

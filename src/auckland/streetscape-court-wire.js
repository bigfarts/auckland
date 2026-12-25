// A registered enclosure can span two independent pitch registrations.
// The short breaks between measured runs are retained as walkable gaps.
import {courtWire} from './streetscape-wire-data.js'
import {courts,courtPosition} from './streetscape-courts.js'
import {meshSpan} from './streetscape-mesh-fence.js'
import {sportBank} from './night-lamps-sport.js'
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
  const [steel,mesh,screen]=site.finish||[]
  for(const [along,normal,height,row,sharedEnds,header] of site.rails){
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
      steel,mesh,screen:normal===screen,header:header==null?null:header*.01,
      posts:row.map(v=>v*.01),pos,base:t=>along?grade(t,d):grade(d,t)}}
  }
  for(const [i,[a,c,h]] of site.masts.entries()){
    const [u,v]=site.feet[i].map(q=>q*.01)
    const [x,z]=courtPosition(at,u,v),[p,t]=courtPosition(at,a*.01,c*.01)
    if(owns(x,z)&&clear(x,z))yield {q,enclosure:{x,z,yaw:Math.atan2(p-x,t-z),
      head:grade(a*.01,c*.01)+h*.01,reach:Math.hypot(p-x,t-z),steel}}
  }
}

export function buildEnclosure(b,r,lift){
  // Use the lower of both terrain levels for support in a streamed
  // transition. The playing plane limits the rise near a bank or hedge.
  const other=Object.assign(Object.create(b),{level:b.level?0:1})
  const support=(x,z)=>Math.min(groundAt(b,x,z),groundAt(other,x,z))
  const {x,z,yaw,posts}=r
  b.at(x,lift,z,yaw,()=>{
    if(!posts){floodlight(b,support(x,z),r);return}
    const ground=t=>Math.min(r.base(t),support(...r.pos(t)))
    meshSpan(b,{...r,ground},posts[0],posts.at(-1),r.height,true)
    // The photographed frames continue over the gate. Keep the opening
    // free below the lintel and leave the moving leaves unmodelled.
    if(r.header!=null){
      const a=posts.at(-1),c=r.header,y=ground(a),top=ground(c),h=r.height
      b.line(a,y+h,0,c,top+h,0,.043,.043,r.steel,b.level===2?'far':'metal')
      if(b.level<2){
        b.line(a,y+2.144,0,c,top+2.144,0,.042,.042,r.steel,'metal')
        b.face('twine',r.mesh,[a,y+2.144,0],[c,top+2.144,0],[c,top+h,0],[a,y+h,0],
          [a,34.144,c,34.144,c,32+h,a,32+h])
      }
    }
  })
}

// The shaft foot and the off-axis head are separate observations.
function floodlight(b,y,{head:h,reach,steel,yaw}){
  const id=b.level===2?'far':'metal',zinc=0x919994
  b.pipe([0,y-.22,0],[0,h-.276,0],.112,steel,id,.067,b.level?6:9)
  b.box(0,h-.282,(reach-.529)*.5,.075,.083,reach+.65,steel,id)
  if(!b.level){
    b.pipe([0,y-.11,0],[0,y+.43,0],.135,steel,id,.114,9)
    b.box(0,y+.05,0,.523,.178,.523,0xa2a49d,'kerb')
  }
  b.box(0,h-.168,reach,.088,.238,.086,steel,id)
  b.at(0,h,reach,0,()=>{
    sportBank(b,y,yaw,[b.worldPoint(0,0,.113)])
    b.box(0,0,0,.735,.552,.154,zinc,id)
    if(b.level===2)return
    b.box(0,0,.075,.69,.507,.044,steel,id)
    b.box(0,0,.1,.633,.456,.016,0xbfc3bc,'paint')
    if(!b.level)for(const d of [-1,1]){
      b.box(.376*d,0,-.057,.034,.39,.177,zinc,id)
      b.box(.364*d,.144,-.143,.068,.049,.154,steel,id)
    }
  },1.23)
  b.hit(0,0,.274,.274)
}

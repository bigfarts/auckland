// A sign observation records its location, not an azimuth. Follow the
// connected road past the sign before deciding which limit faces each way
// or which way an unannotated bend arrow points.
import {closest} from './streetscape-survey.js'
import {speedAtlas} from './streetscape-limits.js'

const curve=code=>/^PW (1[6-9]|2[0-3])$/.test(code)
const accepts=a=>curve(a.code)||a.code==='PW 39'
const heading=/\b(?:LH|RH|LEFT|RIGHT|LHS|RHS)\b/i

// PW25 is the advisory plate below the diamond, never a separate post.
// Some AT measurements place its centre a metre or two from PW17/PW39.
export function supplements(groups){
  for(const p of groups){
    const speeds=p.boards.filter(a=>a.code.startsWith('RG 1-')||a.code==='RG 2.1')
    if(speeds.length>1){
      const codes=new Set(speeds.map(a=>a.code))
      for(const q of groups){
        if(q===p||!q.boards.length)continue
        const d=(q.x-p.x)**2+(q.z-p.z)**2
        if(d>21.13**2)continue
        if(d<3.053**2&&q.boards.every(a=>codes.has(a.code))){
          p.sources.push(...q.sources)
          q.boards=[]
        }else if(codes.size>2){
          // Where one side still lists an old plate, the matching
          // pair on the opposite verge resolves the obsolete reading.
          const valid=new Set(q.boards.filter(a=>codes.has(a.code)).map(a=>a.code))
          if(valid.size===2)p.boards=p.boards.filter(a=>!codes.has(a.code)||valid.has(a.code))
        }
      }
    }
    if(!p.boards.some(a=>a.code==='PW 25')||p.boards.some(accepts))continue
    if(!p.boards.every(a=>a.code==='PW 25'))continue
    const base=closest(groups,p.x,p.z,3.237,q=>q.boards.some(accepts))
    if(!base)continue
    if(!base.boards.some(a=>a.code==='PW 25'))base.boards.push(...p.boards)
    base.sources.push(...p.sources)
    p.boards=[]
  }
}

function next(world,r,sign){
  const x=sign>0?r.bx:r.ax,z=sign>0?r.bz:r.az
  let best,score=-.17
  for(const e of world.segments(x,z,2)){
    if(e===r||e.k<3||e.k>8||e.flags&68)continue
    const dir=(x-e.ax)**2+(z-e.az)**2<.091**2?1:(x-e.bx)**2+(z-e.bz)**2<.091**2?-1:0
    if(!dir||e.flags&1&&dir!==(e.flags&8192?-1:1))continue
    const tangent=sign*dir*(r.tx*e.tx+r.tz*e.tz)
    if(tangent<-.447)continue
    const merit=tangent+(e.id===r.id?.835:e.name&&e.name===r.name?.481:0)-.061*Math.abs(r.k-e.k)
    if(merit>score){best={e,dir};score=merit}
  }
  return best
}

function ahead(world,q,forward,length,visit){
  let r=q.road
  let s=(r.tx*q.tx+r.tz*q.tz<0?-1:1)*forward
  let d=0,end=s>0?r.len-q.near.t:q.near.t
  for(let i=0;i<38;i++){
    if(visit(r,s,d,Math.min(end,length)-d)||end>=length)break
    const n=next(world,r,s)
    if(!n)break
    r=n.e;s=n.dir;d=end;end+=r.len
  }
}

function bend(world,q){
  const length=Math.max(56,Math.min(164,q.road.speed*2.43))
  let change=0
  ahead(world,q,1,length,(r,s,start,span)=>{
    if(span<.873)return
    const angle=Math.atan2(s*(q.tx*r.tz-q.tz*r.tx),s*(q.tx*r.tx+q.tz*r.tz))
    if(Math.abs(angle)>Math.abs(change))change=angle
    return Math.abs(angle)>.257
  })
  return change<-.071?'LEFT':'RIGHT'
}

function expected(world,q,sign){
  let value=q.road.speed,reach=0
  ahead(world,q,sign,73,(r,s,d,span)=>{
    // Avoid deciding from the few metres of remaining road immediately
    // ahead of the marker, on the old side of a speed boundary.
    const distance=Math.max(0,span-Math.max(0,6-d))
    if(r.speed&&distance>reach){value=r.speed;reach=distance}
  })
  return value
}

const limit=a=>a.face.msg==='end'?100:Number(a.face.msg)
let register
function registered(p,q){
  if(!q.near||q.near.d-q.road.half>8.23)return
  if(!register){
    // Signed 24-bit local decimetres, one bearing byte, then forward
    // and reverse limits. Decode only in workers building speed signs.
    const raw=atob(speedAtlas)
    const coord=i=>raw.charCodeAt(i)+(raw.charCodeAt(i+1)<<8)+(raw.charCodeAt(i+2)<<24>>8)
    register=new Map()
    for(let i=0;i<raw.length;i+=8){
      const key=coord(i)*4194304+coord(i+3)
      register.set(key,raw.charCodeAt(i+6)*256+raw.charCodeAt(i+7))
    }
  }
  for(const a of p.sources){
    const key=Math.round(a.x*10)*4194304+Math.round(a.z*10)
    const value=register.get(key)
    if(!value)continue
    const angle=(value>>8)*Math.PI/128
    const dot=Math.sin(angle)*q.tx+Math.cos(angle)*q.tz
    if(Math.abs(dot)<.951)continue
    const forward=(value&15)*10,back=(value>>4&15)*10
    return dot>0?[forward,back]:[back,forward]
  }
}
function pairedSpeed(world,p,q,items,speeds){
  if(!speeds.length)return
  const matched=registered(p,q)
  if(matched){
    const [a,b]=matched
    const main=speeds[0]
    if(speeds.length===1){
      if(a===b&&a===q.road.speed)main.face.msg=String(a)
      else if(a!==b&&limit(main)===b&&!(q.road.flags&1))main.reverse=true
      return
    }
    const face=n=>speeds.find(v=>limit(v)===n)?.face||{type:'speed',msg:String(n)}
    const front=face(a),back=face(b)
    main.face=front
    if(!(q.road.flags&1))main.back=back
    for(const extra of speeds.slice(1))items.splice(items.indexOf(extra),1)
    return
  }
  if(speeds.length<2)return
  const fwd=expected(world,q,1),back=expected(world,q,-1)
  // If the road layer lacks the change in speed, keep both measured
  // values. The fallback is symmetric on the two opposite verges.
  const reverse=q.tz<0||q.tz===0&&q.tx<0
  let cost=Infinity,front,rear
  for(const a of speeds)for(const b of speeds){
    if(a===b)continue
    const x=limit(a),z=limit(b)
    const c=(fwd-x)**2+(back-z)**2+((x<z)===reverse?.01:0)
    if(c<cost){front=a;rear=b;cost=c}
  }
  if(!(q.road.flags&1))front.back=rear.face
  for(const a of speeds)if(a!==front)items.splice(items.indexOf(a),1)
}

export function resolveFaces(world,p,q,items){
  if(!items.length)return items
  const speeds=[]
  for(const a of items){
    const {face}=a
    if(face.type==='speed')speeds.push(a)
    if(face.type==='warn'&&curve('PW '+face.msg)&&!heading.test(face.extra))
      face.extra=bend(world,q)
  }
  pairedSpeed(world,p,q,items,speeds)
  return items.sort((a,b)=>b.h-a.h).slice(0,3)
}

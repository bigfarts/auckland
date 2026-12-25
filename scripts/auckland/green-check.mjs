// Validate the measured boundary against the actual viewer's surfaces.
import {readFileSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {courts,courtPosition} from '../../src/auckland/streetscape-courts.js'

function hit(q,ax,az,bx,bz,margin){
  const {x,z,tx,tz}=q
  const a=(ax-x)*tx+(az-z)*tz,b=(bx-x)*tx+(bz-z)*tz
  const c=(az-z)*tx-(ax-x)*tz,d=(bz-z)*tx-(bx-x)*tz
  const w=q.w*.5+margin,l=q.l*.5+margin
  if(Math.min(a,b)>l||Math.max(a,b)<-l||Math.min(c,d)>w||Math.max(c,d)<-w)return false
  return Math.abs(a*d-b*c)<=l*Math.abs(d-c)+w*Math.abs(b-a)
}

// Minimum total retreat. Prefer a small shift of one edge to
// moving multiple clear boundaries away from their survey lines.
const trims=[]
for(let n=0;n<1296;n++){
  const d=[n%6,Math.floor(n/6)%6,Math.floor(n/36)%6,Math.floor(n/216)]
    .map(v=>[0,.15,.30,.45,.60,.625][v])
  trims.push([d.reduce((a,b)=>a+b,0),d.filter(Boolean).length,d])
}
trims.sort((a,b)=>a[0]-b[0]||a[1]-b[1])

function trimmed(q,[u,v,w,h]){
  const [x,z]=courtPosition(q,(w-u)*.5,(h-v)*.5)
  // Compare packed coordinates. In a narrow gap the last 25 mm
  // of permissible retreat can decide whether an edge is clear.
  const turn=Math.round(q.a*32768/Math.PI)*Math.PI/32768
  return {...q,x:Math.round(x*40)/40,z:Math.round(z*40)/40,tx:Math.cos(turn),tz:Math.sin(turn),
    l:Math.round((q.l-u-w)*100)/100,w:Math.round((q.w-v-h)*100)/100}
}

export function check({world,area},q){
  const {x,z,a}=q
  area(x,z,64)
  q={...q,tx:Math.cos(a),tz:Math.sin(a)}
  const obstacles=[]
  const conflict={}
  if(world.blocked(x,z,.3))conflict.centre=true
  for(const m of world.houses(x,z,39,true)){
    const ring=m.r[1]
    for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
      obstacles.push([m.s.x+ring[i]*.1,m.s.z+ring[i+1]*.1,m.s.x+ring[j]*.1,m.s.z+ring[j+1]*.1,.075])
    }
  }
  for(const h of world.segments(x,z,46)){
    if(h.flags&6||h.k>17&&h.k!==21)continue
    obstacles.push([h.ax,h.az,h.bx,h.bz,h.half+.011])
  }
  for(const other of courts(world,x,z,36)){
    if(!(other.kind&15))continue
    const {length:L,width:W}=other
    const ends=[[L,W],[L,-W],[-L,-W],[-L,W]].map(([u,v])=>courtPosition(other,u*.5,v*.5))
    if(ends.some((p,j)=>hit(q,...p,...ends[(j+1)%4],.35)))conflict.other=other.id
  }
  // A footpath, pavilion or low shelter beside a court can project
  // into the outermost photo cell. Only retreat towards its centre.
  const match=trims.find(([,,shift])=>{
    const r=trimmed(q,shift)
    return !obstacles.some(v=>hit(r,...v))
  })
  if(!match)conflict.edge=true
  const trim=match?.[2]??[0,0,0,0]
  const placed=trimmed(q,trim)
  const surrounding=[]
  for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
    const p=courtPosition(placed,i*placed.l*.1,j*placed.w*.1)
    surrounding.push(world.terrain(...p))
  }
  surrounding.sort((a,b)=>a-b)
  const grade=+(surrounding[76]-surrounding[4]).toFixed(3)
  const datum=+surrounding[40].toFixed(3)
  return {id:q.id,conflict,grade,datum,trim}
}
if(import.meta.main){
  const atlas=district()
  const rows=JSON.parse(readFileSync(0,'utf8'))
  console.log(JSON.stringify(rows.map(r=>check(atlas,r))))
}

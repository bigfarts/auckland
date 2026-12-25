// Open-air sport surfaces. One record per physical pitch, even where
// the source supplies coincident outlines for different games. Paving,
// the nets and goals, and planting clearance share the same footprint.
import greens from './streetscape-green-survey.js'
import pages from './streetscape-court-survey.js'
import {nearSegment} from './world.js'

export const TENNIS=1,NETBALL=2,BASKET=4,VOLLEY=8,SINGLE=16,BOWLS=64,PAINT_ONLY=128
const cells=new WeakMap(),checked=new WeakMap(),empty=[]
const margin=33

export const courtPosition=(q,u,v)=>[q.x+q.tx*u-q.tz*v,q.z+q.tz*u+q.tx*v]
export function onCourt(q,x,z,extra=0){
  const dx=x-q.x,dz=z-q.z
  if(Math.abs(dx)>q.radius+extra||Math.abs(dz)>q.radius+extra)return false
  const u=dx*q.tx+dz*q.tz,v=dz*q.tx-dx*q.tz
  return u>=-q.left-extra&&u<=q.right+extra&&v>=-q.back-extra&&v<=q.front+extra
}

function intersects(q,r,half){
  const {x,z,tx,tz}=q
  const a=(r.ax-x)*tx+(r.az-z)*tz,b=(r.bx-x)*tx+(r.bz-z)*tz
  const c=(r.az-z)*tx-(r.ax-x)*tz,d=(r.bz-z)*tx-(r.bx-x)*tz
  const l=q.length*.5+half,h=q.width*.5+half
  if(Math.min(a,b)>l||Math.max(a,b)<-l||Math.min(c,d)>h||Math.max(c,d)<-h)return false
  return Math.abs(a*d-b*c)<l*Math.abs(d-c)+h*Math.abs(b-a)
}
export function crossesCourt(w,p){
  const x=(p.ax+p.bx)*.5,z=(p.az+p.bz)*.5
  const reach=Math.max(Math.abs(p.ax-x),Math.abs(p.az-z))+p.half+.071
  const span=reach+margin
  const gx=Math.floor(x/1200)*1200,gz=Math.floor(z/1200)*1200
  if(x>gx+span&&x<gx+1200-span&&z>gz+span&&z<gz+1200-span){
    for(const q of records(w.at(x,z)))if(Math.abs(q.x-x)<span&&Math.abs(q.z-z)<span&&
      intersects(q,p,p.half)&&usable(w,q))return true
    return false
  }
  for(const q of courts(w,x,z,reach))if(intersects(q,p,p.half))return true
  return false
}

// The roof and road checks can reach across multiple survey sheets.
// Validate a court once, after a local query reaches its bounds.
function usable(w,q){
  const cached=checked.get(q)
  if(cached!==undefined)return cached
  const ok=clear(w,q)
  checked.set(q,ok)
  return ok
}
function clear(w,q){
  // Roofed school grounds and multi-storey courts are outside this
  // terrain layer. A protruding roof corner alone is not a closed pitch.
  let structures=0
  for(const u of [-.346,0,.346])for(const v of [-.283,0,.283]){
    const [x,z]=courtPosition(q,q.length*u,q.width*v)
    if(w.blocked(x,z,.128)&&++structures>2)return false
  }
  const {x,z,radius}=q
  for(const r of w.segments(x,z,radius+8)){
    if(r.k>8&&r.k!==16||r.flags&6||nearSegment(x,z,r.ax,r.az,r.bx,r.bz)>(radius+r.half)**2)continue
    if(intersects(q,r,r.half-.472))return false
  }
  return true
}
function unpack(s){
  const key=s.i*32768+s.j,raw=pages[key],lawn=greens[key]
  if(!raw&&!lawn)return empty
  const bytes=Uint8Array.from(atob(raw||'')+atob(lawn||''),c=>c.charCodeAt(0))
  const v=new DataView(bytes.buffer),list=[]
  for(let i=0;i<bytes.length;i+=18){
    const id=v.getUint32(i,true)
    const x=s.x+v.getUint16(i+4,true)*.025,z=s.z+v.getUint16(i+6,true)*.025
    const length=v.getUint16(i+8,true)*.01,width=v.getUint16(i+10,true)*.01
    const turn=v.getUint16(i+12,true)*Math.PI/32768,tx=Math.cos(turn),tz=Math.sin(turn)
    const kind=bytes[i+14],colour=bytes[i+15],ends=v.getUint16(i+16,true)
    // Outdoor greens store their four independently observed edge
    // colours and turf pigment in place of a court's extra run-off.
    if(kind===BOWLS){
      const left=length*.5,back=width*.5,radius=Math.hypot(left,back)
      const mottled=ends>>15
      const red=10+Math.round((ends&63)*.5)+18*mottled
      const ink='rgb('+red+','+(190+(ends>>6&31))+','+(242+(ends>>11&15))+')'
      list.push({id,x,z,tx,tz,kind,length,width,left,right:left,front:back,back,radius,ink,rim:colour})
      continue
    }
    const right=length*.5+(ends&15)*.32,front=width*.5+((ends>>4)&15)*.32
    const left=length*.5+((ends>>8)&15)*.32,back=width*.5+(ends>>12)*.32
    const radius=Math.hypot(Math.max(left,right),Math.max(back,front))
    // On surveyed mixed-use surfaces the white tennis markings can
    // be offset from the netball axis. Reserve the spare colour bits.
    const q={id,x,z,tx,tz,kind,colour:colour&15,length,width,right,front,left,back,radius}
    if(kind&PAINT_ONLY)q.tennisShift=(colour>>4)*.15
    list.push(q)
  }
  return list
}
function records(s){
  if(!s)return empty
  const saved=cells.get(s)
  if(saved)return saved
  const rows=unpack(s)
  cells.set(s,rows)
  return rows
}
// Fixtures are surveyed relative to a single revision of the host.
// A corrected bearing or bank invalidates the registration.
export function greenAttachment(q,table){
  const site=table[q.id]
  if(!site||q.kind!==BOWLS)return
  const [x,z,l,w,turn,records]=site
  if(Math.round(q.x*40)===x&&Math.round(q.z*40)===z&&Math.round(q.length*100)===l&&
    Math.round(q.width*100)===w&&Math.round(Math.atan2(q.tz,q.tx)*32768/Math.PI)===turn)return records
}

export function* courts(w,x,z,r=0,paving=false){
  for(const s of w.near(x,z,r+margin))for(const p of records(s)){
    // A painted surround may project beyond a green. Only the paint
    // pass needs the existing full survey margin for these rectangles.
    const reach=r+(paving&&p.ink?margin:p.radius)
    if(Math.abs(p.x-x)<=reach&&Math.abs(p.z-z)<=reach&&usable(w,p))yield p
  }
}
export function courtAt(w,x,z,pad=.3){
  const s=w.at(x,z)
  if(!s)return false
  const reach=margin+pad
  if(x>s.x+reach&&x<s.x+1200-reach&&z>s.z+reach&&z<s.z+1200-reach){
    for(const p of records(s))if(onCourt(p,x,z,pad)&&usable(w,p))return true
    return false
  }
  for(const p of courts(w,x,z,pad))if(onCourt(p,x,z,pad))return true
  return false
}

// Fit the painted perimeter to small school courts. On larger ones the
// extra width is a safety margin, not an enlarged service box.
export function playingSize(q,sport){
  const single=q.kind&SINGLE
  const standard=sport===TENNIS?[23.77,10.97]:sport===NETBALL?[30.5,15.25]:
    sport===VOLLEY?[18,9]:single?[14,15]:[28,15]
  return [Math.min(q.length,standard[0])*.5,Math.min(q.width,standard[1])*.5]
}

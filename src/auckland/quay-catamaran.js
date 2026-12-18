// Twin aluminium demi-hulls. Lay out stations in metres from the
// transom so the tunnel, chine, rubbing strips and waterline follow the
// same curve. The submerged sections extend below the wave troughs.
import {edgeAt} from './quay-ferries.js'
import {promenade} from './ferry-passenger-access.js'
import {passengerCabin,upperDeck} from './quay-ferry-cabin.js'
import {outfitFerry} from './quay-ferry-fittings.js'

const skin=0xe8e9e6,sky=0x184699,keel=0x152444,shadow=0x68737a
const alum=0xb2b8bb,dark=0x262d34
function section(f,d,s){
  const w=edgeAt(f,d),h=.271-f.y
  const t=Math.max(0,(d-f.l*.68)/(f.l*.32))**2
  const u=w-(.114+(.527*f.w-.114)*(1-t))
  const p=(x,y)=>[x*s,y,-d]
  const turn=.184*t,back=d<1.394?.048*(1.394-d):0
  const water=w-back-turn
  return {w,d,u,profile:[
    p(w,0),p(w-.016,h+.397),p(water,h+.176),p(water-.012,h+.021),
    p(water-.091,h-.673),p(u+.042-turn,h-.683),p(u-turn,h+.147),
    p(u,-.461),p(u+.083,-.346)
  ]}
}
function float(b,f,s,distances){
  const sections=distances.map(d=>section(f,d,s))
  const colours=[skin,keel,sky,keel,keel,keel,shadow,alum]
  const lit=[1,.92,.97,.869,.464,.311,.503,.436,.37]
  for(let i=1;i<sections.length;i++){
    const a=sections[i-1].profile,c=sections[i].profile
    for(let j=1;j<a.length;j++){
      const shade=[lit[j],lit[j],lit[j-1],lit[j-1]]
      if(s>0)b.face('marine',colours[j-1],a[j],c[j],c[j-1],a[j-1],null,shade)
      else b.face('marine',colours[j-1],c[j],a[j],a[j-1],c[j-1],null,shade)
    }
    const v=([x,,z],y)=>[x,y,z]
    const p=a.at(-1),q=c.at(-1)
    b.face('marine',0x566068,p,q,v(q,-.275),v(p,-.275))
    b.face('marine',0xa3acad,v(p,-.275),v(q,-.275),v(c[0],-.275),v(a[0],-.275))
  }
  for(const end of [sections[0],sections.at(-1)]){
    const p=end.profile,u=end.u*s
    b.face('marine',skin,[u,0,-end.d],p[0],p[1],p[7])
    b.face('marine',shadow,p[1],p[2],p[6],p[7])
    b.face('marine',sky,p[2],p[3],p[5],p[6])
    b.face('marine',keel,p[3],p[4],p[5])
  }
  // Small swim platforms, each projecting from its own stern.
  const x=s*f.w*.71
  b.box(x,-.497,.173,f.w*.485,.184,1.117,keel,'marine')
  b.box(x,-.376,.186,f.w*.447,.088,1.034,shadow)
}
function rubbing(b,f,s,a,d,h){
  if(d<a+.1)return
  const arc=f.l-3.256
  if(a<arc&&d>arc){
    rubbing(b,f,s,a,arc,h)
    rubbing(b,f,s,arc,d,h)
    return
  }
  const n=Math.ceil((d-a)/(d<=arc?5.941:.419))
  const p=t=>[(edgeAt(f,t)+.069)*s,h,-t]
  for(let i=0;i<n;i++){
    const start=p(a+(d-a)*i/n),end=p(a+(d-a)*(i+1)/n)
    if(b.level)b.line(...start,...end,.146,.163,dark,'marine')
    else{
      const offset=([x,y,z])=>[x+.074*s,y+.025,z]
      b.line(...offset(start),...offset(end),.063,.041,alum,'marine')
    }
  }
}
function livery(b,f,s){
  const {id,big,w,gate}=f
  if(!b.level)return
  const x=w+.012
  const p=(d,y,u=0)=>[(x+u)*s,y,-d]
  const orange=id==='pier4e'
  // Diagonal signal colours are painted onto the hull, below the windows.
  if(orange){
    b.face('marine',0xd34d21,p(.492,-.762),p(11.253,-.762),p(13.527,-.043),p(.492,-.043))
    b.face('marine',0xf27e22,p(.553,-.596,.004),p(5.711,-.596,.004),p(7.456,-.092,.004),p(.553,-.092,.004))
    return
  }
  const bottom=big?Math.max(-1.32,.731-f.y):-.695
  const top=big?.822:-.053
  const start=.78,turn=big?1.681:.832
  const end=big?gate-1.102:Math.min(f.aft+.07,4.01)
  const k=(end-start)/(3+turn)
  const q=(a,y,off)=>p(start+k*(a+turn*(y-bottom)/(top-bottom)),y,off)
  const stripe=(a,c,y,h,col,depth)=>b.face('marine',col,
    q(a,y,depth),q(c,y,depth),q(c,h,depth),q(a,h,depth))
  stripe(0,3,bottom,top,0x15294b,.003)
  const bands=[0xf5bd36,0xd2443f,0x0088bd]
  for(let i=0;i<3;i++)stripe(i+.087,i+.921,bottom+.084,top-.072,bands[i],.009)
}
function hull(b,f){
  const {l,w,gate,open,side}=f
  for(const s of [-1,1]){
    if(b.level){
      const stations=[.33,.877,2.434,l*.48,l*.68,l*.763,l*.807,l*.879,l*.919,l*.944,l*.967,l*.985,l]
      float(b,f,s,stations)
    }
    if(f.dynamic||s===side){
      rubbing(b,f,s,.396,gate-open-.182,-.112)
      rubbing(b,f,s,gate+open+.182,l-.867,-.112)
    }else rubbing(b,f,s,.396,l-.867,-.112)
    livery(b,f,s)
  }
  if(!b.level)return
  const p=(s,d,y=0)=>[edgeAt(f,d)*s,y,-d]
  const stations=[.33,1.13,f.aft,f.fore,l-2.091,l-1.573,l-.923,l-.474,l]
  for(let i=1;i<stations.length;i++){
    const a=stations[i-1],d=stations[i]
    const mid=a>=f.aft&&a<f.fore
    const colour=mid?0x4f565a:0x868c8c
    b.face('landing',colour,p(-1,a),p(1,a),p(1,d),p(-1,d),[-w,a,w,a,w,d,-w,d])
  }
  for(const d of [.33,l])
    b.face('marine',skin,p(-1,d,-.342),p(1,d,-.342),p(1,d),p(-1,d))
  b.face('marine',0x737e7c,[-.47*w,-.275,-.33],[.47*w,-.275,-.33],
    [.741*w,-.275,-l],[-.741*w,-.275,-l])
}
export function catamaran(b,f){
  // A wharf worker can still receive a bare survey hull while replacing
  // a loaded harbour tile. Build its passenger plan on demand.
  if(!f.decks)f={...f,decks:promenade(f)}
  b.at(f.x,f.y,f.z,-f.r,()=>{
    hull(b,f)
    passengerCabin(b,f)
    upperDeck(b,f)
    outfitFerry(b,f)
  })
}

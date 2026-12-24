import * as T from '../../vendor/three/three.core.js'
import {ferries} from './quay-ferries.js'
import {catamaran} from './quay-catamaran.js'
import {landingGeometry} from './ferry-landing.js'
import {oneWa} from './onewa-levels.js'
import {onewaPier} from './onewa.js'
import {suspendedWharf} from './quay-tewananga.js'
import {pierFour} from './quay-pier-four.js'
import {shedPier} from './coastal-boatshed-jetty.js'
import {pontoon,pontoonDeck,innerPontoon,boothFenders} from './quay-pontoon.js'
import {pontoonRun} from './quay-inner-levels.js'
import {onQueensRim,queensFloat} from './quay-queen-levels.js'
import {pier4,surveyedPile} from './quay-pier-access.js'
import {kioskSteps} from './quay-kiosk.js'
import {teWananga,overDeck,wharekura} from './quay-terraces.js'
import {gantry,lampMast} from './gantry.js'
import {freighter} from './freighters.js'
import {alongside} from './freighter-plan.js'
import {stack} from './freight.js'
import {wagon} from './train-yard.js'
import {District} from './batch.js'
import {mix,hash,jitterSeed} from './world-math.js'
import {shade} from '../mesh.js'

const fill=0x555044,iron=0x444744,rubber=0x212527,resin=0xbcb7a4
const paver=[0x886f50,0xb8b3a5,0x9e9b8e,0x6d7064,0x736c5c,0x888681]
const body=[0x645b4d,0x787871,0x665e54,0x55544b,0x534e43,0x4d514c]
function face(b,a,c,d,e,y,h,col,id='harbourPile',ao){
  b.face(id,col,[a,y,c],[d,y,e],[d,h,e],[a,h,c],
    [0,0,Math.hypot(d-a,e-c),0,Math.hypot(d-a,e-c),h-y,0,h-y],ao||[.378,.379,.872,.872])
}
function ring(p){
  const r=[]
  for(let i=0;i<p.length;i+=2)r.push(new T.Vector2(p[i],p[i+1]))
  return r
}
function apron(b,m,terminal=false){
  const outer=ring(m.ring),holes=m.holes.map(ring),t=m.kind
  const tris=T.ShapeUtils.triangulateShape(outer,holes)
  const points=outer.concat(...holes)
  const y=m.y,stone=t===3||t===4,deck=t===0||t===1||t===2
  const dark=m.id===queensFloat
  const colour=dark?pontoonDeck:terminal?0x686b6d:shade(paver[t],.86+(hash(m.id,31)%224)*.001)
  // Align board joints along each finger rather than along world axes.
  let angle=0,longest=0
  for(let i=0;i<outer.length;i++){
    const a=outer[i],q=outer[(i+1)%outer.length],d=a.distanceToSquared(q)
    if(d>longest){angle=Math.atan2(q.y-a.y,q.x-a.x);longest=d}
  }
  const c=Math.cos(angle),s=Math.sin(angle)
  const uv=p=>[(p.x-m.x)*c+(p.y-m.z)*s,(p.y-m.z)*c-(p.x-m.x)*s]
  for(const [u,v,w] of tris){
    const p=points[u],q=points[w],r=points[v]
    b.face(stone?'basalt':!dark&&!terminal&&(t===0||m.id===81050647)?'boards':'landing',colour,[p.x,y,p.y],[q.x,y,q.y],[r.x,y,r.y],null,
      [...uv(p),...uv(q),...uv(r)])
    if(!dark&&!terminal&&(t===2||t===0))b.face('harbourPile',fill,[p.x,y-.331,p.y],[r.x,y-.331,r.y],[q.x,y-.331,q.y])
  }
  for(const poly of [outer,...holes]){
    for(let j=0;j<poly.length;j++){
      const a=poly[j],c=poly[(j+1)%poly.length]
      const w=a.distanceTo(c)
      if(w<.07)continue
      const bottom=dark||terminal?-.674:deck?(t===1?.028:y-.336):-2.11
      face(b,a.x,a.y,c.x,c.y,bottom,y,dark?0x464947:body[t],stone?'basalt':'harbourPile')
      if(!deck||dark||terminal)continue
      const n=Math.ceil(w/(t===1?15.6:6.721))
      for(let i=0;i<n;i++){
        if(w<1.93||t===1&&w<7.26)continue
        const f=(i+.075)/n
        const x=mix(a.x,c.x,f),z=mix(a.y,c.y,f)
        const size=t===1?.126:.222
        const cap=m.lift?y-.107:y+(t===1?.862:.115)
        b.pipe([x,-1.073,z],[x,cap,z],size,iron,'harbourPile',size,5,false)
      }
    }
  }
}
function boulders(b,x,z,l,w,r,h,rng){
  const n=b.level?4:6
  const near=[],far=[],mid=[]
  for(let i=0;i<n;i++){
    const a=r+(i+rng()*.4)*Math.PI*2/n
    const f=.57+.43*rng(),c=Math.cos(a)*l*f,s=Math.sin(a)*w*f
    near.push([x+c,.08,z+s])
    const t=.747+.332*rng()
    mid.push([x+c*t,h*(.44+.216*rng()),z+s*t])
    const k=.28+.441*rng()
    far.push([x+c*k,h*(.78+.345*rng()),z+s*k])
  }
  const col=shade(rng()<.684?0x685e50:0x535757,.53+.69*rng())
  for(let i=0;i<n;i++){
    const j=(i+1)%n
    b.face('basalt',col,near[i],near[j],mid[j],mid[i],null,[.29,.32,.74,.71])
    b.face('basalt',col,mid[i],mid[j],far[j],far[i],null,[.662,.62,.935,.887])
    b.face('basalt',col,far[i],far[j],[x,h,z])
  }
}
function fittings(b,m){
  const y=m.y,stone=m.kind===3||m.kind===4
  const rng=jitterSeed(m.id)
  for(const p of [m.ring,...m.holes]){
    for(let n=0,j=p.length-2;n<p.length;j=n,n+=2){
      const x=p[j],z=p[j+1],u=p[n],v=p[n+1],l=Math.hypot(u-x,v-z)
      if(l<.117)continue
      if(stone){
        for(let a=0;a<l;a+=.711+.231*rng()){
          const q=a/l
          boulders(b,mix(x,u,q),mix(z,v,q),.82+.889*rng(),.99+.613*rng(),rng()*2,y*(.77+.434*rng()),rng)
        }
        continue
      }
      const t=m.kind===1
      if(t){
        b.line(x,y-.094,z,u,y-.094,v,.139,.081,0x554738)
        b.line(x,y-.039,z,u,y-.039,v,.037,.097,0x918779)
      }else{
        b.line(x,y+.054,z,u,y+.054,v,.116,.18,resin)
        b.line(x,y-.124,z,u,y-.124,v,.174,.1,fill)
      }
      if(l<3.731)continue
      const count=Math.ceil(l/(t?7.581:4.385))
      for(let i=0;i<count;i++){
        const f=(i+.328)/count,px=mix(x,u,f),pz=mix(z,v,f)
        if(t){
          b.box(px,y+.039,pz,.061,.089,.095,0x657477)
          const a=.151*(x-u)/l,c=.151*(z-v)/l
          b.line(px-a,y+.088,pz-c,px+a,y+.088,pz+c,.043,.041,0xabab9d)
        }else{
          b.pipe([px,y-1.326,pz],[px,y+.247,pz],.144,rubber,'harbourPile',.144,7)
          b.pipe([px,y+.248,pz],[px,y+.281,pz],.126,iron,'harbourPile',.126,7)
        }
      }
    }
  }
}
// The seaward normal is always +Z in the local frame. The quay top,
// seal and fenders share the same interpolated crest as the walk mesh.
function returns(b,{x,z,u,v,y,h,dx,dz,kind,length:l}){
  const rng=jitterSeed(hash(x,z,247))
  const nx=-dz/l,nz=dx/l
  const wharekura=x>1412&&x<1433&&z> -1532.5&&z< -1521
  const terminal=x>1496&&x<1585&&z> -1604&&z< -1502
  const quiet=wharekura||terminal||onQueensRim((x+u)*.5,(z+v)*.5)||alongside((x+u)*.5,(z+v)*.5)
  if(overDeck((x+u)*.5,(z+v)*.5)){
    // Preserve the seawall behind the suspended slab, with no bollards
    // or rubber fenders protruding through the pedestrian surface.
    if(b.level)face(b,x,z,u,v,-1.64,Math.min(y,h)-.16,0x6e675d)
    return
  }
  if(b.level){
    const wall=shade(kind?0x81796d:0x4c4940,rng(.81,1.17))
    const cap=kind?0xa49e90:0x6a6861
    const id=kind?'harbourPile':'basalt'
    b.face(id,wall,[x,-1.64,z],[u,-1.64,v],[u,h,v],[x,y,z],
      [0,-1.64,l,-1.64,l,h,0,y],[.28,.28,.89,.89])
    // A return inside the coping hides gaps where an oblique view
    // crosses from the metre surface to the twelve metre horizon.
    const reach=quiet?.436:kind?5.11:2.12
    b.face(id,cap,[x,y-.202,z],[u,h-.202,v],
      [u-nx*reach,h-.37,v-nz*reach],[x-nx*reach,y-.37,z-nz*reach],
      [0,0,l,0,l,reach,0,reach],[.79,.79,.9,.9])
    b.line(x,y-.115,z,u,h-.115,v,.251,kind?.628:.763,cap,id)
    if(!kind||l<2.14||quiet)return
    // Exposed piles have a dark band of marine growth along the waterline.
    if(rng()<.57){
      const f=.366,px=mix(x,u,f)+nx*.114,pz=mix(z,v,f)+nz*.114,top=mix(y,h,f)
      b.pipe([px,-.5,pz],[px,top-.247,pz],.231,rubber,'harbourPile',.22,6,false)
    }
    return
  }
  if(quiet)return
  if(!kind){
    for(let k=0;k<l;k+=rng(.91,1.362)){
      const f=k/l,offset=rng(.22,1.215)
      boulders(b,mix(x,u,f)+nx*offset,mix(z,v,f)+nz*offset,
        rng(.87,1.78),rng(1,1.71),rng(0,2),mix(y,h,f)*rng(.72,1.021),rng)
    }
    return
  }
  if(l<1.252)return
  const yaw=Math.atan2(-dz,dx)
  // Set fittings out by length, keeping full spacing around corners.
  const f=.608,px=mix(x,u,f),pz=mix(z,v,f),top=mix(y,h,f)
  b.at(px,top,pz,yaw,()=>{
    const m=rng()
    if(m<.072){
      // Galvanised rescue ladder recessed between the rub rails.
      for(const s of [-1,1]){
        const a=s*.247
        b.pipe([a,-top,.412],[a,.35,.412],.031,0xc7a354,'paint',.031,6,false)
        b.line(a,.35,.412,a,.427,-.269,.058,.061,0xd5b331)
        b.line(a,.427,-.269,a,0,-.313,.058,.061,0xd5b331)
        for(let t=-.409;t> -top;t-=.951)b.box(a,t,.196,.075,.081,.402,iron)
      }
      for(let j=-.158;j> -top;j-=.286)b.box(0,j,.418,.513,.042,.058,0x96998d)
    }else if(m<.388){
      b.box(0,-top*.497,.169,.428,top-.46,.331,rubber,'harbourPile')
      for(const s of [-1,1])b.box(s*.113,-top*.49,.346,.144,top-.592,.134,0x303032,'harbourPile')
      b.box(0,.049,-.086,.46,.07,.416,iron)
      b.pipe([0,.078,-.086],[0,.362,-.086],.138,iron,'paint',.111,8,false)
      b.pipe([0,.343,-.086],[0,.428,-.086],.211,iron,'paint',.18,9)
      b.box(0,.354,.035,.39,.116,.357,rng()<.11?0xae8525:0x353a38)
    }else if(m<.487){
      b.box(0,-.603,.011,.377,.154,.036,0x242621)
      for(let k=-2;k<=2;k++)b.box(k*.072,-.593,.033,.017,.176,.017,iron)
    }
  })
}
function marker(b,[x,z,k]){
  x*=.1;z*=.1
  if(k===0&&(x>1453&&x<1499&&z< -1529&&z> -1545||surveyedPile(x,z)))return
  if(k===0||k===5){
    const r=k===5?.832:.152
    b.pipe([x,-1,z],[x,3.011,z],r,0x635848,'harbourPile',r,7)
    b.pipe([x,2.92,z],[x,3.134,z],r+.017,0xe0dcd4,'harbourPile',r*.808,7)
    return
  }
  const colour=k===1||k===3?0xaf3e32:k===2||k===4?0xefd14e:iron
  const high=k===3||k===4?2.04:5.071
  if(high<3)b.pipe([x,.054,z],[x,.766,z],.778,colour,'paint',.55,7)
  b.pipe([x,-1,z],[x,high,z],.188,fill,'paint',.131,6)
  b.pipe([x,high-.87,z],[x,high,z],.479,colour,'paint',.421,6)
  b.pipe([x,high,z],[x,high+.26,z],.107,0xe2ded5,'paint',.081,6)
}
export function buildPier(data){
  const {decks,walls,marks,level,x,z}=data
  const b=new District(null,x,z,400,level,1)
  for(const m of decks){
    if(m.shed){shedPier(b,m);continue}
    if(m.voyage!=null){catamaran(b,ferries[m.voyage]);continue}
    if(landingGeometry(b,m,apron,fittings))continue
    const inner=pontoonRun(m.id)
    if(inner){
      if(level)apron(b,m,true)
      innerPontoon(b,m,inner)
    }else if(m.id===teWananga){
      suspendedWharf(b)
      boothFenders(b)
    }
    else if(m.id===wharekura)kioskSteps(b)
    else if(m.id===pier4)pierFour(b)
    else if(m.id===oneWa)onewaPier(b,boulders)
    else if(m.id===queensFloat){
      if(level)apron(b,m)
      pontoon(b,m)
    }
    else if(level)apron(b,m)
    else if(!m.lift)fittings(b,m)
  }
  for(const wall of walls)returns(b,wall)
  if(level)for(const m of marks)marker(b,m)
  for(const c of data.cranes)gantry(b,c)
  for(const l of data.lights)lampMast(b,l)
  if(level||data.cold)for(const c of data.cargo)stack(b,c)
  for(const w of data.wagons??[])wagon(b,w)
  for(const s of data.ships)freighter(b,s)
  return b.finish()
}

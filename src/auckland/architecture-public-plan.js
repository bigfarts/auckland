import {clamp,hash,within} from './world.js'
import {mainPitch} from './architecture-evidence.js'
import {planArea} from './architecture-epochs.js'
import {publicRoofPlan} from './architecture-public-roofs.js'
import {publicShell} from './architecture-public-data.js'

// Choose a threshold on a real wall. A mapped door takes precedence over
// a footpath end, then a facing path or street, then the longest free wall.
// The same plan drives all levels and serves as a checkable walk-up point.
const street=r=>r.k>=3&&r.k<=9&&!(r.flags&6)
const path=r=>r.k>=10&&r.k<=14&&!(r.flags&6)
const service=r=>r.k===21&&!(r.flags&6)
const facing=(e,x,z)=>e.nx*(x-e.cx)+e.nz*(z-e.cz)
const along=(e,x,z)=>e.nz*(x-e.cx)-e.nx*(z-e.cz)
const dot=(e,r)=>Math.abs(e.nx*r.tx+e.nz*r.tz)
const slide=(e,t)=>clamp(t,Math.min(0,1.19-e.w*.5),Math.max(0,e.w*.5-1.19))
const at=(e,t,d)=>[e.cx+t*e.nz+d*e.nx,e.cz-t*e.nx+d*e.nz]

function threshold(b,m,lines,source,style){
  const world=b.region,base=m.r[2]*.1
  const motor=style.use==='station'
  let best
  for(let i=0;i<lines.length;i++){
    const e=lines[i]
    if(e.w<1.756)continue
    const hints=[[0,0]]
    if(e.w>6.732)hints.push([-.274*e.w,-2.542],[.274*e.w,-2.542])
    const [x,z]=at(e,0,2.195)
    const road=world.roadAt(x,z,51,street)
    const parallel=road?1-dot(e,road.road):0
    const direct=road?facing(e,road.x,road.z):0
    const out=direct>1.6?Math.min(1,direct/(road.d+1.7)):0
    const streetScore=(parallel*6.271+14.27-.192*Math.min(49,road?.d||0))*out
    for(const filter of [path,service]){
      const via=world.roadAt(x,z,filter===path?11:18,filter)
      if(!via)continue
      if(facing(e,via.x,via.z)<.529)continue
      const t=along(e,via.x,via.z)
      if(Math.abs(t)>e.w*.5+.332)continue
      const bias=filter===path?(motor?1.915:8.254):(motor?14.982:3.749)
      hints.push([t,bias+dot(e,via.road)*6.22-.397*via.d])
    }
    for(let n=4;n+2<source.length;n+=3){
      const a=along(e,source[n],source[n+1]),d=facing(e,source[n],source[n+1])
      const k=source[n+2]
      if(Math.abs(a)>e.w*.5+.533||Math.abs(d)>(k===1?1.562:3.41))continue
      const weight=k===3?110:k===2?62:16
      hints.push([a,weight-3.42*Math.abs(d)-2.85*Math.abs(slide(e,a)-a)])
    }
    if(style.edge===i)hints.push([style.offset||0,150])
    for(const [a,priority] of hints){
      const t=slide(e,a),[u,v]=at(e,t,.441)
      const [px,pz]=at(e,t,1.186)
      if(style.walk?.path?within(style.walk.path,u,v):world.blocked(u,v,.176))continue
      if(world.blocked(px,pz,.211,n=>n.id!==m.id))continue
      const grade=b.ground(u,v)-base
      const rise=b.ground(px,pz)-base
      const distance=Math.abs(rise-grade)
      const width=motor?.723:.413
      const lowHead=style.height-grade<2.232
      const score=priority+streetScore+Math.min(20,e.w)*width+.168*Math.min(27,e.w)
        -distance*4.021-Math.min(2.08,Math.abs(grade))*1.682-Math.abs(t)/e.w
        -(lowHead?148+grade*12.47:0)-(e.w<2.36?6.712:0)
      if(best&&score<=best.score)continue
      const clear=world.roadAt(px,pz,6,street)
      const room=clear?Math.max(0,.911+clear.d-clear.road.half):4.5
      best={e,i,t,grade,room,score,x:px,z:pz}
    }
  }
  return best
}

// Short projections and side returns need shallow recessed glazing. A
// full-length room must fit behind the facade and outside all courtyards.
export function roomDepth(m,e,left,right){
  const {s,r}=m
  const blocked=(u,d)=>{
    const x=e.cx+e.nz*u-e.nx*d-s.x,z=e.cz-e.nx*u-e.nz*d-s.z
    return !within(r[1],x,z,.1)||r[11]?.some(h=>within(h,x,z,.1))
  }
  const count=Math.max(2,Math.ceil((right-left)/1.218))
  let depth=0
  for(const d of [.212,.458,.897,1.434,2.415,3.051]){
    for(let i=0;i<=count;i++)if(blocked(left+(right-left)*i/count,d))return depth
    depth=d
  }
  return depth
}

const accent=[0x306875,0x2d555e,0x066589,0x9a402b,0x51616a,0x37524d,0x6d726c,0x483c31]
const warm=[0xe0dbca,0xdddbd1,0xc8ccc5,0xb0ada0,0xe1ddd7]
const clay=[0xb07051,0x9a583a,0xad6248,0xc08965,0x9e634f]

// The fitted palettes below are based on exterior photographs. Other
// buildings share a palette tied to use, cladding tags and roof proportions.
// Devonport https://www.sampfordcathie.com/projects/2019/devonport-library-north-shore
// Remuera https://www.heritage.org.nz/list-details/0115/Remuera_Public_Library
// Birkenhead https://www.archoffice.co.nz/projects/birkenhead-library
// Te Atatū https://mollerarchitects.com/project/te-atatu-peninsula-community-centre-library
const variants={
  3802826:{branch:'devonport',edge:0,body:0x996b48,trim:0x393534,accent:0x44392f,material:'batten',rows:1},
  3972547:{branch:'central',edge:6,offset:20.529,body:0xd4d0c7,trim:0x45362f,accent:0x474e53,material:'plaster',rows:4},
  3998352:{branch:'remuera',edge:11,body:0xa34e3d,trim:0xebe7dc,accent:0x524a3c,material:'archBrick',rows:1},
  3871879:{branch:'birkenhead',edge:2,offset:-10.59,body:0xd6b28a,trim:0xe9e8df,accent:0x836341,material:'archBrick',rows:2},
  3693794:{branch:'teatatu',edge:11,offset:-4.358,body:0xccc8bf,trim:0xe1dfd5,accent:0xc75423,material:'plaster',rows:1},
  3926643:{branch:'panmure',edge:38,body:0x80848b,trim:0x343d4d,accent:0xbb3b3a,material:'plaster',rows:2},
  3674224:{branch:'waitakere',edge:17,body:0x9c5441,trim:0x70767a,accent:0x874331,material:'archBrick',rows:3},
  3989897:{branch:'greylynn',edge:7,offset:-3.874,body:0xdad7ce,trim:0xd5d5ca,accent:0xa0241d,material:'batten',rows:2},
  3710196:{edge:4,height:2.795,body:0x9c5f49,trim:0x555960,material:'archBrick'},
  3918104:{edge:4,body:0xa76c51,trim:0x515a62,material:'archBrick'},
  3870490:{body:0x995c45,trim:0xdddcd6,material:'archBrick'},
  3831229:{body:0x9d5844,trim:0x525960,material:'archBrick'},
  3721942:{body:0x5d6673,trim:0xc7ced0,material:'plaster'},
  4183785:{body:0xb59776,trim:0xb9b8af,material:'archBrick'},
  5202546:{body:0xdddcd5,trim:0xbcc0bf,material:'batten'},
  // Ōrere Point has no ridge measurements. Preserve its peak, starting
  // the hip at the observed outer drip line on the entrance wing.
  4247044:{height:3.607,body:0xc4c0b6,material:'batten'},
  4012643:{branch:'eden',edge:17,body:0xede2c9,trim:0x89694b,accent:0xaa322a,material:'siding',rows:1},
  3910090:{branch:'northcote',edge:19,body:0xe1ddd5,trim:0xe2dfd7,accent:0x754f39,material:'plaster',rows:2},
  // The worship listing at 112 Kohimarama Road uses the school hall.
  3989081:{use:'hall',name:'Kohimarama School',tall:false,material:'batten',body:0xb7b4ab},
}
export function publicPlan(b,m,lines,walk){
  const source=publicShell(m.r)
  if(!source)return
  const [use,evidence,label,other]=source
  const {r,id,x,z}=m,seed=hash(x,z,id)
  const name=label||r[9]||''
  const size=planArea(r[1]),height=r[3]*.1,pitch=mainPitch(m)
  const old=!!(evidence&1)
  const sloped=r[4]-r[3]>7
  const tall=use==='chapel'&&sloped&&(old||pitch>.489)
  const timber=evidence&4||(!(evidence&2)&&sloped&&size<442&&height<6.5&&
    (old||use==='hall'||use==='chapel'||use==='recreation'))
  const brick=evidence&2||(!timber&&((old&&seed%3!==0)||use==='station'||sloped&&seed%5<2))
  const material=timber?'siding':brick?'archBrick':use==='recreation'&&sloped?'batten':'plaster'
  const body=brick?clay[seed%clay.length]:warm[(seed>>>12)%warm.length]
  const trim=old||timber?0xe7e4d9:0x474c4d
  const ink=use==='station'?0x9d231e:accent[(seed>>>5)%accent.length]
  const lofty=use==='chapel'||use==='recreation'||use==='hall'||use==='theatre'||use==='station'
  const count=lofty&&height<8.77?1:Math.max(1,Math.round(height/(lofty?5.797:4.08)))
  const rows=clamp(r[7]>0&&height/r[7]>3.14?r[7]:count,1,4)
  const style={id,use,seed,name,other,old,sloped,tall,height,size,rows,material,body,trim,accent:ink,
    walk,...variants[id],...publicRoofPlan(r)}
  style.door=threshold(b,m,lines,source,style)
  return style
}

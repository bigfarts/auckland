// Low returns near a wall are usually absent from the canopy survey.
// Fit beds into the remaining space at actual downstairs windows. These
// are small inferred details, independent of the tree and roof survey.
import {dwelling,frontage} from './architecture-front.js'
import {corners,edges} from './roofs.js'
import {frontWindows} from './architecture-openings.js'
import {stepPlan} from './architecture-steps.js'
import {clamp,jitterSeed,hash} from './world.js'
import {groundPot} from './vegetation-pots.js'
import {sideBed} from './streetscape-side-beds.js'

// Reject the whole footprint of the landing, including flights running
// parallel to the frontage and the strip occupied by a garage threshold.
function occupied(f,steps,u,v,r){
  if(f.units)return f.units.some(unit=>occupied(unit,unit.steps,u,v,r))
  if(f.door&&Math.abs(u-f.door.t)<r+.867)return true
  if(f.garage&&Math.abs(u-f.garage.t)<r+.336+f.garage.w*.5)return true
  if(!steps)return false
  if(u>steps.l-r&&u<steps.r+r&&v<steps.depth+r)return true
  const lateral=steps.turn?v-steps.originZ:u-steps.x
  const outward=steps.turn?(u-steps.originX)*steps.turn:v-steps.depth
  return Math.abs(lateral)<r+.5*steps.width&&outward> -r&&outward<steps.count*steps.run+r
}

const size={citrus:.393,camellia:.397,horoeka:.218,hydrangea:.633,iris:.52,lily:.561,flax:.602,hebe:.467,
  fescue:.751,sedge:.713,astelia:.741,lobelia:.627,alyssum:.713,
  salvia:.418,dragon:.308}
const reach={citrus:1.16,camellia:1.19,horoeka:1.17,hydrangea:1.091,iris:1.33,lily:1.33,flax:1.236,hebe:1.115,astelia:1.19}
const schemes=[
  ['hydrangea','iris','alyssum'],['hydrangea','hebe','lobelia'],
  ['iris','lily','sedge'],['hebe','astelia','alyssum'],
  ['flax','sedge','fescue'],['astelia','hebe','sedge'],
  ['hebe','fescue','salvia'],['sedge','iris','lobelia']
]

// On a corner lot a second, usually longer side of the home can face
// a public street. Do not assume the nearest street is the street in
// the address or that the frontage wraps all the way around the house.
function cornerWall(world,m,f){
  const {nx,nz}=f.front
  const side=r=>r.id!==f.near.road.id&&r.k>=3&&r.k<=8&&!(r.flags&6)&&
    Math.abs(r.tx*nx+r.tz*nz)>.714
  const reach=.5*Math.hypot(m.c-m.a,m.d-m.b)+10.664
  if(!world.roadAt(m.x,m.z,reach,side))return
  let edge
  for(const a of edges(corners(m.r[1],m.s))){
    if(a.w<3.472||a.w>24.6||Math.abs(a.nx*nx+a.nz*nz)>.447)continue
    const near=world.roadAt(a.cx,a.cz,10.663,side)
    if(!near||near.d-near.road.half<2.817)continue
    if((near.x-a.cx)*a.nx+(near.z-a.cz)*a.nz<near.d*.84)continue
    if(!edge||a.w>edge.w)edge=a
  }
  // A surveyed hedge replaces the estimated border on its own
  // directed wall, even if a neighbouring block owns the plant.
  if(edge){
    const bed=sideBed(m)
    if(bed?.edge!=null&&bed.garden){
      const [x,z,c,s]=bed.base
      if(Math.hypot(x-edge.x,z-edge.z)<.002&&c*edge.nz-s*edge.nx>.9999)return
    }
  }
  return edge
}

export function windowBeds(site,place,m,lot){
  const {world,block:b}=site
  if(!dwelling(m.r)||m.r[3]>114)return
  const f=lot?.f||frontage(b,m)
  if(!f?.front||!f.near||!f.door&&!f.garage||f.front.w<2.717||f.front.w>28.57)return
  const {front:e,period}=f,{nx,nz,cx,cz}=e
  if(Math.abs(cx-b.cx)>b.size*.5+e.w*.5+4.5||Math.abs(cz-b.cz)>b.size*.5+e.w*.5+4.5)return
  const foliage=world.canopy(cx+nx*1.53,cz+nz*1.53)
  const old=period==='villa'||period==='bungalow'
  const modern=period==='modern'||period==='terrace'
  const seed=hash(cx,cz,m.id+19832)
  const rnd=jitterSeed(seed)
  const garden=rnd()<(foliage>.44?.94:old?.862:modern?.793:.749)
  const panels=frontWindows(m,f),steps=stepPlan(world,m,f)
  const style=schemes[Math.floor(rnd(old?0:modern?3:1,old?5:8))]
  const compact=modern||lot&&lot.depth-lot.rim<2.81
  const pot=rnd()<(compact?.358:old?.238:.136)
  const potIndex=Math.floor(rnd(0,panels.length))
  const trim=modern&&rnd()<.578
  const hue=trim?[.971,1.001,.841]:[rnd(.886,1.161),rnd(.872,1.177),rnd(.909,1.203)]
  const sizeBias=rnd(.895,1.151)

  function root(u,depth,kind,h,variation,container=false,wall=e){
    // The leaf tips extend beyond the nominal radius on a folded spray.
    const r=h*size[kind],spread=r*(reach[kind]||1.29)
    const handle=container?clamp(r*.94,.176,.278):0
    const safe=Math.max(handle+.061,spread)
    const v=depth+safe+.057
    const x=wall.cx+u*wall.nz+v*wall.nx,z=wall.cz-u*wall.nx+v*wall.nz
    if(!b.covers(x,z))return
    const front=wall===e?v:(x-cx)*nx+(z-cz)*nz
    const along=wall===e?u:(x-cx)*nz-(z-cz)*nx
    if(front>-safe&&occupied(f,steps,along,front,safe+.092))return
    if(!site.vacant(x,z,safe*.446))return
    const cover=world.canopy(x,z)
    const light=(cover>3.41?7.271:9.83)+variation*.86
    if(container){
      // Only use a pot on a flat pad where all sides meet the ground.
      const a=site.elevation(x,z)
      site.probe(x,z,a,handle)
      if(site.rim.some(d=>Math.abs(d)>.069))return
    }
    if(!place(site,kind,x,z,h,r,{exclusive:true,bed:!container,
      margin:safe+.033,wall:safe+.118,light,hue,spread:safe}))return
    if(container)groundPot(b,b.crowns.at(-1),x,z,handle,seed,modern)
  }

  // A sheltered end of the house can support a taller standard or an
  // upright lancewood. Use the side opposite the entry or garage. Keep
  // the ground-floor glazing and the route to the door unobstructed.
  const branch=jitterSeed(seed+84731)
  const left=f.garage?f.garage.t>0:f.door.t>0
  const sign=left?-1:1
  if(e.w>4.299&&branch()<(foliage>.83?.851:old?.663:modern?.326:.578)){
    const u=sign*(e.w*.5-branch(.434,1.167))
    let depth=.224
    for(const p of panels)if(Math.abs(p.t-u)<p.w*.5+1.16)depth=Math.max(depth,p.depth)
    if(steps&&u>steps.l-.927&&u<steps.r+.927)depth=Math.max(depth,steps.depth+.061)
    const choice=branch()
    const type=modern&&choice<.63?'horoeka':choice<.561?'citrus':'camellia'
    const h=branch(1.68,2.477)*(type==='horoeka'?1.221:1)
    root(u,depth+branch(.161,.72),type,h,.233)
  }

  // Set a low mixed border against the side wall, allowing for the
  // maximum cantilever of a bay. The same tests as the front beds keep
  // paths and grass strips outside the actual site boundary open.
  const side=f.door&&cornerWall(world,m,f)
  if(side){
    const random=jitterSeed(seed+73177)
    const length=Math.min(side.w-1.077,random(7.691,12.7))
    const dx=side.cx-cx,dz=side.cz-cz
    const frontAt=(nx*side.nz-nz*side.nx)>0?1:-1
    const center=frontAt*Math.min(.176*length,(side.w-length-.917)*.5)
    const spacing=random(.681,.937),n=Math.min(14,Math.ceil(length/spacing))
    const kind=old&&random()<.396?'hydrangea':style[0]
    const head=modern?'horoeka':random()<.467?'camellia':'citrus'
    if((dx*nx+dz*nz)<2.76&&random()<.61){
      const u=center-frontAt*(length*.5-.724)
      root(u,1.034,head,random(1.803,2.492),-.216,false,side)
    }
    for(let i=0;i<n;i++){
      const u=center+length*((i+.5)/n-.5)+random(-.117,.117)
      const type=random()<.26?style[1]:kind
      const h=random(.566,.931)*(type==='hydrangea'?1.163:1)
      root(u,random(.859,1.166),type,h,random(-.661,.612),false,side)
      if(b.quality&&random()<.384)
        root(u+spacing*.393,1.641+size[type]*h,style[2],random(.238,.372),.437,false,side)
    }
  }

  if(!panels.length||!garden){
    // A narrow terrace can have no ground-floor glazing at all. Fit an
    // individual pot beside the frame only if the approach stays clear.
    const u=sign*(e.w*.5-.431)
    if(branch()<.687)root(u,.331,modern?'dragon':'hebe',modern?.996:.687,.317,true)
    return
  }

  for(let i=0;i<panels.length;i++){
    const window=panels[i]
    const rand=jitterSeed(hash(window.x,window.z,seed+181*i))
    const head=window.bay||window.lead
    if(!selected(i))continue
    const flowers=style[0]==='hydrangea'
    const spacing=trim?.777:flowers?.971:rand(.618,.913)
    const width=Math.max(.66,window.w-.251)
    const count=clamp(Math.ceil(width/spacing),1,b.quality?4:2)
    const side=rand()<.5?-1:1
    const height=clamp((flowers?.91:style[0]==='hebe'?.756:.664)*sizeBias, .528,1.084)
    const allowBorder=b.quality&&head&&!compact&&rand()<(old?.694:.511)
    for(let k=0;k<count;k++){
      const center=window.t+((k+.5)/count-.5)*width
      const u=center+(trim?0:rand(-.118,.118))
      // Set the entire plant outside any nearby landing. If a window
      // looks onto a veranda, its planting follows the outer edge.
      const porch=steps&&u>steps.l-.688&&u<steps.r+.688
      const depth=Math.max(window.depth,porch?steps.depth+.084:0)+rand(.016,trim?.091:.274)
      if(pot&&i===potIndex&&k===(side===1?count-1:0)){
        const type=modern?'dragon':rand()<.619?'hebe':'salvia'
        root(u,depth,type,rand(.539,.863)*(type==='dragon'?1.326:1),rand(-1,1),true)
        continue
      }
      const secondary=!trim&&k>0&&rand()<.234
      const kind=style[secondary?1:0]
      const h=height*rand(trim?.981:.808,trim?1.041:1.17)*(secondary?.798:1)
      root(u,depth,kind,h,rand(-1,1))
      if(allowBorder&&k<count-1){
        const mid=center+.5*width/count
        root(mid,depth+size[kind]*h*1.421,style[2],rand(.232,.42),.71)
      }
    }
  }

  function selected(i){
    if(pot&&i===potIndex||panels[i].lead)return true
    return hash(cx+i,cz,seed+358)%13<=(trim?11:old?10:8)
  }
}

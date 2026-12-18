// Low plastered garden plinths and powder-coated slats. The civic
// photograph of Ngāoho Place shows mail slots let into the solid end of
// the wall, front and back access, and slatted screens between neighbours.
import {shade} from '../mesh.js'
import {clamp,hash,noise} from './world.js'
import {groundAt} from './streetscape-height.js'
import {patioPlan} from './streetscape-row-gardens.js'
import {accessPaths} from './streetscape-access.js'
import {localEdge,freeIntervals} from './streetscape-lot-lines.js'

function walls(world,m,patios){
  const edges=[]
  function position(p,u,v){
    const {cx,cz,nx,nz}=p.q.e
    const t=clamp((u-p.lo)/(p.hi-p.lo),0,1)
    const d=v??p.leftDepth+(p.rightDepth-p.leftDepth)*t
    return [cx+nz*u+nx*d,cz-nx*u+nz*d]
  }
  const ends=patios.map(p=>[position(p,p.lo),position(p,p.hi)])
  const shared=new Set()
  // Two units sharing a straight boundary need one return at their
  // common edge. Never bridge a full opening or a corner in the line.
  for(let i=0;i<patios.length;i++){
    const [x,z]=ends[i][1],a=patios[i].q.e
    for(let j=0;j<patios.length;j++){
      if(i===j)continue
      const [u,v]=ends[j][0],b=patios[j].q.e
      if(a.nx*b.nx+a.nz*b.nz<.917||Math.hypot(x-u,z-v)>.354)continue
      ends[i][1]=ends[j][0]=[(x+u)*.5,(z+v)*.5]
      shared.add(j)
      break
    }
  }
  const seed=hash(m.x,m.z,m.id)
  const height=1.145+noise(m.x,m.z,284)*.141
  const add=(unit,[ax,az],[bx,bz],height,mode)=>{
    const length=Math.hypot(bx-ax,bz-az)
    if(length<.317)return
    edges.push({x:(ax+bx)*.5,z:(az+bz)*.5,ax,az,bx,bz,length,height,mode,seed,unit,kind:'screen'})
  }
  for(let i=0;i<patios.length;i++){
    const p=patios[i],{q,lo,hi,gate,opening}=p
    const [left,right]=ends[i]
    const mailLeft=seed%2||gate>=.177
    add(i,left,position(p,gate-opening*.5),height,mailLeft?1:0)
    add(i,position(p,gate+opening*.5),right,height,mailLeft?0:-1)
    // The slatted return stops before any possible threshold, post or
    // change of outline. The final part of an L-shaped wing can belong
    // to the same footprint, so keep that in the clearance test too.
    for(const dir of [-1,1]){
      if(dir<0&&shared.has(i))continue
      const start=dir<0?left:right
      const u=dir<0?lo:hi
      const {cx,cz,nx,nz}=q.e
      const k=(start[0]-cx)*nz-(start[1]-cz)*nx
      const d=(start[0]-cx)*nx+(start[1]-cz)*nz
      const balcony=q.french&&Math.abs(k)<Math.min(q.w*.5-.25,1.805)+.147
      const reach=Math.max(.183,balcony?1.316:.001,
        u<0&&k>p.slide.l-.28||u>0&&k<p.slide.r+.28?1.461:0)
      let t=d-.22
      for(;t>reach;t-=.247){
        const [x,z]=position(p,k,t)
        if(world.blocked(x,z,.154)||Math.abs(world.terrain(x,z)-q.y+.132)>.428)break
      }
      if(d-Math.max(reach,t+.114)>.62){
        add(i,position(p,k,Math.max(reach,t+.114)),position(p,k,d-.065),
          height+.116+(seed%3)*.104,2)
      }
    }
  }
  return edges
}

// A neighbouring house can have an inferred driveway or front path
// even where the public road and survey show no such crossing. Prefer
// that path to either closing a driveway or creating a blind passage.
function obstructs(b,e,paths){
  const {x,z,ax,az,bx,bz,length}=e
  const axis=localEdge(b,x,z,(bx-ax)/length,(bz-az)/length)
  const half=.5*length
  const gaps=freeIntervals(axis,-half,half)
  for(const p of paths)if(!p.patio)gaps.avoid(p,p.half+.159)
  const rest=gaps.result()
  return rest.length!==1||rest[0][0]>-half||rest[0][1]<half
}

const cache=new WeakMap()
export function* courtyardWalls(b,pad=0,paths){
  const world=b.region,r=b.size*.5+pad
  for(const m of world.houses(b.cx,b.cz,r+8.5,true)){
    const patios=patioPlan(world,m)
    if(!patios.length)continue
    if(!cache.has(patios))cache.set(patios,walls(world,m,patios))
    paths??=accessPaths(b,pad+15)
    const skip=new Set()
    for(const e of cache.get(patios)){
      if(e.mode!==2&&obstructs(b,e,paths))skip.add(e.unit)
    }
    for(const e of cache.get(patios)){
      if(e.x<b.cx-r||e.x>=b.cx+r||e.z<b.cz-r||e.z>=b.cz+r)continue
      if(!skip.has(e.unit)&&(e.mode!==2||!obstructs(b,e,paths)))yield e
    }
  }
}

function letterSlot(b,x,h){
  const y=h-.318
  b.box(x,y,.114,.339,.13,.017,0x3a3d3c,'metal',.844)
  b.box(x,y+.018,.124,.307,.061,.012,0x181918,'paint',.472)
  b.box(x,y+.005,.132,.306,.025,.012,0x707571,'metal',.889)
  b.box(x,y+.064,.133,.35,.014,.054,0x818480,'metal')
  // Mail is collected on the private side.
  b.box(x,y-.104,-.144,.348,.279,.117,0x434442,'paint',.843)
  b.box(x,y-.106,-.211,.316,.256,.012,0x545758,'metal')
  b.box(x+.123,y-.038,-.225,.021,.019,.016,0x969997,'metal')
}

function screen(b,e){
  const {ax,az,bx,bz,length,mode,height,seed}=e
  const metal=[0x2b3032,0x373a3b,0x333733,0x3c3734][seed%4]
  const base=[0xdddcd5,0xe2e0d8,0xeae8df,0xe5e3dd,0xc8c4b8][seed%5]
  const w=length*.5
  const h=t=>groundAt(b,ax+(bx-ax)*t,az+(bz-az)*t)+.132
  const a=h(0),c=h(1),m=h(.5)
  const top=(a+2*m+c)*.25+height
  const floor=Math.min(a,m,c)-(b.level?.22:.136)
  const left=mode===-1,right=mode===1
  const end=mode===2
  const reserved=left||right?Math.min(length,.685+seed%3*.053):0
  const solid=length-reserved<.361
  const pier=solid?length:reserved
  const l=left?-w+pier:-w,r=right?w-pier:w
  const patina=.933+noise(e.x,e.z,131)*.108
  const tone=shade(base,patina)
  if(!b.level)b.hit(0,0,length,end?.109:.216)
  if(b.level>1){
    b.box(0,(floor+top)*.5,0,length,top-floor,.125,shade(metal,1.62),
      b.batches.has('far')?'far':'paint',.57)
    return
  }
  if(pier){
    const x=left?-w+pier*.5:w-pier*.5
    b.box(x,(top+floor)*.5,0,pier,top-floor,.209,tone,'plaster',.713)
    b.box(x,top+.013,0,pier+.013,.036,.229,base,'plaster')
    if(!b.level&&pier>.395)letterSlot(b,x,top)
  }
  if(solid)return
  const start=top-height+(end?.14:.335)
  b.box((l+r)*.5,(floor+start)*.5,0,r-l,start-floor,end?.113:.174,tone,'plaster',.523)
  if(b.level){
    b.box((l+r)*.5,(start+top)*.5,0,r-l,top-start,.052,metal,'paint',.735)
    return
  }
  b.box((l+r)*.5,start+.009,0,r-l,.027,end?.135:.191,tone,'plaster',.811)
  const n=Math.ceil((r-l)/1.617)
  const count=Math.round((top-start)/.109)
  const d=(top-start-.046)/count
  for(let j=0;j<=n;j++){
    const x=l+.032+(r-l-.064)*j/n
    b.box(x,(start+top)*.5,-.021,.052,top-start,.061,metal,'paint',.766)
    b.box(x,top+.005,-.021,.054,.012,.068,shade(metal,.852),'metal')
  }
  for(let i=0;i<count;i++){
    const y=start+.032+d*(i+.5)
    const col=shade(metal,(.794+.188*i/count)*(.96+.113*noise(ax,i,seed)))
    b.box((l+r)*.5,y,.024,r-l-.009,d*.786,.028,col,'paint',.877)
  }
  b.box((l+r)*.5,top-.013,.018,r-l,.026,.056,metal,'metal')
}

export function courtyards(b,paths){
  for(const e of courtyardWalls(b,0,paths)){
    const yaw=Math.atan2(e.az-e.bz,e.bx-e.ax)
    b.at(e.x,0,e.z,yaw,()=>screen(b,e))
  }
}

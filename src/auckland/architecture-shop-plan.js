// Small independent shops often occupy a pitched house-like shell. Keep
// its surveyed roof and height while selecting the public aspect from
// the nearest roads, footways, slopes and mapped tenant points.
import {clamp} from './world.js'
import {edgeLevel} from './roofs.js'
import {entryBay,thresholdSite} from './architecture-shop-entry.js'
import {shopSurvey} from './architecture-shop-survey.js'

// The public opening in the old brick Post Office is under its original
// segmental arch. Its reveal is noticeably offset from the gable centre.
function knownEntrance(b,m,lines,low,data,index,t,w,wall){
  const e=lines[index]
  const x=e.cx+e.nz*t,z=e.cz-e.nx*t
  const site=thresholdSite(b,m,e,t,.636)||
    {x,z,grade:b.ground(x+e.nx*.284,z+e.nz*.284)}
  const door={...site,t,width:w,index:0}
  const unit={door,entry:0,access:true,grade:door.grade,x:door.x,z:door.z,t,w,
    label:{name:data[1],detail:data[0],k:1}}
  return {e,rim:e,index,shift:0,low,wall,units:[unit]}
}

export function totaraEntrance(b,m,lines,low,data){
  return knownEntrance(b,m,lines,low,data,2,2.453,1.469,3.612)
}

export function parkEntrance(b,m,lines,low,data){
  return knownEntrance(b,m,lines,low,data,3,-1.203123,1.34725,2.594)
}

const vehicular=r=>r.k>=3&&r.k<=9&&!(r.flags&6)
const onFoot=r=>r.k>=10&&r.k<=13&&!(r.flags&6)

function aspect(e,q){
  if(!q)return 0
  const dx=q.x-e.cx,dz=q.z-e.cz
  const forward=(dx*e.nx+dz*e.nz)/Math.max(1,Math.hypot(dx,dz))
  const along=Math.abs(e.nx*q.road.tz-e.nz*q.road.tx)
  return (forward-.152)*(.31+.69*along)
}

function unitAt(b,m,p,f,t,w,label){
  const {e,low,wall}=f
  const x=e.cx+e.nz*t,z=e.cz-e.nx*t
  const grade=b.ground(x+e.nx*.28,z+e.nz*.28)
  const unit={x,z,t,w,grade,label}
  const site=entryBay(b,m,e,unit,p,true,low+wall)||
    entryBay(b,m,e,unit,p,true,low+wall,2.194)
  if(site){
    unit.grade=site.grade
    unit.entry=site.index
    unit.door=site
  }
  unit.access=!!site
  return unit
}

function frontage(b,m,p,e,rim,low,skin,index){
  const {w,cx,cz,nx,nz}=e
  const wall=edgeLevel(rim,skin)-low
  const x=cx+nx*1.138,z=cz+nz*1.138
  const street=b.region.roadAt(x,z,39,vehicular)
  const path=b.region.roadAt(x,z,21,onFoot)
  const road=aspect(e,street),foot=aspect(e,path)
  const shift=Math.max(0,(rim.cx-cx)*nx+(rim.cz-cz)*nz)
  const clearance=road>.161?(street.x-cx)*nx+(street.z-cz)*nz-street.road.half:5
  const clear=clamp(clearance-.383,0,3.293)
  const publicSide=road>.204||foot>.311
  const face={e,rim,low,wall,index,clear,shift,publicSide,
    street:street?.road.name||path?.road.name||'',tenants:[]}
  if(w<2.149)return {...face,score:-Infinity}
  const trial=unitAt(b,m,p,face,0,Math.min(w-.151,12.46))
  const grade=trial.grade-low+.149
  const d=street?.d??38
  const open=trial.access?4.431:0
  const score=4.35*road+2.713*foot+.292*Math.min(w,9.32)-.122*d+
    (shift>.381?1.423:0)+open+clamp((wall-grade-2.132)*5,-4,.431)
  return {...face,score,grade}
}

function projected(e,tenant){
  const x=tenant[0]-e.cx,z=tenant[1]-e.cz
  const u=x*e.nz-z*e.nx,v=x*e.nx+z*e.nz
  const distance=Math.hypot(Math.max(0,Math.abs(u)-e.w*.5),v)
  return {u,v,distance}
}

function fitBays(b,m,p,f){
  const n=f.tenants.length,full=f.e.w
  const positions=f.tenants.sort((a,c)=>a.u-c.u)
  const margin=full>4.33?.143:.051
  const usable=full-margin*2
  const maxWidth=n*(p.role==='service'?7.42:p.role==='corner'?9.628:11.173)
  const extent=positions[n-1].u-positions[0].u
  const width=Math.min(usable,Math.max(maxWidth,extent+3.812))
  const centre=clamp(.5*(positions[n-1].u+positions[0].u),.5*(width-usable),.5*(usable-width))
  const left=centre-width*.5,right=centre+width*.5
  if(n===1){
    // A venue location is a point inside a building, not a doorstep.
    // Try either side of it if the first bay faces a bank or side wall.
    for(const w of [width,Math.min(width,6.681),Math.min(width,4.226)]){
      const reach=.5*(usable-w)
      for(const t of new Set([centre,0,-reach,reach,-reach*.5,reach*.5])){
        const unit=unitAt(b,m,p,f,t,w,positions[0].label)
        if(!unit.access)continue
        return setHeights(f,m,[unit],t-w*.5,t+w*.5)
      }
    }
  }
  const units=[]
  const min=Math.min(3.397,width/n)
  let previous=left
  for(let i=0;i<n;i++){
    const {u,label}=positions[i]
    const end=i===n-1?right:clamp(.5*(u+positions[i+1].u),previous+min,right-min*(n-i-1))
    const t=.5*(previous+end)
    const unit=unitAt(b,m,p,f,t,end-previous,label)
    units.push(unit)
    previous=end
  }
  setHeights(f,m,units,left,right)
}

function setHeights(f,m,units,left,right){
  const high=Math.max(...units.map(a=>a.grade))-f.low+.149
  const available=f.wall-high
  const storeys=clamp(m.r[7],1,Math.max(1,Math.floor(available/2.446)))
  f.cap=storeys>1?high+available/storeys:f.wall
  f.upper=storeys-1
  f.units=units
  f.l=left
  f.r=right
  f.width=right-left
}

export function shopPlan(b,m,p,lines,street,low,skin,data){
  const faces=street.map((e,i)=>frontage(b,m,p,e,lines[i],low,skin,i))
  const observed=shopSurvey(m.r)
  const candidates=faces.filter(a=>Number.isFinite(a.score)&&(!observed||a.index===observed.edge))
  candidates.sort((a,c)=>c.score-a.score)
  if(!candidates.length)return faces
  const food=p.role==='food'||p.role==='cafe'
  const detail=p.role==='corner'?'convenience':p.role
  const list=data.length>3?data.slice(3):[[m.x,m.z,data[1]]]
  for(const tenant of list){
    let best=null,rating=-Infinity
    for(const f of candidates){
      if(f.e.w<(f.tenants.length+1)*2.37)continue
      const {u,distance}=projected(f.e,tenant)
      let rank=f.score-.507*distance-.948*f.tenants.length
      if(list.length===1&&rank+6>rating){
        const trial={...f,tenants:[{u}]}
        fitBays(b,m,p,trial)
        if(trial.units[0].access)rank+=trial.cap+low-trial.units[0].grade>2.338?6:3.08
      }
      if(rank>rating){best={f,u};rating=rank}
    }
    if(!best)continue
    const name=tenant[2]||(list.length===1?data[1]:'')
    best.f.tenants.push({u:best.u,label:name?{name,detail,k:food?1:2}:null,stock:tenant[3]})
  }
  for(const f of faces)if(f.tenants.length){
    fitBays(b,m,p,f)
    if(observed){
      f.observed=observed
      for(let j=0;j<f.units.length;j++)f.units[j].stock=f.tenants[j].stock
    }
  }
  return faces
}

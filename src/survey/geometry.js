import {byron,byronOffice} from '../auckland/architecture-byron-plan.js'
import {highBayPitch} from '../auckland/architecture-high-bay-plan.js'
import {gardenShelters} from '../auckland/architecture-park-shelter-plan.js'
import {gardens,kowhaiID} from '../auckland/architecture-kowhai-plan.js'
import {standPlan,standPeak} from '../auckland/architecture-grandstand-plan.js'
import {surveyedApartment} from '../auckland/architecture-apartment-survey.js'
import {placement} from '../auckland/architecture-placement.js'
import {ridgeSite} from '../auckland/architecture-ridge-plan.js'
import {corners} from '../auckland/architecture-rings.js'
import {structureStamp} from '../auckland/architecture-plan-stamp.js'
import {landmark} from '../auckland/architecture-landmarks.js'
import {shopSection} from '../auckland/architecture-shop-sections.js'
import {sectionPeak} from '../auckland/architecture-wing-math.js'
import {volumeSurvey} from '../auckland/architecture-band-plan.js'
import {baySurvey} from '../auckland/architecture-bay-roof.js'
import {storagePlan} from '../auckland/coastal-storage-plan.js'
import {boatSurvey} from '../auckland/coastal-boatshed-plan.js'
import {recoverRoof} from '../auckland/architecture-recovery.js'
import {clamp,pathBounds,within,nearSegment} from '../auckland/world-math.js'

const shelters=new Map(gardenShelters.map(s=>[s.id,s]))

function area(p){
  let a=0
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)a+=p[j]*p[i+1]-p[i]*p[j+1]
  return Math.abs(a)*.5
}

export function contains(f,x,z){
  return f.a<=x&&x<=f.c&&f.b<=z&&z<=f.d&&within(f.path,x,z)&&!f.holes.some(q=>within(q,x,z))
}

// Use an interior point for links, including L-shaped plans and courtyards.
// The box centre alone can land across the road or on another property.
export function interior(f){
  // For a long, open pergola the outline centre may be a planting bed.
  const s=shelters.get(f.id)
  if(s&&s.stamp===f.stamp&&contains(f,s.axis[0],s.axis[1]))return s.axis.slice(0,2)
  if(contains(f,f.x,f.z))return [f.x,f.z]
  let best=0,point
  for(const t of [.5,.25,.75,.125,.875]){
    const z=f.b+(f.d-f.b)*t,hits=[]
    for(const p of [f.path,...f.holes]){
      for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
        const a=p[j+1],b=p[i+1]
        if((a>z)!==(b>z))hits.push(p[j]+(z-a)*(p[i]-p[j])/(b-a))
      }
    }
    hits.sort((a,b)=>a-b)
    for(let i=1;i<hits.length;i+=2){
      if(hits[i]-hits[i-1]<=best)continue
      point=[(hits[i]+hits[i-1])/2,z]
      best=hits[i]-hits[i-1]
    }
  }
  return point||[f.path[0],f.path[1]]
}

export function footprint(r,s){
  const path=corners(r[1],s).flat(),holes=(r[11]||[]).map(q=>corners(q,s).flat()).filter(q=>q.length>=6)
  if(path.length<6)return
  // Compare the actual roof against the occupied floor. At a marine
  // shed the original terrain datum may be under water.
  const id=r[0],shed=boatSurvey(r),store=storagePlan(r),section=volumeSurvey(r),shop=shopSection(r)
  const stand=r[6]===11&&standPlan(r,s)
  const office=s.i===1&&s.j===-7&&byronOffice(r)
  const apartment=surveyedApartment(r,s)
  const pavilion=id===kowhaiID&&s.i===0&&s.j===-6&&gardens.unit(r)
  const registered=shelters.get(id),stamp=structureStamp(r)
  const open=registered?.stamp===stamp?registered:null
  const base=open?.deck??shed?.floor??shop?.base??r[2]*.1
  // The original highest point remains in the archive for registration.
  // The atlas reports the crest of the roof that is actually drawn.
  const lower=office?byron.terrace-base:open?open.peak-base:apartment||pavilion?r[3]*.1:stand?standPeak(stand):shed?shed.peak-base:store?Math.max(...store.h):section?.stepped?sectionPeak(section.sections.roofs):
    section?.sections.peakHeight??shop?.crest??baySurvey(s,r)?.peak??recoverRoof(r)[4]*.1
  // In a stepped plan the principal outline can be a low podium.
  // Each upper ring carries its own height above the same base.
  let height=office?byron.peak-base:lower
  const pitch=r[6]===6&&highBayPitch(r,s)
  for(const [rise,ring] of r[10]||[]){
    if(ring?.length>=6)height=Math.max(height,ring===pitch?.path?pitch.peak-base:rise*.1)
  }
  const moved=placement(r)
  const offset=moved&&{dx:moved.dx,dz:moved.dz}
  const name=open?'Open garden shelter':landmark(null,null,id)?.name??apartment??((stand||pavilion||office||ridgeSite(r))&&r[9]||undefined)
  return {id,kind:r[6],offset,stamp,name,owner:s.i+'_'+s.j,
    ...pathBounds(path),path,holes,area:Math.max(0,area(path)-holes.reduce((n,q)=>n+area(q),0)),
    height,base,lower:height>lower+.04?lower:undefined}
}

export function locate(items,x,z,pad=0){
  let first,gap=pad*pad
  for(const f of items){
    if(f.a>x+pad||f.c<x-pad||f.b>z+pad||f.d<z-pad)continue
    if(contains(f,x,z)){
      if(!first||gap>0||first.area>f.area){first=f;gap=0}
    }else if(gap>0&&!within(f.path,x,z)){
      const p=f.path
      for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
        const d=nearSegment(x,z,p[j],p[j+1],p[i],p[i+1])
        if(d<gap){first=f;gap=d}
      }
    }
  }
  return first
}

export function nearby(f,pages){
  let road='',gap=120**2
  const numbers=[]
  for(const s of pages){
    for(const a of s.addresses)if(contains(f,a.x,a.z))numbers.push(a)
    for(const r of s.roads){
      const p=r.path
      if(!r.name||r.k>9)continue
      for(let i=2;i<p.length;i+=2){
        const d=nearSegment(f.x,f.z,p[i-2],p[i-1],p[i],p[i+1])
        if(d<gap){road=r.name;gap=d}
      }
    }
  }
  numbers.sort((a,b)=>a.name.localeCompare(b.name,'en-NZ',{numeric:true}))
  return {road,numbers}
}

export const inBox=(f,v,p=0)=>f.c>=v.left-p&&f.a<=v.right+p&&f.d>=v.top-p&&f.b<=v.bottom+p
const world=(p,s,m)=>p.map((value,k)=>value*m+(k%2?s.z:s.x))
export function pageGeometry(s){
  const roads=[],parks=[],places=[],buildings=[]
  for(const raw of s.b){
    const f=footprint(raw,s)
    if(f)buildings.push({f,raw})
  }
  for(const [id,k,width,,,speed,name,p] of s.r){
    if(k>16||k>10&&!name)continue
    const path=world(p,s,.05)
    roads.push({id,k,width:width*.01,name,path,...pathBounds(path)})
  }
  for(const [k,name,p] of s.a){
    if(![3,4,5,8,11,12].includes(k))continue
    const path=world(p,s,.1)
    parks.push({path,k,...pathBounds(path)})
  }
  for(const [u,v,name,k] of s.n){
    if(name&&k>=3&&k<=5)places.push({name,x:s.x+u,z:s.z+v})
  }
  const addresses=s.d.map(([x,z,n,road,sub])=>({x:x+s.x,z:z+s.z,number:n,name:n+' '+road,road,sub}))
  return {roads,parks,places,addresses,buildings}
}

export function viewBox({x,z,scale},w,h){
  const dx=.5*w/scale,dz=.5*h/scale
  return {x,z,scale,w,h,left:x-dx,right:x+dx,top:z-dz,bottom:z+dz,
    close:scale>=Math.max(.75,w/2250,h/1900)}
}
export const toWorld=(v,x,y)=>[v.x+(x-v.w/2)/v.scale,v.z+(y-v.h/2)/v.scale]
export const toScreen=(v,x,z)=>[(x-v.x)*v.scale+v.w/2,(z-v.z)*v.scale+v.h/2]
export function updateView(view,scale,x,z){
  view.scale=clamp(scale,.006,15)
  view.x=clamp(x,-52800,73200)
  view.z=clamp(z,-106800,49200)
}

// Measured rooftop arrays only. Decoding is page-local and shared by the
// walking layer and the roof-fixture pass. A changed plan, pitch, class or
// equipment survey invalidates the previous placement.
import {structureStamp} from './architecture-plan-stamp.js'
import {arrays} from './architecture-solar-data.js'
import {storeySurvey} from './architecture-stepped-plan.js'
import {splitArrays} from './architecture-inferred-groups-data.js'
import {arrayPlan,supportPlane,solarPoint,solarCorners,mount} from './architecture-solar-plan.js'
import {pathBounds} from './world-math.js'

export function solarStamp(r){
  let h=structureStamp(r)
  function add(n){h=Math.imul(h^n,16777619)}
  for(const k of [3,4,6,7,8])add(r[k])
  for(const list of [r[12],r[13],r[14]]){
    add(list?.length||0)
    if(list)for(const v of list)add(Math.round(v*1000))
  }
  return h>>>0
}

// Independently traced 75 mm Auckland Council orthophotos, CC BY 4.0.
// See survey-additions.md. Each rectangle uses the surveyed roof axes,
// with dimensions in horizontal metres and V increasing opposite W.
// owner, solarStamp, pitchFrame, then [U, V, width, depth, cols, rows,
// long axis along U, relative height of roof at centre].
const measured={
  '-12_-1':[
    [-698191082906,1236675754,3270366439,[[2.515,-4.20,3.51,7.42,2,7,true,3.922]]],
    [-698191159642,2077764667,1059918746,[[2.91,-3.655,1.64,7.09,1,7,true,3.621]]]
  ]
}
function pitchFrame({base,roofs}){
  let h=2166136261
  for(const c of JSON.stringify([base,roofs]))h=Math.imul(h^c.charCodeAt(0),16777619)
  return h>>>0
}

const cache=new Map()
export function solarPage(x,z,source){
  const key=x/1200+'_'+z/1200
  if(!source&&cache.has(key))return cache.get(key)
  const encoded=source||arrays[key]
  const profiles=!source&&measured[key]
  if(!encoded&&!profiles)return
  const page=new Map(),data=atob(encoded||''),fits=splitArrays[key]
  let k=0,id=0
  const byte=()=>data.charCodeAt(k++)
  const word=()=>byte()|byte()<<8
  while(k<data.length){
    let f=1,v
    do{
      v=byte()
      id+=(v&127)*f
      f*=128
    }while(v&128)
    const start=k,stamp=(word()|word()<<16)>>>0
    const panels=[],count=byte()
    for(let j=0;j<count;j++){
      const u=(word()-1200)*.02+x,v=(word()-1200)*.02+z
      const rectangle=arrayPlan(u,v,word(),word()*.01,word()*.01)
      const flags=byte()
      panels.push({...rectangle,cols:flags&127,longU:!!(flags&128),rows:byte(),rise:byte()*.1})
    }
    const owner=id%2?-(id+1)/2:id/2
    const record={stamp,panels}
    // A surveyed array may sit on just one house in a formerly merged
    // contour. Retain the entire old record and its fallback behaviour.
    // Only the expected roof height changes, never the array's rectangle.
    const fit=fits?.[owner]
    if(fit&&data.slice(start,k)===atob(fit[0])&&fit[2].length===count){
      record.revised={from:stamp,to:fit[1],panels:panels.map((q,j)=>({...q,rise:fit[2][j]*.1}))}
    }
    page.set(owner,record)
  }
  if(!source){
    if(profiles)for(const [id,stamp,frame,local] of profiles){
      if(!page.has(id))page.set(id,{stamp,frame,local})
    }
    if(cache.size>=24)cache.delete(cache.keys().next().value)
    cache.set(key,page)
  }
  return page
}

export function roofArrays(page,r){
  const q=page?.get(r[0])
  if(!q||r[10]?.length||r[11]?.length)return
  const stamp=solarStamp(r)
  if(q.local){
    // Wall coordinates can stay the same after a re-fit. Require the
    // exact roof sections too, including the actual measured overhang.
    if(q.stamp!==stamp)return
    const sections=storeySurvey(r)?.sections
    if(!sections||pitchFrame(sections)!==q.frame)return
    const [x,z,c,s]=sections.base
    return q.panels??=q.local.map(([u,v,w,d,cols,rows,longU,rise])=>({
      x:x+u*c-v*s,z:z+u*s+v*c,c,s,w,d,cols,rows,longU,rise
    }))
  }
  if(q.stamp===stamp)return q.panels
  const fit=q.revised
  if(fit&&fit.from===q.stamp&&fit.to===stamp)return fit.panels
}

// Piggyback on the already-loaded street survey. Each panel follows the
// 60 m owner of its building, even where it crosses a block boundary.
export function packedArrays(sheet){
  const page=solarPage(sheet.x,sheet.z)
  if(!page)return
  const solar=[]
  for(const r of sheet.b){
    const panels=roofArrays(page,r)
    if(!panels)continue
    const {x,z}=pathBounds(r[1],.1,sheet.x,sheet.z)
    const i=Math.floor(x/60),j=Math.floor(z/60)
    for(const panel of panels)solar.push({i,j,panel,due:r[2]*.1+panel.rise})
  }
  return solar
}

const edge=0x81898b,under=0x333a40,coating=0x7a89a2
// Keep every surveyed perimeter on large commercial fields. At the
// closest level, draw seams only at complete module boundaries, grouping
// adjacent cells into banks as the array grows. Omit hidden rail faces.
function arrayMesh(b,q,h,bank){
  const w=q.w*.5,d=q.d*.5
  const point=(u,v,y)=>solarPoint(q,h,u,v,y)
  if(b.level>=2||bank&&b.level){
    b.face('metal',0x29394c,...solarCorners(q,h))
    return
  }
  function sides(l,r,a,t,low,high,tint){
    const p=[[l,t],[r,t],[r,a],[l,a]]
    for(let k=0;k<4;k++){
      const [x,z]=p[k],[u,v]=p[(k+1)%4]
      b.face('metal',tint,point(x,z,low),point(u,v,low),point(u,v,high),point(x,z,high),
        null,[.45,.45,.86,.86])
    }
  }
  sides(-w,w,-d,d,bank?-.038:mount-.046,mount,bank?under:edge)
  if(!b.level&&!bank){
    for(const sign of [-1,1]){
      if(w>=d){
        const v=sign*d*.574
        sides(-w+.082,w-.082,v-.024,v+.024,-.039,mount-.04,under)
      }else{
        const u=sign*w*.574
        sides(u-.024,u+.024,-d+.082,d-.082,-.039,mount-.04,under)
      }
    }
    b.face('metal',under,point(-w,-d,mount-.046),point(w,-d,mount-.046),
      point(w,d,mount-.046),point(-w,d,mount-.046))
  }
  // Non-overlapping cell, frame and busbar faces avoid coplanar shimmer.
  const split=!bank&&!b.level&&q.cols*q.rows<=36
  function cuts(half,count,centre){
    const lip=bank?0:.024
    const lines=[-half,-half+lip],step=2*half/count
    for(let i=0;i<count;i+=bank||1){
      if(i){
        const x=i*step-half
        lines.push(x-.012,x+.012)
      }
      if(centre){
        const x=(i+.5)*step-half
        lines.push(x-.004,x+.004)
      }
    }
    lines.push(half-lip,half)
    return lines
  }
  const us=cuts(w,q.cols,split&&q.longU)
  const vs=cuts(d,q.rows,split&&!q.longU)
  function sheet(l,r,a,t,cell){
    if(l>=r||a>=t)return
    // Negative coordinates distinguish these laminates from window glass.
    // Count full modules along the short and long axes respectively, even
    // where the nearest-level mesh groups adjacent ranks into one face.
    let uv
    if(cell){
      const u=-4-(l+w)*q.cols/q.w,v=-4-(r+w)*q.cols/q.w
      const x=-4-(t+d)*q.rows/q.d,z=-4-(a+d)*q.rows/q.d
      uv=q.longU?[x,u,x,v,z,v,z,u]:[u,x,v,x,v,z,u,z]
    }
    b.face(cell?'glass':'metal',cell?coating:edge,
      point(l,t),point(r,t),point(r,a),point(l,a),uv)
  }
  for(let j=0;j+1<vs.length;j++){
    if(!(j&1))sheet(-w,w,vs[j],vs[j+1],false)
    else for(let i=0;i+1<us.length;i++)sheet(us[i],us[i+1],vs[j],vs[j+1],i&1)
  }
}

export function rooftopSolar(b,m,height){
  const panels=roofArrays(solarPage(m.s.x,m.s.z),m.r)
  if(!panels)return
  let bank=0
  if(m.r[6]>=3){
    const cells=panels.reduce((n,q)=>n+q.cols*q.rows,0)
    if(cells>72||panels.length>10)bank=Math.ceil(Math.sqrt(Math.max(cells/72,panels.length/10)))
  }
  for(const q of panels){
    const h=supportPlane(q,height)
    if(h&&Math.abs(h.y-m.r[2]*.1-q.rise)<.092)arrayMesh(b,q,h,bank)
  }
}

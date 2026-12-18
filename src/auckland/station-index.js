import {lowerApproach} from './station-approach.js'
import {stationSetbacks} from './station-setbacks.js'
import {stationLifts} from './station-lifts.js'
import {stationStrips} from './station-data.js'
import {outerCourt,courtLevel} from './station-paerata-plan.js'

// Each platform follows two sampled polylines. u increases along the
// station, v from its "a" edge to "b". Keep the metre frame absolute to
// avoid introducing drift between independently streamed blocks.
export const stations=new Map()
export const platforms=[]
const grid=new Map()
const cell=(x,z)=>Math.floor(x/144)*65536+Math.floor(z/144)
const empty=[]
export const nearbyPlatforms=(x,z)=>grid.get(cell(x,z))||empty

export function groundPoint(s,u,v){
  return [s.x+s.tx*u-s.tz*v,s.z+s.tz*u+s.tx*v]
}
export function localPoint(s,x,z){
  x-=s.x;z-=s.z
  return [s.tx*x+s.tz*z,s.tx*z-s.tz*x]
}

export function section(s,u){
  const rows=s.rows
  let i=0,j=rows.length-1
  while(i+1<j){
    const m=(i+j)>>>1
    if(rows[m][0]>u)j=m
    else i=m
  }
  // Extend the end tangents onto the access apron and buffer stops.
  const a=rows[i],b=rows[j],t=(u-a[0])/(b[0]-a[0])
  return {u,a:a[1]+t*(b[1]-a[1]),b:a[2]+t*(b[2]-a[2]),
    ay:a[3]+t*(b[3]-a[3]),by:a[4]+t*(b[4]-a[4])}
}
export const surface=(p,v)=>p.ay+(p.by-p.ay)*((v-p.a)/(p.b-p.a))
export const sideV=(p,side,inset=0)=>side<0?p.a+inset:p.b-inset
export const sides=s=>s.low?s.high?[-1,1]:[-1]:[1]
export const number=(s,side)=>side<0?s.low:s.high
export const lines=(s,side)=>side<0?s.lowLines:s.highLines

// Railheads descend slightly where a level crossing interrupts the
// ballast. Bake the same low arc into both platform lips. Include the
// elevation samples in the geometry to keep foot and door heights aligned.
function addTransitions(s,run,horizontal=false){
  const samples=new Set(s.rows.map(r=>Math.round(r[0]*1e3)))
  for(const [mm] of run)samples.add(mm)
  let i=1
  s.rows=[...samples].sort((a,b)=>a-b).map(mm=>{
    const {u,a,b,ay,by}=section(s,mm*.001)
    if(mm<run[0][0]||mm>run.at(-1)[0])return [u,a,b,ay,by]
    while(run[i][0]<mm)i++
    const l=run[i-1],r=run[i],t=(mm-l[0])/(r[0]-l[0])
    const da=.001*(l[1]+t*(r[1]-l[1])),db=.001*(l[2]+t*(r[2]-l[2]))
    return horizontal?[u,a+da,b-db,ay,by]:[u,a,b,ay+da,by+db]
  })
}

for(const [name,title,records] of stationStrips){
  const strips=[]
  stations.set(name,strips)
  for(const [x,z,tx,tz,low,high,lowLines,highLines,data] of records){
    const rows=data.map(r=>r.map(v=>v*.001))
    const enclosed=name==='Waitemata'||name==='Te Waihorotiu'||name==='Karanga-a-Hape'
    const trench=name==='Manukau'||name==='Maungawhau'&&low===1
    const left=rows[0][0],right=rows.at(-1)[0]
    const s={name,title,x,z,tx,tz,yaw:Math.atan2(-tz,tx),rows,left,right,
      low,high,lowLines,highLines,enclosed,trench,island:!!(low&&high),order:strips.length}
    const adjustments=stationLifts[name]?.[s.order]
    if(adjustments)addTransitions(s,adjustments)
    // The swept envelope of a rigid car widens on curves. Keep the
    // yellow edge and its walk boundary clear of moving bodysides.
    const setbacks=stationSetbacks[name]?.[s.order]
    if(setbacks)addTransitions(s,setbacks,true)
    strips.push(s);platforms.push(s)
    let l=Infinity,r=-Infinity,n=l,b=r
    for(const [u,a,c] of rows)for(const v of [a,c]){
      const [X,Z]=groundPoint(s,u,v)
      l=Math.min(l,X);r=Math.max(r,X)
      n=Math.min(n,Z);b=Math.max(b,Z)
    }
    s.bounds=[l,n,r,b]
    for(let i=Math.floor((l-175)/144);i<=Math.floor((r+175)/144);i++)
      for(let j=Math.floor((n-175)/144);j<=Math.floor((b+175)/144);j++){
        const key=i*65536+j
        if(!grid.has(key))grid.set(key,[])
        grid.get(key).push(s)
      }
  }
}

export function platformAt(x,z,prior=null,margin=0){
  for(const s of nearbyPlatforms(x,z)){
    const [u,v]=localPoint(s,x,z)
    if(u<s.left-margin||u>s.right+margin)continue
    const p=section(s,u)
    if(v<p.a-margin)continue
    let y
    if(v>p.b&&s.name==='Paerata'&&!s.order&&v<=outerCourt(u)+margin){
      // Side forecourt off platform one. Do not stretch the running
      // platform, edge stencils or the train boarding envelope onto it.
      const back=outerCourt(u)
      y=courtLevel(p,v)
      p.by=courtLevel(p,back);p.b=back
    }else{
      if(v>p.b+margin)continue
      y=surface(p,v)
    }
    if(prior!=null&&Math.abs(prior-y)>1.24)continue
    return {...p,v,y,name:s.name,title:s.title,strip:s}
  }
  return null
}

export function stationRail(x,z,y){
  for(const s of nearbyPlatforms(x,z)){
    if(!s.enclosed&&!s.trench)continue
    const [u,v]=localPoint(s,x,z)
    if(s.name==='Maungawhau'&&s.order===0&&y>60.36&&y<64.16&&lowerApproach(u,v))return s
    if(u<s.left-30||u>s.right+30)continue
    const p=section(s,u)
    if(v<p.a-5||v>p.b+5)continue
    if(Math.abs((p.ay+p.by)*.5-y-1.078)<1.85)return s
  }
  return null
}
export function stationTrack(e){
  const {a,b}=e
  return stationRail((a.x+b.x)*.5,(a.z+b.z)*.5,(a.y+b.y)*.5)||
    stationRail(a.x,a.z,a.y)||stationRail(b.x,b.z,b.y)
}

// Railway poles have a dedicated site on covered concourses. Keep
// generic masts out of the platform, shelter and pedestrian clearances.
export function stationPole(x,z){
  return !!platformAt(x,z,null,1.154)
}

// Imported retaining boundaries can include the low return walls of
// an accessible ramp. Do not build a second, solid road wall through
// the registered station deck and its pedestrian opening.
export function stationEdge(x,z,margin=.162){
  for(const s of nearbyPlatforms(x,z)){
    if(s.enclosed)continue
    const [u,v]=localPoint(s,x,z)
    if(s.name==='Maungawhau'&&s.order===0&&lowerApproach(u,v,margin))return true
    if(u<s.left-.11-margin||u>s.right+.11+margin)continue
    const p=section(s,u)
    if(v>=p.a-margin&&v<=p.b+margin)return true
  }
  return false
}

const districts={
  Waitemata:'Britomart · Auckland Central',
  'Te Waihorotiu':'Aotea · Auckland Central',
  'Karanga-a-Hape':'Karangahape Road · Auckland Central',
  Maungawhau:'Mount Eden',
  'The Strand':'Parnell · Te Huia',
  Puhinui:'Airport connections',
  Newmarket:'Newmarket junction'
}
export const trainStations=[]
for(const [name,strips] of stations){
  const s=strips.find(s=>s.low===1||s.high===1)||strips[0]
  const side=s.low===1||!s.high?-1:1
  // Stand behind the raised indicators, looking along the train and
  // slightly into the platform. Keep a clear route down either edge.
  const u=(s.left+s.right)*.5-21
  const p=section(s,u),v=sideV(p,side,1.41)
  const [x,z]=groundPoint(s,u,v)
  const yaw=Math.atan2(-s.tx,-s.tz)+side*.165
  trainStations.push({name:s.title+' Station',sub:districts[name]||s.title,x,z,pose:[yaw,.055]})
}

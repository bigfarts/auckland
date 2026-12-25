import {library,libraryFloor,libraryVolumes} from './architecture-albany-plan.js'
import {tram,tramApproach,shelterFloor,shelterVolumes} from './architecture-tram-plan.js'
// Measured outdoor stages. The first bay (+v) contains the entrance.
// All roof and deck levels in metres NZVD2016, all radii to flat sides.
import {gardenShelters,shelterShade} from './architecture-park-shelter-plan.js'
import {pergola,pergolaFloor,pergolaVolumes} from './architecture-pergola-plan.js'
import {laneStamp,structureStamp} from './architecture-plan-stamp.js'

const regular=Math.SQRT2-1
export const domain={
  id:4014983,stamp:372764809,axis:[2290.2615,302.677,2.618123],
  k:regular,deck:65.29,rim:3.73,post:3.59,soffit:68.62,
  stair:{half:.83,tread:.303,rise:.164,count:6,wall:.28},
  court:10.83,colour:0xc58178,base:0xa39b8f,
  roof:[[4.615,69.43],[4.25,69.55],[4,69.64],[3.75,69.81],[3.5,70],
    [3.25,70.31],[3,70.555],[2.75,70.814],[2.5,70.98],[2.25,71.147],
    [2,71.312],[1.75,71.442],[1.5,71.536],[1.25,71.612],[1,71.678],
    [.7,71.744],[.2,71.79]]
}
export const zoo={
  id:-658696299,stamp:3678123144,axis:[-2715.0626,555.07475,.780246],
  k:regular,deck:10.11,rim:4.79,post:4.48,soffit:13.61,
  stair:{half:1.3,tread:.414,rise:.174,count:4,wall:.36},
  colour:0x638881,base:0x48494b,
  roof:[[5.09,14.009],[.74,15.454]]
}
export const cornwall={
  id:3984982,stamp:817426548,axis:[3451.9607,4369.2081,-.5159],
  k:.571706,deck:91.57,rim:4.91,post:4.59,soffit:94.845,
  stair:{half:2.37,tread:1.063,rise:.098,count:4},
  diagonal:{half:.888,tread:1.206,rise:.098,count:4},
  court:12.5,colour:0x72645e,base:0x935f47,
  roof:[[5.73,95.115],[.578,97.89]]
}
export const stage={
  id:-829966951,stamp:2434525151,axis:[16927.965,23706.71,0],deck:21.84,
  left:-6.06,right:5.528,front:5.828,back:-2.775,
  steps:{right:6.807,first:-2.529,tread:.36,rise:.151,end:-.094},
  ramp:{left:-7.52,top:-1.17,bottom:5.675,fall:.604}
}
const sites=[domain,zoo,cornwall,stage]
const plans=new Map(sites.map(s=>[s.id,s]))
plans.set(pergola.id,pergola)
plans.set(tram.id,tram)
plans.set(library.id,library)
for(const s of gardenShelters)plans.set(s.id,s)
export const stageIDs=[...plans.keys()]

export function bandSite(r){
  const p=plans.get(r[0])
  return p&&p.stamp===structureStamp(r)?p:null
}

// Native 7.5 cm aerial crossings from the outer stair to the flare
// at Domain Drive. Keep both public way ends and the running grade.
// The stair structure covers the upper end of the red aggregate path.
export function bandstandApproach(tile){
  tramApproach(tile)
  const {b,r}=tile
  const walk=r.find(q=>q[0]===586404604),step=r.find(q=>q[0]===586404605)
  if(!walk||!step||laneStamp(walk)!==1461485960||laneStamp(step)!==1610242455)return
  if(!b.some(q=>q[0]===domain.id&&bandSite(q)))return
  walk[2]=392
  walk[7].splice(2,0,21551,5607)
  step[2]=275
  step[4]=walk[4]
}

export function bandRing(s,r){
  const a=r*s.k
  return [[-a,r],[a,r],[r,a],[r,-a],[a,-r],[-a,-r],[-r,-a],[-r,a]]
}

export function rampHeight(v){
  const {top,bottom,fall}=stage.ramp
  return stage.deck-Math.max(0,(v-top)/(bottom-top))*fall
}

export function flight(s,j){
  const diagonal=(j&1)!==0
  const begin=diagonal?s.rim*(1+s.k)*Math.SQRT1_2:s.rim
  const f=diagonal?s.diagonal:s.stair
  return {...f,begin,end:begin+f.count*f.tread}
}

// The archive DTM has rounded the shallow Cornwall stairs into a mound,
// and buried the bottom of the wheelchair ramp at Central Park. Replace
// only soil underneath the verified slabs. Taper to the untouched lawn
// before reaching the surrounding public paths.
const checked=new WeakMap()
function current(tile,s){
  if(!tile?.b)return false
  if(!checked.has(tile))checked.set(tile,bandSite(tile.b.find(r=>r[0]===s.id)??[]))
  return checked.get(tile)===s
}
const fade=t=>Math.min(1,Math.max(0,t))
export function platformGrade(tile,x,z,h){
  const s=z>23000?stage:z>4300?cornwall:domain
  if(!current(tile,s))return h
  const [a,b,t]=s.axis
  const u=(x-a)*Math.cos(t)+(z-b)*Math.sin(t)
  const v=(z-b)*Math.cos(t)-(x-a)*Math.sin(t)
  if(s===cornwall){
    const w=fade((13.98-Math.hypot(u,v))/2.096)
    return h+w*(90.917-h)
  }
  if(s===stage){
    const w=fade(2.43-Math.abs(u+6.83))*fade(3.24-Math.abs(v-4.6))
    const target=21.061+.071*Math.max(0,5.7-v)
    return h+w*Math.min(0,target-h)
  }
  const w=fade(3.356-Math.abs(u))*fade(v-8.82)*fade((15.26-v)/2.46)
  return h+w*Math.min(0,63.274-h)
}

export function courtHeight(s,u,v,h){
  if(s===cornwall)return Math.max(h+.171,91.096+.037*(Math.hypot(u,v)-9))
  const w=fade(4.27-Math.abs(u))*fade((v-7.92)/1.02)
  return h+.204+w*(63.796+.123*(10.52-v)+.011*u*u-h-.204)
}

export function platformFloor(x,z,world){
  for(const s of sites){
    const [a,b,t]=s.axis
    if(Math.abs(x-a)>13||Math.abs(z-b)>13)continue
    if(!current(world?.at?.(a,b),s))continue
    const c=Math.cos(t),d=Math.sin(t)
    const u=(x-a)*c+(z-b)*d,v=(z-b)*c-(x-a)*d
    if(s===stage){
      const g=s.steps
      if(u>s.right&&u<=g.right&&v>=g.first&&v<=g.end)
        return s.deck-g.rise*Math.max(0,3-Math.floor((v-g.first)/g.tread))
      if(u>=s.ramp.left&&u<=s.right&&v>=s.back&&v<=(u<s.left?s.ramp.bottom:s.front))
        return u<s.left?rampHeight(v):s.deck
      continue
    }
    const {rim,deck}=s
    const U=Math.abs(u),V=Math.abs(v),r=Math.max(U,V)
    const across=(U+V)*Math.SQRT1_2
    if(r<=rim&&U+V<=(1+s.k)*rim)return deck
    const axial=flight(s,0)
    if(s===cornwall){
      const corner=flight(s,1)
      if(r<=axial.end&&across<=corner.end){
        if(Math.min(U,V)<=axial.half)return deck-axial.rise*Math.ceil((r-rim)/axial.tread)
        if(Math.abs(U-V)*Math.SQRT1_2<=corner.half)
          return deck-corner.rise*Math.ceil((across-corner.begin)/corner.tread)
        return deck
      }
    }else if(U<=axial.half&&v>rim&&v<=axial.end)
      return deck-axial.rise*Math.ceil((v-rim)/axial.tread)
    if(s===domain&&U<=1.376&&v>10.52&&v<=11.39)return v<10.892?63.639:63.482
    if(s.court&&Math.hypot(u,v)<=s.court)
      return courtHeight(s,u,v,world.terrain(x,z))
  }
  for(const s of gardenShelters){
    const [a,b,t]=s.axis,[left,right,r]=s.pad
    const dx=x-a,dz=z-b
    if(Math.abs(dx)>right+r||Math.abs(dz)>right+r)continue
    const u=dx*Math.cos(t)+dz*Math.sin(t),v=dz*Math.cos(t)-dx*Math.sin(t)
    if(u<left||u>right||Math.abs(v)>r)continue
    if(world?.at?.(a,b)?.b?.some(q=>q[0]===s.id&&bandSite(q)===s))return s.deck
  }
  return pergolaFloor(x,z,world)??shelterFloor(x,z,world)??libraryFloor(x,z,world)
}

// Indirect-light occluders keep open air under each canopy.
export const stageVolumes=sites.map(s=>{
  const parts=s===stage?[
    [s.left,s.back,s.right,s.front,s.deck-.78,s.deck]
  ]:[[bandRing(s,s.rim),s.deck-2.14,s.deck]]
  if(s===stage){
    for(let i=-7;i<7;i+=2){
      const y=stageHeight(i+1,.7)
      parts.push([i,-5.38,i+2,6.7,y-.53,y+.39])
    }
  }else{
    const [r,h]=s.roof[0]
    parts.push([bandRing(s,r),s.soffit,h])
    for(let i=0;i<s.roof.length-1;i++){
      const [radius,y]=s.roof[i],[r1,h1]=s.roof[i+1]
      const n=Math.ceil((h1-y)/.32)
      for(let k=0;k<n;k++)parts.push([
        bandRing(s,radius+(r1-radius)*k/n),y+(h1-y)*k/n,y+(h1-y)*(k+1)/n
      ])
    }
  }
  return [s.id,s.axis,parts]
})

stageVolumes.push(pergolaVolumes,shelterVolumes,libraryVolumes,...gardenShelters.map(shelterShade))

export function stageHeight(u,v){return 27.415+.15725*u-.09748*v}

// [west foot, west head, east foot, east head] pairs in plan.
export const portals=[
  [-8.542,-3.123,-7.728,-4.734,8.197,-2.19,6.654,-3.706],
  [-8.098,-.126,-7.114,-.625,7.51,.545,6.247,-.798],
  [-7.954,3.05,-6.458,2.116,6.822,3.454,5.589,2.833],
  [-6.218,6.957,-5.473,5.759,6.226,6.467,4.941,5.765]
]

export function fanPoint(i,j,h=0){
  const k=i/4-1,q=j*.1
  const x=-.75+k*(6.94-2.345*q)
  const v=-6.053+q*13.158+.814*k*k*(1-1.735*q)
  return [x,stageHeight(x,v)+h,v]
}

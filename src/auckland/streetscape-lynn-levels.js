import {nearLynn,lynnLocal,trenchSection,lynnTop,windows,hallCut} from './streetscape-lynn.js'

// ATCOP 21.3. Platform surface 750 mm above rail level, 1.52 m
// from the track centre. The eastern end narrows into an access stair.
export const platformEnds=[-227.02,-212.16,-205.42,-132.517,-75.5,-11.38]
const mix=(a,b,t)=>a+t*(b-a)
export function platform(u){
  const n=u< -210.23?mix(-5.46,-3.2,(u+227.02)/16.79):
    u< -132.517?mix(-3.2,-3.38,(u+210.23)/77.713):mix(-3.38,-3.25,(u+132.517)/151.18)
  const s=u< -210.46?mix(-15.26,-17.39,(u+227.02)/16.56):
    u< -205.42?mix(-17.39,-17.21,(u+210.46)/5.04):
    u< -132.517?mix(-17.21,-15.08,(u+205.42)/72.903):
    u< -75.5?mix(-15.08,-14.25,(u+132.517)/57.017):mix(-14.25,-12.27,(u+75.5)/94.54)
  return {n:n-1.52,s:s+1.52,y:trenchSection(u).rail+1.078}
}

function staircase(l,r,v,half,east){
  const y=platform(l).y,top=lynnTop(trenchSection(r),v)+.143
  const pitch=(top-y)/40
  const rise=.354,landing=(r-l-40*rise)/3,treads=[]
  let u=l
  for(let i=1;i<=40;i++){
    const w=rise+(!(i%10)&&i!==40?landing:0)
    treads.push({l:u,r:u+w,y:y+i*pitch})
    u+=w
  }
  return {l,r,v,half,east,y,top,pitch,treads}
}

export const stairs=[
  staircase(hallCut[0],hallCut[1],-9.69,2.964,false),
  staircase(-2.55,windows[2][1],-7.774,2.645,true)
]
export const upperStair=stairs[1]

export function atStation(x,z,y){
  if(!nearLynn(x,z))return false
  const [u,v]=lynnLocal(x,z)
  if(u< -260||u>34)return false
  if(u< -153&&v> -25.53&&v<21.1&&y>13.4)return true
  if(u< -228||v> -3.9||v< -17.46)return false
  return y<13.74||u> -3&&Math.abs(v-upperStair.v)<3.39
}

export function lynnLanding(u,v,prior=null){
  const lower=prior!=null&&prior<12.931
  for(const stair of stairs){
    if(u<stair.l||u>=stair.r||Math.abs(v-stair.v)>stair.half)continue
    for(const step of stair.treads)if(u<step.r+.00001)return step.y
  }
  if(u>=platformEnds[0]&&u<=platformEnds.at(-1)&&(u>=windows[2][0]||lower)){
    const p=platform(u)
    if(v<=p.n&&v>=p.s)return p.y
  }
  if(u>platformEnds.at(-1)&&u<upperStair.l&&Math.abs(v-upperStair.v)<=upperStair.half)return upperStair.y
  return null
}
export function lynnFloor(x,z,prior){
  if(!nearLynn(x,z))return null
  const [u,v]=lynnLocal(x,z)
  if(u< -228||u>20||v< -17||v> -4)return null
  return lynnLanding(u,v,prior)
}

// The platform under the hall is below the upper concourse; a test
// against the upper canopy footprint would trap an arriving pedestrian.
export function lynnBlocked(x,z,prior){
  if(!nearLynn(x,z))return
  const [u,v]=lynnLocal(x,z)
  if(u< -483||u>403||v>1||v< -51)return
  for(const st of stairs){
    const d=Math.abs(st.v-v)
    if(u<st.l-.184||u>=st.r+.273)continue
    if(d<.176||Math.abs(d-st.half)<.218)return true
    if(d<st.half&&u>=st.l&&u<st.r){
      const y=lynnLanding(u,v,prior)
      return prior!=null&&Math.abs(y-prior)>1.043
    }
  }
  if(prior!=null&&prior<12.931&&u> -229&&u<20&&v< -3.25&&v> -17.09){
    if(u>platformEnds.at(-1)&&u<upperStair.l)return Math.abs(v-upperStair.v)>upperStair.half-.214
    const p=platform(u)
    if(u<platformEnds[0]+.251||u>platformEnds.at(-1)||v>p.n-.168||v<p.s+.168)return true
    for(let j=0;j<12;j++){
      const dx=Math.abs(u-(-125.965+j*9.594))
      if(dx<.376&&Math.abs(v-(p.s+p.n)*.5)<.38)return true
    }
    return false
  }
  const p=trenchSection(u)
  if(v>p.n+.39||v<p.s-.39)return
  if(u>upperStair.r&&u<upperStair.r+.382&&Math.abs(v-upperStair.v)<upperStair.half-.21)return false
  for(const [a,b] of windows){
    if(u>a-.373&&u<b+.373&&(Math.min(Math.abs(u-a),Math.abs(u-b))<.373||
      Math.min(Math.abs(p.n-v),Math.abs(v-p.s))<.365))return true
  }
}

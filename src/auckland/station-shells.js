// The timber gullwing sweeps over an oblique station plan. A real
// circular opening cuts through the eave, aligned with the low fold.
// Rays split at all four corners so the aperture and roof fascia
// remain continuous, even when the station is in different blocks.
const x0=51.338,z0=-4.836
const radius=3.373
const edge=v=>[24.862+.439*(v+17.321),64.418+.419*(v+17.321)]
const level=(u,v)=>31.454+.096*Math.abs(v-z0)+.016*(54-u)
const arc=(angle,r)=>[x0+Math.cos(angle)*r,z0+Math.sin(angle)*r]
const bottom=(p,d=0)=>[p[0],level(...p)+d,p[1]]
const lip=p=>bottom(p,.721)
function outer(angle){
  const du=Math.cos(angle),dv=Math.sin(angle)
  const z=dv>0?(8.553-z0)/dv:(-17.321-z0)/dv
  const e=edge(z0)
  const l=(e[0]-x0)/(du-.439*dv),r=(e[1]-x0)/(du-.419*dv)
  return arc(angle,Math.min(z>0?z:1e6,l>0?l:1e6,r>0?r:1e6))
}
function facets(n){
  const a=Array.from({length:n},(_,i)=>(2*i/n-1)*Math.PI)
  for(const v of [-17.321,8.553]){
    for(const u of edge(v))a.push(Math.atan2(v-z0,u-x0))
  }
  a.push(Math.PI)
  return a.sort((l,r)=>l-r)
}
const cuts=facets(72)
const panels=[
  [[33.875,-16.447],[57.554,-16.447]],
  [[57.554,-16.447],[61.831,-7.308]],
  [[64.209,-1.78],[67.734,6.833]],
  [[67.734,6.833],[53.868,6.833]],
  [[45.255,6.833],[36.291,6.833]],
  [[36.291,6.833],[34.778,3.472]],
  [[33.939,-3.125],[30.488,-11.022]]
]
export const panmureShell={x0,z0,radius,level,arc,bottom,lip,outer,cuts,panels}

const ease=t=>t<0?0:t>1?1:t*t*(3-2*t)

// Jasmax's three folded ribbons have different lengths. The shoulders
// rise away from each low central spine, then roll down towards platform
// level on the south side. Each board follows its own fold continuously.
const folds=[-20.563,-12.673,-5.574,-.429,4.922,12.712,20.647]
const north=[-94.576,-92.101,-91.233,-96.241,-91.558,-92.102,-94.561]
const south=[-54.156,-59.061,-66.215,-36.151,-66.489,-58.279,-55.694]
function eave(u,k){
  const middle=k===2||k===3||k===4
  const roll=middle?ease((-u-36.168)/41.867):ease((-u-48.275)/34.74)
  const flare=k%2===0?1.428:0
  const high=31.192+(k===0||k===6?.348:0)
  return (middle?24.324:24.537)+(high-(middle?24.324:24.537)+flare)*roll
}
function facet(i){
  const centre=i===2||i===3,k=i+1
  const L=north[i],R=centre?-36.151:south[i],U=north[k],V=centre?-36.151:south[k]
  const a=folds[i],d=folds[k],n=centre?24:16
  const point=(j,f,h=0)=>{
    const u=(f?U:L)+(f?V-U:R-L)*j/n
    return [u,eave(u,i+f)+h,f?d:a]
  }
  const profile=(j,h)=>[point(j,0,h),point(j+1,0,h),point(j+1,1,h),point(j,1,h)]
  return {a,d,n,profile}
}
export const puhinuiShell={folds,facet,eave,ease}

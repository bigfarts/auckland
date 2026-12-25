import {hash} from './world.js'
import {lloydSite,lloydPoint,eastLevel,bankEnd,bankRoots} from './architecture-lloyd-plan.js'

// The three large stems in the source survey remain. Four smaller
// crowns stand out in the strip returns and in the next summer's aerial.
// Root positions under the crowns and tree habits are estimates.
const trees=[
  [...bankRoots[0],17.29,1.94,1.75,'verge',12],
  [...bankRoots[1],16.6,2.62,2.33,'verge',16],
  [33.54,-5.11,16.04,2.26,2.08,'verge',14],
  [41.44,2.97,18.21,3.11,2.89,'broad',11]
]
export function* lloydTrees(site,r){
  const {block:b,world}=site
  if(Math.abs(b.cx-13353)>r+12||Math.abs(b.cz-5844)>r+12||
    !lloydSite(world.at(13334,5815)))return
  for(const [u,v,top,rx,rz,form,light] of trees){
    const [x,z]=lloydPoint(u,v)
    if(x<b.cx-r||x>=b.cx+r||z<b.cz-r||z>=b.cz+r)continue
    const deck=u<bankEnd,y=deck?eastLevel(u)-.142:site.elevation(x,z)
    const tree={x,z,y,h:(top-y)*.946,rx,rz,dx:0,dz:0,form,kind:0,reference:true,deck,
      light,key:hash(x,z,4063808),beside:true,raised:true}
    site.reserve(tree)
    yield tree
  }
}

// Fit the existing larger roots to the scan peaks. Earlier round spans
// merged neighbours and let low boughs through the walking envelope.
const crowns=[
  [1306573694,13349.5,5843.5,8.4,29,29,19.56,3.47,3.41],
  [1391286516,13352.5,5848.5,8.4,31,27,19.13,3.49,3.12],
  [2783478648,13359.5,5847.5,7.4,37,28,18.47,4.13,4.12]
]
export function lloydCrown(world,t){
  if(t.x<13349||t.x>13360||t.z<5843||t.z>5849||t.kind!==0)return t
  for(const [id,x,z,h,a,c,top,rx,rz] of crowns){
    if(t.key===id&&t.x===x&&t.z===z&&t.h===h&&t.rx===a/6&&t.rz===c/6&&lloydSite(world.at(x,z)))
      return {...t,h:(top-t.y)*.95,rx,rz,raised:true,form:'plane'}
  }
  return t
}

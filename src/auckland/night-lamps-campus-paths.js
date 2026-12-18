import {groundAt} from './streetscape-height.js'

// Alfred Street carries buses through a narrow tree-lined campus block.
// The poles are estimates, staggered along the two kerbs to clear the
// shops, transit stops and stair landings. Keep the short outreaches
// below the overhanging crowns, with their light centred on the road.
const alfred=.37728,ac=Math.cos(alfred),as=Math.sin(alfred)
export const alfredPosts=[
  [17.25,4.6,1.719],[42.059,-4.198,1.648],[65.507,4.76,1.768],
  [91.278,-3.911,1.687],[119.526,4.934,1.744],[143.102,-3.718,1.676]
].map(([u,v,reach])=>{
  const x=1669.6+ac*u-as*v,z=-563.15+as*u+ac*v
  const yaw=(v>0?Math.PI:0)-alfred
  return {x,z,yaw,heads:[{angle:yaw,h:6.874,reach}]}
})

// Symonds Street east. The V brackets and projecting reflector follow
// the City Campus photographs. Intervals are estimates along the mapped
// path, adjusted for tree buttresses and the Wynyard Street stairs.
const symonds=-.8037,skew=.04942,c=Math.cos(symonds),s=Math.sin(symonds)
const west=Math.PI-symonds-Math.atan(skew)
export const pathPosts=[
  15.716,25.161,38.748,51.036,67.067,76.788,
  89.652,102.514,114.034,125.554,137.074,148.594
].map((u,i)=>{
  const v=11.91+skew*u
  return {x:1829.65+c*u-s*v,z:-493.3+s*u+c*v,yaw:west,projector:i<8}
})

const aluminium=0xb5b9b8,edge=0xa6acac,plate=0x879192,enamel=0x34383a
function pathLight(b,{x,z,yaw,projector}){
  const y=groundAt(b,x,z)
  const sides=b.level?6:10
  const stem=(a,h,r,t,col)=>b.pipe([0,a,0],[0,h,0],r,col,'metal',t,sides,false)
  b.at(x,y,z,yaw,()=>{
    stem(-.273,.032,.076,.067,plate)
    stem(.032,3.692,.067,.054,aluminium)
    stem(3.061,3.113,.067,.067,edge)
    if(!b.level){
      b.box(0,.699,.057,.073,.29,.02,plate,'metal')
      b.box(0,.699,.063,.066,.271,.016,aluminium,'metal')
      b.box(0,.597,.075,.014,.009,.008,enamel)
      b.pipe([0,3.673,0],[0,3.699,0],.056,edge,'metal',.053,10)
    }
    // Swept cantilever with the lamp angled toward the broad reflector.
    b.line(0,3.108,-.009,0,3.941,-.546,.096,.086,aluminium,'metal')
    b.line(0,3.906,-.569,0,4.125,.486,.067,.134,edge,'metal')
    b.line(0,3.882,-.468,0,4.072,.448,.041,.238,plate,'metal')
    b.line(0,3.873,-.393,0,4.036,.389,.024,.197,0xe3e4d8,'archSign')
    if(projector){
      b.box(0,3.722,.028,.101,.117,.132,enamel,'metal')
      b.pipe([0,3.743,.031],[0,3.79,.11],.069,enamel,'metal',.084,sides)
      b.pipe([0,3.79,.11],[0,3.801,.129],.067,0xf5f7e6,'archLantern',.061,sides)
    }
    b.hit(0,0,.15,.15)
    const p=b.worldPoint(0,3.94,.064)
    b.canopyLights??=[]
    b.canopyLights.push([p.x,p.z,p.y,3.94,yaw,projector?.756:.694,9])
  })
}

export function campusPathLights(b){
  for(const p of pathPosts)if(b.covers(p.x,p.z))pathLight(b,p)
}

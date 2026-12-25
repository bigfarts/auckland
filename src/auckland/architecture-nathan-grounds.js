// Street edges of the completed wing. The same local coordinates run
// through the aerial trace, new doors, low beds and individual plants.
// See nathan-residences.md for the 2024 tile and the exterior photographs.
import {axis,nathanID,nathanPlan,point} from './architecture-nathan-plan.js'

const traces=[
  [[2.57,23.06],[10.77,23.06],[10.77,26.3],[6.01,29.3],[2.56,29.3]],
  [[65.17,5.03],[69.56,5.03],[69.56,10.31],[65.17,10.31]]
].map(path=>path.map(q=>point(...q)))

// The walk and vegetation exclusions share full-precision paths.
const approach={stalls:[],pads:traces.map((points,k)=>{
  const [cx,cz]=points[0],dx=points[1][0]-cx,dz=points[1][1]-cz
  const width=Math.hypot(dx,dz)
  return {points,entrance:nathanID,cx,cz,nx:-dz/width,nz:dx/width,
    left:0,back:0,width,depth:k?4.39:6.24}
})}
export function nathanCourt(r){
  if(r&&nathanPlan(r))return approach
}

// The distant canvas takes sheet-local coordinates in decimetres.
const pads=traces.map(path=>[nathanID,-1,[...path,path[0]].flatMap(([x,z])=>
  [Math.round((x-2400)*10),Math.round(z*10)]),[]])
export function nathanAprons(tile,sites){
  return tile.i===2&&tile.j===0&&tile.b?.some(nathanPlan)?sites.concat(pads):sites
}

// The long raised bed faces Parnell Road. The shorter returns stop
// before the Maunsell entrance. U and V are in metres. Y is soil height.
const beds=[
  [41.64,35.37,65.46,37.46,63.46],
  [65.57,.19,67.17,4.81,63.53],
  [65.57,10.61,67.17,35.22,63.49]
]
export function nathanBeds(b){
  if(b.level===3)return
  b.at(axis[0],0,axis[1],-axis[2],()=>{
    for(const [l,t,r,d,y] of beds){
      const u=(l+r)/2,v=(t+d)/2,w=r-l,h=d-t
      b.box(u,y-.41,v,w,.784,h,0xcac2b2,'plaster')
      b.box(u,y-.016,v,w-.19,.032,h-.19,b.level===2?0x687044:0x564633,'rock')
      if(b.level<2){
        for(const x of [l+.05,r-.05])b.box(x,y+.012,v,.116,.104,h+.016,0xdad3c4,'plaster')
        for(const z of [t+.05,d-.05])b.box(u,y+.012,z,w-.219,.104,.116,0xdad3c4,'plaster')
      }
      b.hit(u,v,w,h)
    }
  })
}

export function nathanPlants(b,pot){
  if(Math.abs(b.cx-2744)>b.size*.5+18||Math.abs(b.cz-733)>b.size*.5+24)return
  if(!b.region.at(2744,733)?.b?.some(nathanPlan))return
  const tint=[[1.01,1.076,.93],[1.124,1.158,.93],[.944,.97,.914]]
  for(const [l,t,r,d,y] of beds){
    const side=d-t>r-l,n=Math.round(Math.max(d-t,r-l)/.99)
    for(let j=0;j<n;j++){
      const u=side?(r+l)*.5:l+(j+.5)*(r-l)/n
      const v=side?t+(j+.5)*(d-t)/n:36.82
      const form=side&&j%4===1?'astelia':j%3?'hebe':'shrub'
      pot(b,point(u,v),y,form,.643+.096*Math.sin(4.27*j+u),
        .565,tint[j%3],axis[2]+(side?Math.PI*.5:0),side?.478:.395)
    }
  }
  // Four small, clipped standards sit beneath the tall first-floor
  // openings. Species, crown size and hedge spacing are interpretations.
  for(const [j,u] of [45.23,52.92,57.39,62.71].entries()){
    pot(b,point(u,36.01),beds[0][4],'verge',2.13+.11*j,.738,tint[j%3],axis[2],.562)
  }
}

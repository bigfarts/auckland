import {loadingUV,padHeight} from './architecture-loading-plan.js'
import {fitLightWells} from './terrain-daylight.js'

// Offset in metres to the back of the shoulder and measured level
// change there. Stations are indexed on the original surveyed route,
// so the lane centrelines, banking, signs and collision frame stay put.
// LINZ NZ24_Auckland, CL2_BA32_2024_1000_3601, 3602 and 3702.
// Intermediate values run along the carriageway, not a world axis.
const walls=[
  // City side, from the start of the cut under Wellington Street.
  {id:625622342,side:1,railing:true,sections:[
    [15,6.17,0],[18,6.31,.76],[22,6.328,1.97],[30,6.47,3.846],
    [38,6.628,5.601],[46,6.837,7.084],[50,6.941,7.622],
    [54,7.004,7.828],[58,6.927,7.97],[72,7.043,8.273]
  ]},
  {id:699022942,side:1,railing:true,sections:[
    [0,7.043,8.273],[6,6.974,7.751],[10,6.928,7.32],
    [14,6.883,7.271],[18,6.727,6.828],[21,6.536,5.926],
    [25,6.275,5.163],[30,6.283,4.693],[32,6.311,4.395],
    [36,6.338,3.742],[40,6.471,3.022],[44,6.514,1.928],
    [48,6.655,.893],[51,6.681,.367],[54,6.627,0]
  ]},
  // The outside of the same ramp is high above the SH1 trench.
  {id:699022942,side:-1,sections:[
    [12,5.528,0],[16,5.609,-.975],[20,5.759,-1.476],
    [24,6.03,-2.346],[28,6.015,-2.846],[31,5.937,-3.894],
    [34,5.99,-4.676],[36,6.018,-5.334],[40,5.879,-5.936],
    [42,5.877,-6.019]
  ]},
  // West side of the cut rises to the neighbouring northbound lane.
  {id:144870703,side:-1,sections:[
    [30,5.343,0],[32,5.452,.193],[36,5.437,.74],[40,5.391,1.133],[45,5.418,1.783],
    [48,5.655,2.177],[51,5.807,2.61],[54,6.253,3.088],
    [57,6.672,3.707],[60,6.922,4.343],[61,6.876,5.337],[63,6.81,5.48],
    [65,6.728,4.907],[66,6.7,3.615],[67,6.6,1.503],[68,6.53,0]
  ]},
  // Below the second open grid, the banks continue under the two
  // elevated links. Taper the wall into each batter at its own chainage.
  {id:991365126,side:-1,sections:[
    [8,5.693,0],[10,5.861,3.172],[11,6.174,5.123],[13,6.441,5.908],
    [15,6.729,5.871],[19,6.925,5.241],[22,6.935,4.772],
    [24,6.957,4.264],[28,6.924,3.124],[32,6.908,2.055],
    [35,6.904,1.168],[39,6.846,.643],[42,6.693,0]
  ]},
  {id:991365126,side:1,guard:true,sections:[
    [8,5.252,0],[10,5.226,3.712],[12,5.187,5.894],[14,5.161,6.024],
    [17,5.111,5.638],[20,4.994,5.263],[24,4.807,4.566],
    [27,4.751,4.152],[31,4.786,3.106],[34,4.863,1.587],
    [37,5.142,.832],[40,5.732,.194],[42,6.217,0]
  ]}
]

const grid=(x,z)=>Math.floor(x/20)*32768+Math.floor(z/20)
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const mix=(a,b,t)=>a+t*(b-a)
function tie(p,d,h){
  const y=p.y+p.bank*d,level=y-.166
  return {x:p.x+d*p.nx,z:p.z+d*p.nz,hi:level+Math.max(0,h),
    lo:level+Math.min(0,h),strength:1,u:0}
}

export function fitMotorwayBanks(fw){
  const edges=[],cells=new Map(),sheets=new Map()
  const connect=(a,b,sign,guard,buried=false)=>{
    if(!a||!b)return
    const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)
    if(len<.002){b.u=a.u;return}
    b.u=a.u+len
    const edge={a,b,dx,dz,len,nx:sign*dz/len,nz:-sign*dx/len,guard,
      spec:buried?'deckJoint':'expressway'}
    edges.push(edge)
    // Both survey sheets include their neighbour across a seam.
    const add=(map,key)=>{
      if(!map.has(key))map.set(key,[])
      map.get(key).push(edge)
    }
    // A full-height yard remains level to the cap. Include the five
    // metre maximum trench, plus the shoulder through the bend.
    const halo=b.pad?6.4:4
    const x0=Math.min(a.x,b.x)-halo,z0=Math.min(a.z,b.z)-halo
    const x1=Math.max(a.x,b.x)+halo,z1=Math.max(a.z,b.z)+halo
    for(let x=Math.floor(x0/20);x<=Math.floor(x1/20);x++){
      for(let z=Math.floor(z0/20);z<=Math.floor(z1/20);z++)add(cells,x*32768+z)
    }
    for(let x=Math.floor(x0/1200);x<=Math.floor(x1/1200);x++){
      for(let z=Math.floor(z0/1200);z<=Math.floor(z1/1200);z++)add(sheets,x+'_'+z)
    }
  }
  let previous,inner
  for(const {id,side,railing,guard,sections} of walls){
    const route=fw.routes.get(id)
    if(!route||route.count<=sections.at(-1)[0])continue
    let a=railing?previous:null
    const first=sections[0][0],last=sections.at(-1)[0]
    const edge=side>0?'left':'right'
    let j=0
    for(let i=Math.max(0,first-5);i<=Math.min(route.count-1,last+6);i++){
      const k=route.first+i,p=fw.station(k)
      if(p.roof&&i>last)continue
      while(i>sections[j+1][0]&&j+2<sections.length)j++
      const [i0,d0,h0]=sections[j],[i1,d1,h1]=sections[j+1]
      const t=Math.max(0,Math.min(1,(i-i0)/(i1-i0)))
      const d=mix(d0,d1,t),h=mix(h0,h1,t)
      const weight=ease(1+(i-first)/5)*ease(1+(last-i)/6)
      p[edge]=mix(p[edge],d-((railing||guard)?.185:.293),weight)
      if(i>=first&&i<=last){
        const q=tie(p,side*d,h)
        const up=side>0||id===699022942?1:-1
        // The gallery liner replaces the cap, safety rail and panel
        // joints behind the first and last ribs. Keep the buried face
        // to split terrain at its actual grade without twin trim.
        const buried=(id===991365126&&i<=14)||(id===144870703&&i>61)
        connect(a,q,up,railing||guard,buried)
        a=q
        p.cutMask=(p.cutMask||0)|(side>0?2:1)
      }
      fw.shoulders.set(k,p)
    }
    if(railing)previous=a
    if(id===699022942&&side<0)inner=a
  }
  // The loading pad sits well above the Ellerslie merge. Join its
  // retaining face across the coincident single/four lane stations.
  if(fw.ellerslie){
    let last
    for(const [id,first,end] of [[478029718,12,48],[1533831671,0,9]]){
      const route=fw.routes.get(id)
      for(let i=first;i<=end;i++){
        const k=route.first+i,p=fw.station(k),d=p.left+.185
        const [u,v]=loadingUV(p.x+d*p.nx,p.z+d*p.nz)
        const strength=ease((u+19.56)/13)*ease((115.3-u)/20.4)
        const h=padHeight(u,v)-(p.y+p.bank*d-.166)
        const q=tie(p,d,h*strength)
        q.pad=true
        connect(last,q,1,true)
        last=q
        p.cutMask=(p.cutMask||0)|2
        fw.shoulders.set(k,p)
      }
    }
  }
  // Lower carriageway takes over the inside wall at the skew portal.
  const low=fw.routes.get(144870703)
  if(low&&inner)for(let i=50;i<=68;i++){
    const k=low.first+i,p=fw.station(k)
    const d=i<61?(i===60?4.963:5.18):4.741
    if(i>=59)p.left=Math.min(p.left,d-.196)
    p.cutMask=(p.cutMask||0)|2
    fw.shoulders.set(k,p)
    if(i<61)continue
    const q=tie(p,d,(5.98+.013*(i-61))*ease((68-i)/3.86))
    connect(inner,q,1,false,i>61)
    inner=q
  }
  fitLightWells(fw)
  fw.bankCuts={edges,cells,sheets}
  fw.pages.clear()
}

export function installMotorwayBanks(fw,s,put){
  const items=fw?.bankCuts?.sheets.get(s.i+'_'+s.j)
  if(items)for(const edge of items)put(edge)
}

// The standard trench tapers five metres past the seal. It must stop
// at a physical retaining plane instead of shaving the upper shelf.
export function cutSupport(banks,x,z){
  const near=banks?.cells.get(grid(x,z))
  if(!near)return 0
  let best=41,weight=0
  for(const e of near){
    const dx=x-e.a.x,dz=z-e.a.z
    const t=Math.max(0,Math.min(1,(dx*e.dx+dz*e.dz)/(e.len*e.len)))
    const d=(dx-t*e.dx)**2+(dz-t*e.dz)**2
    if(d>=best||!e.b.pad&&d>=13)continue
    best=d
    const rise=mix(e.a.hi-e.a.lo,e.b.hi-e.b.lo,t)
    const reach=e.b.pad?ease((6.4-Math.sqrt(d))/.83):ease((3.4-Math.sqrt(d))/1.86)
    weight=dx*e.nx+dz*e.nz<0?0:reach*ease((rise-.19)/.47)
  }
  return weight
}

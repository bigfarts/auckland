// Suppress only pixels entirely behind the covered display threshold.
// The mask is shared by the grass scatter and both moving floor rasters.
import {hash} from './world.js'
import {hallSites} from './architecture-hall-data.js'
import {hallLayout} from './architecture-hall-plan.js'
import {showroom} from './architecture-showroom-plan.js'
import {corners,edges} from './roofs.js'

const centres=[[-3669,-13965,254],[-3615,-14967,175],[-3186,-14052,181],[13969,8461,174],[10587,14856,114]]
export function displayFloors(b,pad){
  const {cx,cz}=b,r=b.size*.5+pad
  const campus=Math.abs(cx-1471)<r+17&&Math.abs(cz-145)<r+17
  if(!campus&&!centres.some(([x,z,w])=>Math.abs(cx-x)<w+r&&Math.abs(cz-z)<w+r))return
  const rows=[]
  for(const m of b.region.houses(cx,cz,r+113,true)){
    if(campus&&m.id===-1167684912){
      const e=edges(corners(m.r[1],m.s))[11]
      // hallReception starts at the first facade vertex. Display cuts
      // are centred on the edge, as are the retail units below.
      if(e&&Math.abs(e.w-16.971)<.03)rows.push([e,{left:.044-e.w*.5,right:e.w*.5-.081,depth:8.276}])
    }
    if(m.r[6]!==3||!hallSites[m.id]||m.r[15]===false)continue
    const layout=hallLayout(b,m,{seed:hash(m.x,m.z,m.id)})
    for(const u of layout.units){
      if(Math.abs(cx-u.x)>r+u.width*.5+8||Math.abs(cz-u.z)>r+u.width*.5+8)continue
      const q=showroom(b,u,layout)
      if(q)rows.push([u.e,q])
    }
  }
  if(rows.length)return rows
}

export function openDisplays(g,rows){
  g.save()
  g.globalCompositeOperation='destination-out'
  g.fillStyle='black'
  for(const [e,q] of rows){
    g.save()
    g.transform(e.nz,-e.nx,e.nx,e.nz,e.cx,e.cz)
    g.fillRect(q.left+.096,-q.depth+.125,q.right-q.left-.192,q.depth-.256)
    g.restore()
  }
  g.restore()
}

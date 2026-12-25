// Pipe the production triangles into scripts/auckland/frontage-projection.py.
// The walking draw is isolated by centre. The packed owner cell can contain
// other houses, so project it separately from the individual walking house.
import assert from 'node:assert/strict'
import {raw,skyline} from './terrace-rays.mjs'
import {district} from './district.mjs'
import {corners,edges} from '../src/auckland/roofs.js'
import {bandPages} from '../src/auckland/architecture-veranda-data.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'

function triangles(mesh,x=0,z=0){
  const out=[]
  for(const {p,i} of mesh){
    const point=k=>[x+p[k*3],z+p[k*3+2]]
    for(let j=0;j<i.length;j+=3){
      const a=point(i[j]),b=point(i[j+1]),c=point(i[j+2])
      const up=(b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1])
      if(up>1e-8)out.push([a,b,c])
    }
  }
  assert(out.length)
  return out
}

const {world,area}=district()
for(const [key,page] of Object.entries(bandPages)){
  const {city}=outlook(raw('outlook',key))
  for(const {id,owner,sections} of page.plans){
    const [x,z]=owner.map(k=>(k+.5)*60)
    area(x,z,156)
    const m=[...world.houses(x,z,100)].find(q=>q.id===id)
    assert(m,id)
    const walls=edges(corners(m.r[1],m.s)).map(e=>[e.x,e.z])
    const packed=triangles(skyline(city,m.s,owner))
    const walks=[]
    for(const level of [0,1,2]){
      const b=new District(world,m.x-.01,m.z-.01,.02,level,1)
      homes(b)
      const roofs=b.finish().parts.filter(q=>q.id==='archIron'||q.id==='panTiles')
      walks.push(triangles(roofs,b.ox,b.oz))
    }
    const {base,roofs}=sections
    console.log(JSON.stringify({id,walls,walks,packed,base,boxes:roofs.map(v=>v[0])}))
  }
}

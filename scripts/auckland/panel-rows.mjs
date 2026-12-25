// Recreate the gate, boundaries, candidate parcel spans and lamp cuts
// at real homes. Keep all measurements away from the page margins.
import {existsSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {frontageFixtures} from '../../src/auckland/streetscape-fronts.js'
import panels from '../../src/auckland/streetscape-panel-gap-data.js'

panels.clear()
const {world,get,keys}=district()
const pages=keys.filter(k=>k!=='-7_-7'&&existsSync('Auckland-data/detail/'+k+'.js'))
const size=200
let n=0,t=Date.now(),count=0,houses=0
for(const key of pages.sort().filter(k=>process.argv.length<=2||process.argv.slice(2).includes(k))){
  const s=get(key)
  if(!s.b.some(q=>q[6]===1||q[6]===2))continue
  world.tiles.clear()
  world.tiles.set(key,s)
  function capture(q,stamp,ax,az,bx,bz,style,solo,left,right){
    const {id,x,z,r}=q.m
    if(r[9]||!q.road.name||q.road.k<5||q.road.k>9||q.road.speed>60||q.foot?.joined||
       Math.min(x-s.x,z-s.z,s.x+1200-x,s.z+1200-z)<54)return
    count++
    console.log(JSON.stringify({key,id,x,z,stamp,ax,az,bx,bz,k:style.kind,h:style.h,solo,left,right,
      street:q.road.name,road:q.road.id,nx:q.nx,nz:q.nz}))
  }
  for(let z=0;z<1200;z+=size)for(let x=0;x<1200;x+=size){
    const b=new District(world,s.x+x,s.z+z,size,0,1)
    if(world.houses(b.cx,b.cz,size*.5+35).next().done)continue
    frontageFixtures(b,0,capture)
  }
  houses+=s.b.length
  if(++n%20===0)console.error(n,houses,count,((Date.now()-t)/1e3).toFixed(1))
}
console.error(n,houses,count,((Date.now()-t)/1e3).toFixed(1))

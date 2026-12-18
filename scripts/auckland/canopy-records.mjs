// Shared by full AKV2 bakes, --trees-only refreshes and the compact
// regional update. Keep the same row ordering and coordinate rounding.
import {District} from '../../src/auckland/batch.js'
import {correctedTrees} from '../../src/auckland/vegetation-sites.js'
import {fittedGarden} from '../../src/auckland/vegetation-garden.js'
import {species} from '../../src/auckland/vegetation-species.js'
import {clamp} from '../../src/auckland/world.js'

const formCodes={
  broad:0,podocarp:3,thicket:2,plane:1,lime:1,verge:1,fig:2,bush:2,kauri:3,pine:4,cedar:4,
  cypress:4,norfolk:5,poplar:6,nikau:7,nikauYoung:7,palm:7,plume:7,fan:7,fanTall:7,
  ti:8,fern:8,coast:9,rock:9,manawa:10,manawaTree:10,scrub:11,shrub:11,topiary:11
}
export function plants(s,world){
  const out=[]
  for(let z=s.z;z<s.z+1200;z+=60)for(let x=s.x;x<s.x+1200;x+=60){
    const b=new District(world,x,z,60,2,1)
    for(const t of correctedTrees(b)){
      if(t.h<1.45&&!t.wet)continue
      // Match the walking tree's seasonal family, including the movable
      // planters. Keep the measured axes and position in the horizon page.
      const kind=formCodes[species(fittedGarden(t))]??0
      const angle=((t.yaw??t.key*.00421)%(Math.PI*2))*128/Math.PI
      out.push([t.x-s.x,t.y,t.z-s.z,t.h,t.rx,t.rz,t.dx,t.dz,kind,
        clamp(t.light,0,15)|(t.grove?16:0)|(t.wet?32:0)|(t.beside?64:0),Math.round(angle)&255])
    }
  }
  const data=Buffer.alloc(out.length*14)
  const val=(x,m=255)=>clamp(Math.round(x),0,m)
  let k=0
  for(const [x,y,z,h,rx,rz,dx,dz,shape,tint,angle] of out){
    if(!Number.isFinite(x+y+z+h+rx+rz+dx+dz+shape+tint+angle))throw Error('Invalid canopy measurement')
    data.writeUInt16LE(val((x+24)*50,65535),k)
    data.writeUInt16LE(val((z+24)*50,65535),k+2)
    data.writeInt16LE(Math.round(y*32),k+4)
    data[k+6]=val(h*4)
    data[k+7]=val(rx*10)
    data[k+8]=val(rz*10)
    data[k+9]=val(128+dx*12)
    data[k+10]=val(128+dz*12)
    data[k+11]=shape
    data[k+12]=tint
    data[k+13]=angle
    k+=14
  }
  return data
}

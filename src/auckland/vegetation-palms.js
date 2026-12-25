// Keep dense palm groups together. The one-metre survey often merged
// adjacent shafts into a single conifer, even when independent crowns
// and bare stems were visible in the original laser returns.
import {sitePalms,sitePeaks} from './vegetation-site-palms.js'
import {hash} from './world.js'
import {palmSites,superseded} from './vegetation-palm-survey.js'

// Lower garden palms absent from the one-metre canopy, in palmSites
// units. KartaView sequence 3587601 frames 79–80 (40982 and Grab,
// CC BY-SA 4.0) show the feather habit. The LINZ 2024 laser returns
// BB32_0630 and BB32_0631 place the stem, height and crown radius.
// The optional bearing uses the skyline byte, in 1/256 turns.
const gardenPalms=[
  [1441041,1327377,56,206,18,32,1,3,10,156]
]

const replace=new Map(),groups=new Map(),span=60
const index=(x,z)=>Math.floor(x/span)*65536+Math.floor(z/span)
for(const [x,z,h] of superseded.concat(sitePeaks))replace.set(x*262144+z,h)
for(const [a,b,height,radius,dx,dz,date,quality,light,turn] of palmSites.concat(sitePalms,gardenPalms)){
  const x=a*.01,z=b*.01,h=height*.1,r=radius*.01
  const id=index(x,z)
  if(!groups.has(id))groups.set(id,[])
  const form=date?'palm':h>16.5?'fanTall':'fan'
  groups.get(id).push({x,z,h,rx:r,rz:r,dx:dx*.01,dz:dz*.01,kind:4,form,
    grove:false,tagged:true,palmSource:quality,light,yaw:turn==null?undefined:turn*Math.PI/128,
    key:hash(x,z,1193)})
}

export function palmPeak(t){
  return t.h>8&&replace.get((t.x-.5)*262144+(t.z-.5))===Math.round(t.h*5)
}

export function* registeredPalms(b,r){
  const left=b.cx-r,right=b.cx+r,top=b.cz-r,bottom=b.cz+r
  for(let i=Math.floor(left/span);i<=Math.floor(right/span);i++)
    for(let j=Math.floor(top/span);j<=Math.floor(bottom/span);j++){
      const row=groups.get(i*65536+j)
      if(!row)continue
      for(const t of row){
        if(t.x<left||t.x>=right||t.z<top||t.z>=bottom||!b.region.at(t.x,t.z))continue
        yield {...t}
      }
    }
}

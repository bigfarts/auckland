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

// Pukekawa. Four separate feather palms surround the bandstand.
// BA32_3805 ground, stem and crown returns plus 7.5 cm orthophotos.
// Each replacement depends on the one-metre cell and its height byte.
const rotundaPalms=[
  [229589,28796,193,387,-44,-56,1,3,14],
  [227443,30003,195,374,13,-55,1,3,15],
  [228156,31594,186,338,-32,-107,1,3,15],
  [229777,31639,191,376,34,-52,1,3,14]
]
const rotundaPeaks=[[2296,287,92],[2274,299,92],[2282,315,88],[2298,315,92]]
const broadleafCells=new Map(rotundaPeaks.map(([x,z,h])=>[x*262144+z,h]))
const sources=new Map(rotundaPalms.map(([x,z],i)=>[hash(x*.01,z*.01,1193),rotundaPeaks[i]]))

const replace=new Map(),groups=new Map(),span=60
const index=(x,z)=>Math.floor(x/span)*65536+Math.floor(z/span)
for(const [x,z,h] of superseded.concat(sitePeaks))replace.set(x*262144+z,h)
for(const [a,b,height,radius,dx,dz,date,quality,light,turn] of palmSites.concat(sitePalms,gardenPalms,rotundaPalms)){
  const x=a*.01,z=b*.01,h=height*.1,r=radius*.01
  const id=index(x,z)
  if(!groups.has(id))groups.set(id,[])
  const form=date?'palm':h>16.5?'fanTall':'fan'
  groups.get(id).push({x,z,h,rx:r,rz:r,dx:dx*.01,dz:dz*.01,kind:4,form,
    grove:false,tagged:true,palmSource:quality,light,yaw:turn==null?undefined:turn*Math.PI/128,
    key:hash(x,z,1193)})
}

// A generic broad-leaf tag is compatible with these four confirmed
// palm shafts. Keep all specific species and every other site intact.
export function palmPeak(t,form){
  if(t.h<=8||form&&form!=='leafy')return false
  const cells=form?broadleafCells:replace
  return cells.get((t.x-.5)*262144+(t.z-.5))===Math.round(t.h*5)
}

export function* registeredPalms(b,r){
  const left=b.cx-r,right=b.cx+r,top=b.cz-r,bottom=b.cz+r
  for(let i=Math.floor(left/span);i<=Math.floor(right/span);i++)
    for(let j=Math.floor(top/span);j<=Math.floor(bottom/span);j++){
      const row=groups.get(i*65536+j)
      if(!row)continue
      for(const t of row){
        if(t.x<left||t.x>=right||t.z<top||t.z>=bottom||!b.region.at(t.x,t.z))continue
        const source=sources.get(t.key)
        if(source){
          const [x,z,h]=source
          const page=b.region.at(x,z)
          if(!page.p.some(([kind,u,v,,note])=>kind===11&&note==='broadleaved'&&
            page.x+Math.floor(u/10)===x&&page.z+Math.floor(v/10)===z))continue
          let current=false
          for(const p of b.region.trees(x+.5,z+.5,.18))
            if(p.x===x+.5&&p.z===z+.5&&Math.round(p.h*5)===h)current=true
          if(!current)continue
        }
        yield {...t}
      }
    }
}

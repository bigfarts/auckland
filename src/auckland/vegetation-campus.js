// The same ground/crown association feeds walk, collisions, contact lighting,
// the low-resolution skyline and the page assembler. The raw 1 m survey can
// merge a dozen stems into one peak, particularly near the ClockTower.
import {hash,within} from './world.js'
import {pemPoint} from './architecture-pembridge-plan.js'
import {campusForms,campusPerimeter,campusSurvey} from './vegetation-campus-survey.js'


// These five open grilles and wells lie below a single upper canopy.
// The 1.9–6.3 m point-cloud band resolves the individual tree heights.
// Centre each trunk on the hardware instead of moving it to a verge.
export const libraryPoint=(u,v)=>{
  const c=Math.cos(.693419),s=Math.sin(.693419)
  return [1714.9+u*c-v*s,-574+u*s+v*c]
}
const wells=[[72.77,-18.35,3.9,1.76],[78.26,-20.83,4.7,2.214],
  [81.69,-14.97,5.3,2.17],[75.25,-9.75,4.,1.864],[71,-8.856,3.9,1.809]]
  .map(([u,v,h,r])=>[...libraryPoint(u,v),h,r])

function inWell(x,z){
  return x>=1774&&x<=1790&&z>=-543&&z<=-530&&wells.some(
    ([u,v])=>(x-u)**2+(z-v)**2<1.3)
}
export function* libraryCanopy(site,r){
  const b=site.block
  if(Math.abs(b.cx-1782)>r+9||Math.abs(b.cz+537)>r+7)return
  for(const [x,z,h,rx] of wells){
    if(x<b.cx-r||x>=b.cx+r||z<b.cz-r||z>=b.cz+r)continue
    const key=hash(x,z,1748)
    yield {x,z,h,rx,rz:rx*.951,key,form:'verge',kind:0,light:8+key%3,
      reference:true,campus:true,beside:true,tagged:true,
      dx:0,dz:0,deck:true,raised:true,grate:true,y:b.ground(x,z)+.177}
  }
}

// 38 Symonds Street. The rear retaining wall hides the foot of the
// tī kōuka. Its planting strip, trunk and separate heads are visible
// in the 2025 southeast view. Fit the crown to the 2024 BA32_1000_3704
// returns in the gap, keeping the overhang and carport clear.
const [pemX,pemZ]=pemPoint(11.71,22.944)
export function* symondsCanopy(site,r){
  const b=site.block,x=pemX,z=pemZ
  if(x<b.cx-r||x>=b.cx+r||z<b.cz-r||z>=b.cz+r)return
  const tree={x,z,key:hash(x,z,1748),form:'ti',kind:5,reference:true,deck:true,grate:true,
    y:45.015-.132,h:10.05,rx:1.423,rz:.988,yaw:.7422,dx:.24,dz:1.197,light:7.64}
  site.reserve(tree)
  yield tree
}

const groups=new Map()
const index=(i,j)=>i*1024+j
function assemble(){
  const a=campusSurvey
  for(let i=0;i<a.length;i+=11){
    const x=a[i]*.1,z=a[i+1]*.1,h=a[i+2]*.1,rx=a[i+3]*.1,rz=a[i+4]*.1
    if(inWell(x,z))continue
    const form=campusForms[a[i+9]]||undefined
    const kind=form==='fan'||form==='palm'?4:form==='norfolk'?6:0
    const key=hash(x,z,3768),source=a[i+10]
    const t={x,z,h,rx,rz,form,kind,key,dx:a[i+5]*.1,dz:a[i+6]*.1,
      yaw:a[i+7]*.001,light:a[i+8],reference:true,campus:true,source,
      direct:source===3||source===1,tagged:true,grove:false}
    if(form==='plane'&&h>12.2){
      t.vault=rx/h>.572?(key>>>5)&1:rx/h<.497?4+(key&1):2+((key>>>2)&1)
    }
    const cell=index(Math.floor(x/60),Math.floor(z/60))
    if(!groups.has(cell))groups.set(cell,[])
    groups.get(cell).push(t)
  }
}

export function campusCanopy(b,r,trees){
  const p=b.cx-r,q=b.cz-r,s=b.cx+r,v=b.cz+r
  if(s<1440||p>2052||v< -941||q> -141)return
  let n=0
  for(const t of trees)if(!within(campusPerimeter,t.x,t.z))trees[n++]=t
  trees.length=n
  if(!groups.size)assemble()
  for(let i=Math.floor(p/60);i<=Math.floor(s/60);i++){
    for(let j=Math.floor(q/60);j<=Math.floor(v/60);j++){
      const list=groups.get(index(i,j))
      if(!list)continue
      for(const t of list)if(t.x>=p&&t.x<s&&t.z>=q&&t.z<v)trees.push(t)
    }
  }
}

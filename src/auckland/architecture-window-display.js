// Street window bays occupy the void already allowed for by storeys().
// They open only above their measured sill. Preserve head room, the
// angled door returns and the ground beneath each stepped tenancy.
import {shade} from '../mesh.js'
import {displayGlass,finishUV,ink,silver,panel} from './architecture-showroom-room.js'
import {stockWindow} from './architecture-window-fixtures.js'

const rear=-.473,front=.067
const floor=[0x766852,0x675747,0x655f58,0x84817d,0x86796a]

function plinth(b,l,r,sill){
  let base=sill+.044
  const n=Math.ceil((r-l)/.747)
  for(let i=0;i<=n;i++)for(const z of [rear,front]){
    const p=b.worldPoint(l+(r-l)*i/n,sill,z)
    base=Math.max(base,b.ground(p.x,p.z)+.205-p.y+sill)
  }
  return base
}

function casing(b,l,r,sill,base,head,material,seed){
  const w=r-l,x=(l+r)*.5,z=front-.015
  const panelTone=seed%2?0x797471:shade(material,.818)
  const trim=shade(material,.554)
  // These four returns surround the real display. The uninterrupted
  // virtual dining room or sales floor continues at the back plane.
  const f='archAisle',uv=finishUV(40,.524,head-base)
  b.face(f,panelTone,[l,base,z],[l,base,rear],[l,head,rear],[l,head,z],uv,[.71,.342,.591,.743])
  b.face(f,panelTone,[r,base,rear],[r,base,z],[r,head,z],[r,head,rear],uv,[.341,.71,.743,.591])
  b.face(f,floor[seed%5],[l,base,z],[r,base,z],[r,base,rear],[l,base,rear],
    finishUV(40,w,.525),[.943,.943,.413,.413])
  b.face(f,trim,[l,head,rear],[r,head,rear],[r,head,z],[l,head,z],
    finishUV(40,w,.525),[.36,.36,.623,.623])
  panel(b,x,(base+sill)*.5,z+.003,w,base-sill,trim)
  panel(b,x,base-.014,z+.005,w,.021,silver)
  panel(b,x,base+.037,rear+.007,w,.075,ink)
  if(w>1.117){
    const glow=seed%2?0xfff6db:0xfffdf4
    const width=Math.min(w-.316,1.13+.231*(seed%3))
    const pitch=w/Math.max(1,Math.floor(w/2.46))
    for(let j=l+pitch*.5;j<r;j+=pitch){
      const a=j-width*.5,c=j+width*.5,h=head-.018
      b.face(f,glow,[a,h,-.267],[c,h,-.267],[c,h,-.197],[a,h,-.197],finishUV(5,width,.07))
    }
  }
  displayGlass(b,l,r,sill,head+.032,front)
}

export function windowDisplays(b,unit,grid,entry,stock,seed,sill,head,metal){
  const {label}=unit
  if(b.level||!b.quality||!label?.name||label.detail==='building'||unit.showroom)return
  if(!stock&&!/^(?:laundry|butcher|seafood|fishmonger)$/.test(label.detail))return
  if(stock===5&&!/^(?:optician|optometrist|optometry|eyewear)$/.test(label.detail))return
  if(stock===6||stock>=8&&stock<=9||stock>=16&&stock<=19)return
  const {left,right,count,span}=grid
  if(count>12||entry>=7||span<1.073||head-sill<1.536)return
  const hi=head-.051
  const cases=[left+entry*span,right-(count-1-entry)*span]
  const active=[front,front]
  const long=entry>count-1-entry?0:entry<count-1-entry?1:seed%2
  let fitted=false
  for(const k of [long,1-long]){
    const l=k?cases[1]:left,r=k?right:cases[0]
    if(r-l<1.021)continue
    const base=plinth(b,l,r,sill)
    if(base>sill+.286||hi-base<1.457)continue
    const serial=(seed>>>3)+13*k
    casing(b,l,r,sill,base,hi,metal,serial)
    const spaces=k?count-entry-1:entry
    // Keep a sight line past the end of the cabinet and a window
    // notice beside the door. Place the display within a whole bay.
    const n=spaces>=3?2:1
    const offset=spaces===n?0:Math.floor((spaces-n)*.5)
    const edge=k?r-span*(offset+n*.5):l+span*(offset+n*.5)
    const width=Math.min(2.477,span*n-.166)
    if(!fitted||spaces>=2||serial%3===1)
      b.at(edge,base,0,0,()=>stockWindow(b,width,hi-base,stock,serial,!fitted,label))
    active[k]=rear
    fitted=true
  }
  return fitted?active:null
}

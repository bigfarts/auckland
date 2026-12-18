// An outward-opening grille stands clear of the timber door and its lever.
// The fine insect screen and cast diamond mesh use different pitches of
// the existing area-filtered wire material, not alpha-masked bitmaps.
import {shade} from '../mesh.js'
import {hash} from './world.js'
import {bead} from './architecture-panelling.js'

const black=0x232627,iron=0x42433f,aluminium=0x989992

export function screenChoice(p){
  if(p.modern||p.old||p.cottage||p.pavilion||p.shed||p.eraStyle==='recent')return false
  const retrofit=p.period==='brick'||p.eraStyle==='postwar'||p.eraStyle==='ranch'
  if(!retrofit&&p.period!=='bevel')return false
  const key=hash(p.id,19,p.salt+194)
  return key%100<(retrofit?27:13)
}

function front(b,l,r,a,h,z,tone){
  b.face('paint',tone,[l,a,z],[r,a,z],[r,h,z],[l,h,z],null,[.852,.852,.956,.956])
}

function grille(b,l,r,a,c,z,tone){
  const x=(r-l)*.071/.0837,y=(c-a)*.071/.127
  b.face('twine',tone,[l,a,z],[r,a,z],[r,c,z],[l,c,z],[0,32,x,32,x,32+y,0,32+y])
}

function gauze(b,l,r,a,c,z){
  // Keep the UV interval within the square-weave band with an integral
  // number of threads in each run so that the vertical threads meet exactly.
  const step=(c-a)/4
  const x=(r-l)*.043/.00185,y=.043*Math.round(step/.00185)
  for(let j=0;j<4;j++){
    const v=a+j*step
    b.face('twine',black,[l,v,z],[r,v,z],[r,v+step,z],[l,v+step,z],
      [0,.8,x,.8,x,.8+y,0,.8+y])
  }
}

export function screenDoor(b,p,h,detail){
  const key=p.salt>>>3
  const colour=key%7===1?0xe2dfd2:key%7===5?0x705443:key%3===0?iron:black
  const low=.058,top=h-.007
  const kick=key%5===2?.192:.062
  const inset=.419,outer=.478
  const a=low+kick,c=top-.057
  const frontZ=.299
  // At the middle level omit the gauze and latch fittings. Keep the
  // grille at the same depth relative to the inside leaf.
  const profile=(l,r,y,h)=>{
    if(detail)bead(b,l,r,y,h,.258,frontZ,colour)
    else front(b,l,r,y,h,frontZ,colour)
  }
  for(const s of [-1,1]){
    const u=s*outer,v=s*inset
    profile(Math.min(u,v),Math.max(u,v),low,top)
  }
  profile(-inset,inset,low,a)
  profile(-inset,inset,c,top)
  grille(b,-inset,inset,a,c,.283,colour)
  if(!detail)return
  gauze(b,-inset,inset,a,c,.269)
  const rim=shade(colour,1.292)
  for(const s of [-1,1]){
    const u=s*(inset+.012)
    front(b,u-.003,u+.003,low+.003,top-.003,frontZ+.002,rim)
    const x=s*(outer+.012)
    bead(b,x-.017,x+.017,low-.016,top+.013,.104,.261,p.frame)
  }
  front(b,-inset,inset,a-.008,a-.004,frontZ+.002,rim)
  front(b,-inset,inset,c+.004,c+.008,frontZ+.002,rim)
  // Three hinge knuckles opposite the outside latch. Leave the original
  // timber leaf's lever and escutcheon visible through the screen.
  for(const y of [.231,h*.493,h-.201]){
    b.pipe([-.482,y-.049,.289],[-.482,y+.049,.289],.0113,colour,'metal',.0113,5,false)
  }
  const x=.445
  bead(b,x-.021,x+.021,.825,.987,frontZ,frontZ+.018,black)
  b.pipe([x,.958,frontZ+.014],[x,.958,frontZ+.051],.0153,black,'metal',.017,6,false)
  b.box(x-.048,.958,frontZ+.056,.127,.027,.024,black,'metal')
  front(b,x-.008,x+.008,.849,.872,frontZ+.02,aluminium)
  front(b,x-.0014,x+.0014,.851,.866,frontZ+.022,black)
}

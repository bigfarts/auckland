import {alongshore} from './coastal-boardwalk-level.js'

// The last few metres of the old footway survey run downhill onto
// open sand. Meet the stairs and revetment at their actual landings.
export function boardwalkPaint(g,{cx,cz,size}){
  const r=size*.5+18
  if(cx+r<9157||cx-r>9716||cz+r< -601||cz-r> -447)return
  g.save()
  g.fillStyle='#009c00'
  for(const {segments} of alongshore){
    // The eastern and western ends of the beach have bare basalt
    // parapets. Only project sand onto the back of the beach itself.
    g.beginPath()
    for(const {a,b,style} of segments){
      if(style==='stone'||b.x<cx-r||a.x>cx+r||Math.abs(a.z-cz)>r)continue
      const d=4.868
      g.moveTo(a.x+a.nx*.33,a.z+a.nz*.33)
      g.lineTo(b.x+b.nx*.33,b.z+b.nz*.33)
      g.lineTo(b.x-b.nx*d,b.z-b.nz*d)
      g.lineTo(a.x-a.nx*d,a.z-a.nz*d)
      g.closePath()
    }
    g.fill()
  }
  g.restore()
}

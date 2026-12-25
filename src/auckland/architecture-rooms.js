// A terrace door and a little sash should not see the same room through
// different aspect ratios. Pack metre dimensions and a stable room number
// into integer multiples of two on the existing UV channel. Original UVs
// in [0,1] still address the aperture. An awning light inherits its parent
// coordinates even when opened. No extra buffer or texture is required.
import {hash} from './world.js'

export function roomCoordinates(b,from,m,win){
  const pane=b.batches.get('housePane')
  if(!pane||pane.u.length===from)return
  const {u,p}=pane
  const key=hash(win.x,win.y,m.id+364+(m.roomSalt||0))&1023
  const shape=m.period==='villa'?1:m.bungalow?2:m.modern?3:0
  const room=2*(1+key+1024*shape+(win.sliding?4096:0)+(win.obscure?8192:0))
  for(let i=from;i<u.length;i+=8){
    const at=i*1.5
    const width=Math.hypot(p[at]-p[at+3],p[at+2]-p[at+5])
    const height=Math.hypot(p[at]-p[at+9],p[at+1]-p[at+10],p[at+2]-p[at+11])
    const W=Math.min(127,Math.round(24*width/Math.max(.02,u[i+2]-u[i])))
    const H=Math.min(95,Math.round(24*height/Math.max(.02,u[i+7]-u[i+1])))
    // The top nine whole bits of a Float32 are free on a full sheet.
    // Partial panes need the fractional V coordinate, including sashes
    // and tilted fanlights. Keep their original precision and tenant ID.
    const bars=i===from&&u[i+1]===0&&u[i+7]===1?win.glassBars||0:0
    const tag=2*(1+W+128*H+16384*bars)
    // A raised sash looks into the very same room. Preserve its key
    // and encode the unglazed portion in the next aperture type bit.
    const gap=u[i+1]===-2
    // Above the sash bit, zero keeps the generated furnishing, 1–33
    // describe the hem of a roller in 1/32 steps and 34–73 the repeat
    // of fully lowered Venetian slats in mm. 74–242 store two curtain
    // edges in twelfths of the clear width, measured from the left.
    // 243–254 store a short valance over a full sheer in 1/32 steps.
    // Stay below 2^24 even at the odd U endpoint. Partial-width panes
    // need their fractional UVs.
    let blind=0
    if(u[i]===0&&u[i+2]===1){
      if(win.roller!=null)blind=1+Math.round(32*Math.max(0,Math.min(1,win.roller)))
      else if(win.slats>=24&&win.slats<=63)blind=10+Math.round(win.slats)
      else if(win.curtains){
        const [l,r]=win.curtains
        if(l>=0&&r<=1&&l<=r)blind=74+13*Math.round(l*12)+Math.round(r*12)
      }else if(win.sheer>=1/32&&win.sheer<=12/32)blind=242+Math.round(32*win.sheer)
    }
    for(let j=i;j<i+8;j+=2){
      u[j]+=room+(gap?32768:0)+65536*blind
      u[j+1]+=tag+(gap?2:0)
    }
  }
}

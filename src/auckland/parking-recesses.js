// OSM street_side outlines with a continuous sealed connection. Move
// the shared kerb while retaining road centrelines and terrain. Address
// an existing ring in the 20 mm codec and skip stale edits after a repack.
import survey from './parking-recess-data.js'

export function fitRecesses(s,i,j,entries=survey[i+'_'+j]){
  if(!entries)return
  for(const [a,b,n,digest,edits] of entries){
    const ring=s.c[a]?.[b]
    if(ring?.length!==n)continue
    let code=0
    for(const v of ring)code=Math.imul(code^v,16777619)
    if((code>>>0)!==digest)continue
    // Descending offsets preserve the addresses on a shared contour.
    for(const [offset,count,vertices,frame,row] of edits){
      ring.splice(2*offset,2*count,...vertices)
      const [x,z,u,v,c,d,e,f]=frame.map(p=>p*.05)
      const length=Math.hypot(u-x,v-z),tx=(u-x)/length,tz=(v-z)/length
      const side=(e-x)*tz-(f-z)*tx>0?1:-1
      const nx=tz*side,nz=-tx*side
      const left=(e-x)*tx+(f-z)*tz,right=(c-x)*tx+(d-z)*tz
      const depth=(e-x)*nx+(f-z)*nz
      const slope=((c-e)*nx+(d-f)*nz)/(right-left)
      const [start,pitch,slots,occupied]=row||[0,0,0,[]]
      ;(s.recesses??=[]).push({x:i*1200+x,z:j*1200+z,tx,tz,nx,nz,length,
        left,right,depth,slope,start:start*.001,pitch:pitch*.001,slots,occupied})
    }
  }
}

export const backOfBay=(p,u)=>p.depth+(u-p.left)*p.slope

// Broad phase only. The opening bows around the corners; users still
// test the true contour before dropping the walker or seating a pole.
export function recessAt(world,x,z,pad=0){
  const list=world.at(x,z)?.recesses
  if(!list)return
  for(const p of list){
    const a=x-p.x,c=z-p.z,u=a*p.tx+c*p.tz
    if(u<Math.min(0,p.left)-2-pad||u>Math.max(p.length,p.right)+2+pad)continue
    const v=a*p.nx+c*p.nz
    if(v>=-4.52-pad&&v<=backOfBay(p,u)+.55+pad)return p
  }
}

// A survey spans 1200 m. Only build the stalls in or near this worker's
// patch, allowing for a full bay's depth, skewed ends and the raster pad.
export function rowVisible(b,p){
  const mid=p.length*.5,r=b.size*.5+mid+13
  return Math.abs(p.x+p.tx*mid-b.cx)<r&&Math.abs(p.z+p.tz*mid-b.cz)<r
}

// Only rows supported by transverse stripes in the orthophoto. Use
// the same width as the vehicle positions, with no invented end caps.
export function recessMarks(g,s,ink,b){
  if(!s?.recesses)return
  for(const p of s.recesses){
    if(!p.slots||!rowVisible(b,p))continue
    g.save()
    g.transform(p.tx,p.tz,p.nx,p.nz,p.x,p.z)
    g.lineWidth=.095
    g.lineCap='butt'
    g.strokeStyle=ink
    g.setLineDash([])
    g.beginPath()
    for(let i=0;i<=p.slots;i++){
      const u=p.start+p.pitch*i
      g.moveTo(u,.07)
      g.lineTo(u,backOfBay(p,u)-.46)
    }
    g.stroke()
    g.restore()
  }
}

// Stall footprint in the same decimetre format as the measured lots.
// Allow bumper overhang into a wide apron only at the open end.
export function recessSpace(sheet,p,index){
  const points=[]
  const left=p.start+p.pitch*index,right=left+p.pitch
  const rear=backOfBay(p,(left+right)*.5)
  const front=Math.max(-.87,rear-5.32)
  const at=(u,v)=>points.push((p.x-sheet.x+p.tx*u+p.nx*v)*10,
    (p.z-sheet.z+p.tz*u+p.nz*v)*10)
  at(left,front);at(left,rear-.28);at(right,rear-.28);at(right,front)
  return points.concat(points[0],points[1])
}

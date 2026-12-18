// A garden screen is much thinner than a light cell. Integrate its
// solid angle at the foot and rasterise partial coverage for the wider
// irradiance solve. The directional light still sees the actual boards.
import {bridgeClearances} from './archive.js'
import {boundaryRuns} from './streetscape-fronts.js'

const fullness={open:0,wire:.07,steel:.17,rail:.15,picket:.53,screen:.71,slat:.79,timber:.93}
const finish={wall:0x948f88,picket:0xb1b6bf,block:0x64696c,brick:0x223671,basalt:0x181719,steel:0x171715}

// Walk the clipped span in major-axis order. Iterate only the narrow
// strip around the line even on very long diagonal parcel boundaries.
function strip(e,x0,z0,step,n,radius,sample){
  let ax=e.ax-x0,az=e.az-z0,dx=e.bx-e.ax,dz=e.bz-e.az
  const length=Math.hypot(dx,dz)
  if(length<.05)return
  const flip=Math.abs(dz)>Math.abs(dx)
  if(flip){const a=ax,c=dx;ax=az;az=a;dx=dz;dz=c}
  if(dx<0){ax+=dx;az+=dz;dx=-dx;dz=-dz}
  const tx=dx/length,tz=dz/length
  const end=Math.min(n,Math.floor((ax+dx+radius)/step)+1)
  const across=radius/tx,stride=flip?1:n
  for(let i=Math.max(0,Math.ceil((ax-radius)/step));i<end;i++){
    const x=i*step-ax,centre=az+dz*x/dx
    const left=Math.max(0,Math.ceil((centre-across)/step))
    const right=Math.min(n,Math.floor((centre+across)/step)+1)
    const z=left*step-az
    let along=tx*x+tz*z,d=tx*z-tz*x
    let index=flip?i*n+left:left*n+i
    for(let j=left;j<right;j++,index+=stride,along+=tz*step,d+=tx*step){
      const beyond=Math.max(0,-along,along-length)
      const r2=d*d+beyond*beyond
      if(r2<radius*radius)sample(index,r2,beyond)
    }
  }
}

// A wall shelters a narrow strip alongside its foundation even when
// it is outside the view. Only use grounded domestic footprints here.
// Large civic and retail outlines may cover open arcades or forecourts.
export function foundationRuns(b,pad){
  const out=[]
  for(const {r,s} of b.region.houses(b.cx,b.cz,b.size*.5+pad+1,true)){
    if((r[6]!==1&&r[6]!==2)||bridgeClearances.has(r[0])||r[3]<19)continue
    if(r[10]?.length||r[11]?.length)continue
    const ring=r[1]
    for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
      const ax=s.x+.1*ring[j],az=s.z+.1*ring[j+1]
      const bx=s.x+.1*ring[i],bz=s.z+.1*ring[i+1]
      if(Math.max(ax,bx)<b.ox-pad-1||Math.max(az,bz)<b.oz-pad-1||
         Math.min(ax,bx)>b.ox+b.size+pad+1||Math.min(az,bz)>b.oz+b.size+pad+1)continue
      out.push({ax,az,bx,bz,kind:'foundation',height:1.19})
    }
  }
  return out
}

// The rolling detail mask already transports sky occlusion in alpha.
// Pixels below 128 are reserved for actual cuts in the ground. Merge
// contacts with max coverage, so a joint never creates a dark blot.
export function boundaryContact(b,mask,n,pad,runs=[...boundaryRuns(b),...foundationRuns(b,pad)]){
  const step=(b.size+2*pad)/n
  const x=b.ox-pad+.5*step,z=b.oz-pad+.5*step
  for(const e of runs){
    const amount=fullness[e.kind]??1
    if(!amount||!(e.height>0))continue
    const size=Math.min(1.96,e.height)
    const half=e.kind==='foundation'?.018:amount===1?.101:.029
    const radius=.273+.272*size
    const fall=1/(radius-half)
    const strength=82*amount*Math.min(1,.647+.362*size)
    strip(e,x,z,step,n,radius,(index,d2)=>{
      const k=4*index+3
      if(mask[k]<128)return
      const d=Math.max(0,Math.sqrt(d2)-half)*fall
      const a=255-Math.round(strength*(1-d)*(1-d)/(1+1.96*d))
      if(a<mask[k])mask[k]=a
    })
  }
}

// Estimate the share of overhead light hidden by a vertical screen on
// both sides of a property line. Integrating cosine-weighted radiance
// above a screen of height h, distance d, over a Lambertian ground plane
// gives a blocked fraction of (1-d/hypot(d,h))/2 for a continuous row.
// Fade short runs at their ends so gaps in that row remain open. The
// detail patch still resolves individual trunks, posts and contact lines.
export function boundaryShelter(b,mask,n,pad,runs){
  const step=(b.size+2*pad)/n
  const x=b.ox-pad+.5*step,z=b.oz-pad+.5*step
  if(!runs)runs=[...boundaryRuns(b),...foundationRuns(b,pad+3)]
  for(const e of runs){
    const amount=fullness[e.kind]??1
    if(!amount||!(e.height>0))continue
    const h=Math.min(2.36,e.height),h2=h*h
    const half=e.kind==='foundation'?.024:amount===1?.101:.041
    const width=Math.hypot(e.bx-e.ax,e.bz-e.az)
    const radius=Math.min(3.73,.51+1.59*h)
    const strength=54*amount
    strip(e,x,z,step,n,radius,(index,d2,end)=>{
      const k=4*index
      // Ground cuts retain their coverage. Only shade the upper plane.
      if(mask[k]>132||mask[k+3]<201)return
      const d=Math.max(0,Math.sqrt(d2)-half)
      const open=d/Math.sqrt(d*d+h2)
      const reach=.5*width/(.5*width+d*.38)
      const fade=Math.max(0,(d/radius-.51)/.49)
      const corner=1-Math.min(1,end/(.116+Math.sqrt(d2)*1.03))*.91
      const share=(1-open)*reach*(1-fade*fade)*corner
      // Max coverage makes this invariant to duplicate adjoining walls.
      const a=255-Math.round(strength*share)
      if(a<mask[k+3])mask[k+3]=a
    })
  }
}

// Keep the road, walls and ground intact. Two neighbouring cells may
// share the same thin screen, but their combined optical depth remains
// close to that of a single run as the wall moves across the lattice.
export function boundaryGrid(b,grid,levels,n,h,step,x0,z0,runs=boundaryRuns(b)){
  const N=n*n
  for(const e of runs){
    const amount=fullness[e.kind]??1
    if(!amount||!(e.height>0))continue
    const wood=finish[e.kind]??0x233242
    strip(e,x0+.5*step,z0+.5*step,step,n,step,(index,d2)=>{
      const first=levels[index]+1
      if(first<1||first>=h)return
      const cells=e.height/step
      const opacity=1-Math.pow(1-.878*amount,1-Math.sqrt(d2)/step)
      for(let j=0;j<cells&&j+first<h;j++){
        const p=index+(first+j)*N
        const a=Math.round(255*opacity*Math.min(1,cells-j))
        if(a>(grid[p]>>>24))grid[p]=(a<<24)|wood
      }
    })
  }
}

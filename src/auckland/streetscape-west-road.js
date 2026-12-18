// West Terrace turns east into Galatos St through a shared cycle link.
// The polygon union joined it to the motorway below, leaving a triangular
// grass island on the pavement and a false cul-de-sac. Ground plan from
// Auckland Council / LINZ urban survey 121752, BA32 1000 3702 and 3802.
const path=[
  [573,183.18],[573.58,183.38],[574.04,183.76],[574.32,184.28],
  [582.76,209.1],[585.72,216.42],[589.48,224.13],[594.27,233.32],
  [597.88,240.04],[600.61,245.11],[601.96,247.4],[603.43,249.43],
  [604.68,250.99],[605.36,251.58],[606.05,251.93],[606.63,252.04]
]
const back=[
  [600.14,246.2],[596.15,240.27],
  [589.69,229.54],[584.21,219.79],[580.72,211.86],[576.27,200.32],
  [573.2,189.74],[571.61,184.18],[571.58,182.98],[573,183.18]
]
const encode=p=>p.flat().map(v=>Math.round(v*50))
export function restoreWestTerrace(polygons){
  for(const rings of polygons){
    const r=rings[0]
    const start=r.findIndex((x,i)=>!(i%2)&&x===30061&&r[i+1]===12444)
    if(start<0)continue
    // Fitting Galatos Street's width moved both corners of the return
    // by 56 cm. Keep the unchanged island and lane as hard anchors and
    // pick the closest vertex on each side of that measured arc.
    const at=(x,z,limit=0)=>{
      let best=limit*limit+1,j=-1
      for(let i=start+2;i<r.length;i+=2){
        const d=(r[i]-x)**2+(r[i+1]-z)**2
        if(d<best){best=d;j=i}
      }
      return j
    }
    const lane=at(30000,11559),corner=at(30279,12281,38),end=at(30332,12607,38)
    const island=rings.findIndex(p=>p.length===18&&p[0]===28598&&p[1]===9214)
    if(lane<0||corner<lane||end<corner||island<1)continue
    const block=r.slice(lane,corner+2)
    block.push(...encode([[605.06,245.46],[604.33,244.66],[602.83,241.57],
      [601.25,238.25],[600.27,235.58],[599.6,233.67],[599.43,232.76],[600,231.18]]))
    const dx=r[end]*.02-606.63,dz=r[end+1]*.02-252.04
    const tail=path.slice(-3).map(([x,z],i)=>[x+dx*(i+1)/3,z+dz*(i+1)/3])
    r.splice(start+2,end-start,...encode([...back,...path.slice(1,-3),...tail]))
    rings.splice(island,1)
    rings.push(block)
    return
  }
}

const clamp=t=>Math.max(0,Math.min(1,t))
const smooth=t=>clamp(t)**2*(3-2*clamp(t))
// Follow the intact street spine from 214 m south to the Galatos St
// threshold. The bare-earth estimate dips over 2 m near the corner as
// the filter begins to include the motorway carriageway.
export function westStreet(x,z,h){
  if(z<208||z>260||x<576||x>618)return h
  const u=z+.404*(x-588.2-.498*(z-214))
  const d=(x-588.2-.498*(z-214))*.894
  const y=62.742+.0348*Math.max(0,241.11-u)+.021*smooth((242-u)/9)
  const edge=Math.max(6.89,5.61+.69*Math.max(0,z-232.7))
  const w=smooth((z-208)/8.31)*smooth((260-z)/9.4)*
    smooth((edge+1.82-d)/3.15)*smooth((618-x)/7.07)*smooth((d+9.26)/3.1)
  return h+w*(y-h)
}

export function westPaths(g,b){
  if(Math.abs(b.cx-590)>b.size*.5+30||Math.abs(b.cz-217)>b.size*.5+42)return
  g.fillStyle='#00ff00'
  g.beginPath()
  for(const [x,z] of [...path,[612.18,251.11],[611.2,261.46],[606.12,260.03],...back])g.lineTo(x,z)
  g.fill()
  g.beginPath()
  for(const [x,z] of [[580,182],[603,243],[603,250],[611,246],[607,235],[601,215],[588,181]])g.lineTo(x,z)
  g.fill()
  g.beginPath()
  for(const [x,z] of [[599,242],[608,254],[615,253],[612,250],[606,245]])g.lineTo(x,z)
  g.fill()
}

// Bright magenta patches continue the Nelson St Lightpath connection
// towards Galatos. Keep the bicycle symbols and arrows in the same local
// plane as their thin resin pads.
const pads=[
  [579.58,194.81,.326,.945,3.28,1.95],[585.81,213.02,.373,.928,3.36,1.93],
  [591.62,225.18,.455,.891,4.84,2.17],[597.71,236.59,.483,.876,3.52,1.92],
  [611.86,247.14,.94,-.34,4.87,1.91],[614.19,245.18,-.94,.34,4.71,1.72]
]
export function westResin(b,height,symbol){
  if(Math.abs(b.cx-593)>b.size*.5+26||Math.abs(b.cz-221)>b.size*.5+30)return
  for(const [x,z,tx,tz,length,width] of pads){
    if(!b.covers(x,z))continue
    const at=(u,v)=>{
      const a=x+u*tx+v*tz,c=z+u*tz-v*tx
      return [a,height(a,c)+.011,c]
    }
    const n=Math.ceil(length/.519)
    for(let i=0;i<n;i++)for(let j=0;j<4;j++){
      const a=length*(i/n-.5),c=length*((i+1)/n-.5),l=width*(j*.25-.5),r=l+width*.25
      b.face('resin',0xffffff,at(a,l),at(c,l),at(c,r),at(a,r),[a,l,c,l,c,r,a,r].map(v=>v/2.1))
    }
    symbol(b,x-tx*.484,z-tz*.484,tx,tz,height,.019)
  }
}

// The motorway ramp and the through lanes at Wilkinson Road share one
// set of transverse sections. The original exported merge turns across
// the loading dock then back over the lane divide. LINZ BA32 1000 4512,
// 2024 orthophoto and laser. u runs down the long side of the warehouse.
const c=72.7/Math.hypot(72.7,53.3),s=53.3/Math.hypot(72.7,53.3)
const u=p=>(p.x-5558)*c+(p.z-5417.1)*s
const mix=(a,b,w)=>a+w*(b-a)
const ease=t=>t<0?0:t>=1?1:t*t*(3-2*t)
const branches=[[478029718,49,442380223],[1533831670,208,893637606],[1533831671,55,1747827526]]
// Signed packet spans include both decks, shoulders, endpoints and merges.
function current(fw,[id,n,stamp]){
  const q=fw.routes.get(id)
  if(q?.count!==n)return false
  const bytes=new Uint8Array(fw.data.buffer,fw.data.byteOffset+fw.start+36*q.first,36*n)
  let h=2166136261
  for(const v of bytes)h=Math.imul(h^v,16777619)
  return h>>>0===stamp
}

// Longitudinal controls in metres. Lateral running centre, elevation
// of the asphalt, bank and outside edge of the sealed shoulder.
const ramp=[
  [-46,-8.03,28.91,-.038,-4.4],[-30,-10.15,28.41,-.034,-6.2],
  [-20,-11.19,28.12,-.036,-7.32],[-10,-12.27,27.88,-.041,-8.44],
  [0,-13.17,27.68,-.046,-9.45],[12,-14.12,27.51,-.044,-10.46],
  [24,-14.80,27.405,-.038,-11.2],[30,-15.05,27.39,-.04,-11.5],
  [40,-15.26,27.46,-.04,-12.01],[48,-15.19,27.55,-.038,-12.08],
  [56,-14.97,27.63,-.039,-11.52],[64,-14.59,27.72,-.041,-10.94],
  [72,-14.18,27.83,-.041,-10.34],[80,-13.71,27.89,-.041,-9.68],
  [90,-13.05,27.95,-.043,-8.76],[100,-12.02,27.98,-.045,-7.77]
]
const main=[
  [-10,-25.84,26.8,-.048,-32.6],[0,-26.03,27.05,-.047,-32.76],
  [12,-26.08,27.33,-.048,-32.8],[24,-25.9,27.54,-.045,-32.63],
  [40,-25.37,27.75,-.042,-32.17],[52,-24.77,27.94,-.049,-31.55],
  [64,-23.99,28.07,-.046,-30.82],[72,-23.37,28.17,-.043,-30.27],
  [80,-22.66,28.24,-.042,-29.62],[90.33,-21.68,28.30,-.042,-28.63],
  [100,-20.64,28.33,-.043,-27.64],[112,-19.28,28.34,-.042,-26.4],
  [124,-17.5,28.36,-.041,-24.66],[140,-15,28.39,-.04,-22.32],
  [164,-10.56,28.4,-.04,-18.18]
]

// Cubic through the measured sections with shared endpoint tangent.
function section(rows,x,column=1){
  let j=1
  while(j+1<rows.length&&x>rows[j][0])j++
  const lo=rows[j-1],hi=rows[j],a=rows[j-2]||lo,b=rows[j+1]||hi
  const span=hi[0]-lo[0],t=Math.max(0,Math.min(1,(x-lo[0])/span))
  const m=span*(hi[column]-a[column])/(hi[0]-a[0])
  const n=span*(b[column]-lo[column])/(b[0]-lo[0])
  return mix(lo[column],hi[column],t*t*(3-2*t))+t*(1-t)*(m*(1-t)-n*t)
}
function axis(rows,x){
  const v=section(rows,x),slope=(section(rows,x+.2)-section(rows,x-.2))/.4
  const scale=1/Math.hypot(1,slope)
  return {x:5558+c*x+s*v,z:5417.1+s*x-c*v,nx:(s-c*slope)*scale,nz:-(c+s*slope)*scale,
    bank:section(rows,x,3),y:section(rows,x,2)-.052,
    edge:Math.abs(section(rows,x,4)-v)*scale}
}
function adjust(p,base,w,offset=0){
  p.x=mix(p.x,base.x+offset*base.nx,w)
  p.z=mix(p.z,base.z+offset*base.nz,w)
  p.y=mix(p.y,base.y+offset*base.bank,w)
  p.bank=mix(p.bank,base.bank,w)
  const x=mix(p.nx,base.nx,w),z=mix(p.nz,base.nz,w),d=Math.hypot(x,z)
  p.nx=x/d
  p.nz=z/d
}
function lane(p,width,lanes,w=1){
  p.lane=mix(p.lane,width,w)
  p.half=mix(p.half,lanes*.5*width,w)
}
const width=3.63
const joint=90.33
const hatch=14
// The two faces of the painted central wedge meet at this section. Split
// them at the same normal so that kerbs, bank and walking heights agree
// at every cross-section, including the first four-lane one.
function pair(through,slip,j){
  const x=joint-3.099*j,b=axis(main,x),a=axis(ramp,x)
  const projected=(a.x-b.x)*b.nx+(a.z-b.z)*b.nz
  const delta=mix(projected,2*width,ease((x-66)/(joint-66)))
  const gap=Math.max(0,delta-2*width)
  adjust(through,b,1)
  adjust(slip,b,1,delta)
  // Both banks must agree at the seam beneath the paint.
  const rise=section(ramp,x,2)-.052-slip.y
  const tilt=rise/delta*(1-ease((x-62)/19))
  through.bank+=tilt
  slip.bank+=tilt
  slip.y+=tilt*delta
  lane(through,width,3)
  lane(slip,width,1)
  through.right=b.edge
  through.left=through.half+.5*gap
  slip.right=slip.half+.5*gap
  slip.left=Math.max(2.54,a.edge+projected-delta)
  through.wall&=~2
  slip.wall&=~1
  through.goreL=slip.goreR=-Math.max(.06,gap*.65)
  through.inkL=slip.inkR=ease(j/3)
}
export function fitEllerslie(fw){
  if(!branches.every(b=>current(fw,b)))return
  const [slip,through,both]=branches.map(([id])=>fw.routes.get(id))
  const station=(route,i)=>{
    const k=route.first+i,p=fw.station(k)
    fw.shoulders.set(k,p)
    return p
  }
  for(let j=1;j<slip.count-1-hatch;j++){
    const p=station(slip,j)
    // Redistribute the last 2.2 m before the newly shared cross sections.
    const x=u(p)-2.22*ease((j-16)/18),w=ease((x+46)/25)
    if(!w)continue
    const a=axis(ramp,x)
    adjust(p,a,w)
    lane(p,width,1,ease((x+30)/28))
    p.left=mix(p.left,a.edge,w)
    const right=section(main,x)
    const space=section(ramp,x)-right-1.5*width
    p.right=mix(p.right,Math.max(2.35,.5*(space+p.half)-.275),ease((x-24)/19))
  }
  for(let j=hatch+1;j<through.count;j++){
    const k=through.count-1-j
    const p=fw.station(through.first+k)
    const x=u(p)
    if(x<0)break
    // Keep both coarse terrain triangles below the taper between
    // decks while the shoulder cross-section widens.
    p.clearance=.081*ease(x/4)*ease((29-x)/13)
    const w=ease(x/38),b=axis(main,x)
    adjust(p,b,w)
    lane(p,width,3,w)
    p.right=mix(p.right,b.edge,w)
    p.left=mix(p.left,Math.max(p.half+.51,(section(ramp,x)-section(main,x)+width)*.5-.32),ease((x-22)/21))
    fw.shoulders.set(through.first+k,p)
  }
  for(let j=hatch;j>=0;j--)
    pair(station(through,through.count-j-1),station(slip,slip.count-j-1),j)
  const prior=fw.station(slip.first+slip.count-1)
  for(let j=0;j<both.count;j++){
    const p=station(both,j)
    const x=j?u(p)+.18:joint,w=1-ease((x-108)/52)
    if(!w)break
    const b=axis(main,x)
    adjust(p,b,w,.5*width)
    lane(p,width,4,w)
    p.right=mix(p.right,b.edge+.5*width,w)
    const barrier=-8.66+.105*(x-joint)+.00086*(x-joint)**2
    p.left=mix(p.left,j?barrier-section(main,x)-.5*width:prior.left+1.5*width,w)
  }
  fw.ellerslie=true
}

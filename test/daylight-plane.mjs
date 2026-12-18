import assert from 'node:assert/strict'
import {surfaces} from '../src/wgsl/surfaces/index.js'

// Check each distinct receiver in the WGSL actually selected by the walk.
// Foliage has its own scatter filter, opaque surfaces use the receiver plane.
const receivers=new Set()
for(const variants of Object.values(surfaces)){
  for(const [,parts] of Object.values(variants)){
    const beam=parts.find(source=>source.includes('fn staticBeam('))
    if(!beam)continue
    receivers.add(beam)
    if(beam.includes('let plane =')){
      assert.match(parts.join('\n'),/districtBeam\(sunVisibility, geometryNormal, nonPerturbedNormal\)/)
    }
  }
}
assert(receivers.size>=2)
for(const beam of receivers){
  assert.equal(beam.match(/textureSampleCompareLevel\(worldSunMap,/g)?.length,4)
  assert.doesNotMatch(beam,/dpdx|dpdy/)
}
const planes=[...receivers].filter(s=>s.includes('let plane ='))
assert(planes.length>0&&planes.length<receivers.size)

// CPU reference for the receiver plane in the wide static map. Each
// footprint covers four bilinear compares.
const {abs,min,max,cos,sin,sqrt,floor}=Math
const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0)
const bounded=(x,lo=0,hi=1)=>max(lo,min(x,hi))

// Project the normal by the dual light basis. Compare the reconstructed
// depth change against explicit ray/plane intersection in world space.
for(let i=0;i<1024;i++){
  const yaw=i*2.3951,pitch=i*.1584
  const r=[cos(yaw),0,-sin(yaw)],u=[-sin(yaw)*sin(pitch),cos(pitch),-cos(yaw)*sin(pitch)]
  const light=[sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)]
  const size=[4096>>(i%2),3072>>(i%2)],scale=[432+i%457,332+i%337,-444-i%439]
  const rows=[r,u,light].map((row,k)=>row.map(x=>x/scale[k]))
  const normal=[cos(.73*i),sin(.73*i)*cos(.37*i),sin(.73*i)*sin(.37*i)]
  if(abs(dot(light,normal))<.05)continue
  const plane=rows.map(row=>dot(row,normal)/dot(row,row))
  const delta=[cos(i*1.616),sin(i*.747)].map((x,k)=>x/size[k])
  const displacement=r.map((x,k)=>delta[0]*scale[0]*x+delta[1]*scale[1]*u[k])
  const expected=dot(displacement,normal)/dot(light,normal)
  const depth=-dot(delta,plane)/plane[2]/sqrt(dot(rows[2],rows[2]))
  assert(abs(expected-depth)<1e-11)
}

function aperture(rise){
  const t=bounded((abs(rise)-.022)/.021)
  return 1-t*t*(3-2*t)
}
function pair(f,a){
  const w=f+a*(1-2*f)
  return [[-a*(1-f)**2/max(1-w,1e-5),1-w],[1+a*f*f/max(w,1e-5),w]]
}
function sample(x,y,sx,sy,ns,eave){
  const xs=pair(x,.147*aperture(sx)),ys=pair(y,.114*aperture(sy))
  const margin=h=>max(0,min(abs(h),.086-abs(h)))
  const bias=margin(sx)+margin(sy)
  let mass=0,open=0,width=0
  for(let i=0;i<2;i++)for(let j=0;j<2;j++){
    const [a,wx]=xs[i],[b,wy]=ys[j]
    const dz=bounded(((i-x)*sx+(j-y)*sy-bias)/max(ns,.16),-1.8,.58)
    for(let s=floor(a);s<=floor(a)+1;s++)for(let t=floor(b);t<=floor(b)+1;t++){
      const w=wx*wy*(1-abs(a-s))*(1-abs(b-t))
      mass+=w
      const offset=.023+(s-x)*sx+(t-y)*sy
      const threshold=offset+ns*(813*.000024-dz)
      if(threshold<0)continue
      open+=w
      // A horizontal overhang extends d=0..eave along the wall normal.
      // Integrate only where it casts on the wall *below* its fixing.
      width+=w*bounded(1-max(threshold,offset)/eave)
    }
  }
  assert(abs(mass-1)<2e-12)
  return [open,width]
}
function sweep(ns,az,q,n,eave=.14){
  const spread=sqrt(1-ns*ns)
  const sx=cos(az)*spread*764/(q?4096:2048),sy=sin(az)*spread*632/(q?3072:1536)
  let darkest=1,open=0,width=0
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const [light,equivalent]=sample((i+.5)/n,(j+.5)/n,sx,sy,ns,eave)
    darkest=min(darkest,light)
    open+=light
    width+=equivalent
  }
  return {darkest,mean:open/n**2,width:width/n**2}
}
for(const q of [0,1]){
  for(const ns of [.3,.33,.36,.39,.46,.55,.61,.75,.94,.99])
    for(const az of [0,.31,.65,.94,1.3,1.54,-1.95])
      assert(sweep(ns,az,q,21).darkest>.9999)
  assert(sweep(.23,.34,q,29).mean>.99)
  const wall=sweep(.39,1.54,q,51)
  assert(wall.width>(q?.57:.46))
  assert(sweep(.39,1.54,q,21,.088).width>(q?.39:.31))
  console.log('Wide shadow',q?'4096×3072':'2048×1536',wall)
}

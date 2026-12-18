// node test/road-ink.mjs
// Compare sampled lane paint with the exact area cut by an infinite
// strip. No device, render or pixel snapshots are needed.
import assert from 'node:assert/strict'
import {finishSources} from './wgsl-finish.mjs'

const variants=finishSources('Auckland roads')
for(const {fragment} of variants){
  assert.equal(fragment.match(/textureGather\(2, mapMap, mapSampler/g)?.length,4)
  assert.match(fragment,/let cell = \(floor\(grid\) \+ 1f\) \/ size/)
  assert.match(fragment,/stroke \+ coarse \* stripeCorrection/)
  assert.match(fragment,/select\(1f, 1f - sharp, scene\.focusPatch\.z > 0f\)/)
  assert.match(fragment,/if \(reach >= 16f\)/)
}
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const mix=(a,b,t)=>a+(b-a)*t

// Projecting a box on the line normal gives a trapezoidal distribution.
// Integrate it once for the source texel and once for the screen pixel.
function coverage(t,width,x,y){
  const a=Math.max(Math.abs(x),Math.abs(y)),b=Math.max(1e-7,Math.min(Math.abs(x),Math.abs(y)))
  function area(d){
    const s=d+(a+b)*.5
    if(s<=0)return 0
    if(s<b)return s*s/(2*a*b)
    if(s<a)return (s-.5*b)/a
    return s<a+b?1-(a+b-s)**2/(2*a*b):1
  }
  return area(t+.5*width)-area(t-.5*width)
}

// Scalar CPU equivalent of the four WGSL gathers and stripeCorrection.
function fit(tex,u,v,dx,dy,blue){
  if(blue<=.012||blue>=.998||dy>=4)return clamp(blue*1.163)
  let m=0,mx=0,my=0,xx=0,yy=0,xy=0
  for(let i=-1;i<=2;i++)for(let j=-1;j<=2;j++){
    const w=tex(i,j)*clamp(2-Math.abs(i-u))*clamp(2-Math.abs(j-v))
    m+=w;mx+=w*i;my+=w*j;xx+=w*i*i;yy+=w*j*j;xy+=w*i*j
  }
  m=Math.max(m,.001)
  const cx=mx/m,cy=my/m
  xx-=mx*cx;yy-=my*cy;xy-=mx*cy
  const gap=Math.hypot(yy-xx,2*xy),variance=Math.max(.001,xx+yy)
  let nx=yy>xx?gap+yy-xx:-2*xy,ny=yy>xx?-2*xy:gap+xx-yy
  const d=Math.max(.00001,Math.hypot(nx,ny))
  nx/=d;ny/=d
  const across=Math.abs((cx-u)*nx+(cy-v)*ny),along=Math.abs((cx-u)*ny-(cy-v)*nx)
  const width=m*Math.max(Math.abs(nx),Math.abs(ny))*1.043/3
  const f=Math.hypot(.32,dx*nx,dy*ny)
  const ink=Math.min(width/f,clamp((.5*(width+f)-across)/f))
  let w=smooth(.09,.345,gap/variance)*smooth(.5,1.24,(variance+gap)/m)
  w*=(1-smooth(.45,.93,along))*(1-smooth(1.12,1.91,f))*(1-smooth(4,16,dy*dy))
  w*=smooth(.012,.072,blue)*(1-smooth(.91,.998,blue))
  return mix(clamp(blue*1.163),ink,w)
}

// Integrate the source along the major axis before filtering, like
// the anisotropic sampler. The test uses a fixed screen-aligned view.
function sample(u,v,t,nx,ny,width,dx,dy){
  const tex=(i,j)=>Math.round(255*coverage(t+(i-u)*nx+(j-v)*ny,width,nx,ny))/255
  const line=j=>mix(tex(0,j),tex(1,j),u)
  let blue=0
  const taps=Math.ceil(dy)
  for(let i=0;i<taps;i++){
    const q=v+dy*((i+.5)/taps-.5),j=Math.floor(q)
    blue+=mix(line(j),line(j+1),q-j)/taps
  }
  return [clamp(blue*1.163),fit(tex,u,v,dx,dy,blue),tex,blue]
}

function test(size,footprint,aspect){
  const scale=size/124,dx=scale*footprint,dy=dx*aspect
  let oldError=0,newError=0,wing=0,blur=0,tests=0,stepping=0
  for(const paint of [.104,.112,.21,.324])for(let step=0;step<32;step++){
    const angle=(step+.5)*Math.PI/64,nx=Math.cos(angle),ny=Math.sin(angle)
    const width=scale*paint
    for(let phase=0;phase<16;phase++){
      const u=phase/16,v=phase*5%16/16
      const limit=.5*(width+dx*nx+dy*ny)+1
      for(let k=-24;k<=24;k++){
        const t=limit*k/24
        const [before,after,tex,blue]=sample(u,v,t,nx,ny,width,dx,dy)
        const target=coverage(t,width,dx*nx,dy*ny)
        assert(after>=0&&after<=1)
        oldError+=(before-target)**2
        newError+=(after-target)**2
        if(target<.001){wing+=after;blur+=before}
        // Both limits of a texel transition must agree for an identical
        // source and derivative footprint when the camera moves.
        if(phase===0){
          const prev=fit((i,j)=>tex(i-1,j),1,v,dx,dy,blue)
          stepping=Math.max(stepping,Math.abs(after-prev))
        }
        tests++
      }
    }
  }
  console.log(size,tests,'RMS',Math.sqrt(oldError/tests).toFixed(4),Math.sqrt(newError/tests).toFixed(4),
    'spill ratio',(wing/blur).toFixed(3),'transition',stepping.toPrecision(2))
  assert(newError<.72*oldError)
  assert(wing<.88*blur)
  assert(stepping<1e-6)
}
test(1536,.031,5)
test(576,.061,5)
test(288,.073,4)
test(192,.19,4)

// Follow a stripe along its tangent so the true coverage never changes.
// Also compare the same point on both sides of a 2 m padded tile edge.
const fract=x=>x-Math.floor(x)
function motion(from,to,footprint,aspect){
  let wobble=0,oldWobble=0,seam=0,oldSeam=0
  for(const paint of [.104,.21])for(let a=0;a<32;a++){
    const nx=Math.cos(a*Math.PI/32),ny=Math.sin(a*Math.PI/32)
    for(const t of [0,.375,.5,.75]){
      function at(x,z,size){
        const scale=size/124,dx=scale*footprint,width=paint*scale
        return sample(fract(x*scale-.5),fract(z*scale-.5),t*width,nx,ny,width,dx,dx*aspect)
      }
      let last,ink
      for(let k=0;k<96;k++){
        const delta=k/32*124/to
        const [before,after]=at(2.13+ny*delta,2.47-nx*delta,to)
        if(k){wobble+=(ink-after)**2;oldWobble+=(last-before)**2}
        last=before;ink=after
        const z=2+(k+.5)*120/96
        const [a,b]=at(122,z,from),[c,d]=at(2,z,to)
        seam+=(b-d)**2;oldSeam+=(a-c)**2
      }
    }
  }
  console.log(from,to,'wobble ratio',Math.sqrt(wobble/oldWobble).toFixed(3),
    'seam ratio',Math.sqrt(seam/oldSeam).toFixed(3))
  assert(wobble<=oldWobble*1.02)
  assert(seam<oldSeam)
}
motion(1536,576,.061,5)
motion(768,288,.061,5)
motion(2048,768,.061,5)
motion(576,192,.19,4)
motion(1536,576,.042,12)

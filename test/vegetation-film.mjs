// node test/vegetation-film.mjs [--gpu]
// Compare the angular sky return with direct integration over the
// directions visible to the leaf. --gpu also samples the emitted WGSL.
import assert from 'node:assert/strict'
import {finishSources} from './wgsl-finish.mjs'

const variants=['blade','lamina'].flatMap(key=>finishSources('Auckland vegetation '+key))
const source=variants[0].fragment.match(/fn leafCap\([\s\S]*?\n}/)[0]
assert.equal(variants.length,6)
for(const {fragment} of variants){
  assert(fragment.includes(source))
  assert(fragment.includes('openSky = min(openSky, 1f - path.z)'))
  assert(fragment.includes('2f * beam.w'))
  assert(fragment.includes('0.274f, scene.sunVector.y'))
}

const width=32,height=149
const fragment=`
${source}
@group(0) @binding(1) var<uniform> steps: vec4f;
@fragment
fn main(@builtin(position) p: vec4f) -> @location(0) vec4f {
    let c = p.x / steps.x;
    let u = 2f * p.y / steps.y - 1f;
    let v = c * u + sqrt((1f - c * c) * (1f - u * u)) * cos(steps.z * p.y);
    return vec4f(3f * leafCap(c, u, v, 0f), 3f * leafCap(c, u, v, 0.5f),
        3f * leafCap(c, u, v, 1f), 1f);
}
`
const turn=2.39996323
let result
if(process.argv.includes('--gpu')){
  const {probe}=await import('./webgpu-probe.mjs')
  result=await probe('foldedIron',async({code,fragment,width,height,turn})=>{
    const {target,onDevice}=await import('./webgpu-target.mjs')
    return onDevice(async device=>{
      const block={binding:1,byteLength:16,fields:[{offset:0,name:'steps'}]}
      const vertex=code.foldedIron.vertex
      const render=target(device,{vertex,fragment,block,textures:[]},width,height,{})
      return Array.from(await render({steps:[width,height,turn,0]}))
    })
  },{fragment,width,height,turn})
}

function cap(c,ny,vy,wet){
  const x=1-c
  const energy=.0316+.0017*wet+x**3*(.108+.070*wet+x*(.060-.008*wet))
  const axis=ny+(.77+(2.4+.5*wet)*x)*(c*ny-vy)
  const t=Math.max(0,Math.min(1,axis*.5+.5)),tail=.134-.052*wet
  return energy*((1-tail)*t*t*(3-2*t)+tail*(.5+.5*ny))
}

// Fibonacci quadrature on the front hemisphere of a flat facet.
// The half-power angle of the direct lobe sets the GGX width.
const n=8192
const array=fn=>Float64Array.from({length:n},(_,i)=>fn(i))
const z=array(i=>(i+.5)/n)
const x=array(i=>Math.sqrt(1-z[i]**2)*Math.cos(turn*i))
const y=array(i=>Math.sqrt(1-z[i]**2)*Math.sin(turn*i))
function irradiance(c,wet){
  const cut=2**(-2/(36+39*wet)),a2=(1-cut)/(Math.SQRT2-cut)
  const cosV=Math.sqrt(a2+(1-a2)*c*c)
  return array(i=>{
    const l=z[i],half=Math.sqrt(.5*(1+l*c+x[i]*Math.sqrt(1-c*c)))
    const nh=(l+c)/(2*half),fresnel=.036+.964*(1-half)**5
    const cosL=Math.sqrt(a2+(1-a2)*l*l)
    const smith=.5/(l*cosV+c*cosL)
    const distribution=a2/(Math.PI*(1+(a2-1)*nh*nh)**2)
    return 2*Math.PI/n*l*distribution*smith*fresnel
  })
}
let gpuError=0
for(const wet of [0,.5,1]){
  let mse=0,max=0
  for(let i=0;i<width;i++){
    const c=(i+.5)/width,q=irradiance(c,wet)
    assert.equal(cap(c,-1,-c,wet),0)
    for(let j=0;j<height;j++){
      const ny=2*(j+.5)/height-1,r=Math.sqrt(1-ny*ny)
      const ux=r*Math.cos(turn*(j+.5)),uy=r*Math.sin(turn*(j+.5))
      const vy=ny*c+Math.sqrt(1-c*c)*ux
      let sum=0
      for(let k=0;k<n;k++)if(ux*x[k]+uy*y[k]+ny*z[k]>0)sum+=q[k]
      const value=cap(c,ny,vy,wet)
      if(result)gpuError=Math.max(gpuError,Math.abs(result[(j*width+i)*4+2*wet]-765*value))
      assert(value>=0&&value<.27)
      mse+=(value-sum)**2
      max=Math.max(max,Math.abs(value-sum))
    }
  }
  const rms=Math.sqrt(mse/(width*height))
  console.log({wet,directions:width*height,rms,max})
  assert(rms<.006&&max<.075)
}
if(result){
  console.log({gpuError})
  assert(gpuError<.63)
}

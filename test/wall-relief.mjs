// node test/wall-relief.mjs
import assert from 'node:assert/strict'
import {weatherSkin} from '../src/auckland/architecture-panelling.js'
import {boardHorizon,plasterRelief} from '../src/wgsl/surfaces/street-frag.wgsl.js'
import {finishSources} from './wgsl-finish.mjs'

for(const {fragment} of finishSources('clapboards'))assert(fragment.includes(boardHorizon))
assert.equal(finishSources('lamp curvature').filter(({fragment})=>fragment.includes(plasterRelief)).length,2)

// Intersect the actual weatherboard step. Use the emitted UV interval
// to recover the course and the quantized normal for the GPU fixture.
function section(cover,old){
  let pitch,lip
  weatherSkin({quality:1,face(mat,tint,a,b,c,d,uv){
    if(mat!=='siding'||pitch)return
    assert(Math.abs(uv[0]*21-.199)<1e-6&&Math.abs(uv[6]*21-.92)<1e-6)
    pitch=d[1]-a[1]
    lip=a[2]-d[2]
  }},{salt:39,old,material:'siding',wallCourse:cover},0,3,0,3.3,0xf2e6d0,[],()=>1)
  assert(Math.abs(lip-(old?.018:.019))<1e-6)
  const length=Math.hypot(pitch,lip)
  const up=Math.round(127*lip/length),out=Math.round(127*pitch/length)
  const lean=up/out
  assert(pitch*lean>.014&&pitch*lean<.023)
  return lean
}
const tilts=[section(.111,false),section(.1524,true),section(.185,true),section(.203,false)]
const pixels=256,cases=[]
for(const m of tilts)for(const [angle,span] of [[0,.014],[.48,.007],[1.21,.078],[1.484,.35]]){
  const sun=Math.sin(angle)
  const scale=1/Math.hypot(1,m)
  const facing=(Math.cos(angle)+sun*m)*scale
  cases.push({angle,span,m,slope:[span,m*scale,sun,facing]})
}

// A simulated luminance ramp on a tilted patch, including a reflected
// and a singular projection. The derivatives are taken by the GPU.
const fragment=`
${boardHorizon}
${plasterRelief}
@group(0) @binding(1) var<uniform> setting: vec4f;
@fragment
fn main(@builtin(position) p: vec4f) -> @location(0) vec4f {
    let t = p.x / ${pixels}f;
    let light = boardHorizon(t, setting.x, setting.y, setting.z, setting.w);
    var steps = array<vec4f,4>(
        vec4f(2f,0f,0f,2f), vec4f(-4f,2f,0.5f,1f),
        vec4f(1f,-2f,3f,1f), vec4f(0f,0f,0f,0f));
    let q = steps[u32(p.y * 0.5f)];
    let metres = 0.001f * (p.x * q.xy + p.y * q.zw);
    let value = dot(metres, vec2f(24f, -17f));
    let s = vec3f(metres, 0f);
    let normal = plasterRelief(vec3f(0f, 0f, 1f), dpdx(s), dpdy(s), vec2f(dpdx(value), dpdy(value)), 1f);
    return vec4f(light, 0.5f + normal.xy);
}
`
const {probe}=await import('./webgpu-probe.mjs')
// Reuse just the existing fullscreen triangle and small readback target.
const result=await probe('foldedIron',async({code,fragment,pixels,cases})=>{
  const {target,onDevice}=await import('./webgpu-target.mjs')
  return onDevice(async device=>{
    const block={binding:1,byteLength:16,fields:[{offset:0,name:'slope'}]}
    const vertex=code.foldedIron.vertex
    const render=target(device,{vertex,fragment,block,textures:[]},pixels,8,{})
    const rows=[]
    for(const sample of cases)rows.push(Array.from(await render(sample)))
    return rows
  })
},{fragment,pixels,cases})

// Directly average 512 vertical subpixel rays. The horizon at each
// position clips a cosine-weighted arc above the board's front face.
let sunError=0,skyError=0
for(const [i,{m,span,angle}] of cases.entries()){
  const data=result[i]
  for(let x=0;x<pixels;x++){
    let sky=0,sun=0
    for(let k=0;k<512;k++){
      const t=((x+.5)/pixels+span*((k+.5)/512-.5)+1)%1
      const horizon=Math.atan2(1-t,t*m)
      sky+=(1+Math.sin(horizon-Math.atan(m)))*.5
      if(angle<horizon)sun++
    }
    skyError=Math.max(skyError,Math.abs(data[x*4]-255*sky/512))
    sunError=Math.max(sunError,Math.abs(data[x*4+1]-255*sun/512))
  }
  const length=.0065/Math.hypot(1,.0065*Math.hypot(24,17)*Math.sqrt(7.25))
  const plane=Array.from({length:8},(_,j)=>data[4*j*pixels+2])
  assert.equal(plane.filter(v=>Math.abs(v-127.5)<1).length,2)
  for(let j=0;j<8;j++){
    const d=Math.abs(plane[j]-127.5)<1?0:length
    for(let x=0;x<pixels;x++){
      const offset=4*(x+j*pixels)
      assert(Math.abs(data[offset+2]-255*(.5-24*d))<.7)
      assert(Math.abs(data[offset+3]-255*(.5+17*d))<.7)
    }
  }
}
assert(sunError<1.1&&skyError<1.1)
console.log({courses:pixels*cases.length,plaster:pixels*cases.length*8,skyError,sunError})

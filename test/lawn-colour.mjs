// node test/lawn-colour.mjs
// Read pixels from the actual WGSL used on residential sections and berms.
import assert from 'node:assert/strict'
import {finishSources} from './wgsl-finish.mjs'
import {lawnColour,lawnCycle} from '../src/wgsl/surfaces/ground-functions.wgsl.js'
import {probe} from './webgpu-probe.mjs'

const roads=finishSources('Auckland roads').filter(({fragment})=>fragment.includes('turfSurface('))
assert(roads.length&&roads.every(({fragment})=>fragment.includes(lawnColour)))
const width=128,height=32
const fragment=`
${lawnCycle}
${lawnColour}
@group(0) @binding(1) var<uniform> conditions: vec4f;
@fragment
fn main(@builtin(position) p: vec4f) -> @location(0) vec4f {
    let light = p.x / ${width}f;
    let wear = p.y / ${height}f;
    let heat = lawnCycle(conditions.x).x;
    let grass = vec3f(0.47f, 0.43f, 0.12f) * light;
    let colour = lawnColour(grass, heat, heat, conditions.y, wear, conditions.z, conditions.w);
    return vec4f(colour, dot(grass, vec3f(0.2126f, 0.7152f, 0.0722f)));
}
`
const cases={
  lawn:[48,0,-.21,1], straw:[48,0,.14,1], winter:[231,0,.14,1],
  unset:[48,0,0,0], rejected:[48,0,.14,0], watered:[48,1,0,0]
}
const rows=await probe('foldedIron',async({code,fragment,width,height,cases})=>{
  const {target,onDevice}=await import('./webgpu-target.mjs')
  return onDevice(async device=>{
    const vertex=code.foldedIron.vertex
    const block={binding:1,byteLength:16,fields:[{offset:0,name:'conditions'}]}
    const render=target(device,{vertex,fragment,block,textures:[]},width,height,{})
    const data={}
    for(const [key,conditions] of Object.entries(cases))data[key]=Array.from(await render({conditions}))
    return data
  })
},{fragment,width,height,cases})

assert.deepEqual(rows.unset,rows.rejected,'unsupported colour should have no influence')
let error=0
for(const row of Object.values(rows)){
  for(let i=0;i<row.length;i+=4){
    const luma=row[i]*.2126+row[i+1]*.7152+row[i+2]*.0722
    error=Math.max(error,Math.abs(luma-row[i+3]))
    if(i>=4&&i%(4*width))assert(luma>=row[i+3-4]-.51)
  }
}
assert(error<=1,'the local hue adjustment should preserve linear luminance within rounding')
for(let x=width/2;x<width;x++){
  const i=x*4,j=i+4*width*(height-1)
  assert(rows.lawn[i]<rows.straw[i]&&rows.lawn[i+1]>rows.straw[i+1])
  assert(rows.winter[i]<rows.straw[i]&&rows.watered[i]<rows.unset[i])
  assert(rows.straw[i]-rows.lawn[i]>rows.straw[j]-rows.lawn[j],'less grass visible over worn soil')
}
console.log({variants:roads.length,pixels:width*height*Object.keys(rows).length,error})

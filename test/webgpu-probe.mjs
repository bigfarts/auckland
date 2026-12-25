// Exercise the same WGSL functions as scene materials and film passes with small,
// deterministic input textures. No downloaded shader library or build step.
import {fileURLToPath} from 'node:url'
import {waveField,waveHeight,waveSlopes} from '../src/wgsl/waves.wgsl.js'
import {contactLight,depthNormal} from '../src/wgsl/contact-light.wgsl.js'
import {filmCurve,lensDetail,viewDepth} from '../src/wgsl/film.wgsl.js'
import {sheetJoin} from '../src/wgsl/surfaces/street-functions.wgsl.js'
import {lawnCycle} from '../src/wgsl/surfaces/ground-functions.wgsl.js'
import {surfaceImprint} from '../src/wgsl/surfaces/groundtexture-functions.wgsl.js'
import {ribSlope} from '../src/wgsl/surfaces/facades-frag.wgsl.js'

import {contactSun,filteredSun,vogelDiskSample,interleavedGradientNoise} from '../src/wgsl/surfaces/light-functions.wgsl.js'

const vertex=/* wgsl */`
@vertex
fn main(@builtin(vertex_index) index: u32) -> @builtin(position) vec4f {
  let x = select(-1.0, 3.0, index == 1u);
  let y = select(1.0, -3.0, index == 2u);
  return vec4f(x, y, 0.5, 1.0);
}
`

function water(){
  const fragment=/* wgsl */`
struct Sea {
  isChoppy: u32,
  weatherMode: f32,
  windVector: vec2f,
  time: f32,
}
@group(0) @binding(1) var<uniform> scene: Sea;
@group(1) @binding(32) var spectrum: texture_2d_array<f32>;
@group(1) @binding(33) var spectrumSampler: sampler;

${waveField}
${waveHeight}
${waveSlopes}

// Encode the two slope components and height around neutral grey.
@fragment
fn main(@builtin(position) pixel: vec4f) -> @location(0) vec4f {
  let centre = vec2f(textureDimensions(spectrum, 0)) * 0.5;
  let p = (pixel.xy - centre) * 0.185;
  let h = displacement(p, 0.0);
  let slope = ripples(wavetrain(p), 0.0, 1.0).xy;
  return vec4f(vec2f(0.5) + slope, 0.5 + 3.0 * h, 1.0);
}
`
  const block={binding:1,byteLength:24,fields:[
    {name:'isChoppy',offset:0,type:'u32'},
    {name:'weatherMode',offset:4},
    {name:'windVector',offset:8},
    {name:'time',offset:16}
  ]}
  return {vertex,fragment,block,textures:[{name:'spectrum',binding:32,sampler:33}]}
}

function contact(samples){
  const fragment=/* wgsl */`
const sampleCount: i32 = ${samples};

struct Camera {
  travelFrame: u32,
  linearOutput: u32,
  pixel: vec2f,
  span: vec2f,
  clip: vec2f,
  region: vec4f,
  light: vec3f,
  solarFlux: vec3f,
  viewToSun: mat4x4f,
}
@group(0) @binding(1) var<uniform> u: Camera;
@group(1) @binding(32) var frame: texture_2d<f32>;
@group(1) @binding(33) var frameSampler: sampler;
@group(1) @binding(34) var depth: texture_2d<f32>;
@group(1) @binding(35) var depthSampler: sampler;
@group(1) @binding(40) var canopy: texture_depth_2d;
@group(1) @binding(41) var canopySampler: sampler_comparison;

${viewDepth}

// The test writes perspective depths quantised to 24 bits into R32Float.
// Read at level zero so discontinuities stay sharp inside the ray loop.
fn positionAt(uv: vec2f) -> vec3f {
  let z = viewDistanceAt(textureSampleLevel(depth, depthSampler, uv, 0.0).r, u.clip);
  let screen = uv * u.region.zw + u.region.xy - vec2f(0.5);
  return vec3f(screen * u.span, 1.0) * z;
}

${depthNormal}
${contactLight}

@fragment
fn main(@builtin(position) pixel: vec4f) -> @location(0) vec4f {
  let uv = pixel.xy * u.pixel;
  let angle = 6.283185 * fract(pixel.y * 0.61803399);
  return vec4f(contactGain(uv, positionAt(uv), angle), 1.0);
}
`
  // The calibrated wall subtends 1.536 m at 2 m. Every sun projection
  // lands at the centre of one fully lit comparison texel.
  const block={binding:1,byteLength:144,fields:[
    {name:'travelFrame',offset:0,type:'u32'},
    {name:'linearOutput',offset:4,type:'u32'},
    {name:'pixel',offset:8,value:[1/512,1/128]},
    {name:'span',offset:16,value:[.768,.192]},
    {name:'clip',offset:24,value:[.072,19700]},
    {name:'region',offset:32,value:[0,0,1,1]},
    {name:'light',offset:48},
    {name:'solarFlux',offset:64},
    {name:'viewToSun',offset:80,value:[0,0,0,0, 0,0,0,0, 0,0,0,0, .5,.5,.5,1]}
  ]}
  const textures=[
    {name:'frame',binding:32,sampler:33},
    {name:'depth',binding:34,sampler:35},
    {name:'canopy',binding:40,sampler:41,comparison:true}
  ]
  return {vertex,fragment,block,textures}
}

// Cover the same soft shadow code as the house and ground materials.
// One shadow texel spans 15.14 mm. Sample the receiver at 1/4 texel.
// Integrate the changing solar-disc angle across 32 camera samples.
function penumbra(){
  const fragment=/* wgsl */`
struct Sun {
  solarDisc: vec4f,
}
@group(0) @binding(1) var<uniform> scene: Sun;
@group(1) @binding(32) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(33) var directionalShadowMapSampler: sampler_comparison;
struct Receiver {
  vViewPosition: vec3f,
  position: vec4f,
}
var<private> fragmentIn: Receiver;
${vogelDiskSample}
${interleavedGradientNoise}
${contactSun}
${filteredSun}
@fragment
fn main(@builtin(position) pixel: vec4f) -> @location(0) vec4f {
  fragmentIn = Receiver(vec3f(0, 0, 4), pixel);
  let uv = vec2f(pixel.x / 512.0, 0.5 + (pixel.y-0.5)/128.0);
  let z = 0.75 + (uv.y-0.5) * scene.solarDisc.w;
  let v = filteredSun(vec2f(128), 1.0, -0.00882 / scene.solarDisc.y, vec4f(uv, z, 1.0));
  return vec4f(v, v, v, 1.0);
}
`
  const block={binding:1,byteLength:16,fields:[{name:'solarDisc',offset:0}]}
  return {vertex,fragment,block,textures:[{name:'directionalShadowMapTexture',binding:32,sampler:33,comparison:true}]}
}

function foldedIron(){
  const fragment=/* wgsl */`
struct CrossSection {
  span: f32,
}
@group(0) @binding(1) var<uniform> section: CrossSection;
${sheetJoin}
${ribSlope}
@fragment
fn main(@builtin(position) pixel: vec4f) -> @location(0) vec4f {
  let phase = (pixel.x - 380.0) / 190.0;
  let slope = ribSlope(phase, section.span / 190.0);
  return vec4f(0.5 + slope * 0.3, 0.0, 0.0, 1.0);
}
`
  const block={binding:1,byteLength:4,fields:[{name:'span',offset:0}]}
  return {vertex,fragment,block,textures:[]}
}

// Isolate the local colour transfer with exactly the scene's WGSL.
function groundImprint(){
  const fragment=/* wgsl */`
struct Survey {
  flightArea: vec4f,
  turfCalendar: f32,
  lawn: u32,
  amount: f32,
  pitch: f32,
}
@group(0) @binding(1) var<uniform> scene: Survey;
@group(1) @binding(32) var flightPhoto: texture_2d<f32>;
@group(1) @binding(33) var flightPhotoSampler: sampler;
${lawnCycle}
${surfaceImprint}
@fragment
fn main(@builtin(position) pixel: vec4f) -> @location(0) vec4f {
  let p = pixel.xy * 0.075;
  let gain = surfaceImprint(p, vec2f(scene.pitch,0), vec2f(0,scene.pitch), scene.lawn != 0u, scene.amount);
  return vec4f(0.5 * gain, 1);
}
`
  const block={binding:1,byteLength:32,fields:[{name:'flightArea',offset:0},{name:'turfCalendar',offset:16},
    {name:'lawn',offset:20,type:'u32'},{name:'amount',offset:24},{name:'pitch',offset:28}]}
  return {vertex,fragment,block,textures:[{name:'flightPhoto',binding:32,sampler:33}]}
}

function cameraRamp(){
  const fragment=/* wgsl */`
struct Response {
  twilightResponse: f32,
}
@group(0) @binding(1) var<uniform> u: Response;
${filmCurve}
${lensDetail}

@fragment
fn main(@builtin(position) pixel: vec4f) -> @location(0) vec4f {
  let light = vec3f(exp2((pixel.x - 0.5) / 16.0 - 12.0));
  let base = printLight(light, false);
  let hdr = printLight(light, true);
  let black = vec3f(0.015625);
  let gain = 0.5 * log2((hdr + black) / (base + black));
  if (pixel.y < 1.0) { return vec4f(encodeDisplay(base), gain.x); }
  if (pixel.y < 2.0) { return vec4f(0.25 * hdr, base.x); }
  let mid = vec3f(0.5);
  let detail = resolveDetail(mid, mid - vec3f(0.02), 0.554);
  let edge = resolveDetail(mid, vec3f(0.0), 0.554);
  let flat = resolveDetail(mid, mid, 0.554);
  return vec4f(32.0 * (vec3f(detail.x, edge.x, flat.x) - mid), 1.0);
}
`
  const block={binding:1,byteLength:4,fields:[{name:'twilightResponse',offset:0}]}
  return {vertex,fragment,block,textures:[]}
}

export function shaders(prefix=''){
  const cases={water,contact6:()=>contact(6),contact12:()=>contact(12),contact16:()=>contact(16),foldedIron,penumbra,cameraRamp,groundImprint}
  const result={}
  for(const [name,make] of Object.entries(cases))if(name.startsWith(prefix))result[name]=make()
  if(!Object.keys(result).length)throw Error('Unknown WebGPU probe '+prefix)
  return result
}

// Intercept all probe requests, including the secure origin needed by
// WebGPU on a fresh blank page. No city assets or local server needed.
export async function probe(prefix,run,args={}){
  const code=shaders(prefix)
  const {chromium}=await import('playwright-core')
  const browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist']})
  try{
    const page=await browser.newPage()
    const host='https://probe.test'
    await page.route('**/*',route=>{
      const {origin,pathname}=new URL(route.request().url())
      if(origin!==host)return route.abort()
      if(pathname==='/test/')return route.fulfill({contentType:'text/html',
        body:'<!doctype html><link rel="icon" href="data:,">'})
      if(!['/test/webgpu-target.mjs','/src/webgpu/read-pixels.js'].includes(pathname))return route.abort()
      return route.fulfill({contentType:'application/javascript',path:fileURLToPath(new URL('..'+pathname,import.meta.url))})
    })
    await page.goto(host+'/test/')
    return await page.evaluate(run,{...args,code})
  }finally{await browser.close()}
}

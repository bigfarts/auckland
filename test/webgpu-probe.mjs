// The checked fixture runs without shader tools. After changing these
// shader inputs or the production translator, regenerate it from the
// project root using node test/webgpu-probe.mjs --update.
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {gzipSync} from 'node:zlib'
import {readLibrary,sourceKey} from '../src/webgpu/programs.js'
import {contactLight} from '../src/contact-light.js'
import {depthGLSL} from '../src/resolve.js'
import {n} from '../src/auckland/wave-spectrum.js'
import {waveSurface,seaNormals} from '../src/auckland/water-motion.js'

const vertex=`#version 300 es
out vec2 uv0;
void main(){
  uv0=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
  gl_Position=vec4(2.*uv0-1.,0.,1.);
}`

const water=`#version 300 es
precision highp float;
${waveSurface}
${seaNormals}
float weather(vec2 p){return .5;}
layout(location=0) out vec4 pixel;
void main(){
  vec2 p=(gl_FragCoord.xy-${n/2}.)*.185;
  float h=displacement(p,0.);
  vec2 slope=ripples(wavetrain(p),.0,1.).xy;
  pixel=vec4(.5+slope,.5+3.*h,1.);
}`
const contact=samples=>`#version 300 es
precision highp float;
#define SAMPLES ${samples}
#define texture2D texture
in vec2 uv0;
uniform highp sampler2D depth;
uniform sampler2D frame;
uniform highp sampler2DShadow canopy;
uniform bool travelFrame,linearOutput;
uniform vec3 solarFlux,light;
const mat4 viewToSun=mat4(vec4(0.),vec4(0.),vec4(0.),vec4(.5,.5,.5,1.));
const vec2 pixel=vec2(1./512.,1./128.);
const vec2 span=vec2(.768,.192);
const vec4 region=vec4(0.,0.,1.,1.);
const vec2 clip=vec2(.072,19700.);
layout(location=0) out vec4 colour;
${depthGLSL}
vec3 positionAt(vec2 uv){
  return vec3((uv-.5)*span,1.)*viewDistanceAt(texture(depth,uv).r,clip);
}
${contactLight}
void main(){
  float angle=6.283185*fract(gl_FragCoord.y*.61803399);
  vec3 shade=contactGain(positionAt(uv0),angle);
  colour=vec4(shade,1.);
}`

const plainVertex=`#version 300 es
void main(){
  vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
  gl_Position=vec4(p,0.,1.);
}`
const fragments={water,contact6:contact(6),contact12:contact(12),contact16:contact(16)}


const fixture=new URL('./webgpu-probes.txt',import.meta.url)
const names=Object.keys(fragments)
const id=i=>String(i).padStart(3,'0')
const triangle=name=>name==='water'?plainVertex:vertex
const key=name=>sourceKey(triangle(name))+'-'+sourceKey(fragments[name])

function regenerate(){
  const dir=mkdtempSync(join(tmpdir(),'auckland-probe-'))
  try{
    const out=join(dir,'programs')
    writeFileSync(join(dir,'manifest.json'),JSON.stringify(names.map((_,i)=>[id(i)])))
    for(const [i,name] of names.entries()){
      writeFileSync(join(dir,id(i)+'.vert'),triangle(name))
      writeFileSync(join(dir,id(i)+'.frag'),fragments[name])
    }
    const args=['-B','scripts/auckland/wgsl/build.py','--captures',dir,'--out',out]
    if(process.env.AKL_WGSL_CHECKER)args.push('--validator',process.env.AKL_WGSL_CHECKER)
    execFileSync('python3',args,{stdio:'inherit'})
    const rows=JSON.parse(readFileSync(join(out,'manifest.json')))
    const data={}
    for(const [i,name] of names.entries()){
      const row=rows.find(r=>r.key===key(name))
      if(!row)throw Error('Missing generated probe '+name)
      const source=kind=>readFileSync(join(out,row.id+'.'+kind+'.wgsl'),'utf8')
      data[name]={key:row.key,vertex:source('vert'),fragment:source('frag'),
        block:row.frag.block,textures:row.frag.textures}
    }
    const bytes=gzipSync(JSON.stringify(data),{level:9})
    writeFileSync(fixture,bytes.toString('base64').match(/.{1,96}/g).join('\n')+'\n')
  }finally{rmSync(dir,{recursive:true,force:true})}
}
if(process.argv[1]===fileURLToPath(import.meta.url)&&process.argv.includes('--update'))regenerate()

export function shaders(prefix){
  const data=readLibrary(Buffer.from(readFileSync(fixture,'utf8'),'base64'))
  const picked={}
  for(const name of names.filter(n=>n.startsWith(prefix))){
    if(data[name]?.key!==key(name))
      throw Error('Refresh '+name+' with node test/webgpu-probe.mjs --update')
    picked[name]=data[name]
  }
  return picked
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
      return route.fulfill({contentType:'application/javascript',path:resolve('.'+pathname)})
    })
    await page.goto(host+'/test/')
    return await page.evaluate(run,{...args,code})
  }finally{await browser.close()}
}

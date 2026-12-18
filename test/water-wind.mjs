// Check the actual water shader and periodic atlas in isolation. No
// network, city data, real-time clocks or camera presets are needed.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {computeWaves,n,frames} from '../src/auckland/wave-spectrum.js'
import {waveSurface,seaNormals} from '../src/auckland/water-motion.js'

const browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  const page=await browser.newPage()
  const metrics=await page.evaluate(({atlas,n,frames,motion})=>{
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=n
    const gl=canvas.getContext('webgl2')
    const program=gl.createProgram()
    function add(kind,source){
      const shader=gl.createShader(kind)
      gl.shaderSource(shader,source)
      gl.compileShader(shader)
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
      gl.attachShader(program,shader)
    }
    add(gl.VERTEX_SHADER,`#version 300 es
      void main(){
        vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
        gl_Position=vec4(p,0.,1.);
      }`)
    add(gl.FRAGMENT_SHADER,`#version 300 es
      precision highp float;
      ${motion}
      float weather(vec2 p){return .5;}
      out vec4 pixel;
      void main(){
        vec2 p=(gl_FragCoord.xy-${n/2}.)*.185;
        float h=displacement(p,0.);
        vec2 slope=ripples(wavetrain(p),.0,1.).xy;
        pixel=vec4(.5+slope,.5+3.*h,1.);
      }`)
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    const target=gl.TEXTURE_2D_ARRAY
    gl.bindTexture(target,gl.createTexture())
    gl.texImage3D(target,0,gl.RGBA8,n,n,frames,0,gl.RGBA,gl.UNSIGNED_BYTE,
      Uint8Array.from(atob(atlas),c=>c.charCodeAt(0)))
    gl.generateMipmap(target)
    const uniform=name=>gl.getUniformLocation(program,name)
    gl.uniform1f(uniform('weatherMode'),1)
    gl.uniform1i(uniform('isChoppy'),1)
    gl.disable(gl.DITHER)
    function sample(windX,windZ,time){
      gl.uniform2f(uniform('windVector'),windX,windZ)
      gl.uniform1f(uniform('time'),time)
      gl.drawArrays(gl.TRIANGLES,0,3)
      const bytes=new Uint8Array(n*n*4)
      gl.readPixels(0,0,n,n,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
      return bytes
    }
    const calm=sample(0,0,1.4),barely=sample(.02,-.019,1.4)
    const later=sample(0,0,2.1),wind=sample(5,2,1.4)
    let height=0,drift=0,difference=0,rough=0,slope=0
    for(let i=2;i<calm.length;i+=4){
      height+=(calm[i]-127.5)**2
      drift+=(calm[i]-later[i])**2
      difference+=(calm[i]-barely[i])**2
      rough+=(wind[i]-127.5)**2
      slope+=(calm[i-1]-127.5)**2+(calm[i-2]-127.5)**2
    }
    const rms=value=>Math.sqrt(value/(n*n))/765
    return {height:rms(height),drift:rms(drift),difference:rms(difference),rough:rms(rough),slope:rms(slope)*3,gl:gl.getError()}
  },{atlas:Buffer.from(computeWaves()).toString('base64'),n,frames,motion:waveSurface+seaNormals})
  console.log('Wave heights (m) and slope',metrics)
  assert.equal(metrics.gl,0)
  assert(metrics.height>.008&&metrics.height<.03,'Small incoming swell at zero wind')
  assert(metrics.drift>.007,'Calm swell still advances')
  assert(metrics.difference<.001,'Tiny gusts do not turn the wave field on and off')
  assert(metrics.slope>.036&&metrics.slope<.295,'Calm slopes remain resolved')
  assert(metrics.rough>metrics.height*1.4,'Waves build with the wind')
}finally{await browser.close()}

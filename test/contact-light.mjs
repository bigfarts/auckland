// Render a calibrated step in front of a wall without loading any survey
// pages. Verify the actual post-process shader on an inclined plane and a
// 45 mm obstruction under the same camera-depth precision as the walk.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {contactLight} from '../src/contact-light.js'
import {depthGLSL} from '../src/resolve.js'

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  const page=await browser.newPage()
  const results=await page.evaluate(([depth,lighting])=>{
    const canvas=document.createElement('canvas')
    const w=canvas.width=512,h=canvas.height=128
    const gl=canvas.getContext('webgl2',{antialias:false})
    gl.disable(gl.DITHER)
    const image=new Uint8Array(w*h*4),z=new Float32Array(w*h)
    function texture(unit,internal,type,format,n,m,values){
      gl.activeTexture(gl.TEXTURE0+unit)
      const t=gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D,t)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
      for(const wrap of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
        gl.texParameteri(gl.TEXTURE_2D,wrap,gl.CLAMP_TO_EDGE)
      gl.texImage2D(gl.TEXTURE_2D,0,internal,n,m,0,format,type,values)
    }
    const frame=new Uint8Array(w*h*4)
    for(let i=0;i<w*h;i++){
      if(i%w<w*.5)frame.set([244,24,4,255],i*4)
      else frame.set([127,127,127,255],i*4)
    }
    texture(1,gl.RGBA8,gl.UNSIGNED_BYTE,gl.RGBA,w,h,frame)
    texture(2,gl.DEPTH_COMPONENT16,gl.UNSIGNED_SHORT,gl.DEPTH_COMPONENT,1,1,new Uint16Array([65535]))
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE)
    texture(0,gl.R32F,gl.FLOAT,gl.RED,w,h,null)
    // Screen width at the receiver is 1.536 m. At 3 mm per pixel the
    // 45 degree sun should cast a shadow 15 pixels from the step.
    function geometry(step,slope=0){
      for(let i=0;i<w;i++){
        const k=(i+.5-w*.5)*.0015
        const d=(2-(i<w*.5?step:0))/(1.-slope*k)
        const raw=(19700.-19700.*.072/d)/(19700.-.072)
        for(let y=0;y<h;y++)z[y*w+i]=Math.round(raw*16777215)/16777215
      }
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,w,h,gl.RED,gl.FLOAT,z)
    }
    function attach(program,type,source){
      const shader=gl.createShader(type)
      gl.shaderSource(shader,'#version 300 es\n'+source)
      gl.compileShader(shader)
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
      gl.attachShader(program,shader)
    }
    const result=[]
    for(const samples of [6,12,16]){
      const p=gl.createProgram()
      attach(p,gl.VERTEX_SHADER,`
        out vec2 uv0;
        void main(){
          uv0=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
          gl_Position=vec4(2.*uv0-1.,0.,1.);
        }`)
      attach(p,gl.FRAGMENT_SHADER,`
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
        out vec4 colour;
        ${depth}
        vec3 positionAt(vec2 uv){
          return vec3((uv-.5)*span,1.)*viewDistanceAt(texture(depth,uv).r,clip);
        }
        ${lighting}
        void main(){
          float angle=6.283185*fract(gl_FragCoord.y*.61803399);
          vec3 shade=contactGain(positionAt(uv0),angle);
          colour=vec4(shade,1.);
        }`)
      gl.linkProgram(p)
      if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
      gl.useProgram(p)
      const loc=k=>gl.getUniformLocation(p,k)
      for(const [k,n] of [['depth',0],['frame',1],['canopy',2]])gl.uniform1i(loc(k),n)
      function render(towards,power=1){
        gl.uniform3f(loc('light'),towards*-.7071068,0,-.7071068)
        gl.uniform3f(loc('solarFlux'),power,power,power)
        gl.drawArrays(gl.TRIANGLES,0,3)
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,image)
        const error=gl.getError()
        if(error)throw Error('WebGL error '+error)
        let darkest=255
        for(const v of image)darkest=Math.min(darkest,v)
        const band=(lo,hi)=>{
          const sum=[0,0,0]
          for(let y=2;y<h-2;y++)for(let x=lo+w*.5;x<hi+w*.5;x++)
            for(let i=0;i<3;i++)sum[i]+=image[(y*w+x)*4+i]
          return sum.map(v=>Math.round(v/((hi-lo)*(h-4))))
        }
        return {darkest,colour:band(2,9),nearEdge:band(10,14),outside:band(16,24)}
      }
      for(const moving of [false,true]){
        gl.uniform1i(loc('travelFrame'),moving)
        geometry(0,1.963)
        const flat=render(1).darkest
        geometry(1.56)
        const remote=render(1).darkest
        geometry(.045)
        const shade=render(1,0),sun=render(-1),contact=render(1)
        result.push({samples,moving,flat,remote,shade:shade.colour,sun:sun.colour,contact:contact.colour,penumbra:sun.nearEdge[1]-contact.nearEdge[1],outer:sun.outside[1]-contact.outside[1]})
      }
    }
    return result
  },[depthGLSL,contactLight])
  console.table(results)
  for(const {samples,moving,flat,remote,shade,sun,contact,penumbra,outer} of results){
    assert(flat>=254&&remote>=254,'flat wall or detached foreground darkened')
    assert(sun[1]>shade[1]+10,'sunlit wall treated as indirect light')
    assert(Math.abs(outer)<=2,'light leak on the far side of the step')
    if(samples>6){
      assert(shade[0]>shade[2]+12,'missing red bounce from the step')
      assert(contact[1]<sun[1]-12&&penumbra>8,'missing directional shadow')
      if(moving){
        const still=results.find(q=>q.samples===samples&&!q.moving)
        for(let k=0;k<3;k++)assert(Math.abs(contact[k]-still.contact[k])<=3,'shadow changed while moving')
      }
    }
  }
}finally{await browser.close()}

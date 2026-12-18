import {exposureRange} from './exposure.js'
import * as T from '../vendor/three/three.module.js'
import {FullScreenQuad} from '../vendor/three/Pass.js'
import {negative} from './negative.js'
import {dualJPEG} from './gain-map.js'
import {depthGLSL,filmCurve} from './resolve.js'

const vertexShader=`
varying vec2 uv0;
void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`

function pass(uniforms,fragmentShader){
  return new FullScreenQuad(new T.ShaderMaterial({
    uniforms,vertexShader,fragmentShader,depthTest:false,depthWrite:false
  }))
}
function free(quad){quad.material.dispose();quad.dispose()}

// Read a small central metering patch in log depth. A branch crossing
// the centre of an otherwise open view should not take over the focus.
function focusDistance(renderer,frame,camera){
  const screen=new T.WebGLRenderTarget(11,11,{depthBuffer:false})
  const probe=pass({depth:{value:frame.depthTexture},clip:{value:new T.Vector2(camera.near,camera.far)}},`
    varying vec2 uv0;
    uniform highp sampler2D depth;
    ${depthGLSL}
    uniform vec2 clip;
    void main(){
      vec2 p=.5+(uv0-.5)*vec2(.126,.169);
      float z=texture2D(depth,p).r;
      float d=viewDistanceAt(z,clip);
      gl_FragColor=vec4((log2(d)+2.)/7.,0.,0.,1.);
    }`)
  const values=new Uint8Array(121*4)
  try{
    renderer.setRenderTarget(screen)
    probe.render(renderer)
    renderer.readRenderTargetPixels(screen,0,0,11,11,values)
    const distances=[]
    for(let y=0;y<11;y++)for(let x=0;x<11;x++){
      if((x-5)**2+(y-5)**2<29)distances.push(values[4*(x+11*y)])
    }
    distances.sort((a,b)=>a-b)
    const d=Math.pow(2,distances[Math.floor(.433*distances.length)]*7/255-2)
    return Math.max(.51,Math.min(15.5,d))
  }finally{
    renderer.setRenderTarget(null)
    screen.dispose()
    free(probe)
  }
}

// Apply the response curve once after accumulating linear light across
// both the aperture and each pixel. The scene-linear EXR skips this step.
const develop=`
varying vec2 uv0;
uniform sampler2D picture,highlights,exposureValue;
uniform vec4 region;
uniform vec2 fullSize;
uniform float highlightAmount;
uniform bool recordGain;
${filmCurve}
vec3 display(vec3 radiance){
  return pow(max(curve(radiance),vec3(0.)),vec3(.45454545));
}
vec3 toLinear(vec3 v){
  vec3 nonlinear=pow((v+.055)/1.055,vec3(2.4));
  return mix(nonlinear,v/12.92,lessThanEqual(v,vec3(.04045)));
}
void main(){
  vec2 full=region.xy+uv0*region.zw;
  vec2 corner=full-.5;
  vec2 pixel=1./vec2(textureSize(picture,0));
  vec3 gain=texture2D(exposureValue,vec2(.5)).r*${exposureRange}.0*
    (1.-.215*dot(corner,corner))*vec3(1.036,.995,.991);
  float lod=clamp(log2(fullSize.y/1080.),-.5,2.);
  vec3 spill=highlightAmount*(.51*textureLod(highlights,uv0,1.1+lod).rgb+
                .31*textureLod(highlights,uv0,2.8+lod).rgb+
                .18*textureLod(highlights,uv0,4.9+lod).rgb);
  vec3 raw=texture2D(picture,uv0).rgb;
  vec3 light=(raw+spill)*gain;
  vec3 c=display(light);
  if(recordGain){
    // Encode the extra light of the HDR display curve, channel by
    // channel. Leave grain and sharpening on the shared base image.
    vec3 base=toLinear(min(c,vec3(1.)));
    vec3 high=toLinear(pow(max(curve(light)+shoulder(light),vec3(0.)),vec3(.45454545)));
    vec3 stops=log2((high+.015625)/(base+.015625));
    gl_FragColor=vec4(clamp(stops*.5,0.,1.),1.);
    return;
  }
  vec3 surround=vec3(0.);
  for(int j=0;j<4;j++){
    vec2 d=j<2?vec2(j==0?-1.:1.,0.):vec2(0.,j==2?-1.:1.);
    surround+=display((texture2D(picture,uv0+pixel*d).rgb+spill)*gain);
  }
  vec3 diff=c-surround*.25;
  c+=diff*.554/(1.+6.2*abs(diff));
  float n=fract(52.982*fract(dot(floor(full*fullSize),vec2(.06711,.005837))));
  gl_FragColor=vec4(c+(n-.5)*.0054,1.);
}`

const canvasBlob=(canvas,quality)=>new Promise((resolve,reject)=>{
  canvas.toBlob(blob=>blob?resolve(blob):reject(Error('JPEG encoder unavailable')),'image/jpeg',quality)
})
const tick=()=>new Promise(r=>setTimeout(r,0))

export function outputSize(aspect,edge){
  const scale=Math.min(edge,Math.sqrt(24000000*Math.max(aspect,1/aspect)))
  const width=Math.round(aspect>=1?scale:scale*aspect)
  const height=Math.round(aspect>=1?scale/aspect:scale)
  return {width:Math.max(1,width),height:Math.max(1,height)}
}

export function photoTiles(width,height,limit=2776){
  const tiles=[],cols=Math.ceil(width/limit),rows=Math.ceil(height/limit)
  const span=(size,n,i)=>{
    const a=Math.round(i*size/n),b=Math.round((i+1)*size/n)
    const l=Math.max(0,a-160),r=Math.min(size,b+160)
    return [a,b-a,l,r-l]
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const [left,w,x,n]=span(width,cols,i)
    const [top,h,y,m]=span(height,rows,j)
    tiles.push({x,y,n,m,left,top,w,h})
  }
  return tiles
}

export async function photograph(view,options={}){
  const {renderer,camera,target,history,draw,quality,hdr,lens,uniforms}=view
  const {edge=[2304,3840,6000][quality],samples=[9,16,24][quality],
    limit=Math.min(2776,renderer.capabilities.maxTextureSize-320),
    progress=()=>{},signal,exr=false,gainMap=hdr}=options
  const checked=()=>{
    signal?.throwIfAborted()
    if(renderer.getContext().isContextLost())throw Error('Graphics context lost')
  }
  checked()
  const aspect=camera.aspect
  const {width,height}=outputSize(aspect,edge)
  if(exr&&!hdr)throw Error('Floating-point colour buffer unavailable')
  const film=document.createElement('canvas')
  if(!exr){film.width=width;film.height=height}
  const context=exr?null:film.getContext('2d',{alpha:false})
  if(!exr&&!context)throw Error('Image buffer unavailable')
  const map=gainMap&&!exr?document.createElement('canvas'):null
  if(map){map.width=width;map.height=height}
  const extra=map?.getContext('2d',{alpha:false})
  // Refresh the focus and meter at the full frame, never per tile.
  draw(0)
  const focus=focusDistance(renderer,target,camera)
  const linear=exr?negative(width,height,focus,camera.fov):null
  const origin=camera.position.clone(),offset=new T.Vector3()
  const old=history.slice(),W=target.width,H=target.height
  const buffers=[0,1].map(()=>new T.WebGLRenderTarget(1,1,{
    type:hdr?T.HalfFloatType:T.UnsignedByteType,depthBuffer:false
  }))
  const colour=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  const lensUniforms={
    twilightResponse:uniforms.twilightResponse,
    picture:{value:null},highlights:{value:lens.light.texture},region:uniforms.region,
    exposureValue:uniforms.exposureValue,fullSize:{value:new T.Vector2(width,height)},
    highlightAmount:{value:quality?.0167:0},recordGain:{value:false}
  }
  const final=pass(lensUniforms,develop)
  // A 14.9 mm sensor height and f/9 match the reference lens at the
  // starting field of view. Shift the sensor to keep the focus plane fixed.
  const length=height/(2*Math.tan(camera.fov*Math.PI/360))
  const radius=.0149*length/height/18
  const tiles=photoTiles(width,height,limit)
  let step=0,restoreSky
  try{
    // A single high-resolution sky covers the full exposure. All tiles
    // and aperture samples see the same cloud field at the same instant.
    restoreSky=view.sky?.photograph?.(width,height)
    uniforms.linearOutput.value=true
    history.splice(0,2,...buffers)
    for(const {x,y,n,m,left,top,w,h} of tiles){
      checked()
      target.setSize(n,m)
      colour.setSize(n,m)
      buffers.forEach(r=>r.setSize(n,m))
      uniforms.pixel.value.set(1/n,1/m)
      uniforms.region.value.set(x/width,1-(y+m)/height,n/width,m/height)
      let image
      for(let j=0;j<samples;j++){
        const a=j*2.3999632297,r=radius*Math.sqrt((j+.5)/samples)
        const dx=r*Math.cos(a),dy=r*Math.sin(a)
        camera.position.copy(origin).add(offset.set(dx,dy,0).applyQuaternion(camera.quaternion))
        image=draw(j,0,{width,height,x:x-dx*length/focus,y:y+dy*length/focus})
        step++
        if(step%4===0||j===samples-1){
          progress(step/(tiles.length*samples))
          await tick()
          checked()
        }
      }
      if(linear){
        const rgba=new Uint16Array(w*h*4)
        await renderer.readRenderTargetPixelsAsync(image,left-x,m-h-top+y,w,h,rgba)
        checked()
        await linear.append(left,top,w,h,rgba,checked)
        continue
      }
      lens.update(image)
      lensUniforms.picture.value=image.texture
      renderer.setRenderTarget(colour)
      const pixels=new Uint8Array(w*h*4)
      const block=context.createImageData(w,h)
      const stride=w*4
      for(const ctx of extra?[context,extra]:[context]){
        lensUniforms.recordGain.value=ctx===extra
        final.render(renderer)
        await renderer.readRenderTargetPixelsAsync(colour,left-x,m-h-top+y,w,h,pixels)
        checked()
        for(let k=0;k<h;k++){
          const source=(h-1-k)*stride
          block.data.set(pixels.subarray(source,source+stride),k*stride)
        }
        ctx.putImageData(block,left,top)
      }
    }
    if(linear)return {blob:linear.finish(),width,height,focus,extended:true}
    const base=await canvasBlob(film,quality===2?1:.978)
    film.width=film.height=1
    checked()
    const blob=extra?await dualJPEG(base,await canvasBlob(map,.942)):base
    checked()
    return {blob,width,height,focus,extended:!!extra}
  }finally{
    restoreSky?.()
    camera.position.copy(origin)
    camera.clearViewOffset()
    camera.aspect=aspect
    camera.updateProjectionMatrix()
    renderer.setRenderTarget(null)
    target.setSize(W,H)
    uniforms.pixel.value.set(1/W,1/H)
    uniforms.region.value.set(0,0,1,1)
    uniforms.linearOutput.value=false
    history.splice(0,2,...old)
    for(const t of buffers)t.dispose()
    free(final)
    colour.dispose()
    film.width=film.height=1
    if(map)map.width=map.height=1
    draw(0)
  }
}

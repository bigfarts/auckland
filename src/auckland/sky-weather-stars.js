import * as T from '../../vendor/three/three.module.js'
import {cloudAtlas} from './sky-weather-celestial.js'

// The catalogue contains J2000 equatorial directions, V magnitude and
// approximate spectral colour. WebGPU points have a fixed footprint.
// Give each direction an instanced quad in clip space, retaining the
// measured angular size and the same subpixel core and halo.
const colours=[
  [.596,.741,1.], [.668,.799,1.], [.839,.899,1.], [.964,.962,1.],
  [1.,.932,.825], [1.,.852,.669], [1.,.732,.55], [1.,.69,.472]
]
const rad=Math.PI/180

function catalogue(bytes){
  const count=bytes.byteLength/6,rows=new DataView(bytes)
  const position=new Float32Array(3*count),light=new Float32Array(4*count)
  for(let i=0;i<count;i++){
    const a=rows.getUint16(i*6,true)*(2*Math.PI/65535)
    const d=rows.getUint16(i*6+2,true)*(Math.PI/65535)-Math.PI*.5
    const c=Math.cos(d)
    position[3*i]=c*Math.cos(a)
    position[3*i+1]=c*Math.sin(a)
    position[3*i+2]=Math.sin(d)
    light.set(colours[rows.getUint8(i*6+5)],4*i)
    light[4*i+3]=rows.getUint8(i*6+4)/32-2
  }
  const stars=new T.InstancedBufferGeometry()
  stars.setIndex([0,1,2,0,2,3])
  stars.setAttribute('starCorner',new T.Float32BufferAttribute([-.5,-.5,.5,-.5,.5,.5,-.5,.5],2))
  stars.setAttribute('position',new T.InstancedBufferAttribute(position,3))
  stars.setAttribute('starlight',new T.InstancedBufferAttribute(light,4))
  stars.instanceCount=count
  return stars
}

const vertexShader=cloudAtlas+`
  attribute vec4 starlight;
  attribute vec2 starCorner;
  uniform vec2 starPixel;
  varying vec2 starOffset;
  uniform mat3 pole;
  uniform vec3 sunVector,moonVector;
  uniform float cityGlow,weatherTime,angularPixels;
  varying vec4 source;
  void main(){
    vec3 d=pole*position;
    starOffset=starCorner;
    gl_Position=vec4(2.,2.,2.,1.);
    source=vec4(0.);
    if(d.y<=0.)return;
    float mag=starlight.a;
    float night=1.-smoothstep(-.207,-.069-.009*mag,sunVector.y);
    float lunar=.5-.5*dot(moonVector,sunVector);
    float moon=lunar*lunar*smoothstep(.0,.26,moonVector.y);
    float separation=length(d-moonVector);
    float dome=mix(.0,1.85,cityGlow)+moon*(.793+2.75*exp(-6.*separation));
    float limit=6.14-dome-.978*(1.-d.y)-2.78*(1.-night);
    float eye=night*(1.-smoothstep(limit-.67,limit+.52,mag));
    if(eye<.001||separation<.00475)return;
    float altitude=degrees(asin(min(1.,d.y)));
    float bend=radians(.017/tan(radians(altitude+10.3/(altitude+5.11))));
    d.y+=bend;
    d=normalize(d);
    vec4 centre=projectionMatrix*vec4(mat3(viewMatrix)*d,1.);
    float highlight=smoothstep(.0,3.,2.-mag);
    vec2 span=(6.39+3.42*highlight)*angularPixels*starPixel;
    // Cull only when the whole footprint misses this lens or photo tile.
    // Avoid four identical sets of cloud taps for stars behind the eye.
    if(centre.w<=0.||any(greaterThan(abs(centre.xy),centre.ww*(1.+.5*span))))return;
    float transmittance=skySample(d).a;
    if(transmittance<.004)return;
    float path=max(.0,1./(d.y+.028)-.975);
    float phase=dot(position,vec3(773.,511.,981.));
    float flicker=sin(4.33*weatherTime+phase)*cos(7.65*weatherTime-phase*.691);
    float radiant=.593*exp2(-.899*mag)*eye*transmittance;
    radiant*=1.+flicker*(.069+.145*(1.-d.y));
    gl_Position=centre.xyww;
    gl_Position.xy+=starCorner*span*centre.w;
    vec3 colour=starlight.rgb*exp(-vec3(.087,.147,.22)*path);
    source=vec4(colour*radiant,highlight);
  }
`
const fragmentShader=`
  varying vec2 starOffset;
  varying vec4 source;
  void main(){
    float r2=dot(starOffset,starOffset);
    float core=exp(-47.*r2);
    float halo=.041*exp(-14.*r2)*source.w;
    gl_FragColor=vec4((core+halo)*source.rgb,1.);
  }
`

// IAU 1976 precession from J2000 into the date's equatorial frame, then
// sidereal rotation into the site's local east / up / north directions.
const century=36525*86400000,j2000=Date.UTC(2000,0,1,12)
export function starRotation(out,spin,site,sidereal,epochMs){
  const t=(epochMs-j2000)/century,m=t*rad/3600
  const zeta=m*(2306.2181+t*(.30188+t*.017998))
  const z=m*(2306.2181+t*(1.09468+t*.018203))
  const theta=m*(2004.3109-t*(.42665+t*.041833))
  const a=Math.cos(zeta),b=Math.sin(zeta),u=Math.cos(theta),v=Math.sin(theta)
  spin.set(u*a,-u*b,-v,b,a,0,v*a,-v*b,u)
  const {s,c,sl,cl}=site
  const h=sidereal*rad-z,ca=Math.cos(h),sa=Math.sin(h)
  out.set(-c*sa-s*sl*ca, c*ca-s*sl*sa,s*cl,
           cl*ca,         cl*sa,        sl,
          -s*sa+c*sl*ca, s*ca+c*sl*sa,-c*cl)
  return out.multiply(spin)
}
// Principal rotation and nutation terms from JPL's lunar pole model.
// Transform the visible surface normal into selenographic coordinates
// so the maria rotate in the local sky and librate through the month.
export function lunarRotation(body,spin,pole,time){
  const days=(time-j2000)/86400000,t=days/36525
  const a=rad*(125.045-1935.5364525*t)
  const b=rad*(250.089-3871.072905*t)
  const c=rad*(260.008+475263.3328725*t)
  const ra=rad*(269.9949+.0031*t-3.8787*Math.sin(a)-.1204*Math.sin(b)+.07*Math.sin(c))
  const dec=rad*(66.5392+.013*t+1.5419*Math.cos(a)+.0239*Math.cos(b)-.0278*Math.cos(c))
  const w=rad*(38.3213+13.17635815*days+3.561*Math.sin(a)+.1208*Math.sin(b)-.0642*Math.sin(c))
  const s=Math.sin(ra),u=Math.cos(ra),p=Math.sin(dec),q=Math.cos(dec),r=Math.cos(w),v=Math.sin(w)
  body.set(-r*s-v*p*u,r*u-v*p*s,v*q, v*s-r*p*u,-v*u-r*p*s,r*q, q*u,q*s,p)
  return body.multiply(spin.copy(pole).transpose())
}
export function starLight(view,inputs,url){
  const pole=new T.Matrix3(),spin=new T.Matrix3(),pixels=new T.Vector4()
  const moonBody=new T.Matrix3()
  inputs.moonBody={value:moonBody}
  inputs.pole={value:pole}
  const angularPixels={value:1},starPixel={value:new T.Vector2()}
  let group,loading=false,closed=false,visible=false
  let time,site
  function mount(buffer){
    if(closed)return
    const material=new T.ShaderMaterial({
      vertexShader,fragmentShader,uniforms:{...inputs,pole:{value:pole},angularPixels,starPixel},
      blending:T.AdditiveBlending,depthWrite:false
    })
    group=new T.Mesh(catalogue(buffer),material)
    group.frustumCulled=false
    group.name='Southern stars'
    group.renderOrder=101
    group.visible=visible
    group.onBeforeRender=(renderer,scene,camera)=>{
      const height=renderer.getCurrentViewport(pixels).w
      starPixel.value.set(2/Math.max(1,pixels.z),2/Math.max(1,height))
      angularPixels.value=T.MathUtils.clamp(height*camera.projectionMatrix.elements[5]*.00042,.961,2.45)
    }
    view.scene.add(group)
    view.invalidate?.()
  }
  function update(){
    const climate=view.climate
    visible=Boolean(climate?.site&&climate?.data&&inputs.weatherMode.value>.5&&inputs.sunVector.value.y<-.052)
    if(group)group.visible=visible
    if(!(climate?.site&&climate?.data&&inputs.weatherMode.value>.5))return
    if(visible&&!loading){
      loading=true
      new T.FileLoader().setResponseType('arraybuffer').load(url,mount)
    }
    if(time===inputs.epochMs.value&&site===climate.site)return
    time=inputs.epochMs.value
    site=climate.site
    starRotation(pole,spin,site,climate.data.sidereal,time)
    lunarRotation(moonBody,spin,pole,time)
  }
  function dispose(){
    closed=true
    if(!group)return
    view.scene.remove(group)
    group.geometry.dispose()
    group.material.dispose()
  }
  return {update,dispose,get ready(){return !visible||Boolean(group)}}
}

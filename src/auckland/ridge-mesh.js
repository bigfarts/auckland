import * as T from '../../vendor/three/three.module.js'
import {groundNormals,terrainGrain} from './ground-finish.js'
import {broadDaylight} from './outlook-sun.js'
import {aerialSample,flightLight} from './orthomap.js'
import {cellOf,keyOf} from './archive.js'

// Tags are indexed in global ground-block coordinates. Departing cells
// never hide the distant surface while the replacement is still loading.
export const rollingGround=`
  uniform sampler2D groundCoverage;
  uniform float ridgeRadius;
  float landAt(vec2 p){
    return texelFetch(groundCoverage,ivec2(mod(floor(p/120.),32.)),0).r;
  }
`

export function landCoverage(){
  const tex=new T.DataTexture(new Uint8Array(32*32),32,32,T.RedFormat)
  tex.needsUpdate=true
  return tex
}
export function markGround(horizon,groups){
  const tex=horizon.mat.inner.ground.uniforms.groundCoverage.value
  const cover=tex.image.data
  cover.fill(0)
  for(const {ground} of groups.values())if(ground){
    const {x,z,size}=ground
    for(let i=x/120;i<(x+size)/120;i++)for(let j=z/120;j<(z+size)/120;j++){
      const k=(i&31)+32*(j&31)
      if(size===120)cover[k]=255
      else if(!cover[k])cover[k]=127
    }
  }
  tex.needsUpdate=true
}

const varyings=`
  varying vec3 tint;
  varying vec3 vEarth;
  varying vec2 gridPoint;
  varying vec3 vViewPosition;
  varying vec4 terrainFrame;
  varying vec3 beachSection;
  varying float reach;
  varying float blend;
`
const vertexShader=`
  ${varyings}
  uniform vec2 origin;
  uniform vec2 pivot;
  uniform float ridgeRadius;
  attribute vec3 pigment;
  attribute vec3 substrate;
  attribute float lower;
  void main(){
    vec3 pos=position;
    gridPoint=pos.xz+origin;
    reach=length(gridPoint-pivot);
    blend=smoothstep(ridgeRadius*.745,ridgeRadius-9.,reach);
    float low=lower-.77*(1.-smoothstep(310.,961.,reach))-.091;
    pos.y=mix(pos.y,low,blend);
    pos.y-=min(18.,reach*reach*.000000059);
    vEarth=(modelMatrix*vec4(pos,1.)).xyz;
    vec4 local=modelViewMatrix*vec4(pos,1.);
    vViewPosition=-local.xyz;
    terrainFrame=vec4(normal,pos.y);
    tint=pow(max(vec3(.041),pigment),vec3(2.16));
    beachSection=substrate;
    gl_Position=projectionMatrix*local;
  }`
const fragmentShader=`
  ${varyings}
  ${rollingGround}
  ${aerialSample}
  ${broadDaylight}
  ${flightLight}
  ${terrainGrain}
  uniform sampler2D coastMask;
  uniform vec3 sunlight;
  uniform mat4 modelMatrix;
  void main(){
    if(reach>=ridgeRadius||landAt(gridPoint)>.91)discard;
    vec2 q=(gridPoint+vec2(633.,2560.))/vec2(4096.,1664.);
    float apron=0.;
    if(all(greaterThan(q,vec2(0.)))&&all(lessThan(q,vec2(1.)))){
      float wall=texture2D(coastMask,q).r;
      if(wall<.316)discard;
      apron=smoothstep(.52,.89,wall);
    }
    vec4 sheet=flightSurface(gridPoint,reach);
    float above=smoothstep(-.24,1.19,terrainFrame.w);
    vec3 survey=mix(mix(vec3(.102,.129,.101),tint,above),sheet.rgb,sheet.a);
    float grain=flecks(gridPoint*1.719)+.45*flecks(gridPoint*.431);
    vec3 quay=vec3(.236,.227,.206)*(.825+.235*grain);
    survey=mix(survey,quay,apron*.949);
    vec3 slope=normalize(terrainFrame.xyz);
    vec3 facet=normalize(cross(dFdx(vEarth),dFdy(vEarth)));
    vec3 stone=survey;
    if(apron<.336&&blend<.999){
      shoreFinish(gridPoint,.125,0.,tint,survey,stone);
    }
    vec3 value=mix(stone,survey,blend);
    vec3 n=normalize(mat3(modelMatrix)*(slope+rockSlope*.87));
    n=normalize(mix(n,facet,blend));
    gl_FragColor=vec4(surveyLight(value,vEarth,n,sunlight),1.);
  }`

// The outer surface is two *planar triangles* per square. Bilinear
// filtering would bow their common diagonal and pull ridges apart.
export function coarseHeights(position,x,z,coarse){
  const y=new Float32Array(position.length/3)
  for(let k=0;k<y.length;k++){
    if(!coarse){y[k]=position[k*3+1]-.132;continue}
    const a=(x+position[k*3])/12,c=(z+position[k*3+2])/12
    const i=Math.min(99,a|0),j=Math.min(99,c|0)
    const u=a-i,v=c-j,t=3*(i+j*101)+1
    y[k]=u+v<=1?coarse[t]*(1-u-v)+coarse[t+3]*u+coarse[t+303]*v:
      coarse[t+306]*(u+v-1)+coarse[t+3]*(1-v)+coarse[t+303]*(1-u)
  }
  return y
}

export function ridgeMesh(data,horizon,mat){
  const {x,z,ridge}=data
  const {position,albedo,normal,substrate,index}=ridge
  const [i,j]=cellOf(x,z)
  const old=horizon.near.get(keyOf(i,j))?.terrain.geometry.attributes.position.array
  const low=coarseHeights(position,x-1200*i,z-1200*j,old)
  const g=new T.BufferGeometry()
  g.setIndex(new T.BufferAttribute(index,1))
  g.setAttribute('position',new T.BufferAttribute(position,3))
  g.setAttribute('lower',new T.BufferAttribute(low,1))
  g.setAttribute('normal',new T.BufferAttribute(normal,3,true))
  g.setAttribute('pigment',new T.BufferAttribute(albedo,3,true))
  g.setAttribute('substrate',new T.BufferAttribute(substrate,3,true))
  g.computeBoundingSphere()
  const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{
    ...horizon.mat.inner.ground.uniforms,...horizon.ortho.at(x,z),
    origin:{value:new T.Vector2(x,z)},normalLayers:{value:groundNormals(mat)}
  }})
  material.userData.dynamic=true
  const mesh=new T.Mesh(g,material)
  mesh.name='Auckland surveyed landform'
  // Low ridges cast real shadows over the water and down the lee
  // slope. The caster uses NZTM positions under the solar scene root.
  if(horizon.view.drawLandscapeShadows){
    const sun=horizon.outlook.sun,shade=sun.caster(mesh)
    shade.position.set(x,-.44,z)
    mesh.userData.landShade={shade,sun}
  }
  return mesh
}

// A small solar volume follows each reusable crown. Splat the real
// sprays into leaf area per cubic metre, then integrate extinction along
// the sun ray in the tree's own frame. A tilted tree, a second instance
// facing the other way, and a moving sun each get their own light paths.
import * as T from '../../vendor/three/three.module.js'
import {sunDir} from '../materials.js'

const species=['plane','avenue','verge','lime','poplar','broad','bush',
  'podocarp','thicket','coast','rock','kauri','fig']
const n=28,w=n*4,plane=w*w
const present=new Set()
let canopy
function volume(){
  if(!canopy){
    canopy=new T.Data3DTexture(new Uint8Array(plane*n*3),w,w,n*3)
    canopy.format=T.RedFormat
    canopy.minFilter=canopy.magFilter=T.LinearFilter
    canopy.needsUpdate=true
  }
  return canopy
}
function index(form){
  if(form==='road-young')return 32
  if(form==='road-standard')return 33
  if(form.startsWith('vault'))return [13,14,15,29,30,31][+form[5]]
  const high=form.startsWith('road-')
  const which=species.indexOf(high?form.slice(5):form)
  return which<0?-1:which+(high?16:0)
}

function accumulate(id,shoots){
  if(present.has(id))return
  const atlas=volume(),out=atlas.image.data
  const origin=(id%4+Math.floor(id/4)%4*w+Math.floor(id/16)*plane)*n
  const field=new Float32Array(n**3)
  // Project both faces of the leaf onto each axis. The mean
  // interception coefficient of randomly oriented blades is one half.
  const scale=n/12,area=.196*scale**3
  for(const {o,u,v,r} of shoots){
    const areaM2=area*r*r
    for(let side=-1;side<=1;side++){
      const along=r*(side?.674:.313)
      const across=r*.172*side
      const x=(6+o.x+along*v.x+across*u.x)*scale-.5
      const y=(1+o.y+along*v.y+across*u.y)*scale-.5
      const z=(6+o.z+along*v.z+across*u.z)*scale-.5
      const a=Math.floor(x),b=Math.floor(y),c=Math.floor(z)
      if(a<1||a>=n-2||b<1||b>=n-2||c<1||c>=n-2)continue
      for(let k=0;k<=1;k++)for(let j=0;j<=1;j++){
        const distance=areaM2*(side?.299:.402)*(1-Math.abs(c+k-z))*(1-Math.abs(b+j-y))
        const p=a+n*(b+j+n*(c+k))
        field[p]+=distance*(1+a-x)
        field[p+1]+=distance*(x-a)
      }
    }
  }
  // Empty border voxels keep oblique rays from sampling another species.
  for(let z=1;z<n-1;z++)for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){
    const i=x+n*(y+n*z)
    const nearby=field[i-1]+field[i+1]+field[i-n]+field[i+n]+field[i-n*n]+field[i+n*n]
    const v=.538*field[i]+.077*nearby
    out[origin+x+w*y+plane*z]=Math.min(255,Math.round(21.25*v))
  }
  present.add(id)
  atlas.needsUpdate=true
}

export function shootVolume(g,form,source,shared=false){
  const id=index(form)
  if(id<0)return g
  accumulate(id,source.shoots)
  let result=g
  if(shared){
    result=new T.BufferGeometry()
    result.setIndex(g.index)
    for(const name in g.attributes)result.setAttribute(name,g.attributes[name])
    result.boundingSphere=g.boundingSphere
  }
  const slot=new Uint8Array(g.attributes.position.count).fill(id)
  result.setAttribute('standLayer',new T.BufferAttribute(slot,1))
  return result
}

const scatterHeader=`
  varying vec3 tissueBase;
  varying vec4 tissueRay;
  uniform vec3 sunBearing;
`
const scatterCode=`
  uniform highp sampler3D densityField;
  uniform vec3 transmittedSun;
  float leafThickness(vec3 p,vec3 cell){
    // Each cell covers twelve metres of the canonical tree frame.
    vec3 uv=cell+clamp(p,vec3(.0181),vec3(.9819));
    return texture(densityField,uv*vec3(.25,.25,1./3.)).r;
  }
  float opticalPath(){
    float id=floor(tissueRay.w+.5);
    vec3 cell=vec3(mod(id,4.),mod(floor(id*.25),4.),floor(id*.0625));
    vec3 d=tissueRay.xyz;
    float amount=.0;
    float distance=.162;
    // Resolve the gaps between neighbouring sprays first. More remote
    // shoots are represented by a longer step through the same field.
    for(int k=0;k<7;k++){
      float stepLength=.357+.202*float(k);
      amount+=stepLength*leafThickness(tissueBase+(distance+.463*stepLength)*d,cell);
      distance+=stepLength;
    }
    return 12.*amount;
  }
`

export function leafTransport(s,mat){
  s.uniforms.sunBearing={value:sunDir}
  s.uniforms.densityField={value:volume()}
  s.uniforms.transmittedSun=mat.weather?.solarFlux||{value:new T.Vector3(1,1,1)}
  s.vertexShader='attribute float standLayer;\n'+scatterHeader+s.vertexShader
  s.fragmentShader=scatterHeader+scatterCode+s.fragmentShader
}
export const tissueFrame=shoot=>`
  vec3 localPoint=${shoot?'(instanceMatrix*vec4(transformed,1.)).xyz':'transformed'};
  tissueBase=(localPoint+vec3(6.,1.,6.))*(1./12.);
  vec3 strand=inverse(mat3(treeFrame))*sunBearing;
  tissueRay=vec4(normalize(strand)*(1./12.),standLayer);
  if(uv.x>=0.){
    // Resolve the same root for the crown and its separate tip meshes.
    // Shelter and flush vary among trees and across a single crown.
    vec2 seed=fract(treeFrame[3].xz*vec2(.713,.427));
    float family=fract(dot(seed,vec2(5.067,7.341)))-.5;
    float lift=clamp(localPoint.y*.141-.877,-.591,.543);
    float shade=.943+.157*seed.x+.119*lift;
    vColor.rgb*=vec3(.989+.253*family+.127*lift,1.,1.-.211*family-.097*lift)*shade;
  }
`

export const tissueLight=planeLeaf=>`
  if(leafUV.x>=0.){
    float sunWindow=smoothstep(.013,.274,sunBearing.y);
    sunWindow*=smoothstep(.017,.138,transmittedSun.g);
    float distanceM=length(vViewPosition);
    float fine=1.-smoothstep(74.,158.,distanceM);
    float roof=.738;
    float thick=1.;
    if(fine>.001&&sunWindow>.001){
      float path=opticalPath();
      thick=mix(1.,path,fine);
      #ifdef CROWN_SCATTER
        // The stem's tallest neighbouring obstruction can shade the
        // entire tree. Query beyond the leaves in the existing shadow map.
        float carry=max(.0,leafLayer.w-leafLayer.y);
        vec3 top=districtPosition()+sunBearing*min(.65*leafLayer.w,.671+carry/max(.353,sunBearing.y));
        vec3 test=(sunClip*vec4(top,1.)).xyz;
        vec3 bound=abs(test-.5);
        float cover=max(max(bound.x,bound.y),bound.z);
        if(cover<.5){
          test.z-=.000122;
          float open=texture(worldSun,test);
          roof=mix(roof,open,(1.-smoothstep(.461,.5,cover))*fine);
        }
      #endif
    }
    // A beam that passes through no leaves is already handled by the
    // cascaded direct light. Separate it from light filtered by tissue.
    float openBeam=exp(-thick);
    float age=smoothstep(4.61,10.62,leafLayer.w);
    float filtered=(exp(-.423*thick)-openBeam)*(.141+.859*roof);
    float forward=max(0.,-dot(normalize(vViewPosition),mat3(viewMatrix)*sunBearing));
    filtered*=.606+.863*forward*forward;
    vec3 spectrum=${planeLeaf?'vec3(1.037,1.067,.483)':'vec3(.775,.923,.539)'};
    vec3 sunThrough=diffuseColor.rgb*spectrum*filtered*transmittedSun*mix(.572,1.,age);
    // Directional shadows already attenuate the sun and its highlights.
    // Only attenuate the hemispherical component inside the crown. This
    // keeps sun flecks on inner branches and avoids tinting the sky twice.
    float enclosure=(1.-exp(-.358*thick))*fine*sunWindow;
    outgoingLight-=reflectedLight.indirectDiffuse*vec3(.518,.456,.261)*enclosure;
    outgoingLight+=sunThrough*sunWindow;
  }
`

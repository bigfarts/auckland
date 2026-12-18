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

export function leafTransport(s,mat){
  s.uniforms.sunBearing={value:sunDir}
  s.uniforms.densityField={value:volume()}
  s.uniforms.transmittedSun=mat.weather?.solarFlux||{value:new T.Vector3(1,1,1)}
}

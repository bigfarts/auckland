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
    canopy=new T.Data3DTexture(new Uint8Array(plane*n*3*2),w,w,n*3)
    canopy.format=T.RGFormat
    canopy.minFilter=canopy.magFilter=T.LinearFilter
    canopy.needsUpdate=true
  }
  return canopy
}
function index(form){
  if(form==='road-young')return 32
  if(form==='road-standard')return 33
  if(form==='road-trailing')return 34
  if(form.startsWith('vault'))return [13,14,15,29,30,31][+form[5]]
  const high=form.startsWith('road-')
  const which=species.indexOf(high?form.slice(5):form)
  return which<0?-1:which+(high?16:0)
}

// Integrate diffuse skylight once per growth model. A sample at the
// centre of a voxel sees half its thickness and all the voxels above
// it. Sweep from the sky down along nine directions, reusing the
// transmittance at the previous face. Open borders isolate each crown.
// Red stores extinction in units of 1/21.25 per metre. Green stores
// the fraction of the sky blocked by this tree under full leaf cover.
const skyRays=[]
for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
  const halfStep=Math.hypot(1,dx,dz)*6/(n*21.25)
  skyRays.push({
    offset:n+dx+dz*n*n,
    weight:dx&&dz?.08:dx||dz?.10:.28,
    half:Float32Array.from({length:256},(_,i)=>Math.exp(-i*halfStep))
  })
}

function scatterSky(density,out,origin){
  const ray=new Float32Array(n**3).fill(1),sky=new Float32Array(n**3)
  for(const {offset,weight,half} of skyRays){
    for(let y=n-2;y>0;y--)for(let z=1;z<n-1;z++){
      let i=1+n*(y+n*z)
      for(let x=1;x<n-1;x++,i++){
        const h=half[density[i]]
        const centre=ray[i+offset]*h
        sky[i]+=weight*centre
        ray[i]=centre*h
      }
    }
  }
  for(let z=1;z<n-1;z++)for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){
    const i=x+n*(y+n*z),p=(origin+x+w*y+plane*z)*2
    out[p]=density[i]
    out[p+1]=Math.round(255*(1-sky[i]))
  }
}

const base=id=>(id%4+Math.floor(id/4)%4*w+Math.floor(id/16)*plane)*n

function accumulate(id,shoots){
  if(present.has(id))return
  const atlas=volume(),out=atlas.image.data
  const origin=base(id)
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
  const density=new Uint8Array(n**3)
  // Empty border voxels keep oblique rays from sampling another species.
  for(let z=1;z<n-1;z++)for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){
    const i=x+n*(y+n*z)
    const nearby=field[i-1]+field[i+1]+field[i-n]+field[i+n]+field[i-n*n]+field[i+n*n]
    const v=.538*field[i]+.077*nearby
    density[i]=Math.min(255,Math.round(21.25*v))
  }
  scatterSky(density,out,origin)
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

// Reuse the canopy's integrated sky visibility at each wood vertex.
// WebGPU already fetches byte RGB as unorm8x4. Store the blocked sky
// and leaf cycle in that fourth lane, leaving RGB and opacity alone.
// 0..63 is deciduous, 64..127 late spring, 128..255 evergreen with
// 255 fully exposed so existing three-channel stems need no conversion.
export function woodShelter(wood,form,family){
  const id=index(form)
  if(id<0)return
  const {position,color}=wood.attributes
  const count=position.count,packed=new Uint8Array(count*4)
  const p=position.array,c=color.array,sky=volume().image.data
  const start=base(id),scale=n/12
  const coord=x=>Math.max(0,Math.min(n-1.001,x*scale-.5))
  for(let i=0,j=0;i<count*3;i+=3,j+=4){
    const x=coord(6+p[i]),y=coord(1+p[i+1]),z=coord(6+p[i+2])
    const u=Math.floor(x),v=Math.floor(y),t=Math.floor(z)
    const a=x-u,b=y-v,d=z-t
    const k=2*(start+u+v*w+t*plane)+1,m=k+2*plane
    const low=(1-b)*((1-a)*sky[k]+a*sky[k+2])+b*((1-a)*sky[k+2*w]+a*sky[k+2*w+2])
    const high=(1-b)*((1-a)*sky[m]+a*sky[m+2])+b*((1-a)*sky[m+2*w]+a*sky[m+2*w+2])
    const cover=((1-d)*low+d*high)/255
    packed[j]=c[i];packed[j+1]=c[i+1];packed[j+2]=c[i+2]
    packed[j+3]=family===0?255-Math.round(cover*127):(family===4?64:0)+Math.round(63*cover)
  }
  wood.setAttribute('color',new T.BufferAttribute(packed,4,true))
}

export function leafTransport(s,mat){
  s.uniforms.sunBearing={value:sunDir}
  s.uniforms.densityField={value:volume()}
  s.uniforms.transmittedSun=mat.weather?.solarFlux||{value:new T.Vector3(1,1,1)}
}

import * as T from '../../vendor/three/three.module.js'
import {measuredSurface} from '../surface.js'
import {jitterSeed} from './world.js'
import {curvedFace} from './night-lamps-curves.js'

// The transported UV frame follows the branches. Lichen and the pale
// exposed patches of shedding bark also need to span the seams at forks,
// so the larger patterns use a continuous three-dimensional field.
export const finishes=['','Plane','Kauri','Pine','Coast']
export function finishFor(form){
  if(form.startsWith('road-'))form=form.slice(5)
  if(form==='coast'||form==='rock')return 'Coast'
  if(form==='plane'||form==='avenue'||form.startsWith('vault'))return 'Plane'
  if(form==='kauri')return 'Kauri'
  if(form==='pine')return 'Pine'
  return ''
}

let roughness
function pores(){
  if(roughness)return roughness
  const size=48
  const data=new Uint8Array(size**3)
  const rnd=jitterSeed(39341)
  for(let i=0;i<data.length;i++)data[i]=rnd()*256
  const t=new T.Data3DTexture(data,size,size,size)
  t.format=T.RedFormat
  t.minFilter=t.magFilter=T.LinearFilter
  t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping
  t.needsUpdate=true
  return roughness=t
}

// Rain fills the recesses in bark first. A rough water film then
// darkens the fibre and picks up the sky on exposed flakes. Reuse
// the shadowed beam and bounced light already reaching the surface.

function woodWeather(s,mat,r){
  curvedFace(s,r,mat.weather)
  s.uniforms.woodWet=mat.weather?.wetness||{value:0}
  s.uniforms.woodAxis=mat.weather?.sunVector||{value:new T.Vector3(0,1,0)}
}

export function palmFinish(mat){
  const m=mat.bark.clone()
  m.normalScale.set(.24,.24)
  m.color.setRGB(2.04,2.17,2.25)
  m.onBeforeCompile=(s,r)=>{
    woodWeather(s,mat,r)
    s.uniforms.barkNoise={value:pores()}
  }
  return m
}

export function woodFinish(mat,kind){
  const m=mat.bark.clone()
  const profile=new T.Vector4(...finishes.slice(1).map(name=>+(kind===name)))
  m.color.setRGB(2.263,2.331,2.388)
  m.onBeforeCompile=(s,r)=>{
    if(mat.barkRelief)measuredSurface(s,mat.barkRelief)
    woodWeather(s,mat,r)
    s.uniforms.barkType={value:profile}
    s.uniforms.woodBounce=mat.weather?.diffuseFlux||{value:new T.Vector3(1,1,1)}
    s.uniforms.barkNoise={value:pores()}
    s.uniforms.mossMap={value:mat.moss}
    s.uniforms.budDay=mat.weather?.canopyDay||{value:46}
  }
  return m
}

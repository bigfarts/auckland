// Bridge screens above the electrified corridor. The Homai mesh has
// closely spaced horizontal wires and a coarser upright pitch. Share its
// alpha texture with the shadow pass so the top half admits daylight.
import * as T from '../../vendor/three/three.module.js'

export function wovenPanel(){
  const w=96,h=16,data=new Uint8Array(w*h*4)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4
    const flat=y<4,wire=x<4
    const light=flat?y===1?255:y===3?87:187:x===1?205:124
    data[i]=data[i+1]=data[i+2]=light
    data[i+3]=flat||wire?255:0
  }
  const grid=new T.DataTexture(data,w,h)
  grid.wrapS=grid.wrapT=T.RepeatWrapping
  grid.minFilter=T.LinearMipmapLinearFilter
  grid.magFilter=T.LinearFilter
  grid.generateMipmaps=true
  grid.anisotropy=8
  grid.needsUpdate=true
  const m=new T.MeshPhongMaterial({map:grid,vertexColors:true,specular:0x66717a,shininess:48,
    side:T.DoubleSide,transparent:true,alphaTest:.135,depthWrite:false})
  m.forceSinglePass=true
  return m
}

export function blueGlass(){
  const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,
    transparent:true,depthWrite:false,roughness:.137,metalness:.184,envMapIntensity:.976})
  m.forceSinglePass=true
  m.customProgramCacheKey=()=> 'Mount Albert bridge glass'
  return m
}

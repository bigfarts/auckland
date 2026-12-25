import {hash} from './world.js'
import {palmSites} from './vegetation-palm-survey.js'
import {parkFans} from './vegetation-park-fans.js'
import {islandPalms,raisedPalms} from './vegetation-island-palms.js'
import {whorledCrowns} from './vegetation-norfolk.js'
import {groveData} from './outlook-vegetation-data.js'
import * as T from '../../vendor/three/three.module.js'

// Each instance is a measured plant. A single conservative quad bounds
// the camera or solar rays through a scaled and sheared 3D field of the
// corresponding walking model. The field stores the actual shoot and
// woody branch distributions separately, so a winter tree keeps all of
// its forks while it sheds leaves and its shadow changes accordingly.
function field(){
  const n=48,data=new Uint8Array(n**3*4)
  let state=11137
  for(let i=0;i<data.length;i+=4){
    state=Math.imul(state,1664525)+1013904223
    data[i]=state>>>24
  }
  // Keep the gradient periodic so the shading of large crowns never
  // changes at a texture boundary. A single fetch supplies both density
  // and a smooth surface normal for each level of leaf detail.
  const sample=(x,y,z)=>data[4*((x+n)%n+n*((y+n)%n+n*((z+n)%n)))]
  for(let z=0,k=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++,k+=4){
    data[k+1]=(255+sample(x+1,y,z)-sample(x-1,y,z))>>1
    data[k+2]=(255+sample(x,y+1,z)-sample(x,y-1,z))>>1
    data[k+3]=(255+sample(x,y,z+1)-sample(x,y,z-1))>>1
  }
  const t=new T.Data3DTexture(data,n,n,n)
  t.format=T.RGBAFormat
  t.generateMipmaps=true
  t.minFilter=T.LinearMipmapNearestFilter
  t.magFilter=T.LinearFilter
  t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping
  t.needsUpdate=true
  return t
}
export function groveMaterials(uniforms,range,active=true){
  const stands={value:null},branches={value:null}
  const shoots=active&&groveData('stands').then(data=>{
    const width=data.length/(96*96*4)
    if(width!==240&&width!==192&&width!==144)throw Error('Invalid Auckland crown volume')
    const t=stands.value=new T.Data3DTexture(data,width,96,96)
    t.format=T.RGBAFormat
    t.generateMipmaps=true
    t.minFilter=T.LinearMipmapNearestFilter
    t.magFilter=T.LinearFilter
    t.needsUpdate=true
  })
  const wood=active&&groveData('branches').then(data=>{
    if(data.length!==2048*1536*2)throw Error('Invalid Auckland twig samples')
    const t=branches.value=new T.DataTexture(data,2048,1536,T.RGFormat)
    t.generateMipmaps=true
    t.minFilter=T.LinearMipmapLinearFilter
    t.magFilter=T.LinearFilter
    t.needsUpdate=true
  })
  const ready=Promise.all([shoots,wood])
  const canopyDay=uniforms.canopyDay??{value:32}
  const wetness=uniforms.wetness??{value:0}
  const render=new T.ShaderMaterial({wgslProgram:'outlook/canopy',uniforms:{...uniforms,branches,stands,canopyDay,wetness,tufts:{value:field()},groveLimit:{value:range}}})
  const cast=new T.ShaderMaterial({wgslProgram:'outlook/cast',uniforms:{sunlight:uniforms.sunlight,canopyDay,stands,branches},defines:{CASTER:1},colorWrite:false})
  return {render,cast,ready}
}
// The compact sheet groups feather and fan palms together. A measured
// fan keeps its placement seed even when a verge moves its foot. Match
// both height and bearing near the original return, then distinguish the
// two feather-palm sizes using the survey or woodland generation key.
const palmProfiles=new Map(),norfolkProfiles=new Map()
function indexProfile(profiles,x,z,h,key,profile){
  const yaw=Math.round(key*.00421*128/Math.PI)&255
  const id=256*Math.round(h*4)+yaw
  if(!profiles.has(id))profiles.set(id,[])
  profiles.get(id).push([x,z,profile])
}
for(const [x,z,h,,,,datePalm] of palmSites){
  if(!datePalm)indexProfile(palmProfiles,x*.01,z*.01,h*.1,hash(x*.01,z*.01,1193),h>165?17:16)
}
for(const {x,z,h,key,form} of parkFans)indexProfile(palmProfiles,x,z,h,key,form==='fanTall'?17:16)
for(const [x,z,h,,,,form] of raisedPalms)indexProfile(palmProfiles,x,z,h,hash(x,z),form==='plume'?18:16)
// A sparse arching crown projects about the same area as the mature
// feather palm. Reuse its distant stand without an extra atlas layer.
for(const [i,j,h,form] of islandPalms){
  const x=i+.5,z=j+.5
  indexProfile(palmProfiles,x,z,h*.2,hash(x,z),form==='plume'?18:form==='fan'?16:7)
}
// The laser profile can distinguish an open upper whorl from a dense
// upper tier on specimens of the same height. Preserve that assignment
// through the single form byte and small trunk clearance shifts.
for(const [i,j,h,slot] of whorledCrowns){
  const x=i+.5,z=j+.5,key=hash(x,z)
  indexProfile(norfolkProfiles,x,z,h*.2,key,{slot:slot??(h>=140?13:5),phase:key%152})
}

function measuredProfile(profiles,x,z,h,turn){
  // A quarter-metre height and an eight-bit packed bearing.
  const sites=profiles.get(h*1024+turn)
  if(sites)for(const [u,v,profile] of sites)
    if(Math.abs(u-x)<4&&Math.abs(v-z)<4)return profile
}

function palmProfile(x,z,h,flags,turn,key){
  const slot=measuredProfile(palmProfiles,x,z,h,turn)
  if(slot)return slot
  if(!(flags&16)&&!(key&&key%3))return 7
  if(!key){
    // Woodland infills kept the hash of their original 4 m cell.
    const cell=hash(Math.floor(x/4)*4+2,Math.floor(z/4)*4+2,2431)
    if((Math.round(cell*.00421*128/Math.PI)&255)===turn)key=cell
  }
  return h<3.8||key&&key%7<4?19:18
}

export function crowns(section,material){
  const {i,j,trees}=section
  const g=new T.InstancedBufferGeometry()
  g.setIndex([0,1,2,0,2,3])
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  for(const [name,values] of Object.entries(trees))g.setAttribute(name,new T.InstancedBufferAttribute(values,4))
  g.instanceCount=trees.stem.length/4
  g.setAttribute('groundDrop',new T.InstancedBufferAttribute(new Uint8Array(g.instanceCount).fill(4),1))
  // Recover the high-precision orientation only when the original
  // half-metre survey cell and its encoded angular checksum both agree.
  // Zero denotes an explicit or relocated crown with a packed bearing.
  const survey=new Uint16Array(2*g.instanceCount)
  let low=1e4,top=-1e4
  for(let k=0,t=0;k<trees.stem.length;k+=4,t+=2){
    const x=trees.stem[k],y=trees.stem[k+1],z=trees.stem[k+2],h=trees.stem[k+3]
    const form=trees.kind[k],flags=trees.kind[k+1]
    let measuredKey=0
    if(Number.isInteger(x+.5)&&Number.isInteger(z+.5)){
      const key=hash(x,z),turn=key*(.00421/(2*Math.PI))
      const angle=turn-Math.floor(turn)
      if((Math.round(angle*256)&255)===trees.kind[k+2]){
        survey[t]=1+Math.round(angle*65534)
        measuredKey=key
      }
    }
    // Recover the walking variants that share one packed form code.
    if(form===5){
      const measured=measuredProfile(norfolkProfiles,x,z,h,trees.kind[k+2])
      survey[t+1]=measured?.slot??(h>=28?13:5)
      // Reuse this instance's salt byte. The 152 phases retain both
      // the needle hue (%19) and bark grain (%8), even on a moved stem.
      trees.kind[k+3]=measured?.phase??(measuredKey||hash(x,z))%152
    }else{
      survey[t+1]=form===4&&(flags&16)&&h>=20?12:
        form===1&&h<7?14:form===9&&((measuredKey&1)||(flags&64))?15:
        form===7?palmProfile(x,z,h,flags,trees.kind[k+2],measuredKey):form
    }
    low=Math.min(low,y);top=Math.max(top,y+h)
  }
  g.setAttribute('survey',new T.InstancedBufferAttribute(survey,2))
  g.boundingSphere=new T.Sphere(new T.Vector3(i*1200+600,(low+top)*.5,j*1200+600),Math.hypot(884,(top-low)*.5))
  const mesh=new T.Mesh(g,material)
  mesh.name='Auckland canopy'
  return mesh
}

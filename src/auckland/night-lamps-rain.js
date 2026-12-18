import * as T from '../../vendor/three/three.module.js'
import {kind} from './night-lamps-data.js'

// Resolve light at each actual drop position in the street. A compact
// irradiance grid covers the visible rain around the eye. Its nodes snap
// to the city frame so refreshing it while moving preserves every overlap.
// Open-air light only. A cabin, a tunnel or a signal head should not paint
// the rain outside the structure.
const colours=[]
function family(types,green,blue,flux){
  for(const type of types)colours[type]=[green,blue,flux]
}
family([kind.local],.771,.527,.082)
family([kind.path,kind.lantern],.597,.306,.051)
family([kind.bronze],.738,.423,.051)
family([kind.arterial],.837,.641,.092)
family([kind.motorway,kind.bridge],.943,.857,.102)
family([kind.mast,kind.apron,kind.crane],.968,1,.102)
family([kind.linear,kind.station],.931,.838,.054)
family([kind.strip,kind.shelter],.974,1,.054)
family([kind.twin,kind.boarding],.701,.427,.051)
family([kind.opal],.794,.527,.051)
family([kind.canopy],.611,.321,.051)
family([kind.porch,kind.sconce],.682,.386,.042)
family([kind.ribbon],.351,.863,.037)
family([kind.reflector],.932,.792,.037)
family([kind.sodium],.564,.197,.074)
family([kind.reflectedStrip],.833,.491,.032)

function scatter(grid,centre,entries,end,dusk,quiet){
  const {data,width:n,height:m}=grid
  const x0=centre.x-n+1,y0=centre.y-m+1,z0=centre.z-n+1
  const edge=n-1,base=m-1
  for(let i=0;i<end;i+=8){
    const x=entries[i]-x0,z=entries[i+2]-z0
    const h=Math.min(31,Math.max(1.39,entries[i+3]))
    const radius=1.71*h+1.817
    if(x< -radius||x>edge*2+radius||z< -radius||z>edge*2+radius)continue
    const type=entries[i+6],lamp=colours[type]
    if(!lamp)continue
    const y=entries[i+1]-y0
    const reach=1.36*h+1.78,lift=.193*h+1.264
    if(y< -lift||y>base*2+reach)continue
    const salt=entries[i+7]
    let flux=lamp[2],green=lamp[0],blue=lamp[1]
    if(type===kind.local){
      const t=T.MathUtils.smoothstep(salt,.16,.95)
      green=.659+.21*t
      blue=.368+.308*t
    }
    if(type===kind.sconce||type===kind.porch)flux*=Math.min(1.27,salt*2.148)
    if(type===kind.canopy)flux*=Math.min(1.27,salt)*(1-.632*quiet)
    if(type===kind.bronze||type===kind.reflector)flux*=salt
    if(type<=kind.path){
      const dim=type===kind.local?.316:type===kind.arterial?.164:.216
      flux*=1-dim*quiet
    }
    if(dusk.y>0&&(type<=kind.motorway||type===kind.bridge)){
      const r=.618034*Math.floor(entries[i]*.0061)+.317838*Math.floor(entries[i+2]*.0057)+.293
      const sensor=.838*(r-Math.floor(r))+.162*Math.round(63*salt)/63
      const delay=type===kind.local?.198*sensor:type===kind.arterial?.087*sensor:type===kind.path?.128*sensor:.012
      flux*=T.MathUtils.smoothstep(dusk.x,.296+delay,.608+delay)*dusk.y
    }
    if(flux<=0)continue
    const left=Math.max(0,Math.ceil((x-radius)*.5)),right=Math.min(edge,Math.floor((x+radius)*.5))
    const bottom=Math.max(0,Math.ceil((y-reach)*.5)),top=Math.min(base,Math.floor((y+lift)*.5))
    const near=Math.max(0,Math.ceil((z-radius)*.5)),far=Math.min(edge,Math.floor((z+radius)*.5))
    const inverse=1/(radius*radius),power=flux*425*h*h
    // A softened inverse-square beam with a finite throw, cut off
    // just above the optic and again at ground level.
    for(let j=bottom;j<=top;j++){
      const d=y-j*2,q=d<0?d/lift:d/reach
      const gain=power*(1-q*q)**2
      const vertical=.189*h*h+d*d
      for(let k=near;k<=far;k++){
        const dz=(k*2-z)**2
        let p=(left+n*(j+m*k))*4
        for(let a=left;a<=right;a++,p+=4){
          const r=dz+(a*2-x)**2
          const t=1-r*inverse
          if(t<=0)continue
          const v=gain*t*t/(vertical+r)
          data[p]=Math.min(255,data[p]+v+.5)
          data[p+1]=Math.min(255,data[p+1]+v*green+.5)
          data[p+2]=Math.min(255,data[p+2]+v*blue+.5)
        }
      }
    }
  }
}

export function rainLight(view){
  const {uniforms,weather,camera}=view
  const lamp=uniforms.dropLight={value:null}
  const centre=new T.Vector3()
  uniforms.dropCentre={value:centre}
  let changed=false,streets,count=0,shops,last=Infinity,previous=0
  function select({entries,pools}){
    streets=entries
    count=pools*8
    changed=true
  }
  function canopies(entries){shops=entries;changed=true}
  function update(){
    if(weather.rainLevel.value<=.001)return
    const eye=camera.position,phase=uniforms.streetDusk.value
    const h=weather.localHours.value
    const quiet=T.MathUtils.smoothstep(h,.03,.663)*(1-T.MathUtils.smoothstep(h,4.11,5.59))
    if(!changed&&Math.abs(phase.x-last)<.006&&Math.abs(quiet-previous)<.025&&
        Math.abs(centre.x-eye.x)<5&&Math.abs(centre.z-eye.z)<5&&Math.abs(centre.y-eye.y)<2.75)return
    centre.copy(eye).multiplyScalar(.5).round().multiplyScalar(2)
    last=phase.x
    previous=quiet
    changed=false
    if(!lamp.value){
      const grid=lamp.value=new T.Data3DTexture(new Uint8Array(35*13*35*4),35,13,35)
      grid.name='Rain · incident light'
      grid.minFilter=grid.magFilter=T.LinearFilter
    }
    const img=lamp.value.image
    img.data.fill(0)
    if(count)scatter(img,centre,streets,count,phase,quiet)
    if(shops?.length)scatter(img,centre,shops,shops.length,phase,quiet)
    lamp.value.needsUpdate=true
  }
  function dispose(){
    streets=shops=undefined
    count=0
    if(lamp.value)lamp.value.dispose()
    lamp.value=null
  }
  return {select,canopies,update,dispose}
}

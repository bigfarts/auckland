import {hubLighting} from './airport-fixtures.js'

// A permanently lit linear fitting contributes to the same low-order
// directional field as the traced sky. Output convention in radiance.rs:
// RGB is sqrt(energy / 1.69), and the three angular moments use green
// energy as their weight. A in each volume is exclusively for sunlight
// and visible sky, so never write either of those bytes.
const decode=1.69/(255*255),encode=255/Math.sqrt(1.69)
const byte=v=>Math.min(255,Math.max(0,Math.round(v)))
const amount=(x,a,b)=>{
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)))
  return t*t*(3-2*t)
}
function add(out,k,offset,energy,mx,mz,my){
  const old=out[k+1]*out[k+1]*decode
  const green=energy*.953
  const power=old+green
  const share=green/power
  out[k]=byte(encode*Math.sqrt(out[k]*out[k]*decode+.912*energy))
  out[k+1]=byte(encode*Math.sqrt(power))
  out[k+2]=byte(encode*Math.sqrt(out[k+2]*out[k+2]*decode+energy))
  const j=k+offset
  out[j]=byte(out[j]+share*(127*(1+mx)-out[j]))
  out[j+1]=byte(out[j+1]+share*(127*(1+mz)-out[j+1]))
  out[j+2]=byte(out[j+2]+share*(127*(1+my)-out[j+2]))
}

// The cross-shaped cut-off and energy ratio match the enclosed strip
// optics in night-lamps-shaders.js. Projected pools take over at dusk.
// Loop over the clipped influence of each fitting, never the whole grid.
function volume(region,lighting,out,level,grid,n,h,gain){
  const {x0,z0,y0,step}=grid
  const margin=16
  if(x0>lighting.right+margin||z0>lighting.end+margin||
    x0+n*step<lighting.x-margin||z0+n*step<lighting.z-margin||
    y0>lighting.top||y0+h*step<lighting.bottom)return
  const stride=n*n,offset=stride*h*4
  const base=level*offset*2
  for(const lamp of lighting.fixtures){
    const {x,z,height,length,ax,az}=lamp
    if(x<x0-margin||z<z0-margin||x>x0+n*step+margin||z>z0+n*step+margin)continue
    const high=height-region.terrain(x,z)-.132
    if(high<1||high>7.5)continue
    const r=high*2.762
    const startX=Math.max(0,Math.floor((x-x0-r)/step))
    const startZ=Math.max(0,Math.floor((z-z0-r)/step))
    const endX=Math.min(n,Math.ceil((x-x0+r)/step))
    const endZ=Math.min(n,Math.ceil((z-z0+r)/step))
    const low=Math.max(0,Math.floor((height-1.243*high-y0)/step))
    const top=Math.min(h,Math.ceil((height+.142-y0)/step))
    const flux=gain*Math.min(1,length/4.887)
    for(let j=startZ;j<endZ;j++){
      const dz=(z-z0-(j+.5)*step)/high
      for(let i=startX;i<endX;i++){
        const dx=(x-x0-(i+.5)*step)/high
        const across=Math.abs(dx*az-dz*ax),along=Math.abs(dx*ax+dz*az)
        if(across>=2.304||along>=1.514)continue
        const cone=(1-amount(across,1.954,2.304))*(1-amount(along,.51,1.514))
        const spread=dx*dx+dz*dz
        const returnLight=.094*(.591+.409/(1+1.21*across*across))
        for(let k=low;k<top;k++){
          const y=y0+(k+.5)*step
          // Avoid baking illumination through the soffit into parking
          // levels overhead, including the coarse grid at long range.
          if(y>height+.271)continue
          const dy=(height-y)/high
          const r2=spread+dy*dy
          const inv=1/Math.sqrt(Math.max(.002,r2))
          const c=Math.max(0,dy*inv)
          const mask=cone*(1-amount(dy,1.12,1.274))
          const direct=.611*(.314+.686*c)*c/(.768+r2)
          const angular=direct/(1+1.12*c)
          const total=returnLight+angular
          const energy=flux*total*mask
          if(energy<.00014)continue
          const scale=.56*inv*angular/total
          const p=base+(k*stride+j*n+i)*4
          add(out,p,offset,energy,dx*scale,dz*scale,dy*scale)
        }
      }
    }
  }
}

export function daylightStrips(region,pixels,options,near,far,night,lighting=hubLighting){
  if(night>=.851)return
  const gain=.439*(1-amount(night,.264,.851))
  volume(region,lighting,pixels,0,near,options.n,options.h,gain)
  volume(region,lighting,pixels,1,far,options.n,options.h,gain)
}

import {home} from './archive.js'
import {noise} from './world.js'

// The street survey covers the entire region. Beyond the streamed road
// and building meshes use the integral of each lamp's footprint. Pack
// azimuth, mounting height, class and spectral variation into the 24
// significant bits of one float. There is no second asset or texture.
export function distantStreets({v,pages,count},cells){
  const c=home.cos,s=home.sin
  const rows=new Float32Array(count*4)
  let i=0
  for(const {x,z,ox,oz,start,length} of pages){
    const first=i
    for(let k=start;k<start+9*length;k+=9){
      const kind=v.getUint8(k+8)
      if(kind>3)continue // tunnel ceilings do not illuminate the street
      const u=ox-55+v.getUint16(k,true)*.02-home.x
      const w=oz-55+v.getUint16(k+2,true)*.02-home.z
      const a=c*u-s*w,b=s*u+c*w
      rows[i++]=a
      rows[i++]=v.getInt16(k+4,true)/32-home.alt
      rows[i++]=b
      const salt=Math.round(noise(a,b,412)*63)
      rows[i++]=v.getUint16(k+6,true)+65536*(kind+4*salt)
    }
    if(cells&&i>first)cells.push({x,z,entries:rows.subarray(first,i)})
  }
  return rows.subarray(0,i)
}

// Cull complete 1.2 km sheets before the low-power GPU sees them. Keep
// a conservative margin for relief, the footprint and movement between
// updates. The full lens encloses every tile of a high-resolution still.
export function distanceSelection(cells,attribute){
  let x0=Infinity,y0=0,z0=0,quat,fov,aspect,zoom,count=0
  return camera=>{
    const {x,y,z}=camera.position,m=camera.matrixWorld.elements
    if((x0-x)**2+(y0-y)**2+(z0-z)**2<135**2&&
       Math.abs(quat.dot(camera.quaternion))>.9988&&fov===camera.fov&&aspect===camera.aspect&&zoom===camera.zoom)return count
    x0=x;y0=y;z0=z
    if(quat)quat.copy(camera.quaternion)
    else quat=camera.quaternion.clone()
    fov=camera.fov;aspect=camera.aspect;zoom=camera.zoom
    const slope=Math.tan(fov*Math.PI/360)/zoom
    const halfX=Math.atan(slope*aspect),halfY=Math.atan(slope)
    const cx=Math.cos(halfX),sx=Math.sin(halfX),cy=Math.cos(halfY),sy=Math.sin(halfY)
    let n=0
    const margin=1107,maxRange=(camera.far+margin)**2
    for(const cell of cells){
      const u=cell.x-x,v=94-y,w=cell.z-z
      const r2=u*u+v*v+w*w
      if(r2>maxRange)continue
      const forward=-(u*m[8]+v*m[9]+w*m[10])
      // The cached orientation can move a plane normal by at most
      // 2*sqrt(1-.9988²), even on diagonal rolls or tall displays.
      const bound=margin+.1*Math.sqrt(r2)
      if(forward< -bound||Math.abs(u*m[0]+v*m[1]+w*m[2])*cx>forward*sx+bound||
         Math.abs(u*m[4]+v*m[5]+w*m[6])*cy>forward*sy+bound)continue
      attribute.array.set(cell.entries,n)
      n+=cell.entries.length
    }
    if(n){
      attribute.clearUpdateRanges()
      attribute.addUpdateRange(0,n)
      attribute.needsUpdate=true
    }
    count=n/4
    return count
  }
}

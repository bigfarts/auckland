import {home,toVilla} from './archive.js'

// A two-channel height field for the downtown glass and the long shadows
// beyond the walking sun map. Rasterise the same roof triangles that the
// skyline worker just made. Values are metres above the survey datum.
export const metres=2.875
export const fieldSize=960
const half=fieldSize*metres*.5
const [cx,cz]=toVilla(1200,-835)
export const cityFrame=[cx-half,cz-half,1/(half*2),home.alt]

export function cityHeights(city){
  const n=fieldSize,field=new Uint8Array(2*n*n)
  const p=city.position,I=city.index
  const dr=Math.cos(home.angle)/metres,ds=Math.sin(home.angle)/metres
  const u=new Float32Array(p.length/3),v=new Float32Array(u.length)
  const bias=n*.5-.5
  for(let i=0;i<u.length;i++){
    const x=p[3*i]-1200,z=p[3*i+2]+835
    u[i]=dr*x-ds*z+bias
    v[i]=ds*x+dr*z+bias
  }
  for(let i=0;i<I.length;i+=3){
    const a=I[i],b=I[i+1],c=I[i+2]
    const x=u[a],z=v[a],s=u[b]-x,t=v[b]-z,h=u[c]-x,k=v[c]-z
    const det=s*k-t*h
    if(Math.abs(det)<.017)continue
    const left=Math.max(0,Math.ceil(Math.min(x,u[b],u[c]))),right=Math.min(n-1,Math.floor(Math.max(x,u[b],u[c])))
    const top=Math.max(0,Math.ceil(Math.min(z,v[b],v[c]))),bottom=Math.min(n-1,Math.floor(Math.max(z,v[b],v[c])))
    const y=p[a*3+1],m=p[b*3+1]-y,r=p[c*3+1]-y
    for(let j=top;j<=bottom;j++)for(let l=left;l<=right;l++){
      const f=((l-x)*k-(j-z)*h)/det,g=(s*(j-z)-t*(l-x))/det
      if(f<-.001||g<-.001||f+g>1.001)continue
      const index=2*(j*n+l)
      field[index]=Math.max(field[index],Math.min(255,Math.round(y+m*f+r*g)))
    }
  }

  return field
}

// Sweep the skyline from the sun-facing edge of the height map to the far
// edge in one pass. Each parallel ray descends by the true amount per row.
// Keep fractional metres in flight, especially when the sun is near the
// horizon and a shadow can cross several hundred cells.
export function projectedHeights(field,axis,rows=new Float32Array(2*(fieldSize+2))){
  const n=fieldSize,stride=n+2
  const alongX=Math.abs(axis.x)>Math.abs(axis.z)
  const lead=alongX?axis.x:axis.z,side=alongX?axis.z:axis.x
  const forward=lead>0?-1:1
  const major=alongX?2:2*n,minor=alongX?2*n:2
  const reach=Math.max(.00001,Math.abs(lead))
  const fall=metres*Math.max(.001,axis.y)/reach
  const drift=side/reach
  rows.fill(0)
  let prev=1,next=stride+1,offset=0
  let start=forward>0?0:major*(n-1)
  for(let j=0;j<n;j++,start+=major*forward){
    const shift=Math.round(j*drift)
    const ray=prev+shift-offset
    for(let i=0,a=start;i<n;i++,a+=minor){
      const h=rows[ray+i]-fall
      rows[next+i]=Math.max(field[a],h)
      field[a+1]=Math.max(0,h+.5)
    }
    offset=shift
    const tmp=prev;prev=next;next=tmp
  }
}

// The walking shadow maps still control nearby facades. Update the far
// visibility texture only after a visible change in celestial direction.
// DataTexture shares the height buffer with the worker result.
export function cityShadowUpdate(texture,axis){
  const rows=new Float32Array(2*(fieldSize+2))
  const prior=axis.clone().set(0,0,0)
  return ()=>{
    if(prior.distanceToSquared(axis)<.000012)return
    prior.copy(axis)
    projectedHeights(texture.image.data,axis,rows)
    texture.needsUpdate=true
  }
}

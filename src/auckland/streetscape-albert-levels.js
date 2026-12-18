// Albert Street, between Victoria and Wyndham. The wall is a discontinuity
// in the ground survey. Coordinates are chainage north from the south end
// of the mapped wall and signed distance east, towards Durham Street West.
export const bx=1249.6,bz=-922.9,length=Math.hypot(35.4,94.9)
export const ux=35.4/length,uz=-94.9/length,nx=-uz,nz=ux
export const along=(x,z)=>(x-bx)*ux+(z-bz)*uz
export const across=(x,z)=>(x-bx)*nx+(z-bz)*nz
export const nearAlbert=(x,z,r=0)=>x>1237-r&&x<1298+r&&z>-1033-r&&z< -909+r
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)

// Samples of the two intact road grades, at offsets -3.5 and +4.5 m.
// Interpolate each separately, retaining the low point by the arch.
const levels=[
  [-8,22.9,22.7],[0,22.8,22.45],[8,22.7,21.5],[16,22.5,20.5],
  [24,22.33,19.4],[32,22.2,18.3],[40,22,17.4],[44,21.9,17.22],
  [48,21.8,17.3],[56,21.7,17.6],[64,21.5,18.1],[72,21.3,18.6],
  [80,21.2,19.1],[88,21.1,19.6],[96,21,20.2],[104,20.8,20.5],[112,20.7,20.6]
]
const slope=(a,b,n)=>(b[n]-a[n])/(b[0]-a[0])
function tangent(i,n){
  if(!i)return slope(levels[0],levels[1],n)
  if(i===levels.length-1)return slope(levels.at(-2),levels.at(-1),n)
  const p=slope(levels[i-1],levels[i],n),q=slope(levels[i],levels[i+1],n)
  return p*q<=0?0:2*p*q/(p+q)
}
const slopes=levels.map((_,i)=>[0,tangent(i,1),tangent(i,2)])
function curve(u,n){
  if(u<=-8)return levels[0][n]
  if(u>=112)return levels.at(-1)[n]
  let i=0
  while(levels[i+1][0]<u)i++
  const a=levels[i],b=levels[i+1],d=b[0]-a[0],t=(u-a[0])/d,s=1-t
  return a[n]+(b[n]-a[n])*t*t*(3-2*t)+t*s*d*(slopes[i][n]*s-slopes[i+1][n]*t)
}
export function terrace(u,t,upper=t<=0){
  const high=curve(u,1)-.0525,low=curve(u,2)+.081
  const separation=ease((u+1.36)/3.9)*ease((103.4-u)/5.53)
  return .5*(high+low+(upper?1:-1)*(high-low)*separation)-t*(upper?.015:.018)
}
export function albertTerrain(x,z,original){
  const t=across(x,z)
  if(t< -5.59||t>6.66)return original
  const u=along(x,z)
  if(u< -8||u>112)return original
  const fade=ease((u+8)/5)*ease((112-u)/6)*ease((5.59+t)/2.04)*ease((6.66-t)/2.46)
  return original+(terrace(u,t)-original)*fade
}

// A 1.64 m morphological road closing in the archive merges the northern
// end of the two lanes across this raised median. Retain both kerbs until
// the north crossing. Use the same polygon for paint, lamp clearances,
// walking and the cut in the physical kerb.
export function restoreAlbertMedian(polygons){
  for(const rings of polygons)for(let index=1;index<rings.length;index++){
    const ring=rings[index]
    if(ring.length<34||ring.length>216)continue
    let south=Infinity,north=-Infinity,width=0
    for(let i=0;i<ring.length;i+=2){
      const x=1200+ring[i]*.02,z=-1200+ring[i+1]*.02
      const u=along(x,z)
      south=Math.min(south,u);north=Math.max(north,u)
      width=Math.max(width,Math.abs(across(x,z)))
    }
    if(width>3.2||Math.abs(south+3.1)>.8||Math.abs(north-74.81)>1)continue
    const points=[
      [-2.1,-1.67],[-1.46,-1.78],[15,-1.67],[41.9,-1.61],[45,-1.62],
      [78,-1.59],[101,-1.53],[102.3,-1.41],[103.39,-1.06],[104,-.68],
      [104.31,-.22],[104.34,.32],[104.12,.74],[103.8,1.02],[103.28,1.23],
      [101,1.31],[92.24,1.31],[79.1,2.1],[73.18,2.2],[46.07,2.6],
      [44.74,2.45],[42.16,2.42],[40.31,2.6],[2.14,2.19],[-.43,1.89],
      [-1.64,1.55],[-2.1,1.36],[-2.64,1],[-2.98,.47],[-3.11,-.16],
      [-2.98,-.79],[-2.63,-1.32],[-2.1,-1.67]
    ]
    rings[index]=points.flatMap(([u,t])=>[Math.round((bx+u*ux+t*nx-1200)*50),
      Math.round((bz+u*uz+t*nz+1200)*50)])
    return
  }
}

export const stairs={start:35.7,top:42.99,end:44.57,left:.107,right:1.757,count:27}
const {start,top,end,left,right,count}=stairs
stairs.run=(top-start)/count
stairs.low=terrace(start,(left+right)*.5)+.132
stairs.high=terrace((top+end)*.5,0,true)+.132
stairs.rise=(stairs.high-stairs.low)/count
export const stepTop=u=>u>=top?stairs.high:stairs.low+(1+Math.floor((u-start)/stairs.run))*stairs.rise

// The landing projects over the former public convenience entrance.
// A walker below the flight may approach the maintenance gate without
// the floor jumping to the treads directly overhead.
export function stairFloor(x,z,prior){
  if(!nearAlbert(x,z))return
  const u=along(x,z),t=across(x,z)
  if(u<start||u>end||t<0||t>right)return
  const y=stepTop(u)
  if(prior!=null&&prior<y-1.13)return
  return y
}
export function wallBlocked(x,z,prior){
  if(!nearAlbert(x,z))return false
  const u=along(x,z),t=across(x,z)
  if(u<-.19||u>length+.18||t<-.365||t>right+.201)return false
  const landing=u>top+.172&&u<end-.207
  const onTop=prior==null||prior>stairs.high-.617
  if(t<.358&&(!landing||!onTop))return true
  if(u<start-.093||u>end+.201)return false
  const above=stepTop(Math.max(start,u)),low=terrace(u,t,false)+.132
  if(prior!=null&&prior<above-1.14)return above-low<2.272&&t<right+.182
  return t>right-.203||u>end-.19
}


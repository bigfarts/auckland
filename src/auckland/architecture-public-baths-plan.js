// Ngā Puna o Parnell. Local T increases westward along the gallery.
// Orthophoto BA32_1000_3608 at 15 cm resolves each of the seven full
// lane stripes. The wet edges refine OSM ways 83684455, 823308919 and
// 1026289813. The deck grades follow 2024 NZVD2016 laser returns.
import {bathLocal} from './terrain-taurarua.js'

export const baths={id:3947376,x:3775.6,z:-740.45,yaw:Math.atan2(.14930217,-.988791617)}
export const bathLights=[]
for(let i=0;i<9;i++){
  const t=8.62+5.4*i
  bathLights.push([t,-1.526+.008*t,7.596,4.84])
  if(i)bathLights.push([t,-1.80+.008*t,4.574,1.894])
}
export const nearBaths=(x,z)=>x>3699&&x<3787&&z> -801&&z< -721
export const bathColumns=[6.09,9.46,12.645,15.467,18.192,20.933,23.74,26.492,29.173,
  32.068,34.611,37.344,39.906,42.655,45.301,48.022,50.695,53.425,56.005]
export const bathUmbrellas=[[14.827,22.071,2.331],[19.729,4.023,2.347],[52.501,3.866,2.428]]
export const bathDeck=[[3.087,-3.931],[64.475,-3.497],[64.475,48.715],[2.774,48.277]]
export const mainPool=[[5.155,25.43],[8.622,25.346],[10.86,25.207],[13.64,24.821],
  [15.985,24.152],[18.442,23.131],[20.157,21.947],[23.512,19.677],[26.155,18.411],
  [29.856,16.95],[33.547,15.863],[37.521,15.058],[41.764,14.574],[46.661,14.388],
  [49.315,14.171],[53.976,14.235],[53.973,15.838],[64.13,15.926],[63.674,44.347],[5.007,43.862]]
export const splashPool=[[5.537,1.103],[54.077,1.534],[53.998,13.361],[50.041,13.133],
  [46.603,13.287],[41.881,13.48],[38.113,13.882],[34.615,14.607],[30.724,15.638],
  [27.896,16.554],[24.996,17.544],[22.036,18.282],[19.384,18.724],[16.492,18.764],
  [13.826,18.481],[10.267,17.742],[7.142,17.023],[5.332,16.493]]
export const spaPool=[[6.741,18.167],[8.919,18.724],[11.402,19.813],[13.487,21.117],
  [14.08,21.803],[13.351,22.676],[11.02,23.468],[8.451,23.895],[6.329,23.825],
  [5.567,23.002],[5.427,20.23],[5.971,19.717],[6.574,19.633]]
export const basins=[mainPool,splashPool,spaPool]
const apron=v=>1.894+.002335*(v+1.584)
export const rearLip=u=>-3.497+Math.min(0,u-64.475)*.434/(64.475-3.087)
// The diving board stands on the lower side of a long, shallow tray.
// Across it three risers lead to an upper sun terrace. Both ends lift
// gently into the continuous circulation path around the basin.
export const terraceCuts=[-3.497,6.244,9.686,44.537,45.737,48.715]
export const terraceBands=[[64.475,69.188,0],[69.188,69.522,1],[69.522,69.856,2],[69.856,70.19,3],[70.19,73.577,4]]
export function terraceY(band,side,i){
  const h=apron(terraceCuts[i])
  if(band===0&&!side)return h
  const high=i===2||i===3?2.139:i<2?2.131:2.013
  if(band===4)return high+(side?(i<2?.169:.128):0)
  const low=i===2||i===3?1.727:i<2?1.999:2.013
  return low+(high-low)*band/3
}
export function bathLevel(u,v){
  if(v<rearLip(u)-.00001&&u>=59.36&&u<=65.525){
    const w=rearLip(u),d=bathLevel(u,w)
    return d+(2.069-d)*(w-v)/(w+6.286)
  }
  if(u<=64.475)return apron(v)
  const k=Math.max(0,terraceBands.findIndex(([a,b])=>u>=a&&u<=b))
  const [a,b]=terraceBands[k]
  const i=Math.max(0,Math.min(4,terraceCuts.findIndex(t=>v<=t)-1))
  const s=(u-a)/(b-a),t=(v-terraceCuts[i])/(terraceCuts[i+1]-terraceCuts[i])
  const y=terraceY(k,0,i),h=terraceY(k,1,i+1)
  return s<t?y*(1-t)+h*s+terraceY(k,0,i+1)*(t-s):y*(1-s)+h*t+terraceY(k,1,i)*(s-t)
}

function inside(ring,x,z,pad=0){
  let side=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[j],b=ring[i]
    if((b[1]>z)!==(a[1]>z)&&x<(a[0]-b[0])*(z-b[1])/(a[1]-b[1])+b[0])side=!side
    if(!pad)continue
    const u=x-a[0],v=z-a[1],dx=b[0]-a[0],dz=b[1]-a[1]
    const t=Math.max(0,Math.min(1,(u*dx+v*dz)/(dx*dx+dz*dz)))
    if((u-dx*t)**2+(v-dz*t)**2<pad*pad)return true
  }
  return side
}

export function bathGrade(x,z,h){
  const [u,v]=bathLocal(x,z)
  // Keep existing anti-slip paving on the outside of the coping. Lower
  // the hidden terrain only, feathering just beyond the deck skirt.
  const r=Math.min(u-2.71,72.053-u,v+4.071,48.872-v)
  if(r<=-1.72)return h
  const cap=apron(v)-.647
  return h+Math.min(0,cap-h)*Math.min(1,1+r/1.72)
}
export function lowerPortico(x,z,r){
  const [u,v]=bathLocal(x,z)
  return u<5.31-r||u>59.472+r||v>-3.142+.008*u+r
}
export function bathFloor(x,z,world,h){
  const [u,v]=bathLocal(x,z)
  const rear=u>=59.36&&u<=65.525&&v>=-6.286&&v<=rearLip(u)
  if(!rear&&!(u>=64.475&&u<=73.577&&v>=-3.497&&v<=48.715)&&!inside(bathDeck,u,v))return
  if(v<1.03&&world?.bridges?.at(x,z,world.terrain(x,z),h)?.route?.id===823308921)return
  if(h!=null&&h>3.03)return
  return bathLevel(u,v)
}
export function bathBlocked(x,z,r,h){
  const [u,v]=bathLocal(x,z)
  if(u<2.13||u>74.08||v< -4.74||v>49.67)return false
  // The independently measured gallery rails and east stair protect
  // the upper route. Its users pass directly over the lower storefront.
  if((h==null||h>2.561)&&v<1.127)return false
  if(v>48.376+.0069*(u-2.96)-r&&v<48.691+.0069*(u-2.96)+r)return true
  if(u>5.318-r&&u<59.465+r&&v< -3.142+.008*u+r)return true
  if(v<.115)for(const t of bathColumns)
    if((t-u)**2+(-.828+.008*t-v)**2<(.137+r)**2)return true
  if(v>.38)for(const pool of basins)if(inside(pool,u,v,r+.024))return true
  if(u>62.797-r&&u<66.97+r&&Math.abs(v-27.991)<.324+r)return true
  for(const [a,c] of bathUmbrellas)if((u-a)**2+(v-c)**2<(.056+r)**2)return true
  return false
}

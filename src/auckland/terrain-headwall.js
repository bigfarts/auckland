// Surveyed top and toe of a steep bank. The normal points towards the
// upper terrace. Feed the same line to both the terrain triangulator
// and walking-height lookup. Small offsets avoid hitting a grid vertex.
const mix=(a,b,t)=>a+(b-a)*t
export const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
export function headwall(put,points,guard=true){
  let a
  for(const [x,z,hi,lo,strength=1] of points){
    const b={x:x+.00217,z:z+.00073,hi,lo,strength,u:0}
    if(a){
      const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)
      b.u=a.u+len
      put({a,b,len,dx,dz,nx:-dz/len,nz:dx/len,spec:'concrete',guard})
    }
    a=b
  }
}

// Where an upper road crosses a deep cutting, the motorway record's
// bare-earth difference is the height above the lower surface. Treat a
// surveyed upper shelf as a supported shoulder, including for painting.
export function seatExit(fw,id,count,levels){
  const road=fw.routes.get(id)
  if(road?.count!==count)return
  for(const [j,y] of levels.entries()){
    const i=road.first+count-levels.length+j,p=fw.station(i)
    p.y=y
    p.lift=0
    fw.shoulders.set(i,p)
  }
}

// Beyond the abrupt edge there can be several missing metres of the
// upper terrace. Use the adjoining survey heights, tapering to the DTM
// on intact ground, without filling in the feature under the route.
export function upperTerrace(nodes,x,z,h,rise,reach){
  for(let i=1;i<nodes.length;i++){
    const a=nodes[i-1],b=nodes[i]
    if(x<a[0]||x>b[0])continue
    const t=(x-a[0])/(b[0]-a[0])
    const d=z-mix(a[1],b[1],t)
    if(d<0||d>reach)return h
    const y=mix(a[2],b[2],t)+d*rise
    const weight=mix(a[4]??1,b[4]??1,t)*ease((reach-d)/(reach*.553))
    return mix(h,y,weight)
  }
  return h
}

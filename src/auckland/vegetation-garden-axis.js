// A key belongs to one inferred clipped row in the house frame. Changing
// either end or the number of plant centres invalidates its observations.
export function gardenAxis(lot,offset,wide,n){
  const {m,x,z,tx,tz,nx,nz}=lot
  const cx=x+nx*offset,cz=z+nz*offset
  const ax=cx-tx*wide,az=cz-tz*wide,bx=cx+tx*wide,bz=cz+tz*wide
  let key=2166136261
  for(const v of [m.id,n,Math.round(ax*100),Math.round(az*100),Math.round(bx*100),Math.round(bz*100)])
    key=Math.imul(key^v,16777619)
  return {key:key>>>0,ax,az,bx,bz,n}
}

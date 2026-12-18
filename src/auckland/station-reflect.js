// Camera coordinates relative to the villa, not the map grid. Avoid a
// dependency on the regional survey for scenes that omit the rail layer.
// Only wake the pass near the CRL stations or the covered MIT concourse.
export function nearPolishedStation(x,y,z){
  if(y> -7||y< -66)return false
  if(y> -37&&y< -19&&(x-4451.6)**2+(z-18646.8)**2<77**2)return true
  return y< -53&&y> -65&&(x-2260.2)**2+(z+413)**2<187**2||
    y< -33&&y> -49&&(x-1551.3)**2+(z+125.1)**2<155**2||
    y< -9&&y> -29&&(x-849.1)**2+(z-575.8)**2<149**2
}

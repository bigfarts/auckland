import {E,N} from './archive.js'

// NZTM2000, EPSG:2193. GRS80 ellipsoid and the LINZ national grid
// parameters. Latitudes and longitudes are in decimal degrees.
// https://www.linz.govt.nz/guidance/geodetic-system/coordinate-systems-used-new-zealand/projections/new-zealand-transverse-mercator-2000-nztm2000
const deg=Math.PI/180,central=173
const a=6378137,f=1/298.257222101
const e=f*(2-f),ep=e/(1-e),k=.9996
const fe=1600000-E,fn=N-10000000
const m0=1-e/4-3*e**2/64-5*e**3/256-175*e**4/16384
const m2=3*e/8+3*e**2/32+45*e**3/1024+105*e**4/4096
const m4=15*e**2/256+45*e**3/1024+525*e**4/16384
const m6=35*e**3/3072+175*e**4/12288
const m8=315*e**4/131072
const meridian=phi=>a*(m0*phi-m2*Math.sin(2*phi)+m4*Math.sin(4*phi)-m6*Math.sin(6*phi)+m8*Math.sin(8*phi))

export function fromLatLon(lat,lon){
  const phi=lat*deg,c=Math.cos(phi)
  const l=(lon-central)*deg*c
  const r=a/Math.sqrt(1-e*Math.sin(phi)**2)
  const v=ep*c*c,t=Math.tan(phi)**2
  const east=fe+k*r*(l+(1-t+v)*l**3/6+(5-18*t+t*t+72*v-58*ep)*l**5/120+
    (61-479*t+179*t*t-t**3)*l**7/5040)
  const south=fn-k*(meridian(phi)+r*Math.tan(phi)*(l*l/2+(5-t+9*v+4*v*v)*l**4/24+
    (61-58*t+t*t+600*v-330*ep)*l**6/720+(1385-3111*t+543*t*t-t**3)*l**8/40320))
  return [east,south]
}
export function latLon(x,z){
  const north=(fn-z)/k
  let phi=north/(a*m0)
  for(let j=0;j<3;j++)phi-=(meridian(phi)-north)*(1-e*Math.sin(phi)**2)**1.5/(a*(1-e))
  let lat=phi/deg,lon=central+(x-fe)/(a*k*deg*Math.cos(phi))
  // Solve the forward series in the local neighbourhood. Keep the same
  // equations for display, search, shared links and bearing correction.
  for(let j=0;j<5;j++){
    const [u,v]=fromLatLon(lat,lon)
    lat+=(v-z)/(a*deg*k)
    lon+=(x-u)/(a*deg*k*Math.cos(lat*deg))
  }
  return [lat,lon]
}
export function gridConvergence(x,z){
  const [lat,lon]=latLon(x,z)
  const [u,v]=fromLatLon(lat+.0005,lon)
  return -Math.atan2(u-x,z-v)
}
export const coordinateText=(x,z)=>latLon(x,z).map(v=>v.toFixed(6)).join(', ')
export function coordinateQuery(input){
  const clean=input.trim().replaceAll('−','-')
  const pair=/^([+-]?\d+(?:\.\d+)?)\s*°?\s*([NS])?(?:\s*[,;]\s*|\s+)([+-]?\d+(?:\.\d+)?)\s*°?\s*([EW])?$/i.exec(clean)
  if(!pair)return null
  let lat=Number(pair[1]),lon=Number(pair[3])
  if(pair[2])lat=Math.abs(lat)*(pair[2].toUpperCase()==='S'?-1:1)
  if(pair[4])lon=Math.abs(lon)*(pair[4].toUpperCase()==='W'?-1:1)
  if(!pair[2]&&!pair[4]&&lat>166&&lon<0)[lat,lon]=[lon,lat]
  if(lat< -39||lat> -34||lon<171||lon>179)return {outside:true}
  const [x,z]=fromLatLon(lat,lon)
  return {x,z,lat,lon}
}

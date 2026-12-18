import {noise} from './world.js'

export const vehicleLengths=[4.647,5.022,4.202,4.752,4.668,4.168,5.336]
export const lengthOf=(id,k)=>vehicleLengths[k]*(.973+noise(id,16)*.057)
export const halfLength=k=>vehicleLengths[k]*.516+.047
// A conservative side envelope that includes mirrors and wheel travel.
// Requiring separation on a single world axis fails as soon as a car
// turns. Test the two longitudinal and two transverse axes instead.
export function intersects(a,b){
  const x=b.at.x-a.at.x,z=b.at.z-a.at.z
  if(Math.abs(x)>6.22||Math.abs(z)>6.22||x*x+z*z>38.6||Math.abs(a.y-b.y)>1.62)return false
  const u=Math.abs(a.tx*b.tx+a.tz*b.tz),v=Math.abs(a.tx*b.tz-a.tz*b.tx)
  const m=halfLength(a.kind),n=halfLength(b.kind),r=.994
  if(Math.abs(z*a.tx-x*a.tz)>=r*(1+u)+n*v||Math.abs(z*b.tx-x*b.tz)>=r*(1+u)+m*v)return false
  return Math.abs(x*a.tx+z*a.tz)<m+n*u+r*v&&Math.abs(x*b.tx+z*b.tz)<n+m*u+r*v
}

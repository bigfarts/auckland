// SH20 at Maioro Street. New Lynn–Sandringham cycleway 1222855831
// runs around the drainage channel. The DSM preserves the lip and its
// rail; the bare-earth grid interpolates across parts of the structure.
// Columns are local x,z,upper substrate,lower bank and end fade.
import {headwall,ease,upperTerrace,seatExit} from './terrain-headwall.js'

const edge=[
  [-2454.32,5120.76,54.778,54.402,0],
  [-2450.75,5122.69,54.924,54.115],
  [-2446.12,5124.24,55.019,52.743],
  [-2442.73,5125.13,55.057,51.654],
  [-2439.81,5125.44,55.072,49.861],
  [-2436.48,5126.13,55.117,47.695],
  [-2434.17,5126.27,55.103,46.59],
  [-2431.26,5125.64,55.042,46.372],
  [-2428.42,5124.26,54.943,48.477],
  [-2426.35,5122.88,54.794,51.153],
  [-2423.26,5119.91,54.522,53.813],
  [-2421.22,5117.69,54.366,54.156,0]
]
export const maioroBank=put=>headwall(put,edge)
export function maioroExit(fw){
  seatExit(fw,524526504,19,[55.171,55.189,55.198,55.181,55.122,54.992,54.82])
}
export function maioroGrade(x,z,h){
  if(x< -2455||x> -2421||z<5111||z>5135)return h
  // Keep the toe of the eastern wing at the lower channel level.
  if(z<5126.2){
    const d=Math.abs(x+2433.35-.323*(z-5122.45))
    const bed=46.404+.279*Math.max(0,d-1.84)**2
    const w=ease((z-5111)/5)*ease((5.8-d)/3.14)
    h+=w*Math.min(0,bed-h)
  }
  return upperTerrace(edge,x,z,h,.012,8.63)
}

import {lloydSite} from './architecture-lloyd-plan.js'
// Lloyd Elsmore hockey. The two sides share a continuous surveyed
// footpath. Check both neighbourhoods and all six current team covers.
import {dugoutPlan} from './architecture-dugout-plan.js'
import {vicinityStamp} from './architecture-passage-stamp.js'
import {structureStamp} from './architecture-plan-stamp.js'
import {fieldTurfs} from './streetscape-field-turfs.js'

export const eastPitch=fieldTurfs.find(r=>r[0]===295585327)
export const westPitch=fieldTurfs.find(r=>r[0]===82249070)
const east=[[0,[1956,9505,2175,9839,2075,9905,1855,9571]]]
const west=[[0,[604,10392,824,10726,573,10891,353,10556]]]
const checked=new WeakMap()
function ready(s){
  if(!s.b||!s.r||!s.a||vicinityStamp(s,east,.25)!==1306327969||
    vicinityStamp(s,west,.25)!==2146287834)return false
  let count=0
  for(const r of s.b)if(dugoutPlan(r))count++
  return count===6&&s.a.some(([k,,p])=>k===4&&structureStamp([0,p,0])===110273205)
}
export function teamAreas(s){
  if(s?.i!==11||s.j!==4)return false
  if(!checked.has(s))checked.set(s,ready(s))
  return checked.get(s)
}

// Trace the ends of the paved areas at the points where the wider
// apron merges with the footpath. Metres in the two pitch frames.
const blue=[-26,-30.21,-26,-33.77,-18.26,-33.76,-17.67,-35.48,
  -17.56,-39.05,-15.76,-39.05,-15.45,-36.21,-13.72,-38.1,
  13.56,-38.05,15.36,-36.26,15.49,-39,17.17,-39,17.34,-35.49,
  17.84,-33.87,25.65,-33.81,25.66,-30.21]
const landing=[-11.08,-33.74,10.98,-33.74,10.9,-36.44,-8.93,-36.45,
  -11.08,-35.88]
const green=[-20.41,30.13,20.74,30.13,20.69,31.91,18.61,32.15,
  17.49,34.29,-16.47,34.33,-18.14,33.22,-20.5,32.19]
const training=[-16.59,34.53,17.36,34.52,17.13,57.43,-16.9,56.2]

export function teamPaving(g,ink,b,pad=0,s=null){
  if(s){
    if(!teamAreas(s))return
  }else{
    const r=b.size*.5+pad
    if(Math.abs(b.cx-13332)>r+90||Math.abs(b.cz-5811)>r+68||
      !teamAreas(b.region.at(13350,5800)))return
  }
  const fill=(path,col)=>{
    g.fillStyle=col
    g.beginPath()
    g.moveTo(path[0],path[1])
    for(let j=2;j<path.length;j+=2)g.lineTo(path[j],path[j+1])
    g.closePath()
    g.fill()
  }
  for(const row of [eastPitch,westPitch]){
    const [,x,z,c,d]=row
    g.save()
    g.transform(c,d,-d,c,x-(s?.x??0),z-(s?.z??0))
    if(row===eastPitch){
      fill(blue,ink.old)
      // The spectator concourse between the two turfs. Trace the
      // ends beside the west bank and the planted entrance ramp.
      if(lloydSite(s??b.region.at(13350,5800))){
        fill([-26.3,30.45,47.48,30.45,49.51,36.75,51.41,40.92,53.48,45.91,51.51,45.44,
          47.63,41.46,44.38,40.77,37.98,39.49,34.62,37.55,30.75,37.6,29.16,40.66,
          28.39,40.7,24.83,44.17,24.79,47.73,28.42,51.18,35.4,51.51,42.73,51.35,
          46.25,50.31,51.12,46.68,53.51,46.11,47.21,52.94,44.98,54.66,43.39,55.01,
          43.21,56.86,38.58,57.07,37.63,58.59,24.6,59.29,24.7,61.3,-26.11,61.3,
          -25.7,58.93,-23.83,58.67,-23.93,33.25,-26.29,32.5],ink.old)
        // Suppress lawn sprouts on the elevated path and its landing.
        fill([25.14,44.56,30.09,44.87,52.1,44.87,52.1,47.06,30.09,47.06,25.14,47.37],ink.concrete)
        fill([-37.16,43,-29.08,43,-29.08,49.15,-37.16,49.15],ink.old)
      }
      fill(landing,ink.concrete)
    }else{
      fill(green,ink.concrete)
      // Keep the overview ortho. The walking mask uses the existing
      // synthetic pitch palette, without inventing any painted lines.
      if(!s)fill(training,'rgb(29,204,236)')
    }
    g.restore()
  }
}

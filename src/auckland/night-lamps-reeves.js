// Approximate sheltered lighting beneath Rā Hihi, where the viaduct
// now covers the former roadside lamps on Reeves Road. Attach fittings
// below the concrete. A point on the bridge surface cannot light through
// the bearings, and the cornice at the first pier is wider than its neck.
import {pakurangaStation,pakurangaSpans} from './terrain-pakuranga.js'
import {stationStrip} from './night-lamps-strips.js'

export function reevesRoadLamps(b,p){
  if(p.u<pakurangaSpans[4]||p.u>pakurangaSpans[8])return
  pair(b,p,5.76,2.614)
  if(p.u<pakurangaSpans[8]){
    const end=pakurangaSpans[pakurangaSpans.indexOf(p.u)+1]
    const gap=pakurangaStation((p.u+end)*.5)
    pair(b,gap,3.276,1.554+.014*3.276)
  }
}
function pair(b,p,v,depth){
  b.at(p.x,p.y,p.z,Math.atan2(-p.tz,p.tx),()=>{
    for(const z of [-v,v]){
      const x=p.x-z*p.tz,w=p.z+z*p.tx
      const deck=b.ground(x,w)+.112
      b.box(0,-depth-.039,z,1.283,.111,.286,0x767774,'metal')
      stationStrip(b,0,-depth-.108,z,1.164,.035,.217,0xf7f7f1,deck)
      if(!b.level)for(const u of [-.587,.587]){
        b.box(u,-depth-.098,z,.069,.047,.256,0x505454,'metal')
      }
    }
  })
}

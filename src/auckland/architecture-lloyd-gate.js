// Stop at the actual wire-gate opening on the south path. The small
// archived shed lies over a planted island and the loop footpath.
// Evidence and path checks in scripts/auckland/lloyd-gate.md.
import {vicinityStamp} from './architecture-passage-stamp.js'
import {laneStamp} from './architecture-plan-stamp.js'

export const formerGate=[4063807,[1582,10626,1610,10668,1572,10694,1544,10652],103,30,30,0,9,1,0]
export const gateSpans=[152312,199338,[4538,22,3988328537,null]]
const gates=[
  [4,0,'',[222,10269,751,11173,1541,10662,1560,10690]],
  [4,0,'',[1587,10672,1651,10630,2466,10102,2027,9412,1811,9050,1786,9066]]
]
const access=[[1182155689,879563196],[1182155692,1833389717],[1182155693,755335518]]

export function openLloydGate(objects){
  const n=objects.b.findIndex(q=>q[0]===formerGate[0])
  if(n<0||!objects.l||!objects.r||!objects.d||
    JSON.stringify(objects.b[n])!==JSON.stringify(formerGate)||
    vicinityStamp(objects,[formerGate],9)!==1862787928)return
  if(!context(objects))return
  objects.b.splice(n,1)
  return true
}

function context(objects){
  for(const [id,digest] of access){
    const lane=objects.r.find(q=>q[0]===id)
    if(!lane||laneStamp(lane)!==digest)return
  }
  return gates.every(g=>objects.l.some(q=>q[0]===4&&q[3][0]===g[3][0]&&JSON.stringify(q)===JSON.stringify(g)))
}

// The clipped hedge shares the fence line. The first few shrubs turn
// around the verified floodlight base. Keep the original spacing and
// height beyond the last well resolved section, under the taller tree.
export function southHedge(s,line){
  if(s.i!==11||s.j!==4||JSON.stringify(line)!=='[7,0,"",[1516,10682,994,11026]]'||
    !s.r||!s.b||s.b.some(r=>r[0]===formerGate[0])||!context(s))return
  return index=>{
    if(index>=53)return
    const v=57.09+(index+.5)*48.06/53
    const pole=Math.abs(v-59.19)<1.01
    const u=pole?54.306:53.902
    const x=13372.2587+.54861077*u-.83607788*v,z=5789.7085+.83607788*u+.54861077*v
    return [x,z,13.421+.002*(v-57.09),pole?.907:v>98?1.17:1.353,index?.764:.46]
  }
}

// One low circular crown was extracted from this continuous strip.
// Keep the source, and only omit its duplicate instance when the
// matching trimmed shape was actually installed in its owner block.
export function coveredShrub(b,x,z){
  if(Math.hypot(x-13330.5,z-5881.5)>.63)return
  const n=b.crowns.findIndex(p=>p.kind===0&&!p.form&&p.key===3744256371&&p.h===3&&
    p.rx===8/3&&p.rz===7/3&&p.x+b.ox===13330.5&&p.z+b.oz===5881.5)
  if(n>=0)b.crowns.splice(n,1)
}

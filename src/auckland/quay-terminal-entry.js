// Native BA32_1000_3505 imagery, same axes as the laser survey.
import {annexSite} from './architecture-annex-plan.js'
import {laneStamp} from './architecture-plan-stamp.js'
import {deck} from './airport-finish.js'

const routes=[[809867663,4057562647],[1153134764,285550444],[1153134765,3882080044],[1153134766,716419798]]
export function terminalAccess(sheet){
  if(sheet?.i!==1||sheet.j!==-2||!sheet.p||!sheet.r)return false
  return sheet.b.some(q=>q[0]===-165253725987&&annexSite.unit(q))&&
    sheet.p.some(([k,x,z,h,s])=>k===21&&x===11396&&z===10910&&!h&&!s)&&
    sheet.p.some(([k,x,z,h,s])=>k===2&&x===11396&&z===10894&&!h&&s==='zebra')&&
    routes.every(([id,h])=>sheet.r.some(q=>q[0]===id&&laneStamp(q)===h))
}

export function entryPaint(g,mark){
  const white=deck.roadWhite,amber=deck.roadAmber
  // Northern pedestrian link and the second set of bars on the outer
  // concrete throat. Positions and alignment follow the 2024 capture.
  mark([-27.57,-61.31,31.18,-61.96,32.83,-66.58],.115,white)
  mark([-27.57,-62.79,30.07,-63.45,31.47,-67.38],.115,white)
  g.fillStyle=white
  for(let k=0;k<8;k++)g.fillRect(4.24+.94*k,-62.28-.012*k,.422,1.535)
  for(let k=0;k<13;k++)g.fillRect(-39.71+.894*k,-61.51-.017*k,.412,1.525)
  // Green walkway symbols, in both directions.
  for(const [x,z,turn] of [[-11.47,-62.22,1],[3.43,-62.46,1],[13.16,-62.53,0],[30.37,-62.72,0]]){
    g.save()
    g.translate(x,z)
    g.rotate(turn?1.56:-.011)
    g.fillStyle='#25e9ff'
    if(turn)g.fillRect(-.677,-.825,1.354,1.65)
    else g.fillRect(-.825,-.677,1.65,1.354)
    walkingFigure(g,white,mark)
    g.restore()
  }
  mark([1.93,-60.62,2.12,-58.09,4.76,-57.82],.14,white)
  mark([12.44,-59.29,14.91,-56.1,16.66,-57.46],.146,white)
  mark([11.4,-40.94,14.85,-43.25,30.4,-20.12],.127,white)
  mark([25.4,-28.77,29.18,-30.79],.113,white)
  // Original stencilled bay numbers, read from the exit side.
  for(const [x,z,digits] of [
    [10.73,-29.94,[0,.167,.088,.22,.088,-.191]],
    [10.25,-39.42,[-.118,.109,-.047,.222,.099,.176,.088,.048,-.124,-.195,.145,-.195]],
    [13.72,-41.71,[-.115,.219,.108,.219,-.014,.023,.118,.002,.096,-.136,.024,-.217,-.128,-.181]]
  ]){
    g.save()
    g.translate(x,z)
    g.rotate(2.564)
    mark(digits,.079,amber)
    g.restore()
  }
  // The older rectangle, broken arc and arrow are faint. Encode their
  // residual coverage in the existing hardstand mask.
  mark([11.76,-41.41,8.8,-45.27,12.07,-47.49,14.15,-44.58],.113,'#00e9a8')
  mark([10.21,-41.04,7.54,-45.02,7.38,-46.89],.366,'#00e9b4')
  mark([7.56,-49.31,7.35,-50.07,7.69,-50.97],.162,'#05ecff')
  mark([7.96,-51.56,8.41,-52.28,8.74,-52.54],.14,'#07edff')
  mark([9.98,-54.3,10.67,-53.34,10.41,-54.71],.345,'#0af0ff')
}

export function walkingFigure(g,white,mark){
  g.fillStyle=white
  g.beginPath()
  g.arc(.389,-.063,.126,0,2*Math.PI)
  g.fill()
  mark([.24,-.043,-.107,.056,-.399,.288],.116,white)
  mark([-.107,.056,-.217,-.128,-.431,-.166],.089,white)
  mark([.064,-.01,.058,-.234,.237,-.315],.086,white)
  mark([.106,.009,-.031,.235,.023,.36],.082,white)
}

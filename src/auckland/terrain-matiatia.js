import {span,rail,guard} from './ferry-walk.js'

// The old Mātiatia wharf has two short links either side of the fixed
// deck. LINZ ground returns the sea floor at the western end. Cut the
// approach back at each OSM pontoon edge and meet its floating level.
const boards=(a,b,w,y,h=y)=>span(a,b,w,y,h,'boards',0xa89b84)
const west=boards([21699.601,-8058.727],[21709.618,-8060.898],1.831,2.733,1.836)
const east=boards([21734.073,-8077.718],[21749.037,-8081.412],1.861,1.838,2.277)
const pair=m=>[rail(m,-1,.142,m.l-.142),rail(m,1,.142,m.l-.142)]
const north={
  floors:[west,east],
  handrails:[...pair(west),...pair(east)]
}

// Parallel boarding lanes on the sides of the main passenger ramp.
// The two OSM stair returns on the south flank follow a covered deck.
// LiDAR measures the roof instead of the walk. Reconstruct the incline
// between the floating stage and the actual fixed hall landing.
const inner=boards([21723.515,-8018.757],[21737.53,-8022.136],1.853,1.836,2.853)
const angle=Math.atan2(-4.45,19.75),c=Math.cos(angle),s=Math.sin(angle)
const local=(u,v)=>[21731.65+c*u-s*v,-8009.25+s*u+c*v]
const stage=boards(local(-8.216,-.119),local(.588,-.119),5.843,1.849)
const ramp=boards(local(.567,.08),local(22.006,.08),4.039,1.861,2.856)
const bend=boards(local(23.1,2.101),local(23.1,-2.985),2.225,2.863)
const close=(m,t)=>guard(m.point(t,-m.w+.072),m.point(t,m.w-.072))
// Stop at the original wharf outline, whose apron already has piles.
function bents(b){
  for(const [m,offsets] of [[stage,[.643,7.941]],[ramp,[4.251,9.684]]]){
    const w=m.w-.375
    for(const t of offsets){
      if(b.level)b.line(...m.point(t,-w-.235,-.438),...m.point(t,w+.235,-.438),.264,.323,0x706456,'harbourPile')
      for(const side of [-1,1]){
        const [x,y,z]=m.point(t,w*side)
        if(b.level)b.pipe([x,-1.84,z],[x,y-.428,z],.196,0x544e43,'harbourPile',.196,10)
        else{
          b.pipe([x,y-.744,z],[x,y-.546,z],.205,0x323834,'marine',.205,10)
          b.line(...m.point(t,w*side,-1.452),...m.point(t,(w-.891)*side,-.482),.144,.118,0x74685a,'harbourPile')
        }
      }
    }
  }
}
const south={
  detail:bents,
  floors:[inner,stage,ramp,bend],
  handrails:[
    ...pair(inner),...pair(stage),close(stage,.071),...pair(ramp),
    rail(bend,-1,4.036),rail(bend,1),close(bend,.071)
  ]
}
export const matiLinks={north,south}

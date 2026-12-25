// Manurewa. 2024 Woolpert BB32 1530. All five standing vessels occur
// on the direct skyline page, including the three named by OSM way ID.
// The separate old sheds are on the packed page. See feedmill.md.
import {laneStamp} from './architecture-plan-stamp.js'
import {plateStamp} from './architecture-plate-plan.js'

export const feedmill={
  origin:[14300,19930],angle:-.2989,grounded:true,feed:true,
  original:[[-1348139783,340186378,117],[-1348139784,2461926717,117],[-1348139785,4239280303,118],
    [4237817,4256120495,119],[4237818,2246933028,120]],
  rings:[[-1348139783,-731,1075,1097,3140,3794],[-1348139784,-1419,-1171,1095,3141,3791],
    [-1348139785,828,-1865,1095,3141,3793],[4237817,832,2478,552,3150,3353],
    [4237818,-324,2834,552,3149,3349]],
  n:112243,size:149337,
  retired:[[4237601,4153682391,945928275,99896,54,1016973105],
    [4237602,3771483993,3772407837,99950,22,126095528],
    [4237610,231573358,900579252,100405,54,4000622833]]
}

// Check both the landing area and the connecting mill footprint.
// Two obsolete records lie fully inside the NE tank. The exposed part
// of the third is clear to grade. Keep all or none on a changed sheet.
export function millRevision(site,rows,context){
  const road=context?.r?.find(q=>q[0]===975107557)
  if(!road||laneStamp(road)!==3960570107||!context.d)return
  if(context.d.some(([x,z])=>Math.hypot(x-1100,z-730)<44))return
  const neighbour=rows.find(q=>q[0]===4237815)
  if(!neighbour||neighbour.length!==12||neighbour[9]!==''||plateStamp(neighbour)!==3932268759)return
  const removed=[]
  for(const [id,stamp] of site.retired){
    const k=rows.findIndex(r=>r[0]===id)
    if(k<0||rows[k].length!==9||plateStamp(rows[k])!==stamp)return
    removed.push(k)
  }
  return ()=>{
    for(const k of removed.sort((a,b)=>b-a))rows.splice(k,1)
    // Follow the dark service strip between the standing tanks and
    // the grass berm. Keep the loop ends, all links and the full width.
    road[7].splice(18,16,21738,15329,21489,14526,21422,14308,21425,14210,21486,14139,
      21625,14094,21882,13995,22037,13964,22244,13965)
  }
}

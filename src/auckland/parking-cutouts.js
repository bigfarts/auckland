// Source gardens are independent areas. The original class-7 polygons
// sometimes span both the asphalt and the beds, or parking below a park.
// Never change the areas themselves. Paths and parking paint stay above.
import {padStamp,surfaceStamp} from './architecture-paving.js'
import {pathBounds,within} from './world-math.js'
import pages from './parking-cutout-data.js'

export function parkingCutouts(tile,areas){
  const page=pages[tile.i+'_'+tile.j]
  if(!page)return
  const cuts={}
  for(const [index,stamp,openings,finish,upper] of page){
    if(padStamp(tile.a[index]??[])!==stamp)continue
    if(finish===undefined){
      if(areas[index]!==1)continue
      const holes=[]
      for(const [i,check] of openings){
        const area=tile.a[i]
        if(area&&surfaceStamp(area,3)===check)holes.push(area[2])
      }
      if(holes.length)cuts[index]={holes}
    }else{
      // Keep a newly mapped surface lot. If another surface car park
      // bounds the photographed lawn its outline must still match too.
      if(areas[index]||upper&&(areas[upper[0]]!==1||padStamp(tile.a[upper[0]]??[])!==upper[1]))continue
      cuts[index]={holes:openings,finish}
    }
  }
  return cuts
}

// The horizon also packs a 4 m land class under the fine paint. Correct
// only centres inside the holes and leave the original land grid intact.
export function cutoutCover(s,cuts,land){
  if(!cuts)return
  for(const {holes} of Object.values(cuts))for(const ring of holes){
    const {a,b,c,d}=pathBounds(ring,.1)
    for(let j=Math.max(0,Math.floor(b/4));j<300&&j*4<d;j++)
      for(let i=Math.max(0,Math.floor(a/4));i<300&&i*4<c;i++){
        const k=i+300*j
        if(within(ring,i*4+2,j*4+2,.1))land[k]=s.cover[k]>14?2:5
      }
  }
}

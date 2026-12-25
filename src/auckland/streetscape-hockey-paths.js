// National Hockey Centre. The four field surrounds are independent
// of the high ball stops. Keep all original gates and lane offsets.
// Heights here refer to the open panels, not the total height of any
// retaining bank under the path. See scripts/auckland/hockey-paths.md.
import {structureStamp} from './architecture-plan-stamp.js'
import {fieldTurfs} from './streetscape-field-turfs.js'

const surrounds=[
  [999818136,697192719,[-54.98,-35.91,52.13,-35.91,52.13,32.92,
    18.49,32.92,15.03,35.17,-15.58,35.17,-18.66,32.92,-54.98,32.92]],
  [999818137,309360305,[-55.04,-34.59,-41.42,-34.59,-34.1,-34.23,-24.9,-34.23,-16.14,-34.42,-15.24,-40.12,
    -11.66,-39.25,-6.74,-36.43,52.3,-36.43,52.3,33.06,18.28,33.06,
    15.19,35.92,-15.87,35.92,-18.88,33.06,-55.04,33.06]],
  [999818138,4011892637,[-53.17,-32.87,53.53,-32.87,53.53,34.16,
    -53.17,34.16]],
  [999818139,2437361208,[-53.93,-34.16,-51.31,-39.46,53.94,-39.46,
    53.94,35.23,-53.93,35.23]]
].map(([id,stamp,loop])=>({pitch:fieldTurfs.find(r=>r[0]===id),stamp,loop}))

// Source polylines in sheet -4_-11, with the half-open range of
// supported segments on each. Four short interior runs, then gate,
// road and woodland perimeter. Qualifiers on a new survey take priority.
const panels=[
  [[10466,7928,11024,7834,11064,7832],0,2,1.12],
  [[11064,7452,11119,7806],0,1,1.12],
  [[11014,7092,10968,6808],0,1,1.12],
  [[11088,7831,10931,6790],0,1,1.12],
  [[11358,9102,10612,9216],0,1,1.8],
  [[10612,9216,10560,8835,10510,8842,10370,7958,10210,6896],2,4,1.8],
  [[11780,7132,11744,7138,11730,7042,11708,7048,11641,6675,
    10931,6790,10403,6874,10400,6864,10210,6896],0,8,1.8],
  [[11501,9282,12210,9170,12253,9163,12286,9158,12328,9160,12175,8127,
    12095,8060,12070,8054,12029,8060,11906,8046,11864,7996,11839,7702,
    11762,7222,11776,7222,11780,7132,11782,7012,11818,6864,11816,6840,
    11806,6766,11776,6612,11674,5970,11664,5904],0,19,1.8]
]

const cache=new WeakMap()
export function hockeySurround(s){
  if(s?.j!==-11||s.i!==-4&&s.i!==-3||!s.a)return false
  if(cache.has(s))return cache.get(s)
  const stamps=new Set()
  for(const [k,,p] of s.a)if(k===4&&p.length===10){
    const path=s.i===-4?p:p.map((v,i)=>i%2?v:v+12000)
    stamps.add(structureStamp([0,path,0]))
  }
  const ok=surrounds.every(({stamp},j)=>s.i===-3&&j<3||stamps.has(stamp))
  cache.set(s,ok)
  return ok
}

export function hockeyPanels(s,path){
  if(!hockeySurround(s))return
  const offset=s.i===-3?12000:0
  return panels.find(([q])=>q.length===path.length&&
    q.every((v,i)=>v===path[i]+(i%2?0:offset)))
}

// Use the same physical edges and colour slot as the nearby concrete
// paths. Cut out each full pitch including the coloured run-off in
// both passes so the lower resolution route mask leaves the turf alone.
export function hockeyPaths(g,tone,b,pad=0,s=null){
  if(s){
    if(!hockeySurround(s))return
  }else{
    const r=b.size*.5+pad
    if(Math.abs(b.cx+3677)>r+106||Math.abs(b.cz+12400)>r+136)return
  }
  for(const {pitch,loop} of surrounds){
    const [,x,z,c,d,l,w,,[left,right,top,bottom]]=pitch
    if(s?s.i===-3&&pitch!==surrounds[3].pitch:!hockeySurround(b.region.at(x,z)))continue
    g.save()
    g.transform(c,d,-d,c,x-(s?.x??0),z-(s?.z??0))
    g.fillStyle=tone
    g.beginPath()
    g.moveTo(loop[0],loop[1])
    for(let i=2;i<loop.length;i+=2)g.lineTo(loop[i],loop[i+1])
    g.closePath()
    g.rect(-l-left,-w-top,2*l+left+right,2*w+top+bottom)
    g.fill('evenodd')
    g.restore()
  }
}

import {internationalShell,domesticShell} from './airport-mass.js'
import {hubID,internationalID,domesticID,canopyIDs,roofs,hubColumns,cores,intBays,domBays,
  terminalIDs,newPierID,airportPoint} from './airport-plan.js'
import {bridgeU,bridgeLevel,bridgeHalf,flights} from './airport-access.js'

// A roof-print in the public survey can span an entire car park,
// crossing and terminal. Fill only the volumes that really intercept
// skylight. Heights are absolute and shared with the walking geometry.
function volumes(){
  const groups=new Map()
  for(const fid of [internationalID,domesticID,hubID,4145818,...canopyIDs])groups.set(fid,[])
  let owner
  function ring(points,bottom,top){
    const path=points.flatMap(([u,v])=>airportPoint(u,v))
    let x=Infinity,z=Infinity,east=-Infinity,south=-Infinity
    for(let i=0;i<path.length;i+=2){
      x=Math.min(x,path[i]);z=Math.min(z,path[i+1])
      east=Math.max(east,path[i]);south=Math.max(south,path[i+1])
    }
    groups.get(owner).push({path,bottom,top,x,z,east,south})
  }
  function box(u,y,v,w,h,d){
    const a=u-w*.5,b=u+w*.5,c=v-d*.5,e=v+d*.5
    ring([[a,c],[b,c],[b,e],[a,e]],y,y+h)
  }
  function post(u,v,low,high,size){box(u,low,v,size,high-low,size)}
  // Vertical panes transmit daylight. The enclosing roof and column
  // locations determine how much sky the shaded walk can actually see.
  const mass={ring,box,post,glass(){}}
  function strip(b,near,far,low,high){
    const left=-.639,right=b.length+.639
    ring([b.at(left,near),b.at(right,near),b.at(right,far),b.at(left,far)],low,high)
  }
  owner=internationalID
  internationalShell(mass)
  for(const b of intBays){
    const depth=b.i===0||b.i>10?5.94:8.085
    strip(b,-depth,9.84,15.45,20.35)
    strip(b,9.84,b.depth,b.level+4.827,20.35)
  }
  owner=domesticID
  domesticShell(mass)
  for(const b of domBays){
    strip(b,-4.36,0,10.37,10.767)
    strip(b,0,b.depth,10.37,13.48)
  }
  const near=flights[0].top,far=flights[1].top
  box(bridgeU,bridgeLevel-.571,(near+far)*.5,bridgeHalf*2,.571,far-near)
  box(bridgeU,bridgeLevel+2.651,(near+far)*.5,bridgeHalf*2.23,.332,far-near)
  owner=4145818
  box(597.6,9.89,360.5,109.54,.274,73)
  owner=hubID
  box(111.52,11.457,35.011,222.792,15.034,69.827)
  ring([[14,68],[156,68],[146.6,85.4],[17.71,85.4]],10.371,18.846)
  for(const [x,z]of hubColumns)post(x,z,4,11.457,.772)
  for(const [x,z,w,d]of cores)box(x,4.273,z,w,24.019,d)

  const covered=[
    -1015393300,-1015393300,-1015393300,-1015393300,-1015393300,-1015393300,
    internationalID,internationalID,internationalID,-1194915840,
    -623073015,-623073015,-623073015,-623073015,-623073015,
    -1454073903,-1454073906,-1463909345,-1463909345,-891838537,-891838540
  ]
  for(const [i,[x,z,a,b,w,y]]of roofs.entries()){
    owner=covered[i]
    const width=w*.5/Math.hypot(x-a,z-b)
    const u=width*(z-b),v=width*(a-x)
    ring([[x+u,z+v],[x-u,z-v],[a-u,b-v],[a+u,b+v]],y-.143,y+.149)
  }
  return groups
}

let index
export function airportVolumes(fid){
  if(!terminalIDs.has(fid)||fid===newPierID)return
  index??=volumes()
  return index.get(fid)
}

// The directed survey only covers verified signal approaches. Keep
// the end point and road profile with each OSM id so a subdivided or
// reclassified way cannot silently inherit its previous arrows.
import {turnRows} from './streetscape-arrows-data.js'

export function turnProfile(e){
  return Math.round(100*e.width)*32+2*e.n+(e.flags&1)
}

export function surveyedTurns(e){
  const id=e.reverse?-e.id:e.id
  let first=0,last=turnRows.length/5
  while(first<last){
    const i=(first+last)>>>1
    const row=5*i
    if(turnRows[row]<id)first=i+1
    else if(turnRows[row]>id)last=i
    else{
      if(turnRows[row+1]===Math.round(e.b.x*10)&&turnRows[row+2]===Math.round(e.b.z*10)&&
         turnRows[row+3]===turnProfile(e))return turnRows[row+4]
      break
    }
  }
  return 0
}

// Lanes are stored from driver left to right, three bits per lane
// (left 1, ahead 2, right 4). A leading 1 preserves unmarked lanes.
// The existing paint loop starts at the driver's right, the low bits.
export const turnCount=code=>(31-Math.clz32(code))/3
export const turnMask=(code,i)=>code>>>(3*i)&7

// Keep the stop bar, centre line, flush median and opposing traffic
// fixed. A measured two-plus-one or three-plus-two approach can use
// its full half of the sealed carriageway for the extra turning lane.
export function turnPitch(road,count){
  return Math.min(road.pitch,(road.single?road.left*2:road.left-road.median)/count)
}

// A turning pocket may have one more lane than the dashed upstream
// layout. Join the shared separators, splitting the width difference
// across the final two lanes so neither is pinched at the kerb.
export function separatorTail(road,count,lane,i){
  const offset=i*lane
  if(count<3||road.single||count<=road.count*.5)return offset
  const drift=road.pitch-lane
  if((count-2)*drift>2*(lane-2.5))return offset
  return i<count-1?i*road.pitch:offset+.5*(i-1)*drift
}

const right=[[.105,1.74],[.405,1.263],[.405,1.876],[1.02,.92],[.405,0],[.405,.65]]
const straight=[[.11,1.72],[.424,1.72],[0,0],[-.424,1.72],[-.11,1.72]]
const fork=right.map(([x,y])=>[Math.max(.11,x),y+1.87])
fork.push([.11,2.968])
const reflect=p=>p.map(([x,y])=>[-x,y]).reverse()
const tip=[[-.105,4.36],[.105,4.36],...right,[-.105,1.43]]
const tail=[[-.11,4.49],[.11,4.49]]
// One outline per marking prevents a winding cancellation or double
// coverage where a side head meets the stem of a shared through lane.
export const turnShapes=[
  [],reflect(tip),[...tail,...straight],[...tail,...straight,...reflect(fork)],tip,
  [[-.105,4.36],[.105,4.36],...right,[0,1.269],...reflect(right)],
  [...tail,...fork,...straight],[...tail,...fork,...straight,...reflect(fork)]
]

import {unitLength,regionalDimensions} from './train-schedule.js'

export const driving=24.30,centre=unitLength-2*driving
export const vestibule=.801,highFloor=1.143
export const amEnd=11.798,trailerEnd=11.381
export const doorWidth=1.45
export const cabDoors=[-5.922,3.574]
export const trailerDoors=[-4.667,4.667]
export const gangway=1.185
// Start, end and row count of each raised seating bay. Share these with
// the seated poses so their feet stay on the correct floor at every LOD.
const bays=[
  [[-amEnd,cabDoors[0]-1.103,5],[cabDoors[1]+1.103,9.704,5],
    [cabDoors[0]+1.103,cabDoors[1]-1.103,8]],
  [[-trailerEnd,trailerDoors[0]-1.103,6],[trailerDoors[1]+1.103,trailerEnd,6]]
]
export const seatBays=trailer=>bays[+trailer]
// Te Huia has facing bays with tables. Leave the service aisle and
// driving trailer's equipment bay free of seats and seated passengers.
const regionalRows={
  coach:{rows:[[-8.92,1],[-7.51,-1],[-4.512,1],[-3.679,1],[-2.261,-1],
    [-1.538,1],[-.709,1],[.709,-1],[1.538,-1],[2.261,1],[3.679,-1],[4.512,-1],
    [7.51,1],[8.92,-1]],tables:[-8.215,-2.97,0,2.97,8.215]},
  cafe:{rows:[[-8.92,1],[-7.51,-1],[7.51,1],[8.92,-1]],tables:[-8.215,8.215]},
  driving:{rows:[[-6.489,1],[-5.071,-1],[-1.552,1],[-.709,1],[.709,-1],[1.552,-1]],
    tables:[-5.78,0]}
}
export const regionalBay=type=>regionalRows[type]
export function saloonFloor(trailer,z){
  const gap=trailer?Math.abs(z)-trailerDoors[1]:Math.min(...cabDoors.map(d=>Math.abs(d-z)))
  return gap<.885?vestibule:gap<1.103?(highFloor+vestibule)*.5:highFloor
}

// Distances from each vehicle's midpoint. The cab at the other end
// faces the opposite way. Reversing a set swaps AMA and AMP as well
// as the raised pantograph, without mirroring either cab's lettering.
export function formation(route){
  const cars=[]
  const item=(type,offset,sign,size,bogies,unit=0,variant=0)=>{
    const doors=type==='cab'?cabDoors:type==='trailer'?trailerDoors:type==='coach'?[-5.97,5.97]:
      type==='driving'?[-3.46,3.46]:type==='cafe'?[-5.97,5.97]:[]
    cars.push({type,offset,sign,size,bogies,doors,unit,variant,index:cars.length})
  }
  if(route.units){
    const spacing=(driving+centre)*.5
    for(let i=0;i<route.units;i++){
      const mid=route.half-unitLength*(i+.5)
      const direction=route.direction?2:0
      item('cab',mid+spacing,1,driving,8.204,i,direction)
      item('trailer',mid,1,centre,8.027,i,1)
      item('cab',mid-spacing,-1,driving,8.204,i,2-direction)
    }
  }else{
    // Te Huia runs push-pull. The SRV driving trailer leads northbound.
    const north=route.direction===0
    const ordered=['diesel','coach','cafe','coach','driving']
    let s=route.half
    for(const type of north?ordered.reverse():ordered){
      const length=regionalDimensions[type]
      const sign=(north?-1:1)*(type==='driving'?-1:1)
      const bogies=type==='diesel'?5.1:type==='driving'?5.29:7.172
      item(type,s-length*.5,sign,length,bogies)
      s-=length
    }
  }
  return cars
}

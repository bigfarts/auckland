// A projected strip of glazing has two different rings. The door and
// walk limit follow the inner one. The sloping roof and paving meet the
// outer one. Include the return where the survey changes from the outer
// gutter line to the wall face. See scripts/auckland/glazed-courts.md.
import {pitchStamp} from './architecture-hips.js'
import {edges} from './roofs.js'

const navy=0x283965,ink=0x283447
// Sheet decimetres for both rings, NZVD2016 metres for the elevations.
// A light is [left, right, panes, treatment, sill, depth] along its wall.
// Continue the panel rhythm with plain recessed infill on unresolved
// returns. Those panels are estimates. No entrances there are inferred.
const courts={
  3957460:{
    x:2400,z:7200,stamp:2004610118,name:'Onehunga Accident & Medical',
    wall:[[4380,2785],[4853,2751],[4824,2351],[4685,2360],[4664,2385],
      [4671,2475],[4621,2534],[4380,2553],[4364,2572]],
    gutter:[[4360,2786],[4853,2751],[4822,2330],[4676,2341],[4643,2377],
      [4650,2468],[4611,2514],[4371,2532],[4342,2567]],
    // The car parks and both footways are already mapped. Connect
    // the canopy ends without paving over the planted Church Street strip.
    landings:[
      [[4676,2341],[4643,2377],[4639,2340],[4640,2330],[4681,2326]],
      [[4651,2467],[4611,2515],[4607,2516],[4605,2466]],
      [[4371,2532],[4342,2567],[4329,2545],[4348,2529]]
    ],
    lip:[12.96,0,13.57,13.2,13.08,13.08,13.03,12.99,12.98],
    head:14.08,cap:14.94,first:2,
    faces:{
      2:{bars:24,top:12.85,blade:[10.94,'Awanui Labs'],
        lights:[[.19,8.93,4,'milk',11.15],[9.1,10.19,1,'door',10.56,.31],
          [10.24,10.95,1,'blue',10.56,.31],
          [11.04,13.86,2,'panel',10.83]],
        signs:[[.24,9.64,'Awanui Labs',0xe6e7e6,ink],[10.2,13.77,'Unichem',navy]]},
      3:{bars:5,top:12.8,liner:navy,
        lights:[[.64,2.62,2,'pair',10.45]],
        signs:[[.02,3.24,'Unichem',navy]]},
      4:{bars:15,top:12.8,returns:[[5.16,8.94,2]],
        lights:[[.07,5.07,3,'panel',10.47]],
        signs:[[.19,8.91,'Onehunga Accident & Medical',0xb5b2a2,ink]]},
      5:{bars:10,top:12.68,ridge:15.48,returns:[[.09,3.36,2]],
        lights:[[3.48,5.34,2,'door',10.45],[5.42,7.65,2,'screen',10.49]],
        gable:['The Doctors',ink]},
      6:{bars:40,top:12.68,returns:[[15.73,23.96,5]],
        lights:[[.09,1.29,1,'door',10.42],[1.36,1.78,1,'screen',10.48],
          [1.85,7.54,4,'screen',10.48],[7.98,9.03,1,'door',10.46],
          [9.2,15.53,3,'film',10.47]],
        signs:[[.17,4.97,'The Doctors',0xb72d29],
          [4.97,9.34,'Institute of Sport Physiotherapy',ink],
          [9.75,16.4,'Onehunga Dental Centre',navy]]},
      7:{bars:5,top:12.68,returns:[[.12,2.36,2]]},8:{bars:35}
    }
  }
}

export function glazedWalk(m){
  const site=courts[m.id]
  if(!site)return
  const {s,r}=m
  if(s.x!==site.x||s.z!==site.z||r[0]!==m.id||r[9]!==site.name||
    r[10]?.length||r[11]?.length||r[12]?.length||r[13]?.length||r[14]?.length||
    pitchStamp(r)!==site.stamp)return
  const point=([x,z])=>[s.x+.1*x,s.z+.1*z]
  const ring=site.wall.map(point),rim=site.gutter.map(point)
  return {cover:false,ring,rim,landings:site.landings.map(q=>q.map(point)),lines:edges(ring),path:ring.flat(),gallery:site}
}

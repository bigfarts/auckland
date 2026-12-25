// Match both the source parcel and the neighbouring structure. Station
// intervals use metres from the first endpoint. Omitted stations were
// clear in both the point survey and the aerial photograph.
import {structureStamp} from './architecture-plan-stamp.js'

const surveys=new Map([
  // An open grass strip beside the nursery. The enclosing cross
  // fences return strongly in the same survey and remain in place.
  ['5_10',[
    [4102116,1881731792,[
      [7147.65,12096.75,7165.1,12078.25,3,121,[]],
      [7165.1,12078.25,7182.55,12059.8,3,121,[]],
      [7182.55,12059.8,7200,12041.35,3,121,[]]
    ],11]
  ]],
  ['12_4',[
    [4134792,2507431436,[
      [14962.2,5334.1,14970.35,5354.6,1,3,[[.08,12.67,2.83,1.76]]]
    ]]
  ]],
  ['-8_-23',[
    [-1424563938,349147739,[
      [-8448.85,-26557.75,-8439,-26540.35,1,0,[[.32,12.54,1.17,.85],[18.03,19.86,1.21,.79]]]
    ]]
  ]],
  ['-4_-24',[
    [-886342452,159503219,[
      [-4195.4,-27700.45,-4192.85,-27701.6,2,0,[[0,2.79,1.82]]],
      [-4169.55,-27694.95,-4167.15,-27688.15,2,0,[[0,7.2,1.92]]]
    ]],
    [-1106729308,3583339694,[
      [-4449.7,-27729.45,-4436.95,-27705.8,3,157,[[0,20.77,1.71]]],
      [-4434.75,-27737.55,-4428.25,-27725.5,2,0,[[0,13.68,1.91]]],
      [-4428.25,-27725.5,-4421.75,-27713.45,2,0,[[0,9.86,1.98]]]
    ]],
    [-1106771052,444559058,[
      [-4397.25,-27623.45,-4385.5,-27612.3,2,0,[[.1,6.13,.61],[6.13,16.19,1.68]]],
      [-4385.5,-27612.3,-4373.7,-27601.15,2,0,[[0,16.22,1.66]]],
      [-4388.9,-27629.9,-4385.25,-27631.95,1,3,[[0,4.18,1.22,.56]]],
      [-4385.25,-27631.95,-4379.2,-27635,1,1,[[0,6.77,1.23,.58]]]
    ]]
  ]]
])

export function laserRuns(s){
  const groups=surveys.get(s.i+'_'+s.j)
  if(!groups)return
  const view=new DataView(s.parcels.buffer,s.parcels.byteOffset,s.parcels.byteLength)
  const matches=new Map()
  for(const [fid,stamp,lines,kindGuard] of groups){
    const home=s.b?.find(row=>row[0]===fid)
    if(!home||structureStamp(home)!==stamp||kindGuard&&home[6]!==kindGuard)continue
    for(const [a,b,c,d,kind,flags,spans] of lines){
      const length=Math.hypot(c-a,d-b),tx=(c-a)/length,tz=(d-b)/length
      const keys=[a-s.x,b-s.z,c-s.x,d-s.z].map(v=>Math.round(v*20))
      for(let j=0;j+9<view.byteLength;j+=10){
        if(view.getUint8(j+8)!==kind||view.getUint8(j+9)!==flags||view.getInt16(j,true)!==keys[0]||
          view.getInt16(j+2,true)!==keys[1]||view.getInt16(j+4,true)!==keys[2]||
          view.getInt16(j+6,true)!==keys[3])continue
        matches.set(j,spans.map(([start,end,height,depth=0])=>{
          const k=depth?16+Math.round(depth*10):3,t=(start+end)*.5
          return {x:a+tx*t,z:b+tz*t,tx,tz,k,height,depth,length:end-start,
            ax:a+tx*start,az:b+tz*start,bx:a+tx*end,bz:b+tz*end,join:0}
        }))
        break
      }
    }
  }
  return matches
}

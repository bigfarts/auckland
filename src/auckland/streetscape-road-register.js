// A shared endpoint is insufficient evidence to rename a road. Each
// segment here follows both the LINZ and Auckland Transport registers.
// Sheet stamps, guide vertices and street-index slots are independent.
// The source records and rejected continuations are in road-register.md.
import {laneStamp} from './architecture-plan-stamp.js'

const records=[
  {
    id:5489462,from:'Tawera Avenue',to:'Tawera Road',
    sheets:{'2_2':2375467551,'2_3':3725148369},
    guide:[316,280,10322,[3374,3570,3406,3593,3512,3693,3520,3698]],
    directory:[15769,3515,3696,13529,'Greenlane',3591,3778,161]
  },{
    id:475162969,from:'Broadhurst Drive',to:'Broadhurst Road',
    sheets:{'11_11':539136450},
    guide:[21285,11638,7663,[14072,13488,14135,13500,14203,13516]],
    directory:[16245,14133,13500,1752,'Flat Bush',13757,13429,61]
  },{
    id:844173537,from:'Wesleyan Road',to:'Wesleyan Street',
    sheets:{'9_26':3261976210},
    guide:[40291,13278,12319,[11780,32351,11775,32354,11770,32356,11747,32356]],
    directory:[16440,11770,32356,15145,'Paerata',11736,32340,12]
  }
]

export function registerRoadNames(objects,key){
  for(const {id,from,to,sheets} of records){
    if(sheets[key]===undefined)continue
    const hits=objects.r.filter(r=>r[0]===id)
    if(hits.length!==1)continue
    const r=hits[0]
    if(r[6]!==from||laneStamp(r)!==sheets[key])continue
    if(!objects.d?.some(a=>a[3]===to)||objects.d.some(a=>a[3]===from))continue
    r[6]=to
  }
}

// Remap the checked polyline only. Other streets can use the same name.
export function registerGuideNames({roads,roadNames}){
  for(const {from,to,guide:[slot,a,b,path]} of records){
    const r=roads?.[slot]
    if(!r||r[0]!==7||r[2]!==a||r[3]!==0||roadNames?.[a]!==from||roadNames[b]!==to)continue
    if(r[1].length===path.length&&path.every((x,j)=>x===r[1][j]))r[2]=b
  }
}

// The directory ID indexes one of the numbered address packets. Keep
// every slot intact and omit only the verified unnumbered duplicate.
export function forEachStreet(names,visit){
  const omit=new Set()
  for(const {from,to,directory:[slot,x,z,target,suburb,u,v,count]} of records){
    const a=names.streets[slot],b=names.streets[target]
    if(a?.[0]!==from||a[1]!==''||a[2]!==x||a[3]!==z||a[4]!==0)continue
    if(b?.[0]===to&&b[1]===suburb&&b[2]===u&&b[3]===v&&b[4]===count)omit.add(slot)
  }
  names.streets.forEach((street,id)=>{if(!omit.has(id))visit(street,id)})
}

// Manurewa Central School. Six repeated teaching blocks surveyed
// independently. The front porch stays outside the collision polygon.
// Evidence and reprojection checks in scripts/auckland/manurewa-central.md.
import {inventory} from './architecture-renewed.js'
import {laneStamp,structureStamp} from './architecture-plan-stamp.js'

export const schoolSource=[
  [4174153,2501567492,1996361283,[153698,22,3171986663]],
  [4174155,3341962259,3821221601,[153851,50,2090470851]],
  [4174156,2682612999,1339487201,2651593709,[153901,48,3849978367]],
  [4174157,3346981543,589547001,[153949,54,1620696431]],
  [4174158,162500800,2614587484,[154003,66,274231559]],
  [4174159,1218382544,2517222061,[154069,62,2006786382]],
  [4174851,2027657176,3345434832,[154722,101,786661199]],
  [4174853,3108597076,2279898953,[154893,66,3905237995]],
  [4174854,1118977578,1789918941,[154959,79,281001145]],
  [4174855,167912293,3225076893,3251743400,[155038,119,2363494004]],
  [4174856,2393824858,411646246,632339533,[155157,48,3765109260]],
  [4174857,1492923432,3821655885,[155205,86,2847791484]],
  [4174858,1192835220,3804374365,[155291,104,791644184]],
  [4174859,1944592158,3697835601,[155395,101,2128388154]],
  [-1062533317,3284622377,2052540239,4220807947,[192782,100,2099361322]],
  [-1062533322,3632437470,2166172590,2992074165,[192882,86,1742640185]],
]
export const rewaLanes=[[599417173,1814991387],[599417175,996843836],
  [623541244,2469187103],[953023214,3959372210],[953023217,3280593848],[953023217,4079283208]]
export const outline=[[-11.72,-8.13],[-11.72,-.74],[-12.72,-.74],[-12.72,6.77],
  [-6.16,6.77],[-6.16,5.6],[10.91,5.6],[10.91,-.74],[11.74,-.74],[11.74,-8.13]]
export const schoolAxes=[12608,18358,-.372]
export function locate([x,z,a]){
  const c=Math.cos(a),s=Math.sin(a)
  return (u,v)=>[x+u*c-v*s,z+u*s+v*c]
}
export const schoolPoint=locate(schoolAxes)
export const rewaBlocks=[
  [3319,12623.147,18360.965,-.37693,43.016,41.356],
  [3320,12652.360,18349.424,-.37740,43.439,41.773],
  [3321,12681.551,18337.908,-.37600,43.955,42.268],
  [3318,12662.396,18389.939,1.011796,43.250,41.570],
  [3317,12709.444,18353.902,2.586093,44.345,42.691],
  [3322,12720.868,18323.201,1.089946,44.600,42.924]
].map(([part,x,z,a,high,low],index)=>{
  const id=-1062530000-part,axis=[x,z,a],point=locate(axis)
  const floor=high-(part===3321?5.93:5.85)
  const base=Math.round(floor*10),top=Math.round((high+(.028))*10)-base
  const path=outline.flatMap(([u,v])=>{
    const [x,z]=point(u,v)
    return [Math.round((x-12000)*10),Math.round((z-18000)*10)]
  })
  const row=[id,path,base,31,top,0x3b675d,7,1,0,'Manurewa Central School']
  return {id,axis,point,floor,high,low,index,row,record:JSON.stringify(row)}
})
export function rewaBlock(r){
  if(r[0]> -1062533317||r[0]< -1062533322)return
  const unit=rewaBlocks.find(q=>q.id===r[0])
  if(unit&&JSON.stringify(r)===unit.record)return unit
}

function signature(r){
  const code=JSON.stringify(r)
  let h=2166136261
  for(let i=0;i<code.length;i++)h=Math.imul(h^code.charCodeAt(i),16777619)
  return h>>>0
}

// The ten retired domestic/shed records and four old classroom plans
// are interleaved with retained structures. Check the two existing OSM
// roofs too. Partial registration would leave walls across the walk.
export function registerRewa({b,r,a}){
  if(!r||inventory(b)!==3683148370)return
  if(!a?.some(q=>q[0]===10&&q[1]==='Manurewa Central Primary School'&&q[2]&&structureStamp([0,q[2],0])===3413301167))return
  if(rewaLanes.some(([id,d])=>!r.some(row=>row[0]===id&&laneStamp(row)===d)))return
  const indices=[]
  for(const source of schoolSource){
    const k=b.findIndex(row=>row[0]===source[0]),item=b[k]
    if(!item||structureStamp(item)!==source[1]||!source.slice(2,-1).includes(signature(item)))return
    indices.push(k)
  }
  indices.sort((a,b)=>b-a)
  for(const k of indices)b.splice(k,1)
  b.splice(indices.at(-1),0,...rewaBlocks.map(unit=>JSON.parse(unit.record)))
}

// Preserve the two old OSM identities in their own spans. Match every
// other historical primitive range before adding the four missing units.
const owners=[0,1,2,3,null,null,null,null,null,null,null,null,null,null,4,5]
export const schoolSpans=[199425,262941,...schoolSource.map((q,k)=>
  [...q.at(-1),owners[k]===null?null:rewaBlocks[owners[k]].row])]

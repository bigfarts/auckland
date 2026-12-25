// The two inferred port addresses are subsidiary warehouse roofs. Retain
// their IDs, register the wall lines separately from the projecting eaves,
// and keep the terminal lane's approach, gate and western half unchanged.
import {depotSite} from './architecture-depot-plan.js'
import {loaderSite} from './architecture-loader-plan.js'
import {laneStamp} from './architecture-plan-stamp.js'
import {plateStamp} from './architecture-plate-plan.js'
import {eastportRows,join} from './architecture-eastport-plan.js'

const west=-165253605588,east=-165253725987
const old=[
  [west,[10758,11151,10542,11079,10565,11010,10781,11082],33,70,70,4675425,1,2,0],
  [east,[11571,11172,11421,11122,11469,10978,11619,11028],33,84,102,16447478,1,3,2]
]
const detail=[...old[1],'',[],[],[74,30,21,46,204,65]]
const neighbours=[
  [3920719,'Eastport Service Centre',698392001,724475807],
  [3920705,'Shed 1',3870813027,1848162914]
]
const axis=loaderSite.axis,c=Math.cos(axis[2]),s=Math.sin(axis[2])
export const barrelAxis=x=>-48.783-.01136*(x-25)
export const monoTop=(x,z)=>9.072-.001238*x-.05622*z
export const barrelTop=(x,t)=>1.639-.00422*(x-25)+Math.sqrt(Math.max(0,11.8815**2-t*t))
const rim=(x,t)=>[x,barrelAxis(x)+t]
export const annexSite=depotSite({
  i:1,j:-2,axis,counts:[6956,9468],
  former:[[west,,,[6486,22,3532392482]],[east,,,[6508,48,1915289829]]],
  units:[
    {id:west,base:3.3,eave:10.03,peak:10.56,levels:1,tone:0x7c898f,through:true,
      trace:[...join,[-42.89,-16.86],[-66.76,-16.86]],yards:[]},
    {id:east,base:3.3,eave:7.84,peak:13.55,levels:1,tone:0xe3e4df,barrel:true,
      trace:[rim(17.33,-10.09),rim(34.61,-10.09),rim(34.61,10.09),rim(17.33,10.09),
        rim(17.33,9.89),rim(19.6,9.89),rim(19.6,-9.89),rim(17.33,-9.89)],yards:[]}
  ]
})

export function annexTop(unit,x,z){
  const dx=x-axis[0],dz=z-axis[1]
  const u=dx*c+dz*s,v=dz*c-dx*s
  return unit.barrel?barrelTop(u,v-barrelAxis(u)):monoTop(u,v)
}

export function correctAnnex({b,r}){
  if(loaderSite.units.some(u=>!b.some(q=>q[0]===u.id&&loaderSite.unit(q))))return
  for(const [id,name,plain,full] of neighbours){
    const row=b.find(q=>q[0]===id)
    if(row?.[9]!==name||row.length>15||plateStamp(row)!==(row[13]?.length?full:plain))return
  }
  const road=r?.find(q=>q[0]===809867663)
  if(!road||laneStamp(road)!==2185982740)return
  const slots=old.map(row=>b.findIndex(q=>q[0]===row[0]))
  if(slots.includes(-1))return
  for(const [k,j] of slots.entries()){
    const q=b[j],source=k&&q.length>9?detail:old[k]
    if(JSON.stringify(q)!==JSON.stringify(source))return
  }
  if(!eastportRows(b,r))return
  for(const [k,j] of slots.entries())b[j]=JSON.parse(annexSite.units[k].record)
  road[7].splice(6,8,22750,21980,22738,22104,22728,22218,22761,22389,22798,22546,22837,22691,22843,22809,22815,22958)
}

// BA32 3505. NZVD2016 metres above datum, x along the service shed's
// fall, z south towards the dome. See scripts/auckland/cement-terminal.md.
import {depotSite} from './architecture-depot-plan.js'
import {laneStamp} from './architecture-plan-stamp.js'

const old=[
  [3920715,[11090,10849,11214,10894,11126,11135,11002,11089],35,61,61,9080978,2,2,0],
  [3920717,[10835,11033,10962,11078,10938,11148,10810,11103],35,110,110,11383728,1,4,0]
]
const routes=[[809867663,2185982740],[884266729,264173517]]
const rectangle=(l,a,r,d)=>[[l,a],[r,a],[r,d],[l,d]]
const axis=[2311.114,-1255.021,Math.PI/9]
const c=Math.cos(axis[2]),s=Math.sin(axis[2])
export const loaderSite=depotSite({
  i:1,j:-2,axis,counts:[6956,9468],
  former:[[3920715,,, [810,22,1956228679]],[3920717,,, [832,22,3699091605]]],
  units:[
    {id:3920715,base:3.5,eave:8.85,peak:10.03,levels:1,tone:0x666970,
      trace:rectangle(-22.96,-55.68,-9.94,-30.03),yards:[]},
    {id:3920717,base:3.5,eave:16.59,peak:26.32,levels:1,tone:0xc1c4c6,open:true,
      trace:rectangle(-40.2,-29.76,-26.35,-22.34),yards:[]}
  ]
})

// Match the two original records and the full paths together. Updated
// surveys, added fittings and edits of either lane take precedence.
export function correctLoader({b,r}){
  if(!r||routes.some(([id,h])=>!r.some(q=>q[0]===id&&laneStamp(q)===h)))return
  const rows=old.map(source=>b.findIndex(q=>q[0]===source[0]&&JSON.stringify(q)===JSON.stringify(source)))
  if(rows.includes(-1))return
  for(const [k,j] of rows.entries())b[j]=JSON.parse(loaderSite.units[k].record)
}

export function shedHeight(u,v){
  return 7.976-.08685*u-.00072*v
}

// Untyped runs in the port survey. Return the usual mesh-fence code
// and a crest in decimetres. Preserve every mapped endpoint and opening.
const screens=[
  [16,[10764,10409,10730,10508,10698,10600,10646,10750]],
  [23,[10592,11642,10760,11154]],
  [22,[10874,10828,10904,10738,10986,10485]],
  [21,[10904,10738,10944,10752]],
  [18,[11060,10793,11356,10894]],
  [18,[11432,10924,11644,10998]]
]
export function loadingFence(s,path){
  const line=screens.find(([,p])=>p.length===path.length&&p.every((v,k)=>v===path[k]))
  if(line&&s.b.some(q=>q[0]===3920717&&loaderSite.unit(q)))return (5<<5)|line[0]
  return 0
}

// The solid part of the loading frame starts above the truck lanes.
// Fine bracing, overhead lines and filling tubes cast direct shadows.
export function terminalTop(unit,x,z){
  const dx=x-axis[0],dz=z-axis[1]
  const u=dx*c+dz*s,v=dz*c-dx*s
  if(!unit.open)return shedHeight(u,v)
  if(u>=-35.35&&u<=-31.3&&v>=-28.03&&v<=-25.8)return unit.peak
  return Math.hypot(u+33.35,v+26.15)<3.2?24.76:unit.eave
}

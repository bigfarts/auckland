// Camera observations from KartaView 3595337 by contributor 40982
// and Grab, CC BY-SA 4.0. See scripts/auckland/corner-lights.md.
// Endpoints are in decimetres. Apertures and fittings are in centimetres
// along each oriented edge and above the building's survey datum.
import {structureStamp} from './architecture-plan-stamp.js'

const plans=new Map([
  [3746487,{stamp:3747393876,page:[-7,-7],height:56,ridge:70,style:2,
    planes:[99,16,8,105,165,38,-65,14,-7,109,77,-64,14,-9,91,186],faces:[
      {line:[-74822,-72197,-74876,-72077],extent:[554,1316],
       windows:[[690,743,273,472,[],[345]],[1029,1159,429,473,[],[]]],
       ground:[[629,839,103,201,[736],[]]]},
      // White lap siding is visible on the recessed link. Keep the
      // original landing, shutter and unresolved jambs on this bay.
      {line:[-74819,-72063,-74766,-72038],boards:143,body:0xc0c2bb},
      {line:[-74876,-72077,-74823,-72053],
       windows:[[91,299,284,497,[142],[]],[413,529,281,499,[],[]]],
       ground:[[92,298,98,209,[142],[]]],
       recess:[404,536,36,244,61],spandrel:[85,304,217,277,0xcbcecc],
       shutters:[[0,0,52,59],[1,0,52,59]]}
    ]}],
  [3746508,{stamp:4048880634,page:[-7,-6],height:61,ridge:61,style:0,coping:6.68,
    // The second survey registers the shallow fall behind the level
    // coping. Keep the original for entrance and facade registration.
    fall:{height:58,ridge:65,style:1,planes:[-32768,684,1,-487,-182,7818,1]},faces:[
      {line:[-74624,-71582,-74729,-71621],extent:[460,1120],
       windows:[[498,543,305,439,[],[373]],[900,1029,393,438,[],[]]],ground:[]},
      {line:[-74739,-71591,-74747,-71594],body:0xb19769,windows:[],ground:[]},
      {line:[-74729,-71621,-74739,-71591],
       windows:[[36,139,293,497,[82],[]]],ground:[],
       shutters:[[0,0,46,81]],recess:[31,133,34,249,47],rear:28,
       entry:{u:227,head:238,sill:15,reveal:52,sheltered:true}},
      {line:[-74747,-71594,-74757,-71566],body:0xa89771,
       windows:[[72,218,294,495,[114],[]]],ground:[],
       shutters:[[0,0,42,0]],recess:[39,257,32,249,65],rear:39},
      {line:[-74739,-71559,-74752,-71525],body:0xa69773,
       windows:[[157,292,294,492,[243],[]]],ground:[[157,292,119,212,[],[]]],
       shutters:[[0,1,49,79]]}
    ]}]
])

export function cornerRows(m){
  const r=m.r,site=plans.get(m.id)
  if(!site||m.s?.i!==site.page[0]||m.s.j!==site.page[1]||r[9]||
     r[0]!==m.id||r[6]!==2||r[7]!==2||r[10]?.length||r[11]?.length||
     r[13]?.length||r[14]?.length||structureStamp(r)!==site.stamp)return
  const form=site.fall&&r[8]===site.fall.style?site.fall:site
  if(r[3]!==form.height||r[4]!==form.ridge||r[8]!==form.style)return
  const fit=r[12]||[],planes=form.planes||[]
  if(fit.length===planes.length&&planes.every((v,i)=>v===fit[i]))return site
}

function row(site,e){
  return site.faces.find(({line:[x,z,u,v]})=>Math.abs(e.x-x*.1)<.002&&Math.abs(e.z-z*.1)<.002&&
    Math.abs(e.u-u*.1)<.002&&Math.abs(e.v-v*.1)<.002)
}

export function cornerEntry(m,e){
  const site=cornerRows(m)
  return site&&row(site,e)?.entry
}

export function cornerFace(site,e,p){
  if(p.observedWindows||p.mappedWall||p.claddingBands)return
  const data=row(site,e)
  if(!data)return
  if(data.boards)return {...p,material:'siding',brick:false,body:data.body,wallCourse:data.boards*.001}
  const {x,z,u,v}=e
  const observedWindows={x,z,u,v,...data,panel:true,trim:0x303132}
  // Low-contrast mortar continues round the corner. The darker
  // modern clay batches already encode this finish in the veneer UV.
  const rowSalt=12+(p.salt&3)
  return {...p,body:data.body??p.body,brick:true,material:'archBrick',rowSalt,observedWindows}
}

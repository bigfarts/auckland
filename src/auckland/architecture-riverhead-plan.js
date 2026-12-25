// Riverhead School. Wall lines, measured bends and levels are shared by
// the walking and packed views. Keep the open galleries out of the outline.
// Source dates and independent sections in scripts/auckland/riverhead.md.
import {inventory} from './architecture-renewed.js'
import {laneStamp,structureStamp} from './architecture-plan-stamp.js'

export const riverAxes=[-13660.8,-11646.6,Math.atan2(7.4,22.6)]
const [x,z,bearing]=riverAxes,c=Math.cos(bearing),s=Math.sin(bearing)
export const riverPoint=(u,v)=>[x+u*c-v*s,z+u*s+v*c]
export const west=(u,v)=>[u,v+(u+34)*(u< -34?.0303:-.0155)]
export const hall=(u,v)=>[u-.019*v,v+.019*u]
export const wing=(u,v)=>[u-.046*v,v+.046*u]

function plan(id,base,high,outline,colour=0xe0e1dd,kind=7,wall=62){
  const path=outline.flatMap(p=>{
    const [x,z]=riverPoint(...p)
    return [Math.round((x+14400)*10),Math.round((z+12000)*10)]
  })
  const row=[id,path,base,wall,high-base,colour,kind,kind===11?1:2,0,'Riverhead School']
  return {id,outline,row,record:JSON.stringify(row)}
}

const east=plan(2664934,184,283,[
  hall(19.34,-39.37),hall(10.91,-39.37),hall(10.91,-15.74),
  hall(-5.79,-15.74),hall(-5.79,-12.4),hall(-2.4,-12.4),
  hall(-2.4,-6.76),wing(-2.4,2.86),wing(-7.62,2.86),
  wing(-7.62,18.12),wing(19.43,18.12),wing(19.43,2.86),
  wing(14.82,2.86),hall(14.82,-6.76),hall(19.34,-6.76)
])
const main=plan(3773507,192,279,[
  west(-12.95,-3.47),west(-34,-3.47),west(-34,-2.65),west(-65.9,-2.65),
  west(-65.9,-7.05),west(-77.98,-7.05),west(-77.98,6.42),west(-65.9,6.42),
  west(-65.9,9.55),west(-34,9.55),west(-12.95,9.36)
])

export const riverPlans=[east,main]
export function riverheadBlock(r){
  const q=r[0]===2664934?east:r[0]===3773507?main:null
  if(q&&JSON.stringify(r)===q.record)return q
}
export const riverLanes=[[345660382,2527842897],[602721160,3056150636],[1455060316,796369146]]
export const riverAreas=[[10,3716825506],[4,2301288615],[4,1590165934],[4,430163130],
  [4,3378477318],[4,3277518306],[7,764132370],[7,1811846895],[4,2840739976]]

function signature(r){
  const code=JSON.stringify(r)
  let h=2166136261
  for(let i=0;i<code.length;i++)h=Math.imul(h^code.charCodeAt(i),16777619)
  return h>>>0
}

// Check the original two archives as a pair, including the earlier
// ridge traces where loaded. Preserve the courtyard, drive and footway.
export function registerRiverhead({a,b,r}){
  if(!a||!r||inventory(b)!==2563778345)return
  if(riverLanes.some(([id,d])=>!r.some(q=>q[0]===id&&laneStamp(q)===d)))return
  if(riverAreas.some(([k,d])=>!a.some(q=>q[0]===k&&q[2]&&
    (k!==10||q[1]==='Riverhead School')&&structureStamp([0,q[2],0])===d)))return
  const e=b.findIndex(q=>q[0]===east.id),w=b.findIndex(q=>q[0]===main.id)
  if(e<0||w<0||![2051162241,1383886791].includes(signature(b[e]))||
    signature(b[w])!==1553990055)return
  b[e]=JSON.parse(east.record)
  b[w]=JSON.parse(main.record)
  const slots=riverShelters.map(cover=>b.findIndex(row=>row[0]===cover.id))
  if(slots.some((slot,j)=>slot<0||!riverShelters[j].source.includes(signature(b[slot]))))return
  for(const [j,slot] of slots.entries())b[slot]=JSON.parse(riverShelters[j].record)
}

export const riverheadSpans=[107125,140247,[97372,234,240807178,east.row],
  [98070,348,1177762757,main.row]]

// Open fabric covers, and the small four-sided metal pavilion. Resolve
// each as a separate roof with the same LINZ ID as the former outbuilding.
const single=(id,source,span,base,high,wall,tone,shape)=>{
  const {u,v,m,width,depth}=shape
  const point=shape.cloth?null:(x,z)=>[u+x-z*m,v+z+x*m]
  const path=shape.cloth?.[2]??[point(-width,-depth),point(width,-depth),
    point(width,depth),point(-width,depth)]
  return {...plan(id,base,high,path,tone,11,wall),source,span,point,...shape}
}
const shared=[0,1,2,3]
export const riverShelters=[
  single(3657124,[758063304,3267262564],[97691,69,2080389938],185,226,25,0x87a35c,
    {u:-59.984,v:-41.861,m:.0268,width:4.066,depth:3.04,high:22.594,crest:.812,fall:.462,pitch:.504}),
  single(3657153,[2857307413],[97896,22,1659455112],187,220,20,0x547abc,{
    posts:[[-10.26,-40.23,true],[-4.88,-40.12],[-4.98,-33.28],[-10.28,-33.32]],
    cloth:[0x547abc,shared,[[-10.05,-39.91],[-5.15,-39.82],[-5.21,-33.57],[-10.06,-33.6]],
      [.43,-.473,-.39,.223],[-7.68,-36.83,20.6793,.02563,-.00854,-.04186,.06381,.05159]]
  }),
  single(3657154,[1450445083],[97918,22,781571843],187,219,20,0x8eb8ad,{
    posts:[[-15.87,-40.27],[-10.26,-40.23],[-10.28,-33.32,true],[-15.82,-33.44]],
    cloth:[0x8eb8ad,shared,[[-15.6,-39.98],[-10.45,-39.93],[-10.4,-33.72],[-15.47,-33.76]],
      [.353,-.47,-.231,.49],[-12.87,-36.83,20.7483,.01639,-.01103,-.04454,.06095,.04418]]
  }),
  single(3657155,[790969782,3660544569],[97940,63,133207874],188,225,24,0xbec6c5,
    {u:-7.967,v:-25.598,m:.0273,width:3.58,depth:3.58,high:22.477,crest:0,fall:.357,pitch:.357}),
  single(3657156,[4148062308,3928735879],[98003,67,3142259714],183,230,30,0x426f53,
    {u:2.551,v:-37.086,m:.02566,width:4.172,depth:3.09,high:22.97,crest:.695,fall:.444,pitch:.506})
]
export function riverShade(r){
  if(r[6]!==11)return
  const cover=riverShelters.find(roof=>r[0]===roof.id)
  if(cover&&JSON.stringify(r)===cover.record)return cover
}
export const playgroundSpans=[107125,140247,...riverShelters.map(q=>[...q.span,q.row])]

import {origin,localAirport,withinAirport,roofs} from './airport-plan.js'
import {transferRoute,greenSegments,hubCrossings,crossingU} from './airport-access.js'
import {deck} from './airport-finish.js'
import {aircraft} from './airport-aircraft.js'
import {runway} from './airport-runway.js'
import {lotPaint} from './airport-lots.js'

const {concrete,tar,old,white,amber,red,roadWhite,roadAmber,roadRed}=deck
const turf='#002000',paths='#00ff00'

// Paint directly on the shared terrain masks. Even a narrow painted
// stripe stays attached to the DEM, including at changes of ground LOD.
// Compile only on a worker which is actually asked for this district.
function drawings(){
  const marks=[]
  function add(points,draw,pad=0){
    let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
    for(const [x,z] of points){
      l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,z);b=Math.max(b,z)
    }
    marks.push({l:l-pad,t:t-pad,r:r+pad,b:b+pad,draw})
  }
  function trace(g,p){
    g.beginPath();g.moveTo(...p[0])
    for(let k=1;k<p.length;k++)g.lineTo(...p[k])
  }
  function fill(ink,points){
    add(points,g=>{trace(g,points);g.fillStyle=ink;g.fill()})
  }
  function rect(ink,u,v,w,d){
    add([[u,v],[u+w,v+d]],g=>{g.fillStyle=ink;g.fillRect(u,v,w,d)})
  }
  function stroke(ink,w,points,dashes=null,cap='butt'){
    add(points,g=>{
      trace(g,points);g.strokeStyle=ink;g.lineWidth=w;g.lineCap=cap
      if(dashes)g.setLineDash(dashes)
      g.stroke()
      if(dashes)g.setLineDash([])
    },w*.713)
  }
  // A cross-section line repeated at regular spacing over a stand.
  function stalls(x,z,w,d,count,metal=roadWhite){
    const n=Math.max(1,count)
    for(let k=0;k<=n;k++)stroke(metal,.105,[[x+w*k/n,z],[x+w*k/n,z+d]])
    stroke(metal,.109,[[x,z],[x+w,z]])
  }
  const tools={add,fill,rect,stroke,stalls}
  apron(tools)
  runway(tools)
  standPaint(tools)
  precinct(tools)
  return marks
}

function apron({fill,rect,stroke}){
  // The pale cast stands are islands in older chipseal. The extent of
  // each and the intervening grass strips follow the public orthophoto.
  fill(tar,[[-975,18],[-916,24],[-886,42],[-787,42],[-787,-102],[-317,-103],
    [-228,58],[-89,123],[78,143],[94,255],[221,279],[224,443],[291,449],
    [321,487],[686,487],[682,291],[924,293],[945,344],[934,377],[828,380],
    [836,509],[939,508],[932,637],[-981,636]])
  fill(turf,[[-970,52],[-917,51],[-896,74],[-888,225],[-873,255],[-875,543],[-970,562]])
  fill(turf,[[-824,212],[-798,134],[-760,129],[-760,230],[-614,230],[-614,270],
    [-787,270],[-797,438],[-806,531],[-821,462]])
  fill(turf,[[-819,560],[-778,550],[-610,550],[-586,560],[-565,585],[-775,590],[-810,573]])
  fill(turf,[[-574,549],[-525,549],[-517,565],[-527,589],[-552,590]])
  fill(turf,[[-430,498],[-403,553],[-403,570],[-417,570],[-428,541]])
  fill(turf,[[-25,577],[-3,563],[54,563],[69,574],[66,604],[-11,603],[-24,589]])
  fill(turf,[[90,576],[106,562],[146,562],[171,567],[173,591],[154,604],[96,603]])
  fill(turf,[[80,386],[96,411],[132,410],[148,389]])
  fill(turf,[[827,377],[830,402],[842,395],[927,394],[928,376]])
  fill(turf,[[832,581],[882,581],[880,610],[852,610],[839,602]])
  fill(concrete,[[-782,-92],[-361,-93],[-337,-48],[-332,20],[-782,21]])
  fill(concrete,[[-387,180],[-317,101],[-231,182],[-164,215],[-74,277],[24,371],
    [-111,524],[-339,534],[-361,517],[-361,466],[-510,304]])
  fill(old,[[-574,183],[-460,98],[-391,184],[-456,248],[-502,252]])
  fill(old,[[-357,312],[-306,263],[-243,318],[-300,372]])
  fill(old,[[-126,313],[-52,382],[-79,409],[-150,337]])
  fill(old,[[-612,319],[-521,320],[-521,475],[-611,476]])
  fill(concrete,[[-790,368],[-616,368],[-616,482],[-496,480],[-495,548],[-776,534],[-799,547],[-799,491],[-791,481]])
  fill(concrete,[[-251,501],[205,501],[214,551],[-241,568]])
  fill(old,[[205,433],[310,432],[308,501],[350,536],[344,592],[205,592]])
  fill(concrete,[[299,472],[716,471],[718,577],[344,577],[351,531],[297,504]])
  fill(old,[[402,551],[714,551],[710,574],[349,580],[350,563]])
  fill(concrete,[[699,364],[774,363],[772,499],[703,500]])
  fill(concrete,[[772,319],[971,319],[971,364],[820,364],[801,381],[797,587],[770,587]])
  rect(concrete,827,505,51,45)
  rect(concrete,1104,299,213,228)
  stroke(concrete,37,[[1262,495],[1238,546],[1237,607]],null,'round')
  // Parking paint remains deliberately worn at the edges of the slabs.
  const lanes=[
    [[-856,607],[-855,151],[-853,124],[-844,102],[-833,89],[-815,78],[-796,75],
      [-426,74],[-382,78],[-364,85],[-352,95],[-340,117],[-333,145]],
    [[-455,339],[-458,415],[-457,533],[-450,558],[-438,571],[-421,578],[-396,581],[-351,581]],
    [[-478,342],[-477,530],[-479,553],[-486,566],[-500,574],[-530,578]],
    [[-370,580],[-359,564],[-359,534],[-367,504],[-394,478]],
    [[39,399],[81,400],[135,398],[159,403],[175,412],[179,430],[179,476]],
    [[795,434],[795,382],[798,354],[807,346],[823,340],[876,340]]
  ]
  for(const line of lanes)stroke(roadAmber,.224,line)
  stroke(roadWhite,.158,[[-779,351],[-610,351],[-538,344]], [4,3])
  stroke(roadWhite,.192,[[-790,106],[-363,106]],[4,3])
  stroke(roadRed,.271,[[-765,209],[-632,208],[-610,215],[-570,229]])
  stroke(white,.147,[[-307,375],[-214,285],[-177,271]],[4,3])
  stroke(white,.162,[[222,551],[707,551]],[5.8,2.9])
  stroke(roadWhite,.133,[[728,579],[728,301]],[5,3])
}

function standPaint({stroke}){
  for(const a of aircraft){
    const {point,type,length:l,span}=a
    const w=span*.538
    const side=type===2?11.7:12.67
    const path=(ink,width,q,dash)=>stroke(ink,width,q.map(([x,z])=>point(x,z)),dash)
    const apron=type===2&&a.u>700||a.u< -640&&a.v<302&&a.v>32
    const guide=apron?roadAmber:amber
    const whitePaint=apron?roadWhite:white
    path(guide,.208,[[0,-4.17],[0,l+side]])
    path(apron?roadRed:red,.185,[[-w,l*.824],[-w,l*.283],[-w*.432,-4.06],[w*.432,-4.06],[w,l*.283],[w,l*.824]])
    path(whitePaint,.154,[[-w,l*.89],[w,l*.89]],[2.412,2.332])
    for(let i=0;i<4;i++)path(guide,.161,[[-1.27,l*.115+i*1.34],[1.27,l*.115+i*1.34]])
    for(const d of [-1,1]){
      const r=w*d
      path(whitePaint,.147,[[r,l*.27],[r,l*.098],[r*.76,l*.098]])
      for(let j=0;j<=5;j++){
        const start=l*.114+j*.628
        path(whitePaint,.143,[[r,start],[r-d*1.817,start+1.821]])
      }
    }
  }
}

function precinct({fill,stroke,rect,stalls}){
  // Transport Hub, forecourt and public plaza. All ordinary kerbs and
  // marked lanes from the street survey are drawn over this surface.
  fill(concrete,[[-190,9],[-168,-2],[-133,30],[-82,42],[-46,23],[-37,-78],[237,-75],
    [239,76],[222,100],[136,122],[75,146],[1,156],[-95,119],[-159,68]])
  fill(concrete,[[-191,-29],[-150,-93],[18,-90],[14,57],[-82,52],[-136,24]])
  fill(tar,[[-313,-117],[-280,-144],[-180,-81],[-187,-26],[-251,-42],[-279,-68]])
  fill(tar,[[-101,-123],[-29,-123],[-31,16],[-76,23],[-119,-8],[-115,-63]])
  fill(tar,[[-34,-120],[130,-120],[136,-80],[74,-74],[-39,-74]])
  fill(tar,[[94,126],[109,117],[194,118],[204,193],[175,240],[84,241],[73,192]])
  fill(tar,[[145,213],[191,210],[268,215],[276,243],[254,264],[92,264],[93,243]])
  for(let n=0;n<4;n++)stalls(118+n*17.8,141,11.9,5.19,5)
  // Follow the four surveyed aisles, including the bend approaching
  // the drop-off. End the bus bays short of the green walking route.
  for(const [a,b,width,end] of [[9.52,10.14,6.19,201],[26.85,28.13,6.87,213],
    [41.13,43.09,7.34,222],[56.19,57.73,6.64,206]]){
    const at=(x,d)=>[x,a+(b-a)*x/end+d]
    stroke(tar,width,[at(0,.597),at(end,.597)])
    stroke(roadWhite,.118,[at(0,1.871),at(end,1.871)],[3.331,3.72])
    stroke(roadAmber,.147,[at(0,.638-width*.5),at(end,.638-width*.5)])
    for(let n=0;n<12;n++){
      const u=8.43+n*16.38
      stroke(roadWhite,.135,[at(u,2.231),at(u+.37,width*.5+.489),at(u+3.44,width*.5+.489)])
    }
  }
  fill(tar,[[314,410],[350,402],[407,334],[656,320],[706,332],[706,458],[318,458]])
  rect(concrete,323,448,372,34.78)
  for(const v of [416,432]){
    stroke(concrete,5.647,[[347,v],[435,v],[450,v-.35],[642,v]],null,'round')
    stroke(roadAmber,.115,[[357,v-2.968],[435,v-2.968]])
    stroke(roadAmber,.115,[[470,v-2.968],[643,v-2.968]])
    for(let i=0;i<14;i++){
      const u=478.421+11.17*i
      stroke(roadWhite,.124,[[u,v+3.22],[u+.741,v+5.18],[u+7.41,v+5.18]])
    }
  }
  lotPaint(stroke)
  rect(paths,345,451.04,330.766,4.965)
  for(const [u,v,x,z,w] of roofs)stroke(concrete,w+.247,[[u,v],[x,z]])
  stroke(paths,3.638,transferRoute,null,'round')
  stroke(concrete,3.121,transferRoute,null,'round')
}

export function airportPath(g,b){
  if(!withinAirport(b.cx,b.cz,b.size*.5+3))return
  const [x,z]=localAirport(b.cx,b.cz),d=b.size*.635+3
  if(x+d< -24||x-d>403||z+d<17||z-d>457)return
  const c=Math.cos(origin[2]),s=Math.sin(origin[2])
  g.save()
  g.transform(c,s,-s,c,origin[0],origin[1])
  // Apply the same road paint mask as the city zebras. Keep the bars
  // within each mapped carriageway, clear of its raised shoulders.
  if(z-d<61&&x-d<111)for(const site of hubCrossings){
    for(const [offset,slope]of [[26.92,.0052],[40.994,.0137],[56.224,.0074]]){
      const v=offset+site.u*slope
      const u=crossingU(site,v)
      if(Math.abs(x-u)>d+2||Math.abs(z-v)>d+2)continue
      g.fillStyle='#ff0000'
      g.fillRect(u-1.66,v-1.936,3.32,3.872)
      g.fillStyle='#ff00ff'
      for(let i=-2;i<=2;i++)g.fillRect(u-1.437,v+i*.817-.202,2.874,.404)
    }
  }
  g.lineWidth=.236
  g.strokeStyle=deck.green
  g.lineJoin='round'
  g.beginPath()
  for(const line of greenSegments){
    g.moveTo(...line[0])
    for(let i=1;i<line.length;i++)g.lineTo(...line[i])
  }
  g.stroke()
  g.restore()
}

let queue
export function airportPaint(g,b){
  const c=Math.cos(origin[2]),s=Math.sin(origin[2])
  if(!withinAirport(b.cx,b.cz,b.size*.5+3))return
  const [x,z]=localAirport(b.cx,b.cz)
  const d=(Math.abs(c)+Math.abs(s))*(b.size*.5+2.1)
  if(x+d< -1960||x-d>1850||z+d< -210||z-d>1000)return
  queue??=drawings()
  g.save()
  g.transform(c,s,-s,c,origin[0],origin[1])
  g.lineJoin='round'
  for(const m of queue)if(m.l<x+d&&m.r>x-d&&m.t<z+d&&m.b>z-d)m.draw(g)
  g.restore()
}


import * as T from 'three'
import {lineColours} from './station-signs.js'

const size=2048
const rect=(x,y,w,h)=>[[x,y+h],[x+w,y+h],[x+w,y],[x,y]].map(q=>q.map(n=>n/size))
// Local UV layouts match train-surface.js. Fixed signs share the same
// sheet as route-specific LED messages and the 95 AM set identifiers.
export const badge=rect(8,1580,396,396)
export const owner=rect(418,1588,368,158)
export const access=rect(422,1768,122,124)
export const bike=rect(558,1768,122,124)
export const doorPanel=rect(692,1764,62,221)
export const notice=rect(792,1584,204,300)
export const caution=rect(800,1900,118,112)
export const emergency=rect(1008,1585,184,100)
export const destinationPlate=rect(1012,1697,224,102)
export const instructions=rect(1012,1810,226,136)
export const huia=rect(1246,1584,760,202)
export const kiwirail=rect(1246,1800,770,216)
export const routePanel=rect(1008,1957,216,68)
export const engineNo=rect(418,1909,230,84)

export const networkMap=rect(8,1342,1176,217)
export const priority=rect(1204,1342,244,217)
export const travelNotice=rect(1461,1342,282,217)
export const doorGuide=rect(1757,1342,273,217)
export const srvNumber=rect(8,1275,269,56)
export const dfbNumber=rect(288,1275,297,56)
export const brakeA=rect(603,1275,268,56)
export const brakeB=rect(882,1275,268,56)
export const coffee=rect(1167,1275,522,56)
export const hearing=rect(1701,1275,334,56)

export const unitIDs=[]
// AM numbering uses a class offset and check digit. Numbers with a
// two-character check result are skipped within each delivery series.
for(let i=10;i<=124;i++){
  if(i>71&&i<81||i>97&&i<100)continue
  const k=(9*Math.floor(i/100)+7*(Math.floor(i/10)%10-1)+3*(1+i%10))%11
  if(k!==10)unitIDs.push(10*i+k)
}
function ink(ctx,text,x,y,w,px,colour='#fff',weight=650){
  ctx.fillStyle=colour
  ctx.font=weight+' '+px+'px Arial, Helvetica, sans-serif'
  ctx.fillText(text,x,y,w)
}
function logo(g){
  const a=(r,p,q,c,w=0)=>{
    g.beginPath()
    g.arc(0,0,r,p*Math.PI,q*Math.PI)
    if(w){g.lineWidth=w;g.strokeStyle=c;g.stroke()}
    else{g.fillStyle=c;g.fill()}
  }
  g.save()
  g.translate(206,1778)
  a(196,0,2,'#f9fbf7')
  a(168,.02,.446,'#80c449',24)
  a(168,.446,.69,'#38abe0',24)
  a(168,.7,1.75,'#102447',24)
  a(168,1.75,1.97,'#e84137',24)
  g.transform(1,0,-.142,1,0,0)
  ink(g,'AT',-1,7,278,203,'#132442',900)
  g.restore()
  g.save()
  g.textAlign='left'
  ink(g,'Auckland',423,1624,267,55,'#1d3250',550)
  ink(g,'Transport',423,1673,267,55,'#1d3250',550)
  ink(g,'Tāmaki  Makaurau',425,1725,261,27,'#213548',450)
  g.restore()
  for(let j=0;j<3;j++){
    g.fillStyle=['#df3f30','#89bd36','#18a4d6'][j]
    g.fillRect(708,1602+41*j,68,30)
  }
}
function signs(g){
  g.fillStyle='#122b56'
  g.fillRect(422,1768,122,124)
  g.fillRect(558,1768,122,124)
  ink(g,'♿︎',483,1832,110,97)
  g.strokeStyle='#f6f7fc'
  g.lineWidth=5
  for(let v of [591,651]){
    g.beginPath();g.arc(v,1845,19,0,6.29);g.stroke()
  }
  g.beginPath()
  for(const [x,y] of [[591,1845],[604,1818],[640,1818],[615,1845],[591,1845],
                      [615,1845],[600,1809],[593,1809],[606,1809]])g.lineTo(x,y)
  g.stroke()
  g.beginPath()
  for(const [x,y] of [[651,1845],[636,1805],[647,1805]])g.lineTo(x,y)
  g.stroke()
  g.fillStyle='#14273c';g.fillRect(692,1764,62,221)
  ink(g,'◀ ▶',723,1801,52,24)
  ink(g,'PUSH',723,1837,54,17)
  ink(g,'OPEN',723,1859,54,17)
  ink(g,'TŪWHERA',723,1881,54,13)
  ink(g,'WHEN LIT',723,1954,51,12)
  g.fillStyle='#e7e9e7';g.fillRect(792,1584,204,300)
  ink(g,'TĀMAKI MAKAURAU',894,1609,187,18,'#14263d')
  const colours=['#3fa266','#d2473c','#1f73a0']
  for(let j=0;j<3;j++){
    let x=837+j*49
    g.fillStyle=colours[j];g.fillRect(x-4,1644,8,207)
    for(let i=0;i<9;i++){
      g.beginPath()
      g.arc(x,1647+24.45*i,6,0,Math.PI*2)
      g.strokeStyle='#233246';g.lineWidth=2;g.stroke()
      g.fillStyle='#fff';g.fill()
    }
  }
  g.fillStyle='#fac21a'
  g.beginPath();g.moveTo(859,1903);g.lineTo(805,2007);g.lineTo(913,2007);g.fill()
  g.strokeStyle='#101215';g.lineWidth=6;g.closePath();g.stroke()
  ink(g,'!',859,1971,50,72,'#111')
  g.fillStyle='#c93f33';g.fillRect(1008,1585,184,100)
  ink(g,'EMERGENCY',1100,1619,165,25)
  ink(g,'ACCESS',1100,1652,144,21)
  g.fillStyle='#166a54';g.fillRect(1012,1697,224,102)
  ink(g,'←    EXIT    →',1124,1731,205,31)
  ink(g,'PUTANGA',1124,1767,165,21)
  g.fillStyle='#163047';g.fillRect(1012,1810,226,136)
  ink(g,'Please keep',1125,1839,207,29)
  ink(g,'doors clear',1125,1872,207,29)
  ink(g,'Tukua te ara',1125,1914,197,22)
  g.fillStyle='#f7d146';g.fillRect(1008,1957,216,68)
  ink(g,'MIND THE STEP',1116,1991,200,24,'#20201d')
  ink(g,'Te Huia',1626,1661,696,142,'#16202c',720)
  ink(g,'Connecting Waikato & Auckland',1618,1754,648,39,'#16202c',550)
  ink(g,'KiwiRail',1541,1908,562,153)
  g.fillStyle='#fff'
  g.save()
  g.translate(1855,1993);g.transform(1,0,-.622,1,0,0)
  for(let i=0;i<6;i++)g.fillRect(-90+i*7,-168+i*30,139-i*7,21)
  g.restore()
  g.fillStyle='#303037';g.fillRect(418,1909,230,84)
  ink(g,'7335',533,1951,198,69)
  ink(g,'SRV5993',142,1304,256,54,'#201b27',600)
  ink(g,'DFB7335',436,1304,282,54,'#151615',750)
  ink(g,'EP    MR    BP',737,1304,258,46,'#13151a',770)
  ink(g,'BP    MR    EP',1016,1304,258,46,'#13151a',770)
  ink(g,'Café  |  Whare Kawhe',1428,1304,502,43)
  ink(g,'Hearing loop',1868,1304,316,45)
}

function placards(g,timetable){
  const navy='#172f4c',paper='#f3f5ef'
  g.fillStyle=paper;g.fillRect(8,1342,1176,217)
  g.fillStyle=navy;g.fillRect(8,1342,1176,34)
  g.textAlign='left'
  ink(g,'Auckland rail',27,1360,357,24)
  g.textAlign='right'
  ink(g,'Main stopping patterns',1161,1360,409,19,'#f0f5f7',450)
  g.textAlign='center'
  for(const [i,line] of ['E-W','O-W','S-C'].entries()){
    const route=timetable.routes.filter(r=>r.line===line)
      .sort((a,b)=>b.calls.length-a.calls.length||a.direction-b.direction)[0]
    if(!route)continue
    const [bg,fg]=lineColours[line]
    const y=1406+i*61
    g.fillStyle=bg;g.fillRect(17,y-20,75,40)
    ink(g,line,55,y+1,62,25,fg)
    g.fillRect(112,y-3,1026,6)
    const stops=route.calls.map(k=>timetable.labels[k][0])
    stops.forEach((title,j)=>{
      const x=112+1026*j/(stops.length-1)
      g.strokeStyle=navy;g.lineWidth=1.4
      g.beginPath();g.arc(x,y,4.3,0,2*Math.PI)
      g.fillStyle=paper;g.fill();g.stroke()
      const span=Math.min(102,1952/(stops.length-1))
      const left=Math.max(117,Math.min(1140,x))
      ink(g,title,left,y+(j%2?17:-16),span,13,navy,j===0||j===stops.length-1?700:490)
    })
  }
  g.fillStyle='#1f5c9c';g.fillRect(1204,1342,244,217)
  ink(g,'Priority seating',1326,1371,221,27)
  ink(g,'♿︎',1326,1455,173,113)
  ink(g,'Offer this seat to',1326,1513,218,21)
  ink(g,'someone who needs it',1326,1539,219,21)
  g.fillStyle=paper;g.fillRect(1461,1342,282,217)
  g.fillStyle=navy;g.fillRect(1461,1342,282,46)
  ink(g,'Travel with care',1602,1367,259,26)
  ink(g,'Hold the handrail',1602,1419,252,26,navy)
  ink(g,'when standing',1602,1451,252,26,navy)
  ink(g,'Keep the aisle clear',1602,1501,248,24,navy)
  ink(g,'for other passengers',1602,1532,249,24,navy)
  g.fillStyle=navy;g.fillRect(1757,1342,273,217)
  ink(g,'Door control',1894,1372,246,26)
  g.strokeStyle='#f0f5f7';g.lineWidth=6
  for(const [y,col] of [[1437,'#b33b26'],[1511,'#59ad52']]){
    g.fillStyle='#f7bf23'
    g.beginPath();g.arc(1809,y,31,0,Math.PI*2);g.fill()
    g.fillStyle=col;g.beginPath();g.arc(1809,y,22,0,Math.PI*2);g.fill()
  }
  ink(g,'Close',1927,1438,148,26)
  ink(g,'Open',1927,1512,148,26)
}

const destination=r=>r.line==='HUIA'?'Te Huia  '+r.destination:
  r.line==='S-C'&&r.direction===0&&r.destination==='Newmarket'?'S-C   City Loop':
    r.line+'   '+r.destination

export function trainLabels(timetable){
  const source=document.createElement('canvas')
  source.width=source.height=size
  const g=source.getContext('2d')
  g.textBaseline='middle'
  g.textAlign='center'
  const messages=new Map()
  function message(text){
    if(messages.has(text))return messages.get(text)
    const n=messages.size
    if(n>=76)throw Error('Train display sheet needs a larger message area')
    messages.set(text,n)
    ink(g,text,n%4*512+256,Math.floor(n/4)*44+23,480,34)
    return n
  }
  const routes=new Map(timetable.routes.map(r=>[r,message(destination(r))]))
  const stops=new Map(Object.entries(timetable.labels).map(([k,[name]])=>[k,message('Next station   '+name)]))
  const arrived=message('This train terminates here')
  for(let i=0;i<unitIDs.length;i++)for(let j=0;j<3;j++){
    const id=i+96*j
    const x=102*(id%20)+51,y=846+Math.floor(id/20)*28+15
    ink(g,['AMA','AMT','AMP'][j]+unitIDs[i],x,y,98,25,'#fff',500)
  }
  logo(g)
  signs(g)
  placards(g,timetable)
  const texture=new T.CanvasTexture(source)
  texture.colorSpace=T.SRGBColorSpace
  texture.flipY=false
  texture.anisotropy=4
  texture.name='Railway headboards, led panels and fleet marks'
  return {texture,routes,stops,arrived}
}

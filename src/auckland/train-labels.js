import * as T from '../../vendor/three/three.module.js'
import {lineColours} from './station-signs.js'
import {regionalSets} from './train-terminus.js'

const size=2048
const rect=(x,y,w,h)=>[[x,y+h],[x+w,y+h],[x+w,y],[x,y]].map(q=>q.map(n=>n/size))
// Local UV layouts match train-surface.js. Fixed signs share the same
// sheet as route-specific LED messages and the 95 AM set identifiers.
export const badge=rect(8,1580,272,272)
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
// A negative V identifies a plate. The second set's column is 202 px
// to the right on the same sheet, so all numbers still share one draw.
const plate=(y,h)=>rect(8,y,190,h).map(([u,v])=>[u,-v])
export const engineNo=plate(1860,58)

export const networkMap={paper:[[2,1],[3,1],[3,0],[2,0]],hearing:rect(8,1342,226,217),
  camera:rect(258,1342,226,217),door:rect(508,1342,226,217)}
export const priority=rect(1204,1342,244,217)
export const travelNotice=rect(1461,1342,282,217)
export const doorGuide=rect(1757,1342,273,217)
export const srvNumber=plate(2017,24)
export const dlpSigns={
  noSmoke:rect(666,1909,107,128),fire:rect(925,1902,72,103),
  exitSheet:rect(288,1275,297,56),badge:rect(750,1342,221,101),
  etcs:plate(1924,56),escape:rect(981,1342,209,39),
  src:plate(1986,24),warning:rect(982,1452,207,93),
  staff:rect(8,1275,269,56),cycles:rect(750,1456,221,99),
  bikes:rect(418,1909,230,84),store:rect(983,1394,207,47)
}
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
  g.translate(144,1716)
  g.scale(272/396,272/396)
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
  // Passenger courtesy poster on the gangway bulkhead.
  g.fillStyle='#e7e9e7';g.fillRect(792,1584,204,300)
  g.fillStyle='#183453';g.fillRect(792,1584,204,106)
  ink(g,'Make room',894,1612,176,32)
  ink(g,'for everyone',894,1647,176,32)
  g.fillStyle='#326289'
  for(const x of [839,894,949]){
    g.beginPath();g.arc(x,1734,17,0,Math.PI*2);g.fill()
    g.beginPath();g.roundRect(x-23,1754,46,38,9);g.fill()
  }
  g.fillStyle='#e7e9e7';g.fillRect(810,1784,172,10)
  ink(g,'Keep the aisle clear',894,1811,180,18,'#183453')
  ink(g,'and leave space for',894,1834,180,18,'#183453')
  ink(g,'people getting off',894,1857,180,18,'#183453')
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
  for(const [i,{engine,leading,cafe}] of regionalSets.entries()){
    const x=103+i*202
    g.fillStyle='#303037';g.fillRect(x-95,1860,190,58)
    ink(g,String(engine),x,1891,168,58,'#f7f5ed',890)
    ink(g,String(engine),x,1942,168,51,'#181b21',900)
    ink(g,'ETCS FITTED',x,1973,139,15,'#181b21',800)
    ink(g,cafe,x,1998,180,26)
    ink(g,leading,x,2029,180,25,'#201b27',600)
  }
  g.fillStyle='#182536';g.fillRect(8,1275,269,56)
  ink(g,'STAFF ONLY',142,1304,236,36)
  g.fillStyle='#263851';g.fillRect(418,1909,230,84)
  ink(g,'CYCLE STORAGE',533,1938,209,22)
  ink(g,'Please secure bikes',533,1968,209,19)
  g.fillStyle='#0e5380';g.fillRect(750,1456,221,99)
  g.strokeStyle='#fff';g.lineWidth=4
  for(const x of [821,902]){
    g.beginPath();g.arc(x,1518,23,0,Math.PI*2);g.stroke()
  }
  g.beginPath()
  for(const [x,y] of [[821,1518],[847,1486],[885,1486],[855,1518],[821,1518],
                      [855,1518],[842,1475],[835,1475],[852,1475]])g.lineTo(x,y)
  g.stroke()
  g.beginPath();g.moveTo(902,1518);g.lineTo(881,1471);g.lineTo(895,1471);g.stroke()
  g.fillStyle='#182536';g.fillRect(983,1394,207,47)
  ink(g,'LUGGAGE',1086,1417,174,27)
  g.fillStyle='#ecece6';g.fillRect(666,1909,107,128)
  g.fillStyle='#ab2321';g.fillRect(669,1992,101,41)
  ink(g,'NO SMOKING',719,2004,93,15)
  ink(g,'OR VAPING',719,2021,93,15)
  g.fillStyle='#1a2028';g.fillRect(695,1958,44,6);g.fillRect(741,1958,5,6)
  g.strokeStyle='#1a2028';g.lineWidth=4
  g.beginPath();g.moveTo(742,1956);g.bezierCurveTo(742,1937,718,1945,727,1929);g.stroke()
  g.strokeStyle='#b42e26';g.lineWidth=7
  g.beginPath();g.arc(719,1951,33,0,Math.PI*2);g.stroke()
  g.beginPath();g.moveTo(696,1927);g.lineTo(743,1975);g.stroke()
  g.fillStyle='#194056';g.fillRect(925,1902,72,103)
  ink(g,'FIRE',961,1913,62,14)
  g.fillStyle='#eeeeea';g.fillRect(928,1924,66,31)
  for(let i=0;i<7;i++)g.fillRect(930,1961+i*6,48+6*(i%3),2)
  g.fillStyle='#eeeeea';g.fillRect(288,1275,297,56)
  ink(g,'EMERGENCY EXIT',418,1283,181,12,'#a12c23')
  for(let i=0;i<6;i++){g.fillStyle='#414347';g.fillRect(335,1292+i*6,121+18*(i%4),2)}
  ink(g,'→',316,1304,24,26,'#a12c23')
  ink(g,'←',533,1304,24,26,'#a12c23')
  g.strokeStyle='#374550';g.lineWidth=2;g.strokeRect(548,1281,31,42)
  g.strokeRect(556,1286,16,17)
  g.fillStyle='#21252f';g.fillRect(750,1342,221,101)
  g.fillStyle='#72757a';g.beginPath();g.ellipse(861,1391,93,49,0,0,Math.PI*2);g.fill()
  g.fillStyle='#252834';g.beginPath();g.ellipse(861,1391,88,45,0,0,Math.PI*2);g.fill()
  ink(g,'DL',860,1384,141,59,'#eceeea',700)
  ink(g,'CRRC',860,1420,147,23,'#e4e5df',550)
  g.fillStyle='#ac1f26';g.fillRect(981,1342,209,39)
  ink(g,'EMERGENCY EGRESS ONLY',1085,1362,198,18)
  g.fillStyle='#f4d52c';g.fillRect(982,1452,207,93)
  g.strokeStyle='#272321';g.lineWidth=3;g.strokeRect(987,1457,197,83)
  g.fillStyle='#272321';g.beginPath()
  for(const [x,y] of [[1085,1465],[1096,1465],[1086,1480],[1098,1480],[1077,1504],[1082,1486],[1073,1486]])g.lineTo(x,y)
  g.fill()
  ink(g,'HIGH VOLTAGE',1085,1520,180,21,'#272321',800)
  ink(g,'EP    MR    BP',737,1304,258,46,'#13151a',770)
  ink(g,'BP    MR    EP',1016,1304,258,46,'#13151a',770)
  ink(g,'Café  |  Whare Kawhe',1428,1304,502,43)
  ink(g,'Hearing loop',1868,1304,316,45)
}

// Over-door ribbon, drawn in the passenger's reading direction on
// both sides of the carriage. The three coloured paths are connected
// at their actual shared stations, including the South City loop.
function diagram(timetable){
  const source=document.createElement('canvas')
  source.width=4096;source.height=816
  const c=source.getContext('2d')
  const paper='#f9f9f5',ink='#161d25',grey='#949ea0'
  const [east,city,west]=['E-W','S-C','O-W'].map(key=>lineColours[key][0])
  const text=(str,x,y,size,angle=0,align='left',weight=600,col=ink,max=500)=>{
    c.save();c.translate(x,y);c.rotate(angle)
    c.font=weight+' '+size+'px Arial, Helvetica, sans-serif'
    c.textBaseline='middle';c.textAlign=align;c.fillStyle=col
    c.fillText(str,0,0,max);c.restore()
  }
  const fill=(x,y,w,h,col,r=0)=>{
    c.fillStyle=col
    if(!r){c.fillRect(x,y,w,h);return}
    c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
  }
  const disc=(x,y,r,col)=>{
    c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()
  }
  const path=(colour,width,pts,dash=[])=>{
    c.beginPath()
    c.moveTo(...pts[0])
    for(const p of pts.slice(1)){
      if(p.length===2)c.lineTo(...p)
      else c.arcTo(...p)
    }
    c.setLineDash(dash);c.strokeStyle=colour;c.lineWidth=width;c.stroke();c.setLineDash([])
  }
  const tag=(name,x,y)=>{
    const [bg,fg]=lineColours[name]
    fill(x-37,y-22,74,44,bg,3)
    text(name,x,y+1,25,0,'center',800,fg,69)
  }
  const dot=(x,y,col)=>{
    disc(x,y,14,col);disc(x,y,8.5,paper)
  }
  const hub=(x,y,n=1,across=false)=>{
    const dx=across?26:0,dy=across?0:26
    const line=[[x,y],[x+dx*(n-1),y+dy*(n-1)]]
    c.lineCap='round';path(ink,26,line);path(paper,15,line);c.lineCap='butt'
    for(let i=0;i<n;i++)disc(x+i*dx,y+i*dy,17,ink)
    for(let i=0;i<n;i++)disc(x+i*dx,y+i*dy,11,paper)
  }
  const hospital=(x,y)=>{
    disc(x,y,17,ink);disc(x,y,15,paper)
    fill(x-4,y-12,8,24,'#b02729')
    fill(x-12,y-4,24,8,'#b02729')
  }
  const ferry=(x,y)=>{
    disc(x,y,19,'#e5b541')
    fill(x-10,y-11,20,12,ink,2)
    fill(x-8,y-9,16,5,paper,1)
    c.fillStyle=ink;c.beginPath()
    for(const [u,v] of [[-13,1],[0,-2],[13,1],[10,9],[0,6],[-10,9]])c.lineTo(x+u,y+v)
    c.fill()
    path(ink,2,[[x-12,y+12],[x,y+9],[x+12,y+12]])
  }
  const air=(x,y)=>{
    fill(x-39,y-18,78,36,'#d58751',18)
    fill(x-29,y-12,21,24,ink,4)
    fill(x-26,y-8,15,10,paper,2)
    disc(x-24,y+6,2,paper);disc(x-13,y+6,2,paper)
    text('+',x+1,y+2,16,0,'center',700)
    c.save();c.translate(x+20,y);c.rotate(.55)
    fill(-2,-13,4,26,ink,2)
    path(ink,4,[[-11,3],[0,-3],[11,3]])
    path(ink,3,[[-5,12],[0,9],[5,12]])
    c.restore()
  }
  const huia=(x,y,a=0)=>{
    c.save();c.translate(x,y);c.rotate(a)
    fill(0,-15,95,30,ink,3);fill(2,-13,91,26,paper,2)
    text('Te Huia',47.5,1,21,0,'center',500,ink,88);c.restore()
  }
  const label=(s,x,y,max=260)=>text(s,x,y,33,-Math.PI*.233,'left',650,ink,max)
  const lower=(s,x,y,a=.846,col=ink)=>text(s,x,y,33,a,'left',650,col,248)
  const small=(s,x,y)=>text(s,x,y,24,0,'center',450,ink,195)
  // Resolve the actual feed spellings. The compact carriage lettering
  // uses Rd, Mt and Ave for the longer western stop names.
  const names=new Set(Object.values(timetable.labels).map(v=>v[0]))
  const actual=s=>{
    if(!names.has(s))throw Error('Unknown Auckland rail stop '+s)
    return s.replace('Mount ','Mt ').replace(' Road',' Rd').replace(' Avenue',' Ave')
  }
  fill(0,0,4096,816,paper)
  const y=489,y2=y+26,y0=y-26
  path(east,18,[[128,y],[1546,y,1546,155,44],[1546,155,2610,155,44],
    [2610,155,2610,y0,30],[2610,y0,3183,y0,30],[3183,y0,3183,339,38],[3183,339]])
  path(city,18,[[3890,y],[1572,y,1572,181,29],[1572,181,1964,181,29],
    [1964,181,1964,y0,27],[1964,y0,2074,y0,25],[2074,y0]])
  path(west,18,[[428,y2],[2610,y2,2610,730,25],[2610,730]])
  path(paper,6,[[428,y2],[1428,y2]],[14,11])
  const western=['Swanson','Rānui','Sturges Road','Henderson','Sunnyvale','Glen Eden',
    'Fruitvale Road','New Lynn','Avondale','Mount Albert','Baldwin Avenue','Morningside',
    'Kingsland','Maungawhau']
  for(const [i,s] of western.entries()){
    const x=128+i*100
    dot(x,y,east)
    if(i>=3)dot(x,y2,west)
    if(i===7||i===13)hub(x,y,2)
    if(i<9)label(actual(s),x+5,y-39)
    else lower(actual(s),x+7,y2+34)
  }
  tag('E-W',128,546)
  tag('O-W',428,573)
  text('Henderson–Maungawhau',480,564,26,0,'left',700,ink,396)
  text('ka tere i te roanga o te wiki hāunga ngā wā mātotoru',480,594,21,0,'left',600,ink,532)
  text('Off-peak services only',480,619,21,0,'left',500)
  small('Ngā Ana Wai',1328,424);small('Eden Park',1328,452)
  for(const [s,v] of [['Karanga-a-Hape',381],['Te Waihorotiu',268]]){
    hub(1546,v,2,true)
    text(actual(s),1516,v,34,0,'right')
  }
  hub(1778,155,2)
  text(actual('Waitematā'),1778,114,33,0,'center')
  ferry(1778,71)
  dot(1964,322,city)
  text(actual('Parnell'),1935,322,33,0,'right')
  dot(1778,y,city);dot(1778,y2,west)
  text(actual('Grafton'),1778,562,33,0,'center')
  hospital(1778,415);small('Auckland City',1778,460)
  hub(2074,y0,3)
  tag('S-C',2074,576)
  for(const [i,s] of ['Ōrākei','Meadowbank','Glen Innes','Panmure','Sylvia Park'].entries()){
    const x=2074+i*100
    if(i===3)hub(x,155)
    else dot(x,155,east)
    label(actual(s),x+5,126,154)
  }
  for(const [i,s] of ['Newmarket','Remuera','Greenlane','Ellerslie','Penrose'].entries()){
    const x=2074+i*100
    if(i){dot(x,y,city);dot(x,y2,west)}
    label(actual(s),x+6,(i?y:y0)-34)
  }
  small('Go Media',2474,562);small('Stadium',2474,591)
  dot(2610,636,west);dot(2610,730,west)
  text(actual('Te Papapa'),2579,636,34,0,'right')
  text(actual('Onehunga'),2579,730,34,0,'right')
  tag('O-W',2679,730)
  const angle=1.011
  for(const [i,s] of ['Ōtāhuhu','Middlemore','Papatoetoe','Puhinui'].entries()){
    const x=2742+i*100
    if(i===0||i===3)hub(x,y0,2)
    else{dot(x,y0,east);dot(x,y,city)}
    lower(actual(s),x+3,y+39,angle)
  }
  hospital(2842,418);small('Middlemore',2842,374)
  air(3042,359);fill(3011,392,62,37,'#d58751',2);text('AIR',3042,412,27,0,'center',700)
  huia(3115,643,angle)
  hub(3183,339)
  text(actual('Manukau'),3213,340,35)
  tag('E-W',3284,280)
  for(const [i,s] of ['Homai','Manurewa','Te Mahia','Takaanini','Papakura','Drury',
    'Ngākōroa','Paerātā','Pukekohe'].entries()){
    const x=3158+i*91.5
    if(i===4||i===8)hub(x,y)
    else dot(x,y,i===6?grey:city)
    if(i===6){
      lower(s,x+3,y+39,angle,grey)
      text('Under construction',x-17,y+52,19,angle,'left',500,ink,172)
    }else lower(actual(s),x+3,y+39,angle)
  }
  huia(3981,671,angle)
  tag('S-C',3890,422)
  // Bilingual key, route marks and transfer symbols.
  c.save();c.translate(610,10);c.scale(.851,.918)
  for(const [x,title,key] of [[3276,'Ngā Ara Tereina','Train lines'],[3650,'Ngā Tohu','Symbols']]){
    text(title,x,51,23,0,'left',700)
    text(key,x,79,23,0,'left',450)
    fill(x,101,342,2,ink)
  }
  for(const [i,[key,title]] of [['S-C','South City'],['E-W','East West'],['O-W','Onehunga West']].entries()){
    const v=149+i*65,bg=lineColours[key][0]
    fill(3276,v-7,66,14,bg)
    fill(3358,v-21,255,42,ink,4)
    fill(3360,v-19,251,38,paper,2)
    fill(3358,v-21,71,42,bg,3)
    text(key,3393,v,23,0,'center',700,lineColours[key][1])
    text(title,3521,v,22,0,'center',650,ink,174)
  }
  fill(3276,326,66,14,west)
  path(paper,4,[[3276,333],[3342,333]],[9,5])
  text('Henderson–Maungawhau',3357,331,20,0,'left',600,ink,256)
  text('Off-peak only',3357,356,19,0,'left',450)
  c.save();c.translate(3671,139);c.scale(.712,.712);hub(0,0,2,true);hub(63,0);c.restore()
  text('Hononga waka tūmatanui',3746,130,18,0,'left',650,ink,244)
  text('Key interchanges',3746,153,18,0,'left',450)
  air(3696,205)
  text('AirportLink bus',3746,203,19,0,'left',550)
  huia(3648,253)
  text('Te Huia connections',3757,253,19,0,'left',500,ink,232)
  hospital(3680,306);text('Hospital nearby',3746,306,19,0,'left',500)
  ferry(3680,356);text('Ferry connections',3746,356,19,0,'left',500)
  c.restore()
  c.save();c.translate(121,712)
  for(let i=0;i<8;i++){
    const a=(i+.5)*Math.PI/8
    path('#35683a',3,[[0,4],[22*Math.cos(a),-19*Math.sin(a)]])
    disc(23*Math.cos(a),-22*Math.sin(a),5,'#bb3531')
  }
  fill(-27,8,54,4,'#2e839d')
  text('Auckland',0,23,13,0,'center',700,'#194868')
  text('Council',0,37,12,0,'center',500,'#194868')
  c.restore()
  c.save();c.translate(3926,741);c.rotate(-.08)
  c.strokeStyle='#102e4a';c.lineWidth=5;c.beginPath();c.ellipse(0,0,39,27,-.32,0,Math.PI*2);c.stroke()
  text('AT',0,1,39,0,'center',900,'#123051');c.restore()
  const texture=new T.CanvasTexture(source)
  texture.colorSpace=T.SRGBColorSpace
  texture.flipY=false
  texture.anisotropy=8
  texture.name='Auckland train network • over-door diagram'
  return texture
}

function placards(g){
  const navy='#172f4c',paper='#f3f5ef',black='#161b1d'
  const rounded=(x,y,w,h,col)=>{
    g.fillStyle=col;g.beginPath();g.roundRect(x,y,w,h,16);g.fill()
  }
  // Hearing loop and security camera placards on the door lintel.
  g.textAlign='center'
  for(const x of [8,258,508]){
    rounded(x,1342,226,217,black)
    rounded(x+5,1347,216,207,paper)
    rounded(x+9,1351,208,199,black)
  }
  g.lineWidth=11;g.lineCap='round';g.strokeStyle=paper
  g.beginPath();g.moveTo(56,1422);g.bezierCurveTo(62,1338,201,1354,164,1450)
  g.bezierCurveTo(121,1511,131,1531,74,1526);g.stroke()
  g.lineWidth=8;g.beginPath();g.arc(111,1427,29,Math.PI,-.134);g.stroke()
  g.beginPath();g.moveTo(47,1521);g.lineTo(184,1372);g.stroke()
  ink(g,'T',181,1503,44,51)
  g.lineWidth=5;g.strokeRect(321,1365,101,90)
  g.save();g.translate(372,1407);g.rotate(-.708)
  g.fillStyle=paper;g.fillRect(-34,-14,64,28);g.fillRect(-24,15,47,7)
  g.fillRect(-39,-11,4,17);g.restore()
  g.beginPath();g.moveTo(385,1417);g.lineTo(397,1432);g.lineTo(417,1432);g.stroke()
  ink(g,'Crime prevention',371,1489,183,21,paper,550)
  ink(g,'Cameras operating',371,1517,190,21,paper,500)
  ink(g,'↔',621,1409,166,97,paper)
  ink(g,'Mind the doors',621,1502,180,22,paper)
  g.lineCap='butt'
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
  placards(g)
  const texture=new T.CanvasTexture(source)
  texture.colorSpace=T.SRGBColorSpace
  texture.flipY=false
  texture.anisotropy=4
  texture.name='Railway headboards, led panels and fleet marks'
  return {texture,network:diagram(timetable),routes,stops,arrived}
}

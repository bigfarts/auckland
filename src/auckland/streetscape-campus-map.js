// Original street directory for the exterior information board by the
// General Library, on Alfred Street. Simplified outlines and streets are
// drawn in local NZTM metres. Names and building numbers follow
// auckland.ac.nz/en/on-campus/our-campuses/campus-maps.html and the
// current Student Hubs, Arts and Recreation pages.
const directory=[
  [102,'Old Government House',1850,-722,63,34,.941],
  [103,'Alfred Nathan House',1738,-613,41,31,.368],
  [105,'ClockTower',1751,-686,26,72,.368],
  [107,'Maclaurin Chapel',1800,-810,23,29,.364],
  [109,'General Library · Student Hub',1735,-569,81,45,.693],
  [119,'ClockTower East',1783,-629,44,32,.762],
  [130,'Pembridge House',1684,-705,25,34,.363],
  [201,'Te Pūtahi Tangata',1958,-520,69,68,.825],
  [260,'Sir Owen G Glenn Building',1934,-372,82,138,.031],
  [301,'Science Centre',1676,-376,43,63,.699],
  [302,'Science Centre',1654,-340,77,29,.699],
  [303,'Science Centre',1635,-422,45,68,.694],
  [310,'Hiwa · Recreation Centre',1713,-418,48,66,.698],
  [315,'Kate Edger Information Commons',1763,-467,46,63,.698],
  [401,'Engineering',1721,-326,55,105,.699],
  [405,'Engineering',1777,-357,63,57,.699]
]
const blue='#103f6a',ink='#1c354f',paper='#eeeedd'
const tints=['#22667e','#b46532','#8a4c68','#496e40']
const text=(g,s,x,y,n,w,col=ink,bold=600,align='left')=>{
  g.fillStyle=col
  g.font=bold+' '+n+'px Arial, sans-serif'
  g.textAlign=align
  g.textBaseline='middle'
  g.fillText(s,x,y,w)
}
const rect=(g,x,y,w,h,col)=>{
  g.fillStyle=col
  g.fillRect(x,y,w,h)
}
const circle=(g,x,y,r,col)=>{
  g.beginPath()
  g.arc(x,y,r,0,Math.PI*2)
  g.fillStyle=col
  g.fill()
}
function campusPlan(g,site){
  g.save()
  g.beginPath()
  g.rect(349,49,405,268)
  g.clip()
  rect(g,349,49,405,268,'#d9d9c9')
  g.translate(551,183)
  g.scale(.443,.443)
  g.translate(-1806,545)
  const path=(a,b,...more)=>{
    g.beginPath()
    g.moveTo(a,b)
    for(let i=0;i<more.length;i+=2)g.lineTo(more[i],more[i+1])
  }
  const line=(w,c,...p)=>{
    path(...p)
    g.strokeStyle=c
    g.lineWidth=w
    g.stroke()
  }
  const label=(s,x,z,a,h,l,c=ink)=>{
    g.save()
    g.translate(x,z)
    g.rotate(a)
    text(g,s,0,0,h,l,c,630,'center')
    g.restore()
  }
  path(1280,-690,1660,-820,1721,-783,1580,-440,1511,-368,1272,-509)
  g.fillStyle='#a8bd93'
  g.fill()
  path(1760,-787,1862,-822,2000,-690,1857,-646,1750,-635)
  g.fill()
  for(const p of [
    [1326,-773,1615,-648,1585,-528,1446,-502],
    [1379,-549,1571,-526,1615,-648,1572,-742],
    [1571,-526,1541,-482,1545,-439],
    [1585,-528,1660,-555],[1615,-648,1704,-682,1767,-633,1848,-717],
    [1727,-670,1683,-562,1755,-548,1833,-601,1945,-695],
    [1812,-696,1796,-566,1866,-521]
  ])line(5.4,paper,...p)
  for(const p of [
    [1713,-951,1933,-768,2060,-643],[1747,-773,1813,-874],
    [1921,-771,2116,-822],[2061,-719,2130,-786],
    [2085,-840,2098,-478,2162,-393],
    [1213,-707,1530,-437,1577,-399,1662,-291,1735,-186],
    [1783,-851,1703,-649,1670,-563,1598,-444,1578,-399],
    [1670,-563,1784,-517,1830,-493,1855,-456,1863,-253],
    [1607,-224,1667,-297,1808,-467,1830,-493,1883,-546,2015,-672,2058,-715]
  ]){
    line(22.5,'#c2c6c1',...p)
    line(17.9,'#faf9ef',...p)
  }
  for(const [x,z,w,h,a] of [
    [2042,-726,100,60,.7],[2000,-594,63,33,.84],[1900,-613,82,48,.78],
    [2048,-497,74,48,.423],[1991,-454,34,32,.64],[1905,-463,34,57,.014],
    [1883,-437,21,28,.08],[1810,-549,22,34,.69],[1714,-493,56,71,.694],
    [1578,-286,65,62,.67],[2115,-356,89,40,.661],[1532,-286,39,54,.72],
    [1628,-468,20,23,.14],[1634,-751,32,20,.39],[1833,-627,62,31,.75]
  ]){
    g.save()
    g.translate(x,z)
    g.rotate(a)
    rect(g,-w*.5,-h*.5,w,h,'#b5b8ac')
    g.restore()
  }
  for(const [id,,x,z,w,h,a] of directory){
    g.save()
    g.translate(x,z)
    g.rotate(a)
    rect(g,-w*.5,-h*.5,w,h,['#83acb3','#e0ae75','#c795ac','#8cac86'][Math.floor(id/100)-1])
    g.restore()
  }
  label('ALBERT PARK',1512,-594,-.79,19,152,'#3e6144')
  label('PRINCES ST',1662,-558,-1.174,14,111)
  label('SYMONDS ST',1867,-531,-.783,14,156)
  label('ALFRED ST',1716,-545,.377,13,86)
  label('WELLESLEY ST E',1501,-468,.71,14,139)
  label('GRAFTON RD',1856,-390,1.493,14,112)
  label('WATERLOO QUADRANT',1917,-784,.8,14,199)
  for(const [id,,x,z] of directory){
    const u=x+(id===301?6:id===302?-10:0),v=z+(id===103?-5:id===109?5:0)
    rect(g,u-19.5,v-11,39,22,tints[Math.floor(id/100)-1])
    text(g,String(id),u,v+.5,18.5,35,'#fffef4',680,'center')
  }
  const [x,z]=site==='ClockTower'?[1730,-691]:site==='Quad'?[1710,-503]:[1763,-541]
  circle(g,x,z,16,blue)
  circle(g,x,z,12,paper)
  circle(g,x,z,9,'#c62329')
  rect(g,2115,-808,2,33,ink)
  path(2106,-798,2116,-816,2126,-798,2116,-801)
  g.fillStyle=ink
  g.fill()
  text(g,'N',2116,-759,19,21,ink,710,'center')
  g.restore()
}

export function campusFace(g,site,w,h){
  g.save()
  g.scale(w/1100,h/326)
  rect(g,0,0,1100,326,paper)
  rect(g,0,0,1100,41,blue)
  rect(g,0,40,1100,2,'#489eab')
  text(g,'Waipapa Taumata Rau   University of Auckland',19,21,23,610,'#fffefa')
  text(g,'City Campus',1080,21,23,261,'#fffefa',600,'right')
  for(const [i,[id,name]] of directory.entries()){
    const x=15+751*(i>>3),y=71+32.7*(i%8)
    const col=tints[Math.floor(id/100)-1]
    rect(g,x,y-10.7,45,21.4,col)
    text(g,''+id,x+22.5,y+1,17,40,'#fffefa',650,'center')
    text(g,name,x+55,y+1,16.4,262,ink,540)
    if(i%8<7)rect(g,x,y+16,312,1,'#bdc4bf')
  }
  campusPlan(g,site)
  rect(g,355,277,102,33,blue)
  circle(g,368,294,6,paper)
  circle(g,368,294,4.5,'#c62329')
  text(g,'You are here',414,293,12.5,74,'#fffef4',680,'center')
  g.restore()
}

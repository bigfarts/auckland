// Te Wānanga. Traced from the LINZ 7.5 cm survey (BA32 3503/3504)
// at E1757422, N5921154. Keeping the source grid here makes the fit
// of the irregular apertures, piles and planted beds reproducible.
// The two terraces are 330 mm apart in the published structural section.
// https://2021conf.sesoc.org.nz/PDFs/S4C%20P3%20-%20Vink_Humphries.pdf
export const point=(i,j)=>[1422+i*.075,-1554+j*.075]
function trace(coords){
  return coords.map((p,i)=>(i%2?-1554:1422)+p*.075)
}
function fillet(coords,r){
  const n=coords.length,out=[]
  for(let i=0;i<n;i+=2){
    const x=coords[i],z=coords[i+1]
    const u=coords[(i+n-2)%n]-x,v=coords[(i+n-1)%n]-z
    const s=coords[(i+2)%n]-x,t=coords[(i+3)%n]-z
    const a=Math.hypot(u,v),b=Math.hypot(s,t),k=Math.min(r,.45*a,.45*b)
    for(let j=0;j<=4;j++){
      const l=k*(1-j*.25)**2/a,h=k*(j*.25)**2/b
      out.push(x+l*u+h*s,z+l*v+h*t)
    }
  }
  return trace(out)
}

// The supporting steel boxes have different profiles. Only the soil
// extents are shared with the coastal planting worker.
export const plazaBeds=[
  fillet([153,483,174,467,217,455,244,464,228,515,170,497],9),
  fillet([335,523,365,458,397,466,366,545,335,535],9),
  fillet([407,505,426,441,444,415,490,426,482,473,455,561,437,576,400,561],11),
  fillet([577,507,606,434,640,406,679,421,653,509,628,549,588,539],12),
  fillet([615,634,646,583,674,594,676,637,667,666,613,647],10),
  fillet([685,588,709,556,757,568,775,613,753,664,729,674,695,666,682,627],10),
  fillet([814,525,856,448,871,433,909,446,892,502,854,548,817,540],9)
]
export const plazaSoil=3.31
export const plazaLights=[
  [519,452,7.05],[724,468,7.26],[1044,468,7.27]
].map(([i,j,h])=>[...point(i,j),h])

// Deck detail and collision share these exact boundaries. The two
// large openings have steel collars, the third holds the suspended net.
export const soundings=[
  fillet([548,355,571,310,584,307,614,327,599,384,569,383],11),
  fillet([762,484,770,436,797,379,821,378,828,416,801,500,783,507],11)
]
export const kupenga=fillet([265,450,324,470,326,499,305,532,244,510,246,475],13)
export const grating=fillet([560,631,562,614,587,603,609,611,598,640],7)
export const terrace=trace([124,435,161,379,272,352,313,383,317,410,339,410,354,379,
  402,375,446,322,487,323,511,267,548,247,651,312,659,351,703,370,716,444])
export const tread=trace([124,435,152,460,203,438,267,429,327,456,358,435,404,433,
  451,387,502,379,542,438,589,437,634,381,678,399,716,444])
export const head=trace([716,444,723,441,726,391,781,297,860,311,908,394,950,408,1038,404,1069,486])
export const basin=trace([1137,630,1006,584,953,598,932,614,930,661,922,684,987,707,1106,748])
// Continue 20 cm behind the crest of the old seawall. Retain the
// original wall below this bridge slab and the public stairs alongside.
const returnWall=[1502.67,-1490.738,1481.98,-1498.107,1477.41,-1500.366,1458.27,-1507.191,
  1449.08,-1510.239,1440,-1513.286,1430.48,-1516.423,1431.47,-1521.43]
export const plazaOutline=[...terrace,...head.slice(2),1504.84,-1518.06,1507.02,-1510.89,1508.08,-1507.3,...basin.slice(2),...returnWall]
export const deckTop=3.19,drop=.33
export const heritage=[
  [1433.18,-1515.742,1451.28,-1509.697],[1458.381,-1507.361,1477.511,-1500.539]
]

// The landing at Te Wharekura is a separate structure with two
// tidal flights, divided by a low platform. The blue gates at the
// top stop the public promenade. Distance increases towards the sea.
export const kiosks=[
  {id:4033606,x:1495.45,z:-1497.30,y:3.181,r:.35},
  {id:4033608,x:1421.30,z:-1524.40,y:3.396,r:.342}
]
export function kioskWall(k,x,z,r){
  const s=Math.sin(k.r),c=Math.cos(k.r)
  const u=Math.abs((x-k.x)*c+(z-k.z)*s)
  const v=Math.abs((z-k.z)*c-(x-k.x)*s)
  if(u>7.082+r||v>3.39+r)return false
  if(u>2.45-r&&u<6.17+r&&v>2.68-r)return true
  if(u<1.145-r)return k.id===4033606&&v<2.502+r
  return v<2.764+r
}
export const west={x:1430.4,z:-1525.75,angle:-.342,y:3.304,half:1.93,gate:3.562,landing:6.994,toe:10.917,end:16.35}
const c=Math.cos(west.angle),s=Math.sin(west.angle)
export const westPoint=(u,d)=>[west.x+u*c-d*s,west.z-u*s-d*c]
export function westLocal(x,z){
  return [(x-west.x)*c-(z-west.z)*s,-(x-west.x)*s-(z-west.z)*c]
}
export const westOutline=[...westPoint(-west.half,-.404),...westPoint(-west.half,west.end),
  ...westPoint(west.half,west.end),...westPoint(west.half,-.404)]
export const westLight=[...westPoint(0,west.gate),3.82]

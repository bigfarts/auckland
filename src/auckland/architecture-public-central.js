// Tāmaki Pātaka Kōrero, on the Lorne Street terrace.
// Profiles follow the long measured elevation and its stepped upper
// volumes. Round the corner onto the higher grade of Rutland Street.
// https://commons.wikimedia.org/wiki/File:20220717_151359_Auckland_Central_Library.jpg
// https://commons.wikimedia.org/wiki/File:Central_City_Library,_Auckland_PA02.jpg
import {shade} from '../mesh.js'
import {corners,edges,roof} from './roofs.js'
import {elevation} from './architecture-elevation.js'
import {lorne as a} from './architecture-public-lorne.js'
import {field,sill,room,shelves} from './architecture-public-foyer.js'
import {readingBay} from './architecture-public-reading.js'
import {sharedTerrace} from './architecture-public-terrace.js'

const porcelain=0xd3d0c6,stone=0xaca899,bronze=0x663c32,metal=0x8c4939
const steel=0x4a4f54,joint=0x716e68,shadow=0x282a2c,coal=0x4c5454
const window=0x48575e,iron=0x626769
const floor=a.deck,under=21.327,sillBand=23.464,lintel=25.428,soffit=25.71,head=34.075
const left=-35.411,right=35.411
const face=-1.794,accent=0xa77a54

function slab(b,l,r,y,h,z,c=porcelain){
  field(b,l,r,y,h,z,c,b.level>1?'far':'plaster',[.819,.821,.963,.964])
  if(b.level>1||r-l<.187||h-y<.493)return
  const n=Math.max(1,Math.round((r-l)/1.254)),rows=Math.max(1,Math.round((h-y)/1.151))
  const dx=(r-l)/n,dy=(h-y)/rows
  for(let j=0;j<rows;j++){
    const v=y+j*dy
    if(j)field(b,l,r,v-.005,v+.005,z+.009,joint)
    if(b.level)continue
    for(let i=0;i<n;i++){
      const u=l+i*dx
      const f=.944+.026*Math.sin(173.884*i+824.261*j)
      field(b,u+.007,u+dx-.007,v+.007,v+dy-.007,z+.004,shade(c,f),'plaster')
    }
  }
  for(let i=1;i<n;i++){
    const x=l+i*dx
    field(b,x-.006,x+.006,y,h,z+.008,joint)
  }
}

function glass(b,l,r,y,h,z,seed=13,id=1){
  const w=r-l,n=Math.max(1,Math.round(w/1.347))
  field(b,l,r,y,h,z-.039,shadow)
  elevation(b,l+.04,y+.039,r-.04,h-.044,z,id,seed&1023,window,1,n,.37)
  if(b.level>1)return
  for(const v of [y,h])sill(b,(r+l)*.5,v,w,.079,.096,steel,z+.024)
  for(let i=0;i<=n;i++)sill(b,l+i*w/n,(y+h)*.5,.073,h-y,.088,steel,z+.029)
}

// Letter spacing follows the spaced capitals cast into the front parapet.
function words(b,x,y,z,span){
  if(b.level>1)return
  const names=['AUCKLAND','PUBLIC','LIBRARY'],n=names.join('').length
  const pitch=span/(n+4.31)
  let at=x-span*.5
  for(const word of names){
    for(const glyph of word){
      b.label(glyph,at+pitch*.5,y,z,Math.min(.317,pitch*.773),.296,0x3a3029,porcelain,'vinyl')
      at+=pitch
    }
    at+=2.155*pitch
  }
}
function light(b,x,y,z,w=.466,d=.081){
  b.box(x,y-.016,z,w+.045,.036,d+.034,steel)
  b.box(x,y-.039,z,w,.017,d,0xffefd5,'archLantern')
}

function recess(b,l,r,y,h,z,d,pane=false){
  const w=r-l
  const center=(l+r)*.5
  field(b,l,r,y,h,z-.039,shadow)
  if(b.level>1)return
  b.box(center,y-.059,z+d*.5,w+.112,.119,d,stone,'plaster')
  for(const x of [l,r])b.box(x,(y+h)*.5,z+d*.5,.154,h-y+.171,d,porcelain,'plaster')
  b.box(center,h+.036,z+d*.5,w+.281,.134,d+.052,porcelain,'plaster')
  if(pane)glass(b,l+.099,r-.099,y+.098,h-.13,z+.025)
  const n=Math.max(2,Math.round(w/2.911))
  for(let j=1;j<n;j++)sill(b,l+w*j/n,(y+h)*.5,.126,h-y,.169,steel,z+d*.697)
  b.box(center,h+.029,z+d+.328,w+.276,.088,.791,metal)
}

// A suspended bronze screen bends outward in five folded modules.
// Separate open slots, ribs and rain lips cast shadows on the reading hall.
function screen(b){
  const start=8.078,step=3.193,y=26.336,h=33.261
  for(let i=0;i<5;i++){
    const x=start+step*i,c=x+step*.5
    const bend=Math.sin((i+.5)*Math.PI/5)
    const z=face+.66+bend*.88
    const color=shade(0xc49d74,.828+.198*bend)
    b.box(c,(y+h)*.5,z,step-.067,h-y,.206,color,'plaster',.758)
    b.box(c,(y+h)*.5,z-.527,.214,h-y-.275,1.175,bronze)
    if(b.level>1)continue
    for(let j=0;j<=3;j++){
      const u=x+.328+j*.827
      for(let k=0;k<8;k++){
        const v=y+.41+k*.862
        const width=.162+.105*((k*7+j*3+i*17)%5)/5
        field(b,u-width*.5,u+width*.5,v-.109,v+.109,z+.107,0x594536)
      }
    }
    for(const sign of [-1,1]){
      const u=c+sign*(step*.5-.051)
      b.box(u,(y+h)*.5,z+.113,.069,h-y+.068,.099,accent)
    }
    if(b.level)continue
    const v=h-1.172
    b.line(c-.428,v+.422,z+.216,c,v,z+.34,.182,.219,bronze)
    b.line(c,v,z+.34,c+.428,v+.422,z+.216,.182,.219,bronze)
    b.box(c,v+.332,z+.294,.156,.836,.236,metal)
    b.box(c,y-.066,z+.042,step-.029,.111,.338,bronze)
  }
}

function upperFront(b){
  const start=-22.726,end=35.429
  const openings=[[-19.58,-14.338,27.978,31.642],[-12.348,-10.447,28.423,30.479],
    [-8.872,-2.861,27.693,31.583],[.079,6.647,27.782,31.494],[26.182,33.485,27.91,31.176]]
  let last=start
  for(const [l,r,y,h] of openings){
    slab(b,last,l,soffit,head,face)
    slab(b,l,r,soffit,y,face)
    slab(b,l,r,h,head,face)
    recess(b,l,r,y,h,face-.937,.951,true)
    last=r
  }
  slab(b,last,end,soffit,head,face)
  // Chamfer onto Wellesley Street closes the north reading-room corner.
  const x=-33.168,z=-10.061
  const angle=Math.atan2(z-face,start-x)
  b.at((x+start)*.5,0,(z+face)*.5,angle,()=>{
    const w=Math.hypot(start-x,face-z)
    slab(b,-w*.5,w*.5,soffit,head,0)
    recess(b,-4.614,4.171,28.791,31.685,.042,.34,true)
  })
  screen(b)
  if(b.level<2){
    b.box((start+end)*.5,head-.096,face+.081,end-start+.294,.172,.283,metal)
    b.box((start+end)*.5,head+.031,face+.082,end-start+.339,.064,.363,bronze)
  }
}

// A continuous vestibule joins the two sliding sets. The extra depth
// keeps the shelves and service counter behind the exterior reflections.
function entrance(b,p,l,r,y,h){
  const w=r-l,mid=(l+r)*.5,d=3.127
  room(b,l,r,y,h,d,p,true)
  const bronze=0x5b5142
  const centre=mid-.159
  const floorLamp=shade(0xb9a991,.092)
  b.face('archLantern',floorLamp,[l,y+.019,-.051],[r,y+.019,-.051],
    [r,y+.019,-d],[l,y+.019,-d],null,[.392,.392,.714,.714])
  if(b.level<2){
    shelves(b,l+.227,l+3.601,y,h,d,p)
    shelves(b,r-3.527,r-.311,y,h,d,p)
    for(const x of [mid-1.947,mid+1.947]){
      field(b,x-.78,x+.78,y,y+2.618,-d+.034,shade(0x453d36,.132),'archLantern')
      field(b,x-.694,x+.694,y+2.466,y+2.547,-d+.062,0xe4d4a7,'archLantern')
      for(const s of [-1,1]){
        b.box(x+s*.729,y+1.339,-d+.095,.087,2.67,.109,bronze)
      }
    }
    b.box(centre,y+.483,-d+.719,2.615,.973,.658,shade(0xb08854,.261),'archLantern',.381)
    b.box(centre,y+1.015,-d+.719,2.716,.079,.784,shade(0xd1c8ab,.252),'archLantern',.417)
    field(b,centre-1.066,centre+1.066,y+1.696,y+2.457,-d+.038,shade(0x435553,.247),'archLantern')
    if(!b.level){
      b.label('Auckland Libraries',centre,y+2.067,-d+.069,1.776,.192,porcelain,0x435553,'vinyl')
      b.box(centre+.66,y+1.281,-d+.728,.466,.278,.072,shadow)
      b.box(centre+.66,y+1.137,-d+.754,.078,.161,.046,steel)
    }
  }
  field(b,l,r,y+.016,h-.022,.009,0x6a8186,'balustrade')
  for(const v of [y+.037,y+2.31,h-.039])sill(b,mid,v,w,.079,.123,steel,.081)
  for(let i=0;i<=12;i++){
    if(i===3||i===9)continue
    const x=l+w*i/12
    sill(b,x,(y+h)*.5,.077,h-y,.114,steel,.074)
  }
  for(const x of [l+w*.25,l+w*.75]){
    sill(b,x,y+1.146,.037,2.257,.063,steel,.059)
    sill(b,x,y+2.353,w/6+.264,.184,.189,coal,.102)
    sill(b,x,y+2.371,.184,.059,.092,shadow,.184)
    if(b.level)continue
    for(const s of [-1,1]){
      const u=x+s*.913
      b.box(u,y+.535,-.901,.078,1.031,.469,steel)
      b.box(u,y+1.061,-.901,.081,.031,.471,0xababa0)
      b.box(u,y+1.085,-.927,.079,.023,.278,shade(0x64a6a3,.282),'archLantern')
    }
    for(const k of [0,1,2])b.box(x,y+.012,.117+.034*k,2.537,.022,.016,0x413f3c)
  }
  if(b.level)return
  for(let x=l+.077;x<r-.057;x+=.131)field(b,x-.021,x+.021,y+.993,y+1.037,.049,0xc1c8c5)
  for(const u of [mid-2.714,mid+.629]){
    const z=.139
    b.box(u,y+1.512,z,.373,.559,.025,0xc4c3b9)
    field(b,u-.157,u+.157,y+1.667,y+1.759,z+.016,0x4b534a)
    for(let i=0;i<5;i++)field(b,u-.119,u+.116,y+1.617-i*.048,y+1.631-i*.048,z+.017,steel)
  }
  for(let i=0;i<6;i++){
    const u=l+(i+.5)*w/6
    light(b,u,h-.042,-1.538,.067,1.719)
  }
}

function foyer(b,m,e,p){
  const y=floor,back=a.back
  const l=9.113,r=24.257
  const walls=[[-35.195,-30.313],[-23.24,-18.618],[-11.693,-9.42],[.322,8.382],[24.963,31.31]]
  const panes=[[-30.313,-23.24],[-18.618,-11.693],[-9.42,.322],[8.382,l],[r,24.963],[31.31,35.233]]
  for(const [x0,x1] of walls)slab(b,x0,x1,y,under,back,stone)
  b.at(0,0,back,0,()=>{
    for(const [x0,x1] of panes){
      if(x1-x0<3)glass(b,x0,x1,y,under,0)
      else readingBay(b,m,e,p,x0,x1,y,under,steel,3)
    }
    entrance(b,p,l,r,y,under)
    for(const u of [-20.839,27.313]){
      field(b,u-.603,u+.603,y,y+2.117,.063,0xa5a599,'plaster')
      if(!b.level){
        field(b,u-.312,u+.312,y+1.441,y+1.702,.076,0x355447)
        b.box(u+.462,y+1.14,.114,.096,.032,.069,steel)
      }
    }
  })
  for(const x of [-35.36,35.36])b.box(x,(y+under)*.5,back*.5,.258,under-y,-back,stone,'plaster')
  b.box(0,y-.492,back,70.86,.984,.363,steel,'plaster')
  for(const x of a.posts)b.box(x,(y+under)*.5,-.43,.372,under-y,.376,stone,'plaster')
  // Under the projecting white stone band and cantilevered copper hood.
  slab(b,left,right,under,sillBand,.006)
  b.box(0,under+.047,back*.5,70.812,.107,-back,0x9d998e,'plaster')
  words(b,-27.864,under+.461,.122,12.259)
  words(b,29.601,under+.623,.122,10.397)
  const c=16.682
  b.box(c,under+.217,.214,16.149,.391,4.948,steel,'plaster',.573)
  b.box(c,under+.206,2.679,16.283,.417,.102,0x443f3c)
  b.box(c,under+.438,.233,16.31,.036,4.99,0x595453)
  if(b.level>1)return
  for(let i=0;i<27;i++){
    const x=left+1.317+i*2.603
    light(b,x,under-.009,-1.274,.211,.203)
    if(i>=17&&i<=22)light(b,x,under+.014,1.712,.171,.188)
  }
  for(const x of [-10.793,6.448]){
    const width=1.637
    b.box(x,y+.445,-1.523,width,.057,.531,0x946f53)
    for(const s of [-1,1])b.box(x+s*.603,y+.224,-1.519,.066,.424,.411,steel)
  }
}

function ribbon(b,m,e,p){
  const l=-35.416,r=35.407,z=-.367
  b.at(0,0,z,0,()=>{
    const bays=10
    for(let i=0;i<bays;i++){
      const x=l+i*(r-l)/bays,end=l+(i+1)*(r-l)/bays
      glass(b,x,end,sillBand,lintel,0,i+349,1)
      if(!b.level)for(let j=0;j<3;j++){
        const u=x+(j+.5)*(end-x)/3
        b.box(u,lintel-.311,.061,.084,.378,.03,0xe3d8b6,'archLantern')
      }
    }
  })
  b.box(0,sillBand+.026,z*.5,70.82,.061,-z,steel)
  b.box(0,lintel+.135,-.848,71.297,.297,2.471,metal,'plaster')
  if(b.level>1)return
  b.box(0,lintel+.09,.394,71.493,.304,.117,metal)
  b.box(0,lintel+.273,.422,71.538,.061,.173,bronze)
  for(let u=l+.317;u<r;u+=1.123)sill(b,u,lintel+.103,.027,.28,.042,bronze,.464)
}

function lowerSides(b,e,i,y){
  const r=e.w*.5,l=-r
  const north=i===5
  const top=north?soffit:head
  slab(b,l,r,y,under,-.006,stone)
  slab(b,l,r,under,sillBand,.005)
  glass(b,l,r,sillBand,lintel,.012,221+i)
  if(i===2||i===3){
    const n=i===2?3:4,dx=(r-l)/n
    for(let j=0;j<n;j++){
      const u=l+j*dx+.75
      if(i===2&&j===0)glass(b,u,u+8.418,under-.481,sillBand-.351,.048,1)
      if(i===3&&j===2)glass(b,u,u+5.429,sillBand,lintel,.064,14)
    }
  }
  if(north){
    // Deep glazing turns the corner at the north end of the terrace.
    glass(b,l+.071,r-.236,floor,under,.029,43,31)
    words(b,0,under+.436,.108,9.876)
  }
  slab(b,l,r,lintel,top,.009)
  if(!north&&r-l>8){
    const n=Math.max(1,Math.floor(e.w/13.67))
    for(let j=0;j<n;j++){
      const u=l+(r-l)*(j+.5)/n
      const w=Math.min(7.736,(r-l)/n*.653)
      recess(b,u-w*.5,u+w*.5,28.087,30.937,.067,.381,true)
    }
  }
  if(b.level>1)return
  b.box(0,lintel+.163,.083,e.w+.112,.311,.421,metal)
  b.box(0,top-.068,.016,e.w+.114,.124,.269,bronze)
}

const loft=[[-21.552,-3.638],[34.745,-3.638],[41.382,-10.712],[22.631,-51.029],
  [-12.934,-45.736],[-28.131,-14.045],[-21.881,-10.127]]
const highRing=[[-22.726,face],[35.429,face],[35.55,-4.753],[46.151,-8.093],
  [22.884,-53.833],[-14.519,-47.904],[-33.168,-10.061]]
function attic(b,ring,y,h,c,vents=false){
  const walls=edges(ring)
  for(const [i,e] of walls.entries()){
    b.at(e.cx,0,e.cz,e.yaw,()=>{
      const r=e.w*.5,l=-r
      slab(b,l,r,y,h,.001,c)
      if(b.level>1)return
      sill(b,0,h-.085,e.w+.051,.178,.212,metal)
      if(!vents||e.w<7.721)return
      const w=Math.min(e.w-.397,16.243)
      field(b,-w*.5,w*.5,y+.523,h-.534,.046,steel)
      const n=b.level?4:12
      for(let i=0;i<n;i++){
        const v=y+.633+i*(h-y-1.274)/n
        sill(b,0,v,w,.048,.102,shade(stone,.587),.106)
      }
    })
  }
  roof(b,ring,[],walls,h,h,0,0x90918d,b.level<2,'archDeck')
}

export function centralLibrary(b,m,p,lines,outline,datum){
  const main=lines[6]
  for(let i=0;i<6;i++){
    const e=lines[i]
    b.at(e.cx,0,e.cz,e.yaw,()=>lowerSides(b,e,i,15.637))
  }
  roof(b,outline,[],lines,soffit,soffit,0,iron,b.level<2,'archDeck')
  b.at(main.cx,0,main.cz,main.yaw,()=>{
    sharedTerrace(b)
    foyer(b,m,main,p)
    ribbon(b,m,main,p)
    upperFront(b)
    roof(b,highRing,[],edges(highRing),head,head,0,iron,b.level<2,'archDeck')
    attic(b,loft,head,37.691,0xaba99c)
  })
  for(const [height,shape] of m.r[10]||[]){
    const ring=corners(shape,m.s)
    attic(b,ring,37.688,datum+height*.1,0x85857e,true)
  }
  return true
}

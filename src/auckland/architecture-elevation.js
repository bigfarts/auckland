import {clamp,hash,noise} from './world.js'
import {appearanceFor} from './architecture-appearance.js'
import {wingFinish} from './architecture-lower-wings.js'
import {institutionUse} from './architecture-institution-use.js'
import {landmark} from './architecture-landmarks.js'
import {localCharacter} from './architecture-character.js'
import {splitLevel} from './roof-levels.js'
import {hallSites} from './architecture-hall-data.js'
import {completedCampbell} from './architecture-campbell-mass.js'
import {identitySite} from './architecture-identity.js'
import {highBayFinish} from './architecture-high-bay.js'

// Forms 0–3 curtain/ribbon/fin walls, 4 masonry, 5–6 apartments,
// 7 industrial, 8 brick, 9 parking deck, 10 solid, 11–15 homes, 16 shop.
const widths=[1.51,1.66,1.96,1.8,2.49,3.94,3.14,3.44,2.81,5.38,2.31,2.96,2.91,2.86,2.53,2.89,1.66]
const concrete=[0xc4c3ba,0xd9d7c9,0xbeb8a7,0xa4a49e,0x737677,0xe5e3d8,0x746a63,0x999085]
const masonry=[0xb19579,0xddd8c7,0xd1ba94,0xddcfb4,0xe5ddcc,0xc8bcad]
const metals=[0x525d62,0x384346,0x405255,0x3c454e,0x727777,0x5f6567]
const enamel=[0x3b4449,0x263032,0x545354,0x272727,0x725747,0x343e44]
const warm=[0xf5d0b7,0xe3c7a3,0xe1bb9f,0xf6e1cb]
const select=(a,id)=>a[id%a.length]
const tower=[0,0,0,1,1,2,3,3]
const shop=[2,3,4,4,8,6]
const suite=[5,5,5,6,6,2,3]
const rows=[4,4,8,2,6,3]

export function profile(m){
  const {id,x,z,r}=m
  const [,,,wall,,,kind,,,title='',levels=[]]=r
  const height=levels.reduce((h,a)=>Math.max(h,a[0]),wall)*.1
  const seed=hash(x,z,id)
  const central=Math.hypot(x-1330,z+737)<1090
  const mark=landmark(x,z,id)
  if(mark){
    const historic=mark.form===4||mark.special==='shortland'
    const usesShops=mark.special==='theQuays'||mark.special==='plaza'
    const podium=historic?4:mark.special==='gilt'?8:mark.form
    return {...mark,podium,salt:((seed>>>13)&1023),height:mark.special==='vocoAnnex'?19.5:height,
      kind:usesShops?4:kind,title,central,residential:!mark.special&&kind===3,seed}
  }
  const hall=kind===3&&r[15]!==false&&hallSites[id]
  if(completedCampbell(r))return {name:'UniLodge',form:6,podium:8,body:0x9f6342,trim:0x414349,
    salt:(seed>>>13)&1023,height,kind,title,central,residential:true,seed,storey:2.956}
  if(hall)return {form:10,podium:10,hall,body:0xc2c3c0,trim:0x424647,salt:(seed>>>13)&1023,
    height,kind:4,title:hall.title,central,residential:false,seed,storey:5.541}
  const family=localCharacter(x,z)
  const front=kind===5&&wingFinish(r)
  if(front)return {...front,podium:front.form,salt:(seed>>>13)&1023,height,kind,title,central,
    residential:false,seed,family}
  const characterRow=(family===7||family===8)&&height<16.4&&(kind===4||kind===5)
  const use=kind===7?institutionUse(r):''
  const exterior=appearanceFor(id)
  const residential=!use&&(kind===3||/apartments|residences|terraces|hotel/i.test(title))
  const highBay=kind===6&&levels.length&&!exterior&&!residential&&highBayFinish(r)
  if(highBay)return {form:10,podium:7,body:highBay,trim:0x727879,highBay:true,
    salt:(seed>>>13)&1023,height,kind,title,central,residential,seed,family,characterRow,use}
  let form
  if(use)form=/^(gymnasium|theatre|hall|auditorium|swimming_pool)$/.test(use)?10:exterior?.finish==='brick'?8:2
  else if(kind===10)form=9
  else if(kind===6&&height<18)form=7
  else if(kind===8)form=4
  else if(kind===7&&height<19)form=select([2,8,6,2],seed)
  else if(characterRow)form=select(family===8?[4,4,4,8]:[4,4,8,4,8],seed)
  else if(residential)form=select(suite,seed)
  else if(height>31)form=select(tower,seed)
  else if(kind===4&&height<12)form=select(shop,seed)
  else if(!central&&height<19)form=select([2,2,3,6,8,4],seed)
  else if(height>22)form=select([0,1,1,2,2,3,6,3],seed)
  else form=select(rows,seed)
  if(!use&&kind!==10&&exterior?.finish==='brick'&&!residential)form=8
  if(!use&&kind!==10&&exterior?.finish==='glass'&&height>=7.4)form=1
  const podium=!use&&levels.length&&height>23&&wall<165&&form<4?select([3,2,0,6],seed>>>5):form
  const body=exterior?.wall??select(form===4?masonry:form===8?warm:form<2?metals:concrete,seed>>>8)
  const trim=select(form===4?concrete:form<2?metals:enamel,seed>>>16)
  const salt=(seed>>>13)&1023
  // Keep a raised retail hall in the panel finish of the covered shops
  // below. The upper slab alone is no evidence of another windowed floor.
  if(kind===4&&levels.length&&Math.max(m.c-m.a,m.d-m.b)>95.6&&splitLevel(m.s,r))form=10
  // The generic shop pitch can split a measured tall commercial floor.
  // Share the verified count with the shop, footway and skyline builders.
  const count=kind===4&&identitySite(r)?.levels
  const storey=count?height/count:undefined
  return {form,body,trim,podium,salt,height,kind,title,central,residential,seed,family,characterRow,use,storey}
}

export function bays(width,form,salt){
  return clamp(Math.round(width/(widths[Math.min(form,16)]*(.893+.221*noise(form,salt)))),1,504)
}
export function elevationUV(form,salt,rows,cols){
  // Retail windows share one room across all of a tenancy's mullions.
  // Reserve six bits of the row tag for its full width in glazed bays.
  if(form>=16)salt=((salt&15)*64)+clamp(Math.round(cols),1,63)
  // Tags 32–47 are occupied by portals for the original sixteen
  // inventories. The following banks use the same decoder, with no door.
  const u=(form>=32&&cols<64?form+16:form)*512,v=salt*128,right=u+cols,top=v+clamp(rows,.01,124)
  return [u,v,right,v,right,top,u,top]
}
export function elevation(b,x1,y1,x2,y2,z,form,salt,body,rows=1,cols=bays(x2-x1,form,salt),shade=.66){
  if(y2<=y1||x2<=x1)return
  b.face('urbanGlass',body,[x1,y1,z],[x2,y1,z],[x2,y2,z],[x1,y2,z],
    elevationUV(form,salt,rows,cols),[shade,shade,.973,.973])
}

// Detached public conveniences only. Exeloo units in Tāmaki Makaurau
// combine timber battens, steel or painted cubicle doors and high-level
// ventilation. Larger park pavilions commonly use concrete and masonry.
// https://exeloo.com/gallery/
// https://www.cassidy.co.nz/portfolio/waiake-beach-amenities
import {shade} from '../mesh.js'
import {hash} from './world.js'
import {roof,fascia,housePeak,houseWall} from './roofs.js'
import {groundAt} from './streetscape-height.js'
import {facilityPlan} from './architecture-service-path.js'
import {serviceRole} from './architecture-service-plan.js'

const charcoal=0x42494b,slate=0x4a5856,silver=0xa6b1b4
const cedar=[0x845e46,0x865e4d,0x986f59,0x584b41,0x51463d,0x9d7661]
const render=[0xd3d0be,0xabb3a5,0xc3b99f,0xb6b8a6,0x969b8d,0xb1aca4]
const doors=[0x929fa2,0xdee1dc,0xd6d7d1,0x446361,0x385453,0xa3b0ae]
// Explicit building:colour on OSM 339489535 and 614275384.
const finish=new Map([[3784286,0xc2753c],[-614275384,0x7e8056]])

function entrance(b,d,p,head,primary){
  const w=p.wide?1.062:.918
  const y=d.sill,h=Math.min(2.153,head-y-.063)
  if(h<1.59)return
  const x=d.t
  b.at(x,y,.011,0,()=>{
    b.box(0,h*.496,.016,w+.113,h*1.006,.058,p.jamb,'metal')
    b.box(0,h*.497,.047,w+.018,h*.974,.009,0x323838,'metal')
    b.box(0,h*.497,.055,w,h*.965,.018,p.door,'metal')
    b.box(0,.016,.079,w+.056,.031,.153,0x777f80,'metal')
    if(!b.level){
      const hand=w*.5-.121
      b.box(0,.137,.068,w-.027,.149,.007,shade(p.door,.752),'metal')
      b.box(hand,.985,.074,.129,.222,.019,slate,'metal')
      b.box(hand,.974,.092,.103,.118,.016,silver,'metal')
      b.box(hand-.027,.969,.123,.118,.021,.058,0xb2babc,'metal')
      b.box(hand,1.054,.092,.058,.016,.006,0xc4c6c0)
      b.box(hand,.922,.103,.017,.011,.005,charcoal)
      for(const v of [.196,h*.5,h-.277])
        b.box(-w*.5-.012,v,.069,.021,.094,.019,0x9ba3a4,'metal')
      b.box(0,h-.384,.072,.184,.182,.012,p.jamb,'metal')
      b.label('WC',0,h-.384,.08,.129,.073,0xe0e4df,p.jamb,'vinyl')
    }
    if(primary&&head-y-h>.19){
      b.box(0,h+.083,.079,.367,.121,.132,charcoal,'metal')
      b.box(0,h+.082,.154,.303,.065,.021,0xdddcd2,'archLantern')
      const lens=b.worldPoint(0,h+.079,.165)
      ;(b.canopyLights??=[]).push([lens.x,lens.z,lens.y,lens.y-y,p.yaw,.504,6])
    }
  })
}

function notice(b,q,p){
  const {doors,main}=q
  const half=q.e.w*.5
  const sign=.5*(p.wide?1.062:.918)+.069
  let best=-1,a=0,l=-half+.062
  for(let i=0;i<=doors.length;i++){
    const r=i<doors.length?doors[i].t-sign:half-.062
    if(r-l>best){best=r-l;a=.5*(l+r)}
    if(i<doors.length)l=doors[i].t+sign
  }
  if(best<.277)return
  const y=main.sill+1.514,w=Math.min(.578,best-.05)
  b.box(a,y,.055,w,.494,.068,charcoal,'metal')
  b.box(a,y+.136,.093,w-.034,.177,.015,0x253636)
  b.label('Toilets',a,y+.131,.106,w*.801,.097,0xeff0e9,0x253636,'vinyl')
  b.box(a,y-.069,.094,w-.071,.177,.014,0xd3d3ca,'metal')
  for(const [t,d] of [[0,.79],[.029,.63],[.043,.51],[.066,.78]]){
    const span=(w-.079)*d
    b.box(a-(w-.079-span)*.5,y-.027-t,.104,span,.005,.004,0x898e8a)
  }
}

function elevation(b,q,e,p,low,high){
  const front=e===q.e
  const base=u=>groundAt(b,e.cx+u*e.nz+e.nx*.123,e.cz-u*e.nx+e.nz*.123)+.132
  const k=e.w*.5
  const baseL=base(-k),baseR=base(k)
  const bottom=Math.min(baseL,baseR,base(0),low)-.613
  const tone=front?p.wall:shade(p.wall,.963)
  const sheet=p.slat?'batten':'plaster'
  b.at(e.cx,0,e.cz,e.yaw,()=>{
    const scale=p.slat?1:2.36
    b.face(sheet,tone,[-k,bottom,0],[k,bottom,0],[k,high,0],[-k,high,0],
      [0,0,e.w/scale,0,e.w/scale,(high-bottom)/scale,0,(high-bottom)/scale],[.436,.436,.795,.795])
    if(b.level>=2)return
    const head=high-(p.cover?.212:.051)
    b.line(-k,baseL+.073,.01,k,baseR+.073,.01,.171,.051,p.jamb,'metal')
    if(p.cover){
      b.box(0,high-.164,.025,e.w,.163,.074,0x394342,'metal')
      const n=b.level?1:3
      for(let i=0;i<n;i++)
        b.box(0,high-.118-.048*i,.071,e.w,.017,.064,0xa3adab,'metal')
    }
    for(const [u,h] of [[-k,baseL],[k,baseR]])
      if(head-h>.107)b.line(u,h-.146,.012,u,head,.012,.057,.073,p.jamb,'metal')
    if(!front)return
    const open=q.doors.map(d=>{
      d.sill=Math.max(base(d.t),base(d.t-.48),base(d.t+.48))+.012
      entrance(b,d,p,head,d===q.main)
      return [d.t-.699,d.t+.699]
    })
    if(!b.level&&p.slat){
      const n=Math.ceil(e.w/.112)
      for(let i=0;i<n;i++){
        const u=-k+e.w*(i+.5)/n
        if(open.some(([a,d])=>a<u&&u<d))continue
        const g=base(u)+.111
        if(head-g<.083)continue
        const wood=shade(p.wall,.866+.18*((i*17)%23)/23)
        b.face('paint',wood,[u-.034,g,.037],[u+.034,g,.037],[u+.034,head,.037],[u-.034,head,.037])
        for(const v of [-1,1]){
          const t=u+.034*v
          b.face('paint',shade(wood,.527),[t,g,.018+v*.018],[t,g,.018-v*.018],
            [t,head,.018-v*.018],[t,head,.018+v*.018])
        }
      }
    }
    if(!b.level)notice(b,q,p)
    if(p.cover&&p.flat&&e.w>2.47){
      b.box(0,high-.038,.297,e.w+.15,.081,.664,0xb8bcb8,'metal')
      b.box(0,high-.058,.623,e.w+.194,.147,.077,p.jamb,'metal')
    }
  })
}

export function conveniences(b,m,outline,lines,low){
  if(serviceRole(m.id)!=='toilets')return false
  const q=facilityPlan(b.region,m,outline,lines)
  if(!q)return false
  const r=m.r,key=hash(m.x,m.z,m.id)
  const flat=!r[8]||r[4]-r[3]<=1
  const top=housePeak(r,outline,lines)+low
  const eave=low+houseWall(r,outline,lines)
  const sill=Math.max(...q.doors.map(d=>d.grade))
  // Small, unmeasured gables often default to 2.1 m over the lowest
  // corner. Give the uphill jamb clearance without lifting the ridge.
  const high=!flat&&!r[12]?.length?
    Math.max(eave,Math.min(sill+2.181,top-.117,eave+.329)):eave
  const band=high-sill
  const cover=band>2.353
  const slat=flat||(r[8]===3&&q.e.w<9.771)
  const p={slat,cover,flat,yaw:q.e.yaw,
    jamb:slat&&(key&3)===2?slate:charcoal,
    wall:finish.get(m.id)??(slat?cedar[key%cedar.length]:render[key%render.length]),
    door:doors[(key>>>6)%(slat?3:doors.length)],
    wide:q.e.w/q.doors.length>2.205}
  const iron=m.id===-1067020140?0xa8b0af:r[5]||[0x778482,0xa5aaa4,0x555c5d][(key>>>11)%3]
  const skin=roof(b,outline,[],lines,high,top,r[8],iron,b.level<2,'roof',r[12])
  for(const e of lines){
    elevation(b,q,e,p,low,high)
    fascia(b,e,high,skin,p.wall,p.jamb,b.level<2&&cover,flat,p.slat?'batten':'plaster',flat?.217:.28)
    if(!cover&&b.level<2){
      // A folded edge cap leaves the top of a low door clear where a
      // deep gutter would hang down over the opening.
      const split=skin.bends?.(e)??(flat?[0,1]:[0,.5,1])
      const point=t=>{
        const x=e.x+(e.u-e.x)*t,z=e.z+(e.v-e.z)*t
        return [x+.034*e.nx,skin(x,z)-.029,z+.034*e.nz]
      }
      for(let i=1;i<split.length;i++)
        b.line(...point(split[i-1]),...point(split[i]),.083,.089,p.jamb,'metal')
    }
  }
  return true
}

import {Finish as f,paint,sides,clear,seal,dark,ink,reverseUV,stainless,
  bright,decal,passenger} from './train-body.js'
import {lining,ivory,wall,brushed,pole,rubber,moulding} from './train-palette.js'
import {amEnd,trailerEnd,cabDoors,trailerDoors,vestibule,highFloor,gangway,seatBays} from './train-layout.js'
import {notice,instructions,doorGuide} from './train-labels.js'

const carpet=paint(0x7a7774,f.floor,.816)
const guide=paint(0xdcd2bb,f.floor,.474)
const quiet=paint(0x23252b,f.floor,.678)
const upholstery=paint(0x253963,f.cloth,.791)
const sky=paint(0x4d6d9e,f.cloth,.841)
const closeDoor=paint(0xa44c3b,f.rail,.287)
const openDoor=paint(0x58a357,f.button,.307)
const glint=paint(0xc3b9a7,f.lining,.54,.523)
const bottom=paint(0x232f4e,f.lining,.63)
const joint=paint(0x4b4c50,f.lining,.482)
const grip=paint(0x25304b,f.lining,.514)
const latch=paint(0x858887,f.lining,.344,.39)
const ceiling=paint(0xd6d3c8,f.ceiling,.271,.126)
const amber=paint(0xf9be32,f.rail,.282,.134)
const lens=paint(0xfff6ef,f.light,.419)

function cushions(b,x,z,face){
  const y=highFloor
  // Folded seat pan, tapered backrest and the contrasting piping on
  // the top edge. Orient the bays in pairs around each saloon window.
  const a=face
  const loop=(dy,dz,w,d)=>{
    const h=y+dy,u=z+a*dz
    return [[x-w,h,u-d],[x+w,h,u-d],[x+w,h,u+d],[x-w,h,u+d]]
  }
  const pad=loop(.46,.021,.207,.211)
  const rim=loop(.382,.013,.199,.198)
  b.skin(rim,pad,upholstery)
  b.face(pad,upholstery)
  const low=loop(.447,-.154,.208,.047)
  const high=loop(.987,-.236,.204,.05)
  b.skin(low,high,upholstery)
  const top=loop(1.017,-.244,.181,.036)
  b.skin(high,top,upholstery)
  b.face(top,upholstery)
  if(!b.close)return
  b.face(rim,bottom)
  b.box(x,y+.525,z-a*.223,.316,.122,.042,bottom)
  if(Math.abs(x)<.6){
    const sx=Math.sign(x)
    b.rod([x-sx*.164,y+1.014,z-a*.245],[x+sx*.014,y+1.014,z-a*.245],.031,amber,6)
    b.rod([x-sx*.21,y+.587,z-a*.17],[x-sx*.21,y+.58,z+a*.085],.026,joint)
  }
}

function seatRows(b,a,z,count){
  const step=(z-a)/count
  for(let i=0;i<count;i++){
    const u=a+(i+.5)*step
    const dir=i<count*.5?1:-1
    for(const s of sides){
      if(!b.close){
        b.box(.761*s,highFloor+.476,u,.842,.126,.417,upholstery)
        b.box(.761*s,highFloor+.747,u-dir*.211,.848,.547,.086,upholstery)
        continue
      }
      const v=.78*s
      b.box(v,highFloor+.233,u,.077,.42,.095,joint)
      b.box(v,highFloor+.376,u,.773,.061,.109,brushed)
      b.box(v,highFloor+.032,u,.285,.039,.203,latch)
      cushions(b,s*.533,u,dir)
      cushions(b,s*.977,u,dir)
    }
  }
}
function accessibleBay(b){
  const a=-3.39
  for(const s of sides){
    b.box(s*.997,vestibule+.318,0,.414,.142,6.712,bottom)
    if(!b.close){
      b.box(s*1.163,vestibule+.698,0,.103,.656,6.641,sky)
      continue
    }
    for(let i=0;i<14;i++){
      const z=a+(i+.5)*.484
      const cushion=[
        [1.174,.333],[.798,.333],[.759,.348],[.751,.395],[.758,.438],
        [.788,.461],[1.104,.468],[1.116,.438],[1.176,.404]
      ]
      const backrest=[
        [1.094,.459],[1.177,.44],[1.238,1.048],[1.217,1.091],
        [1.159,1.09],[1.133,1.07],[1.121,1.041]
      ]
      for(const profile of [cushion,backrest]){
        const ring=t=>profile.map(([x,y])=>[s*x,vestibule+y,z+t])
        const l=ring(-.233),r=ring(.233)
        b.skin(l,r,sky)
        b.face(l,sky);b.face(r,sky)
      }
    }
    for(const z of [-3.389,-1.938,0,1.938,3.389]){
      b.wire([[s*1.18,1.037,z],[s*.817,1.037,z],[s*.732,1.068,z],[s*.693,1.165,z],
        [s*.693,2.857,z],[s*.635,3.126,z],[s*.591,3.242,z]],.022,pole)
      b.rod([s*.693,1.636,z],[s*1.142,1.636,z],.018,pole)
    }
  }
}

function step(b,z,sign){
  const middle=(vestibule+highFloor)*.5
  b.box(0,(vestibule+middle)*.5,z+sign*.994,2.42,middle-vestibule,.218,wall)
  b.deck(0,middle+.003,z+sign*.994,2.388,.213,rubber)
  b.end(z+sign*1.101,0,(middle+highFloor)*.5,2.427,highFloor-middle,quiet)
  b.deck(0,middle+.005,z+sign*.915,2.388,.042,ivory)
  b.deck(0,highFloor+.007,z+sign*1.132,2.384,.056,ivory)
  if(!b.close)return
  for(const q of sides){
    b.box(1.14*q,1.069,z+sign*.989,.135,.329,.221,wall)
    b.box(1.139*q,1.072,z+sign*.872,.101,.051,.011,bright)
  }
}

function doorway(b,z,trailer){
  // Stairs on motor cars. The centre saloon remains level throughout
  // the accessible bay between its two doors.
  if(!trailer||z<0)step(b,z,-1)
  if(!trailer||z>0)step(b,z,1)
  b.deck(0,vestibule,z,2.553,1.771,rubber)
  if(!b.close)return
  for(const s of sides){
    for(const t of sides){
      const v=z+.844*t
      const u=z+t*1.25
      b.wire([[s*.69,1.043,v],[s*.676,1.934,v],[s*.72,2.523,v],[s*.846,2.971,v],
        [s*.924,3.102,v]],.021,pole)
      b.rod([s*.69,1.676,v],[s*1.199,1.676,v],.017,pole)
      b.wire([[s*1.203,1.443,v],[s*1.111,1.517,v],[s*1.11,2.168,v],[s*1.203,2.241,v]],.018,pole)
      b.box(s*.936,1.112,u,.511,.167,.067,lining)
      b.end(u,s*.949,1.873,.474,1.313,clear)
      b.rod([s*.688,1.049,u],[s*.688,2.551,u],.016,brushed)
      for(const d of sides)b.end(u+d*.005,s*1.034,2.269,.183,.126,decal,
        d===Math.sign(u)?instructions:reverseUV(instructions))
    }
    const x=1.194*s
    b.box(x,2.047,z+.759,.131,.341,.061,ivory)
    b.side(s*1.142,2.367,z+.792,.116,.092,decal,reverseUV(doorGuide))
    for(const y of [1.979,2.098]){
      b.rod([x,y,z+.745],[x,y,z+.714],.046,pole,10)
      b.rod([x,y,z+.713],[x,y,z+.708],.034,quiet,10)
      b.rod([x,y,z+.708],[x,y,z+.704],.027,y>2?closeDoor:openDoor,10)
    }
  }
  b.box(0,3.147,z,.852,.205,.373,brushed)
  for(const s of sides){
    const p=z+s*.191
    b.end(p,0,3.135,.77,.106,ink)
    b.end(p+s*.003,0,3.135,.726,.086,passenger)
  }
}

function lighting(b,a,z,trailer){
  const length=z-a,mid=(z+a)*.5
  b.deck(0,3.291,mid,1.353,length,ceiling)
  for(const s of sides){
    const x=s*.673
    b.face([[x,3.293,a],[s*1.251,3.054,a],[s*1.251,3.054,z],[x,3.293,z]],lining)
    const lamp=(x,w,y,mat)=>{
      const l=x-w*.5,r=x+w*.5,v=3.293-.414*(l-.673)+y,h=3.293-.414*(r-.673)+y
      b.face([[s*l,v,a+.064],[s*r,h,a+.064],[s*r,h,z-.064],[s*l,v,z-.064]],mat)
    }
    lamp(.948,.167,-.029,lens)
    if(!b.close)continue
    lamp(.948,.194,-.021,brushed)
    lamp(.948,.217,-.014,joint)
    lamp(.749,.023,-.009,glint)
    b.box(s*1.218,3.074,mid,.066,.113,length-.029,wall)
    b.rod([s*.562,3.069,a+.234],[s*.562,3.069,z-.234],.023,pole)
    b.rod([s*.163,3.262,a+.123],[s*.163,3.262,z-.123],.009,latch)
    for(let v=a+.733;v<z-.216;v+=1.608){
      b.rod([s*.562,3.055,v],[s*.562,3.282,v],.017,brushed)
      b.box(s*.561,3.077,v,.069,.058,.039,brushed)
      b.rod([s*.842,3.187,v],[s*1.046,3.106,v],.007,latch,4)
      for(const u of [v-.389,v+.391]){
        if((trailer?trailerDoors:cabDoors).some(door=>Math.abs(door-u)<.387))continue
        const h=s*.561
        b.rod([h,3.068,u-.014],[h,3.068,u+.014],.032,grip,8)
        b.wire([[h,3.049,u],[h,2.851,u-.089],[h,2.817,u-.066],
          [h,2.817,u+.066],[h,2.851,u+.089],[h,3.049,u]],.0074,grip,4)
        b.rod([h,2.817,u-.067],[h,2.817,u+.067],.013,pole,6)
        b.rod([h,3.047,u],[h,3.005,u],.0115,pole,5,.022)
      }
    }
  }
  if(b.close)for(let v=a+.552;v<z;v+=2.401){
    b.deck(0,3.288,v,1.394,.008,latch)
    b.box(0,3.261,v,.078,.049,.078,brushed)
    b.rod([0,3.24,v],[0,3.206,v],.034,dark,8,.023)
  }
}

function rear(b,z){
  const s=Math.sign(z)
  const half=gangway*.5
  for(const t of sides){
    b.end(z,t*(half+1.358)*.5,1.923,1.358-half,2.744,dark)
    if(b.near)b.end(z-.015*s,t*(half+1.241)*.5,1.923,1.241-half,2.744,lining)
    b.end(z,t*.581,.853,1.162,.582,rubber)
    b.end(z,t*.585,3.378,1.17,.657,ceiling)
    if(!b.near)continue
    b.end(z-s*.025,t*.917,2.131,.38,.559,decal,reverseUV(notice))
    b.box(t*.619,2.093,z+s*.171,.071,1.924,.561,joint)
    b.box(t*.744,1.976,z+s*.051,.228,2.249,.352,seal)
  }
  b.end(z,0,3.744,1.923,.393,moulding)
  if(!b.near)return
  b.box(0,1.109,z+s*.192,1.251,.057,.539,rubber)
  b.box(0,3.069,z+s*.192,1.331,.08,.523,joint)
  const rows=b.close?5:2
  for(let j=0;j<rows;j++){
    const u=z+s*(.046+j*.348/rows)
    b.box(0,3.273,u,2.016,.127,.213/rows,moulding)
    for(const t of sides)b.box(t*.942,2.139,u,.231,2.402,.213/rows,seal)
  }
}

export function saloon(b,trailer){
  const start=trailer?-trailerEnd:-amEnd
  const end=trailer?trailerEnd:9.704
  const [a,z]=trailer?trailerDoors:cabDoors
  rear(b,start)
  if(trailer)rear(b,end)
  if(!b.near)return
  const floor=(p,q,rows)=>{
    const mid=(p+q)*.5
    b.deck(0,highFloor,mid,2.534,q-p,carpet)
    if(b.close)for(const s of sides)b.deck(.328*s,highFloor+.004,mid,.034,q-p,guide)
    seatRows(b,p+.111,q-.111,rows)
  }
  for(const bay of seatBays(trailer))floor(...bay)
  if(trailer){
    b.deck(0,vestibule,(z+a)*.5,2.522,z-a-1.77,quiet)
    b.deck(0,vestibule+.003,(z+a)*.5,.808,z-a-1.772,guide)
    if(b.close)for(const s of sides)for(const t of sides){
      b.deck(.578*s,vestibule+.004,2.711*t,.036,1.59,glint)
      b.deck(.578*s,vestibule+.006,2.711*t,.013,1.586,joint)
    }
    accessibleBay(b)
  }
  for(const p of [a,z])doorway(b,p,trailer)
  lighting(b,start,end,trailer)
}

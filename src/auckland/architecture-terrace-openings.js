// Terraced houses use one local frame per unit. Keep street and garden
// joinery aligned with the repeated structure and the shared roof, and
// keep every opening inside the unit on stepped and skewed rows.
import {shade} from '../mesh.js'
import {bead} from './architecture-panelling.js'
import {lamp} from './architecture-canopies.js'
import {garageLeaf} from './architecture-garages.js'
import {finishedFace,alloy,oak} from './architecture-joinery-finish.js'
import {terracePattern} from './architecture-terrace-pattern.js'
import {terraceLight,frame,plate,glass} from './architecture-terrace-light.js'

const enamel=[0x343a3b,0x334541,0x5a6163,0x624439,0x78624a,0x243646]
const cedar=[0xa6744c,0x976746,0xb4865e,0x987853,0x79583d]
const ink=0x272927,steel=0x8b8880,white=0xeae7db

export function terraceCuts(m,q){
  return terracePattern(m,q).openings
}

function style(m,q,form){
  const {code,dark,bank}=form
  const board=cedar[(code>>>3)%cedar.length]
  const door=(code>>>7)%enamel.length
  const frame=q.trim??(dark?white:ink)
  const limit=q.limit??.19,clearance=q.clearance??.426
  const w=.5*q.w-.116
  const receiver={left:-w,right:w,base:q.y,head:q.h-.255,z:.029}
  return {...form,id:m.id,receiver,limit,clearance,roomSalt:q.seed&65535,
    cedar:board,cut:!!q.cut,front:q.front,salt:q.seed&65535,modern:true,frame,trim:frame,
    timber:!bank&&(form.cedar||code%7===6),colour:enamel[door],
    body:q.body,roof:q.roof,brick:q.style==='brick'}
}

function rainhood(b,p,q,f,openings){
  if(!q.front||p.clearance<.368)return false
  const {x,a,c}=f
  const projection=Math.min(p.clearance-.041,p.timber?.969:p.bank?.818:.733)
  const top=Math.min(q.h-.317,c+.199)
  if(top-c<.123)return false
  const w=q.w*.5-.131
  const l=Math.max(-w,f.l-.236),r=Math.min(w,f.r+.236)
  if(r-l<.944)return false
  const trim=p.bank?0xe0dfd5:p.frame
  const u=(l+r)*.5
  b.box(u,top-.039,projection*.5,r-l,.067,projection,trim,'paint',.613)
  if(b.level)return true
  b.box(u,top-.069,projection-.021,r-l,.078,.049,trim)
  b.box(u,top,.033,r-l+.022,.068,.067,p.roof)
  b.box(u,top-.077,projection*.5,r-l-.057,.026,projection-.066,
    p.timber?p.cedar:shade(trim,.849))
  // Both anchors must land on solid wall below the drip and lining.
  // If there is no room for a pair of stays, seat the hood on its
  // underside rails. The fasteners must never attach to the sash.
  let y=Math.min(q.h-.31,top+.291)
  for(const g of openings){
    if(g.storey!==1||g.r+(g.shade>0?.567:.129)<l||g.l-(g.shade<0?.567:.129)>r)continue
    const sill=g.a-(g.timber?.106:.069)
    y=Math.min(y,sill-.058)
  }
  for(const s of [l+.112,r-.112]){
    const z=projection-.092
    if(y>top+.13){
      b.pipe([s,top-.018,z],[s,y,.047],.013,steel,'metal',.013,5,false)
      b.box(s,y,.045,.068,.077,.088,trim)
    }else{
      b.box(s,top-.116,z*.5,.039,.057,z,p.roof)
    }
  }
  if(projection>.297)lamp(b,x,top-.091,projection*.5,a)
  return true
}

function numberPlate(b,number,x,y,z,w){
  if(!number)return
  const width=Math.min(w,.095+String(number).length*.071)
  const h=Math.min(.121,width*.744)
  bead(b,x-width*.5,x+width*.5,y-h*.5,y+h*.5,z,z+.013,ink)
  b.label(String(number),x,y,z+.019,width-.029,h*.863,white,0,'vinyl')
}

function entrance(b,p,q,f,openings){
  const {l,r,a,c}=f
  const w=r-l,back=b.level?.079:p.cut?-.147:.077
  const metal=p.frame
  const timber=p.timber
  const col=timber?p.cedar:p.colour
  const right=(p.code&1)===1
  const light=w>1.138
  const field=light?Math.min(.918,w-.253):w-.087
  const left=right?r-.043-field:l+.043,end=left+field
  const x=(left+end)*.5
  frame(b,p,f,.067,back,.118,metal)
  plate(b,l,r,a,c,back,ink)
  rainhood(b,p,q,f,openings)
  if(light){
    const u=right?l+.042:end+.039,v=right?left-.039:r-.042
    glass(b,p,f,u,v,a+.074,c-.075,back+.014)
  }
  if(b.level){
    plate(b,left,end,a+.052,c-.046,back+.016,col)
    const h=right?left+.101:end-.101
    plate(b,h-.013,h+.013,a+.741,a+1.319,back+.024,steel)
    return
  }
  const base=back+.016
  finishedFace(b,left,end,a+.038,c-.037,base,col,timber?oak:alloy,p.salt,x,a)
  for(const [u,v]of [[l,l+.035],[r-.035,r]])
    plate(b,u,v,a,c,base+.007,metal)
  bead(b,l-.062,r+.062,a-.011,a+.031,back,.15,steel)
  bead(b,l-.039,r+.039,c-.028,c+.033,back,.113,metal)
  const h=right?left+.089:end-.089
  if(p.bank||p.code%3===1){
    // Slim laminated vision panel on the hinge side. The UV lane is
    // marked obscure so the simulated room does not shine through it.
    const d=right?end-.108:left+.108
    const width=Math.min(field*.248,.179)
    const u=d-width*.5,v=d+width*.5
    plate(b,u-.014,v+.014,a+.364,c-.164,base+.002,ink)
    glass(b,p,f,u,v,a+.386,c-.182,base+.005,1)
  }else{
    const n=timber?5:4
    for(let i=1;i<n;i++){
      const y=a+(c-a)*i/n
      plate(b,left,end,y-.007,y+.007,base+.002,shade(col,.451))
    }
  }
  const pull=base+.069
  const hardware=timber&&p.code%2?ink:steel
  b.pipe([h,a+.733,pull],[h,a+1.349,pull],.013,hardware,'metal',.013,7)
  for(const y of [a+.783,a+1.304])
    b.pipe([h,y,base],[h,y,pull],.011,hardware,'metal',.011,5,false)
  b.pipe([h,a+1.466,base],[h,a+1.466,base+.021],.025,steel,'metal',.025,8)
  b.box(h,a+1.466,base+.022,.004,.019,.004,ink)
  const chime=right?l-.039:r+.039
  bead(b,chime-.024,chime+.024,a+1.226,a+1.331,.115,.144,ink)
  plate(b,chime-.015,chime+.015,a+1.241,a+1.272,.146,steel)
  numberPlate(b,q.number,x,a+(c-a)*.794,base+.006,field*.494)
}

// Fit the bottom weather strip between the straight sectional door and
// the varying driveway grade. A flat painted return here used to form
// bright triangular wedges across the asphalt on quite modest slopes.
function weatherSeal(b,f,z){
  const {l,r,a}=f
  const n=4
  const top=a+.039
  const rubber=0x292929
  const foot=x=>{
    const p=b.worldPoint(x,a,.096)
    const delta=b.ground(p.x,p.z)+.132-p.y
    return [x,a+Math.min(.026,delta-.009),.096]
  }
  let start=foot(l)
  for(let i=1;i<=n;i++){
    const end=foot(l+(r-l)*i/n)
    b.face('paint',rubber,start,end,[end[0],top,z],[start[0],top,z],
      null,[.384,.384,.864,.864])
    b.face('paint',ink,[start[0],start[1]-.147,.096],[end[0],end[1]-.147,.096],end,start)
    start=end
  }
}

function parking(b,p,q,f){
  const width=f.r-f.l
  const back=b.level?.082:p.cut?-.091:.078
  const x=.5*(f.l+f.r)
  frame(b,p,f,.066,back,.108,p.frame)
  // Roof and door colours recur within a development. Use a common
  // profile across each group of attached garages, vary the light.
  const key=p.bank?([10,8,11])[(p.code>>>4)%3]:p.timber?6:p.code%3===0?3:8
  const frameKey=4*key+48*((p.salt>>>5)%7)
  const panel={...p,salt:frameKey,cedar:p.cedar}
  const colour=shade(p.bank?p.roof:p.frame,.844+.049*(p.salt%7))
  b.at(0,0,back-.162,0,()=>{
    garageLeaf(b,panel,x,f.a,width-.018,f.c-f.a,colour)
  })
  if(!b.level){
    for(const u of [f.l,f.r])bead(b,u-.026,u+.026,f.a,f.c,back,.127,p.frame)
    bead(b,f.l-.048,f.r+.048,f.c-.051,f.c+.038,.014,.139,p.frame)
    weatherSeal(b,f,back+.008)
    if(p.bank){
      const pitch=(f.c-f.a)/4
      for(let i=0;i<4;i++){
        const h=f.a+i*pitch
        if(i===3&&frameKey%5===1)continue
        plate(b,f.l+.051,f.r-.051,h+.094,h+.104,back+.004,shade(colour,.675))
        plate(b,f.l+.051,f.r-.051,h+.104,h+.111,back+.004,shade(colour,1.204))
      }
    }
  }
}

export function terraceOpenings(b,m,q){
  if(b.level>1)return
  const {openings,form}=terracePattern(m,q)
  const p=style(m,q,form)
  for(const f of openings){
    if(f.kind==='door')entrance(b,p,q,f,openings)
    else if(f.kind==='garage')parking(b,p,q,f)
    else terraceLight(b,p,f)
  }
}

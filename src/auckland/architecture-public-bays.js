import {shade} from '../mesh.js'
import {clamp} from './world.js'
import {gothic} from './architecture-church-parts.js'
import {elevation} from './architecture-elevation.js'
import {field,sill,lobby} from './architecture-public-foyer.js'
import {recess} from './architecture-recess.js'

const black=0x292c2d,aluminium=0x858988,dark=0x383c3d,chalk=0xece9e1
const lead=0x5c6263,ochre=0xc38f5e
const light=[.846,.846,.907,.907]

export function skin(b,p,l,r,a,h){
  field(b,l,r,a,h,0,p.body,b.level<2?p.material:'far',light)
}

function frame(b,bounds,l,r,a,h,ink,n,sash=false,fan=false){
  if(b.level>1)return
  const x=(l+r)*.5,y=(a+h)*.5,w=r-l
  const jamb=sash?.077:.057
  for(const u of [l,r])sill(b,u,y,jamb,h-a+.057,.118,ink,.062)
  for(const v of [a,h])sill(b,x,v,w+.047,jamb,.119,ink,.062)
  for(let i=1;i<n;i++)sill(b,l+i*w/n,y,jamb*.812,h-a,.107,ink,.056)
  if(sash||fan){
    const top=sash?(a+h)*.5:h-.422
    sill(b,x,top,w,.056,.101,ink,.069)
  }
  const ledge=sash?.289:.175
  sill(b,x,a-.076,w+.184,sash?.114:.081,ledge,ink,.082)
  if(sash)sill(b,x,h+.081,w+.229,.087,.203,ink,.075)
  recess(b,bounds,x,a-.087,w+.16,.119,.207,.575)
  recess(b,bounds,x,h,w+.06,.127,.135,.452)
  if(b.level)return
  if(sash){
    for(let i=0;i<n;i++){
      const x=l+w*(i+.5)/n
      field(b,x-.012,x+.012,a,h,.097,ink)
    }
    for(const v of [.253,.753])field(b,l,r,a+(h-a)*v-.012,a+(h-a)*v+.012,.092,ink)
  }else if(fan)for(let i=1;i<n;i++){
    const u=l+w*i/n
    field(b,u-.031,u+.031,h-.183,h-.058,.126,aluminium)
  }
}

function glass(b,p,bounds,l,r,a,h,i,options={}){
  if(h-a<.358||r-l<.342)return
  const sash=options.sash||false
  const n=options.count||clamp(Math.round((r-l)/(sash?.698:1.194)),1,18)
  const kind=options.stock||(p.use==='library'?31:p.use==='recreation'?24:16)
  const ink=options.ink??p.trim
  field(b,l-.084,r+.084,a-.093,h+.092,.018,shade(black,.686))
  elevation(b,l,a,r,h,.044,kind,((p.seed>>>9)+i*61)&1023,black,1,n,.533)
  frame(b,bounds,l,r,a,h,ink,n,sash,options.fan)
}

function clerestory(b,e,p,l,r,a,h,bounds,step){
  const d=h-a
  const head=h-Math.min(.686,d*.163),sillY=head-Math.min(1.261,d*.302)
  const count=clamp(Math.round((r-l)/4.739),1,16),span=(r-l)/count
  skin(b,p,l,r,a,h)
  for(let i=0;i<count;i++){
    const left=l+i*span+.247,right=l+(i+1)*span-.247
    glass(b,p,bounds,left,right,sillY,head,step+i,{ink:p.old?chalk:lead})
    if(i>0&&span>2.75)sill(b,left-.247,(h+a)*.5,.137,d,.142,p.trim,.045)
    if(b.level||p.old)continue
    for(let j=0;j<2;j++){
      const u=left+.032+j*(right-left-.064)
      b.box(u,sillY-.092,.094,.101,.123,.164,lead)
    }
  }
  if(b.level<2)sill(b,(l+r)*.5,a+.181,r-l,.313,.088,shade(p.body,.551),.028)
}

function lancets(b,p,l,r,a,h,bounds){
  const count=clamp(Math.round((r-l)/3.146),1,10),span=(r-l)/count
  const low=a+Math.min(1.322,.273*(h-a))
  const high=h-Math.min(.974,.152*(h-a))
  skin(b,p,l,r,a,h)
  if(high-low<1.278||span<1.224)return
  for(let i=0;i<count;i++){
    const u=l+span*(i+.5)
    const w=clamp(span*.442,.522,Math.min(1.973,.478*(high-low)))
    const rim=p.material==='archBrick'?0xcebea0:p.trim
    gothic(b,u,low,.037,w,high-low,w>1.227?2:1,rim,!!p.old)
    sill(b,u,low-.119,w+.344,.134,.328,rim,.082)
    recess(b,bounds,u,low-.109,w+.368,.178,.243,.58)
    if(!i||b.level>1||p.material!=='archBrick')continue
    // Projecting wall piers are stepped back above the sill.
    const x=u-span*.5,split=low+.312
    b.box(x,(a+split)*.5,.168,.413,split-a,.454,p.body,'archBrick')
    b.box(x,split,.148,.472,.123,.519,rim)
    b.box(x,(split+high)*.5,.106,.376,high-split,.273,p.body,'archBrick')
    b.box(x,high,.106,.412,.139,.343,rim)
    recess(b,bounds,x,(a+high)*.5,.399,high-a,.249,.44)
  }
}

function screen(b,l,r,a,h,col,warm){
  const span=r-l,step=warm?.356:.641
  const count=Math.ceil(span/step)
  if(count<2||b.level>1)return
  const z=warm?.307:.274,depth=warm?.27:.143
  for(const y of [a+.149,h-.177])b.box((l+r)*.5,y,z-.116,span,.055,.086,lead)
  for(let i=0;i<count;i++){
    const x=l+span*(i+.5)/count
    const tone=warm&&i%3===0?0xb57d50:col
    if(!b.level){
      b.at(x,(a+h)*.5,z,warm?.389:.096,()=>b.box(0,0,0,warm?.066:.119,h-a,depth,tone,'paint',.639))
    }else field(b,x-.039,x+.039,a,h,z,tone)
  }
}

export function bays(b,m,e,p,l,r,a,h,bounds,step,primary=false){
  if(r-l<.003||h-a<.002)return
  const span=r-l,dy=h-a
  if(span<1.311||dy<1.612||b.level>1){
    skin(b,p,l,r,a,h)
    if(b.level>1&&span>2.2&&dy>2.27){
      const n=Math.max(1,Math.round(span/3.126))
      for(let j=0;j<n;j++){
        const x=l+span*(j+.5)/n,w=span*.232/n
        field(b,x-w,x+w,a+dy*.246,h-dy*.18,.035,0x495052,'far')
      }
    }
    return
  }
  if(p.tall&&dy>2.843)return lancets(b,p,l,r,a,h,bounds)
  const archive=p.use==='library',hall=p.use==='hall'
  const white=p.old||p.material==='siding'
  const west=p.branch==='birkenhead'&&e.nx<-.632
  const glazing=p.branch==='teatatu'&&e.nx<-.632
  const visible=primary||archive||glazing
  if(p.use==='theatre'&&!primary){
    skin(b,p,l,r,a,h)
    if(span>4.981)for(let i=1,n=Math.ceil(span/4.35);i<n;i++){
      const x=l+span*i/n
      sill(b,x,(a+h)*.5,.191,dy,.159,p.trim,.036)
    }
    return
  }
  if(!visible&&(p.use==='recreation'||p.use==='station'||dy>5.853||p.use==='gathering'&&dy>4.488))
    return clerestory(b,e,p,l,r,a,h,bounds,step)
  const modern=archive&&!p.old||glazing
  const count=clamp(Math.round(span/(modern?5.13:white?2.964:hall?3.979:4.336)),1,19)
  const pitch=span/count
  const slim=dy>4.53&&p.use==='chapel'
  const below=a+Math.min(dy*(modern?.132:.287),modern?.453:white?.882:1.267)
  const top=h-Math.min(dy*(modern?.116:.219),modern?.572:1.086)
  let rooms=0
  for(let i=0;i<count;i++){
    const x=l+pitch*(i+.5)
    const margin=modern?.186:Math.min(.284*pitch,white?.812:slim?.913:.672)
    const left=x-pitch*.5,right=x+pitch*.5,gl=left+margin,gr=right-margin
    const opening=gr-gl
    const display=primary&&archive&&!b.level&&rooms===0&&dy>2.719&&opening>1.91&&
      Math.abs(x-p.door.t)<6
    if(display){
      rooms++
      skin(b,p,left,gl,a,h);skin(b,p,gr,right,a,h)
      skin(b,p,gl,gr,a,below);skin(b,p,gl,gr,top,h)
      lobby(b,m,e,p,gl,gr,below,top)
    }else{
      skin(b,p,left,right,a,h)
      glass(b,p,bounds,gl,gr,below,top,step+i,{sash:white,fan:!white&&top-below>1.618,ink:white?chalk:p.trim})
    }
    if(i>0&&modern)sill(b,left,(a+h)*.5,.131,dy,.247,p.trim,.082)
    if(glazing||west)screen(b,gl,gr,below,top,west?0xd7b17a:0xb7b4ad,west)
  }
  if((glazing||west)&&b.level<2){
    sill(b,(l+r)*.5,h-.19,span,.46,.414,glazing?p.accent:chalk,.12)
    sill(b,(l+r)*.5,a+.137,span,.322,.333,chalk,.098)
  }
}
// A broad sectional door is one field of slim extrusions and tinted panes.
// Aus/NZ stations use several variations, e.g. the white-framed, red-foot
// doors and stained timber at https://markhamglobal.com/projects/grey-lynn-fire-station/

export function notice(b,p,x,y,w){
  if(b.level||w<.732)return
  const l=x-w*.5,r=x+w*.5
  b.box(x,y,.082,w+.06,.871,.135,shade(p.trim,.651))
  field(b,l,r,y-.401,y+.404,.158,0xa49c85)
  const count=Math.max(2,Math.floor(w/.235))
  for(let i=0;i<count;i++){
    const u=l+w*(i+.517)/count,v=y+.147+(i%2)*.048
    const c=[chalk,0xbfc3b6,ochre,0xd1c3ad][i%4]
    for(const d of [v,v-.364]){
      field(b,u-.094,u+.094,d-.117,d+.137,.168,c)
      field(b,u-.084,u+.084,d+.068,d+.124,.172,p.accent)
      for(let j=0;j<4;j++)field(b,u-.058,u+.061,d+.024-j*.032,d+.032-j*.032,.171,lead)
    }
  }
  field(b,l,r,y-.357,y+.362,.182,0x637579,'balustrade')
}

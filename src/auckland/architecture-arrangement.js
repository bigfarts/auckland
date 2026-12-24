// Second-skin cladding, upper window hoods and sheltered entry returns.
// The contemporary combinations follow Auckland's terrace construction,
// including continuous box surrounds across two floors as in Hobsonville.
// https://jsc.co.nz/projects/hobsonville-point
// https://construkt.nz/projects/nugget-avenue-terraces
import {shade} from '../mesh.js'
import {noise} from './world.js'
import {bead,facingPanel,trimBetween} from './architecture-panelling.js'
import {recess} from './architecture-recess.js'

const cedar=[0x9c7554,0xb5835b,0x94674d,0xbf9268,0xaf7848,0x835d43,0x9f825d]
const oxide=[0x393b3d,0x373c40,0x434746,0x313638,0x565450]
const line=0x232b2d

function rectangle(b,l,r,a,c,z,col){
  b.face('paint',col,[l,a,z],[r,a,z],[r,c,z],[l,c,z],null,[.731,.731,.984,.984])
}

export function surround(b,p,run,lower,base,head,seed){
  if(run.length<1)return
  const dark=p.modern?p.frame:oxide[p.salt%oxide.length],oak=p.cedar??cedar[p.salt%cedar.length]
  const timber=seed<.46&&!p.brick&&p.material!=='batten'
  const tone=timber?oak:dark
  const bottom=run[0],top=run.at(-1)
  const l=bottom.l-.091,r=bottom.r+.091
  const a=bottom.a-.089,c=top.c+.101
  if(c>=head-.143||l<=base+.182||r>=-base-.182)return
  const w=r-l,h=c-a
  const depth=.162+.114*seed
  const two=run.length>1
  // A folded channel at the jamb and an inset steel head. Anchor bolts
  // and the outer timber return stay visible at oblique viewing angles.
  for(const side of [-1,1]){
    const u=side===-1?l:r
    bead(b,u-.036,u+.036,a-.026,c+.058,.034,depth,tone)
    if(b.level)continue
    rectangle(b,u-.019,u+.019,a,c,depth+.007,shade(tone,1.374))
    const x=u+side*.046
    for(let i=1;i<=(two?5:2);i++){
      const y=a+h*i/(two?6:3)
      bead(b,x-.047,x+.047,y-.041,y+.041,.025,.096,line)
      rectangle(b,x-.014,x+.014,y-.013,y+.013,.097,0xb6b4aa)
    }
  }
  bead(b,l-.034,r+.034,c-.044,c+.059,.019,depth+.031,tone)
  bead(b,l-.043,r+.043,a-.044,a+.051,.021,depth+.044,tone)
  if(!b.level){
    for(let i=1;i<run.length;i++){
      const lo=run[i-1].c+.059,hi=run[i].a-.104
      if(hi<lo+.087)continue
      facingPanel(b,[],l+.024,r-.024,lo,hi,'batten',dark,.087)
      bead(b,l,r,lo-.044,lo+.046,.019,depth,dark)
      bead(b,l,r,hi-.039,hi+.047,.019,depth,dark)
    }
    recess(b,p.receiver,(l+r)*.5,a-.053,w+.026,.094,depth*.982,.383)
  }
  // A handful of vertical blades beside one sash form a wind screen.
  // Keep the central view open and clear the lower handrail.
  if(seed>.613&&w>1.97&&lower>.36&&p.salt%5!==1){
    const edge=p.salt%2?l+.091:r-.091
    const direction=p.salt%2?1:-1
    const count=Math.min(8,Math.round(w*.232/.088))
    if(!b.level)for(let j=0;j<count;j++){
      const x=edge+j*.094*direction
      b.at(x,(a+c)*.5,depth-.048,direction*.379,()=>{
        b.box(0,0,0,.034,h-.017,.141,shade(oak,.951+.093*noise(p.id,j,3)),'paint',.733)
      })
    }
  }
}

function splitBands(b,e,p,plan,base,head,threshold,span,seed){
  const l=-e.w*.5+.064,r=-l
  const tone=p.brick?0xd6d4ca:p.material==='siding'?0xa2755f:oxide[p.salt%oxide.length]
  const id=p.brick?'plaster':p.material==='siding'?'homeBrick':'batten'
  const upper=threshold>=base+1.951&&threshold<head-.407
  const a=upper&&p.brick?threshold-.166:base+.082
  const c=upper&&!p.brick?threshold-.099:upper?head-.178:Math.min(head-.379,base+.726)
  const divisions=plan.cuts.slice()
  // In the coarser model the glazing is overlaid in front of the timber.
  // Keep the underlying paint at wall depth until the revealed frame loads.
  if(!b.level&&span>.593)facingPanel(b,divisions,l,r,a,c,id,tone,.037,seed>.53,p)
  const y=upper&&p.brick?a:c
  trimBetween(divisions,l-.04,r+.04,y-.09,y+.03,.121,(u,v)=>{
    bead(b,u,v,y-.063,y+.028,.038,.107,p.trim)
    if(!b.level&&v>l&&u<r)rectangle(b,Math.max(l,u),Math.min(r,v),y-.088,y-.056,.045,line)
  })
}

function entryPanels(b,p,e,plan,base,ceiling,seed){
  const door=plan.door
  if(!door||b.level)return
  const shadeA=p.material==='batten'?0xe0e0d7:p.modern?p.accent:cedar[p.salt%cedar.length]
  const vertical=p.material!=='batten'
  const x=door.t
  const edge=e.w*.5-.073
  let l=Math.max(x-1.253,-edge),r=Math.min(x+1.253,edge)
  const head=base+Math.min(ceiling,3.473)-.116
  for(const cut of plan.cuts){
    if(cut===plan.entry||cut.a>head)continue
    if(cut.r<=x)l=Math.max(l,cut.r+.171)
    if(cut.l>=x)r=Math.min(r,cut.l-.171)
  }
  if(l>x-.693||r<x+.693||r-l<1.891)return
  facingPanel(b,plan.cuts,l,r,base-.173,head,vertical?'batten':'plaster',shadeA,.041)
  for(const y of [l,r])bead(b,y-.037,y+.037,base-.182,head,.034,.128,p.frame)
  if(!plan.entry||plan.entry.c<head-.041)bead(b,l,r,head-.041,head,.034,.134,p.frame)
  if(seed>.642){
    const side=x-l>r-x?-1:1
    const room=side<0?x-l:r-x
    const count=Math.floor((room-.899)/.092)
    for(let i=0;i<count;i++){
      const t=(side<0?l:r)-side*(.084+i*.092)
      bead(b,t-.021,t+.021,base,head,.041,.151,vertical?shadeA:p.frame)
    }
  }
}

export function composition(b,e,p,plan,base,head,rows,street){
  if(!street||p.old||p.shed||e.w<2.131||head-base<2.15)return
  if(p.eraStyle&&p.eraStyle!=='recent')return
  const seed=noise(e.cx,e.cz,p.id+542)
  const pitch=(head-base)/rows,threshold=base+pitch
  const tall=rows>1&&e.w>3.84
  if(tall&&!p.modern&&seed<.411||!tall&&!p.modern&&!p.brick&&seed<.311)
    splitBands(b,e,p,plan,base,head,threshold,pitch,seed)
  if(!p.modern&&!(p.brick&&tall))return
  entryPanels(b,p,e,plan,base,pitch,seed)
  const rowsUp=plan.windows.filter(q=>q.base>base+.22)
  if(!rowsUp.length)return
  const stacks=[]
  for(const q of rowsUp){
    if(q.w<.843)continue
    let chain=stacks.find(group=>Math.abs(group[0].x-q.x)<.028&&Math.abs(group[0].w-q.w)<.058)
    if(!chain)stacks.push(chain=[])
    chain.push(q)
  }
  if(!stacks.length)return
  const choice=stacks[p.salt%stacks.length]
  const bottom=choice[0],top=choice.at(-1)
  let l=Math.max(-e.w*.5+.079,bottom.l-.516),r=Math.min(e.w*.5-.079,bottom.r+.516)
  const start=bottom.base-.096
  for(const q of rowsUp){
    if(q.r<bottom.l)l=Math.max(l,q.r+.198)
    if(q.l>bottom.r)r=Math.min(r,q.l-.198)
  }
  if(r-l>bottom.w+.39&&top.c<head-.177){
    const band=p.surround??(p.material==='batten'?0xc5c3b9:cedar[p.salt%cedar.length])
    const clear=!plan.decks.length
    if(!b.level&&(p.modern||seed<.688)){
      facingPanel(b,plan.cuts,l,r,start,head-.146,p.material==='batten'?'plaster':'batten',
        band,.043,seed>.793)
      for(const x of [l,r])bead(b,x-.023,x+.023,start,head-.121,.044,.092,p.frame)
      bead(b,l,r,start-.018,start+.042,.051,.134,p.frame)
    }
    if(clear||bottom.a>bottom.base+.351)surround(b,p,choice,clear?1:0,-e.w*.5,head,seed)
  }
  // Projecting hood over the neighbouring opening, aligned with the
  // heads but staggered with respect to the larger vertical frame.
  if(b.level)return
  for(const q of rowsUp){
    if(choice.includes(q)||q.w<1.081||q.sliding||q.a-base<.743)continue
    if(noise(q.x,p.id,91)<.186)continue
    const y=q.c+.069
    bead(b,q.l-.141,q.r+.141,y-.029,y+.024,.033,.232,p.frame)
    for(const x of [q.l-.044,q.r+.044])bead(b,x-.021,x+.021,y-.133,y,.043,.182,line)
  }
}

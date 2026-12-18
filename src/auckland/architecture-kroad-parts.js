import {shade} from '../mesh.js'
import {edges,roof,fascia} from './roofs.js'
import {retailWalk} from './architecture-walk.js'
import {customers,display} from './architecture-arcades.js'
import {elevation} from './architecture-elevation.js'
import {recess} from './architecture-recess.js'
import {field,line,pane,strut,white,ash} from './architecture-shop-parts.js'
import {rib,ledge} from './architecture-trims.js'

// Local coordinates are metres along the front, above the survey datum,
// and out towards the kerb. Keep roof and shopping thresholds independent
// on steep sites like the motorway cutting below the east bridgehead.
export const chalk=0xe7e6df,putty=0xd2c9ba,charcoal=0x292c2b,zinc=0x606362
export const iron=0x5d6161,buff=0xe8d5ae,blackGreen=0x223c32,venetian=0x90271f
export const brick=0xa2593d,ink=0x1e2525,steel=0x54626a
export function shopPlan(m,b,lines){
  return retailWalk(m,b.region).lines||lines
}
export function atWall(b,e,y,fn){
  b.at(e.cx,y,e.cz,e.yaw,fn)
}
export function floor(b,x=0,z=.19){
  const p=b.worldPoint(x,0,z)
  return b.ground(p.x,p.z)-p.y
}
export function wall(b,w,top,tint,base=0,material='plaster'){
  const parts=Math.max(2,Math.ceil(w/4.5))
  let low=base-.596
  for(let j=0;j<=parts;j++)low=Math.min(low,floor(b,w*(j/parts-.5),.039)-.604)
  const l=-w*.5
  field(b,l,-l,low,top,0,tint,material,.483)
  return low
}
export function service(b,e,top,tint,dark=iron,mat='plaster'){
  const w=e.w,a=w*.5
  const bottom=wall(b,w,top,tint,0,mat)
  if(w<2.43)return
  if(top-bottom>4.673){
    const n=Math.max(1,Math.floor(w/4.61))
    const span=w/n,rows=Math.max(1,Math.round((top-1.497)/3.444))
    const height=(top-.654)/rows
    for(let i=0;i<n;i++){
      const u=(i+.5)*span-a
      if(i%7===5&&i>1)continue
      for(let j=0;j<rows;j++){
        const v=top-.751-height*(j+.541)
        if(v<floor(b,u)+.887)break
        const width=Math.min(2.21,.586*span)
        line(b,u,v,.023,width+.136,1.682,dark)
        pane(b,u,v,.037,width,1.547,i%2?0x455563:0x596774)
        if(!b.level)line(b,u,v,.049,.053,1.583,dark)
      }
    }
  }
  if(b.level<2){
    ledge(b,-a,a,top-.139,.261,.183,dark)
    if(w>6.41&&!b.level){
      const u=-a+.248
      b.pipe([u,floor(b,u),.138],[u,top,.138],.073,ash,'paint',.073,6)
    }
  }
}
export function deck(b,lines,y,tint=zinc){
  const p=lines.map(e=>[e.x,e.z])
  roof(b,p,[],lines,y,y,0,tint,b.level<2)
}
export function wing(b,l,r,front,back,eave,high,wall,roofTone,style=1){
  const p=[[l,back],[l,front],[r,front],[r,back]]
  const lines=edges(p)
  const skin=roof(b,p,[],lines,eave,high,style,roofTone,b.level<2)
  for(const e of lines)fascia(b,e,eave,skin,wall,wall,b.level<2,false,'plaster',.147)
}
export function sash(b,x,y,w,h,frame=chalk,inner=ink,bars=1,arched=false,salt=1){
  const a=w*.5,head=arched?Math.min(.416,w*.297):.046
  const lip=arched?.099:.073
  line(b,x,y,.021,w+.302,h+.232,shade(frame,.447))
  line(b,x,y,.04,w+.236,h+.179,frame)
  line(b,x,y,.056,w+.083,h+.071,inner)
  if(arched){
    const at=(radius,k,z)=>[x+radius*Math.cos(k*Math.PI/10),y+h*.5+head*Math.sin(k*Math.PI/10),z]
    for(let k=0;k<10;k++){
      b.face('paint',inner,[x,y+h*.5,.061],at(a,k,.061),at(a,k+1,.061))
      const u=at(a,k,.135),v=at(a,k+1,.135),c=at(a+.132,k,.131),d=at(a+.132,k+1,.131)
      c[1]+=.095;d[1]+=.095
      b.face('paint',frame,u,c,d,v)
    }
    line(b,x,y+h*.5+head+.036,.155,.223,.229,frame)
  }
  const colour=[0x687b89,0x40525e,0x5a6668,0x49575e,0x415260][(salt&255)%5]
  pane(b,x,y,.078,w-.037,h-.044,colour)
  line(b,x,y+h*.113,.114,w,lip,inner)
  if(b.level===2)return
  ledge(b,x-a-.194,x+a+.194,y-h*.5-.128,.126,.284,frame)
  if(!arched)ledge(b,x-a-.16,x+a+.16,y+h*.5+.093,.101,.191,frame)
  for(let j=1;j<bars;j++)rib(b,x-a+w*j/bars,y-h*.5,y+h*.5,.059,.136,inner)
  if(!b.level){
    const receiver={left:x-a-.349,right:x+a+.349,base:y-h*.5-.469,head:y+h*.5+.318,z:.018}
    recess(b,receiver,x,y,w+.227,h+.267,.213,.612)
    for(const s of [-1,1])rib(b,x+s*(a+.086),y-h*.5-.073,y+h*.5+.085,.076,.144,frame)
  }
}
export function cornice(b,x,w,y,body,light=chalk,big=false){
  const l=x-w*.5,r=x+w*.5
  ledge(b,l,r,y-.118,.228,.206,body)
  ledge(b,l-.049,r+.049,y+.064,.179,.369,light)
  if(b.level<2){
    ledge(b,l-.029,r+.029,y-.273,.094,.251,shade(body,.822))
    ledge(b,l-.082,r+.082,y+.167,.066,.412,shade(light,.839))
    if(big)for(let j=0,n=Math.floor(w/.479);j<n;j++){
      const u=l+w*((j+.5)/n)
      b.box(u,y-.169,.199,.21,.238,.228,light)
    }
  }
}
export function shops(b,m,e,base,left,right,head,depth,rules,opts={}){
  const height=opts.height??.387
  const cap=opts.cap??head+height+.117
  const board=opts.board,frame=opts.frame??charcoal
  const sum=rules.reduce((s,[w])=>s+w,0)
  let pos=left
  const labels=customers(b,m)
  const units=rules.map(([weight,pattern,tint,letters=white,stock,finish])=>{
    const w=weight*(right-left)/sum
    const t=pos+w*.5
    pos+=w
    const p=b.worldPoint(t,0,.391)
    const label=pattern?labels.find(q=>pattern.test(q.name)):null
    const grade=Math.max(base+(opts.minGrade??-2),b.ground(p.x,p.z))
    return {x:p.x,z:p.z,t,w,grade,label,stock,finish,sign:[tint,letters]}
  })
  const complexion={head,thickness:height,depth,board,retail:true,units}
  const p={body:opts.body??frame,podium:4,salt:67,trim:frame,seed:m.id}
  for(let j=0;j<units.length;j++){
    const u=units[j]
    if(b.level<2)display(b,u,cap,base,p,{...complexion,frame:u.finish??frame},j)
    else{
      const x=u.t-u.w*.5
      elevation(b,x,Math.min(u.grade-base,head-1.2),x+u.w,head,.07,16+(u.stock??0),9+j,frame,1,Math.max(2,Math.round(u.w/1.493)))
      b.box(u.t,head+height*.5,depth*.5,u.w,height,depth,board??u.sign[0],'paint',.68)
    }
    if(opts.struts&&depth>1.99)for(const s of [-1,1]){
      strut(b,u.t+s*u.w*.373,head+height+1.263,head+height-.035,depth-.125,opts.struts)
    }
  }
  return units
}
export function masonryFront(b,l,r,low,h,n,body,frame,rows=1,decor=false){
  const mat=body===brick?'archBrick':'plaster'
  field(b,l,r,low,h,.009,body,mat)
  const span=(r-l)/n,d=(h-low)/rows
  for(let k=0;k<n;k++){
    const x=l+(k+.5)*span
    for(let j=0;j<rows;j++){
      const y=low+(j+.511)*d
      sash(b,x,y,Math.min(1.789,span*.536),d*.579,frame,decor?frame:ink,1,decor&&j===rows-1,k+3*j)
      if(decor&&b.level<2&&k%2===0)rib(b,x-span*.5,low,h,.252,.237,body)
    }
  }
  if(rows>1)for(let j=1;j<rows;j++)ledge(b,l,r,low+j*d,.192,.225,frame)
  cornice(b,(l+r)*.5,r-l,h-.061,body,frame,decor)
}

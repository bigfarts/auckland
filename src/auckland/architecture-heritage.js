import {shade} from '../mesh.js'
import {roof,corners,edges} from './roofs.js'
import {elevation} from './architecture-elevation.js'

// A few recognisable civic facades can be resolved beyond the survey's
// footprint and roof returns. The primary dimensions still come from the sheet.
// https://www.buildingtoday.co.nz/wp-content/uploads/2019/06/bt-2012-04.pdf#page=29
const cream=0xe5ddc9,black=0x212223
const pi=Math.PI
function strip(b,x,y,z,w,h,col){
  const a=x-w*.5,c=x+w*.5,d=y-h*.5,e=y+h*.5
  b.face('paint',col,[a,d,z],[c,d,z],[c,e,z],[a,e,z],null,[.747,.747,1,1])
}
function course(b,x,y,z,w,h,d,col){
  // Front plus lower and upper nosing. Kept open at the hidden back.
  strip(b,x,y,z,w,h,col)
  const l=x-w*.5,r=x+w*.5,u=y+h*.5,v=y-h*.5
  b.face('paint',col,[l,u,z],[r,u,z],[r,u,z-d],[l,u,z-d])
  b.face('paint',shade(col,.638),[l,v,z-d],[r,v,z-d],[r,v,z],[l,v,z])
}
function clock(b,x,y,z,r){
  const sides=b.level?20:36
  b.pipe([x,y,z-.03],[x,y,z+.112],r*1.105,0x573d2a,'paint',r*1.076,sides)
  b.pipe([x,y,z+.1],[x,y,z+.154],r,0xf0dfb9,'paint',r*.971,sides)
  for(let j=0;j<12;j++){
    const a=j*pi/6
    const u=Math.sin(a)*r,v=Math.cos(a)*r
    b.line(x+.775*u,y+.775*v,z+.177,x+.91*u,y+.91*v,z+.177,r*.053,.046,black)
  }
  b.line(x+.073*r,y-.056*r,z+.191,x-.536*r,y+.334*r,z+.191,r*.079,.08,black)
  b.line(x-.071*r,y-.034*r,z+.206,x+.704*r,y+.402*r,z+.206,r*.052,.075,black)
  b.pipe([x,y,z+.206],[x,y,z+.313],.082*r,0x604726,'paint',.073*r,8)
}
function arch(b,x,y,z,width,height,mould,col,back){
  const sides=b.level===2?8:14
  const point=(a,w,h,front)=>[x+Math.cos(a)*w,y+Math.sin(a)*h,front]
  for(let k=0;k<sides;k++){
    const a=k*pi/sides,c=(k+1)*pi/sides
    const u=point(a,width,height,z),v=point(c,width,height,z)
    const f=point(a,width+mould,height+mould,z),g=point(c,width+mould,height+mould,z)
    const tone=k%2?col:shade(col,.937)
    b.face('paint',tone,u,f,g,v)
    const p=point(a,width,height,z-.157),q=point(c,width,height,z-.157)
    if(back)b.face('paint',back,[x,y,z-.159],p,q)
    if(b.level<2)b.face('paint',shade(tone,.628),p,u,v,q)
  }
  strip(b,x,y+height+mould*.579,z+.028,.177+mould*.5,mould*1.42,col)
  if(!back)return
  for(const angle of [pi*.25,pi*.5,pi*.75]){
    const [u,v]=point(angle,width,height,z-.08)
    b.line(x,y,z-.08,u,v,z-.08,.036,.047,col)
  }
}
function opening(b,x,y,w,h,z,col,salt,arched=false,door=false,entry=false){
  const r=w*.5,rise=arched?Math.min(r,h*.362):0
  const top=y+h-rise
  const outside=door?.26:.113
  elevation(b,x-r,entry?y+2.246:y,x+r,top,z,16,salt,0x313836,1,door?2:1)
  if(arched)arch(b,x,top,z+.185,r,rise,outside,col,0x293237)
  for(const s of [-1,1])strip(b,x+s*(r+.031),(y+top)*.5,z+.091,.114,top-y+.092,col)
  if(!entry)strip(b,x,(y+top)*.5,z+.093,.071,top-y,col)
  strip(b,x,top,z+.093,w+.126,.089,col)
  if(!door)strip(b,x,top-(top-y)*.334,z+.083,w,.056,col)
  if(!arched)course(b,x,top+.105,z+.235,w+.36,.147,.212,col)
  if(!door)course(b,x,y-.064,z+.26,w+.417,.149,.28,col)
  else{
    strip(b,x,y+2.248,z+.119,w,.113,col)
    course(b,x,y-.097,z+.454,w+.043,.168,.5,0x7c7974)
    if(!entry&&!b.level)for(const side of [-1,1])b.box(x+.09*side,y+.99,z+.153,.032,.436,.058,0xaf915c,'metal')
  }
}
function pier(b,x,bottom,top,z,w,col){
  const h=top-bottom
  b.box(x,(top+bottom)*.5,z*.5,w*.86,h,z,col,'paint',.759)
  for(const [y,width,depth,tone] of [[bottom+.144,1.37,.298,.874],[bottom+.431,1.153,.264,1],[top-.513,1.123,.121,.878],[top-.154,1.47,.267,1]]){
    course(b,x,y,z+.167,width*w,depth,z+.16,shade(col,tone))
  }
}

function stationFront(b,e,main,west){
  const n=main?13:Math.max(4,Math.round(e.w/4.42))
  const span=e.w/n,half=e.w*.5
  const grey=0x968d82
  const entry=main&&e.w>38&&b.level<2,gate=span*.33
  function skin(l,r,y){
    b.face('plaster',cream,[l,y,0],[r,y,0],[r,19.4,0],[l,19.4,0],null,[.478,.478,.939,.939])
    b.face('rock',0xbab4a9,[l,y,.024],[r,y,.024],[r,5.237,.024],[l,5.237,.024])
  }
  if(entry){skin(-half,-gate,-1.11);skin(gate,half,-1.11);skin(-gate,gate,2.321)}
  else skin(-half,half,-1.11)
  for(const [y,h,d,c] of [[.178,.514,.239,grey],[5.3,.33,.368,grey],[5.774,.316,.493,cream],[11.63,.321,.375,cream],
    [16.916,.357,.52,cream],[17.47,.442,.707,0xdcd3ba],[17.939,.43,.833,cream],[18.67,.87,.313,0xd4cdb6],[19.284,.164,.57,cream]]){
    if(entry&&y<1)for(const side of [-1,1])course(b,side*(half+gate)*.5,y,d,half-gate+.04,h,d,c)
    else course(b,0,y,d,e.w+.11,h,d,c)
  }
  for(let j=0;j<n;j++){
    const x=-half+(j+.5)*span,salt=(j*81+97)%1024
    const centre=Math.abs(x)<span*1.5,large=main&&centre
    const ext=main&&Math.abs(x)>half-2.4*span
    if(b.level===2){
      elevation(b,x-span*.475,.361,x+span*.475,16.829,.039,4,salt,cream,3)
      continue
    }
    opening(b,x,large?.087:.674,span*(large?.666:.557),large?4.637:3.89,.105,grey,salt,true,large,entry&&j===6)
    opening(b,x,6.283,span*.533,4.443,.089,0xbfb6a2,salt+1,true)
    opening(b,x,12.2,span*.487,3.772,.09,0xd0c9b6,salt+2,false)
    if(j>0){
      const u=x-span*.5
      pier(b,u,5.758,17.034,.418,.631,cream)
      if(main&&(ext||centre||Math.abs(u)<span*1.999)){
        b.pipe([u,6.308,.482],[u,16.57,.482],.36,cream,'paint',.282,10)
      }
      if(!b.level)for(let k=1;k<9;k++)strip(b,u,k*.519,.09,span*.295,.023,0x635f58)
    }
  }
  if(west){
    course(b,0,5.648,.833,14.26,.857,.961,0xc9c2b2)
    if(b.level<2)b.label('CHIEF POST OFFICE',0,5.671,.84,7.026,.529,0x49433b,0xc9c2b2,'shop')
    course(b,0,18.156,.96,14.615,.684,1.03,cream)
    b.face('paint',0xd3cebd,[-7.412,18.385,.604],[7.412,18.385,.604],[0,21.576,.604])
    for(const side of [-1,1])b.line(side*7.608,18.421,.74,0,21.773,.74,.27,.418,cream)
    clock(b,0,19.836,1.041,1.277)
  }
}

function tower(b){
  const x=1220.4,z=-429.7,y=33.623
  const a=pi*.25-1.33,w=7.51
  const col=0xd9d1bb,light=cream
  for(let i=0;i<4;i++)b.at(x,0,z,a+i*pi*.5,()=>{
    const depth=w*.5+.1
    clock(b,0,y,depth,2.056)
    if(b.level===2)return
    for(const s of [-1,1]){
      const u=s*(w*.5-.571)
      b.pipe([u,y-2.793,depth],[u,y+2.837,depth],.236,light,'paint',.212,9)
      b.box(u,y+2.867,depth,.731,.331,.638,light)
      b.box(u,y-2.765,depth,.649,.525,.665,col)
    }
    arch(b,0,y,depth+.208,2.461,2.41,.306,light,null)
  })
}

export function townClock(b,low){
  b.at(0,low,0,0,()=>tower(b))
}

export function station(b,m,p,outline,lines,low){
  if(p.special!=='post')return false
  const h=19.4
  roof(b,outline,[],lines,low+h,low+h,1,0x797978,b.level<2)
  for(const e of lines)b.at(e.cx,low,e.cz,e.yaw,()=>{
    stationFront(b,e,Math.abs(e.nx)>.7,e.nx<-.7)
  })
  for(const [dm,shape] of m.r[10]||[]){
    const plan=corners(shape,m.s),walls=edges(plan)
    for(const e of walls)b.at(e.cx,low,e.cz,e.yaw,()=>{
      elevation(b,-e.w*.5,h-.034,e.w*.5,dm*.1-.38,0,e.w>2.4?4:10,p.salt,cream,1)
      course(b,0,dm*.1-.2,.24,e.w,.41,.241,cream)
    })
    roof(b,plan,[],walls,low+dm*.1,low+dm*.1,0,0x7d817c,false)
  }
  return true
}

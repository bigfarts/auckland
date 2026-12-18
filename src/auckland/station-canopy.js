import {section,groundPoint,sides,sideV,surface} from './station-index.js'
import {layout,canopyHeight,screenV} from './station-layout.js'
import {fabric} from './station-arches.js'

const lightSteel=0xbcbab4,lining=0xd3d1c6
const mid=(a,b)=>(a+b)*.5
function owner(b,s,u){
  return b.covers(...groundPoint(s,u,0))
}

function lamp(b,p,side){
  const v=sideV(p,side,1.156)
  const y=surface(p,v)+canopyHeight-.04
  b.box(p.u,y+.024,v,1.144,.063,.151,0xadaea9,'metal')
  b.box(p.u,y,v,1.08,.019,.103,0xf4f3e4,'stationLight')
}

function measures(s,u,style){
  const p=section(s,u)
  const left=p.a+(s.low?.282:-.071),right=p.b-(s.high?.282:-.071)
  const back=screenV(s,p)
  const narrow=style==='narrow'
  const reach=narrow?1.738:5.16
  const a=Math.max(left,back-reach),c=Math.min(right,back+reach)
  const y=surface(p,back)+canopyHeight
  if(s.name==='Ellerslie'&&style==='open')return {u,a:back-.366,c,back,y}
  return {u,a,c,back,y}
}
function soffit(b,s,l,r,style){
  const a=measures(s,l,style),q=measures(s,r,style)
  const t=style==='open'?.15:.217
  const pos=(p,k,h)=>[p.u,p.y+h,p.a+k*(p.c-p.a)]
  const surface=(A,B,C,D,col,id='paint',shade=1)=>b.face(id,col,A,B,C,D,null,[shade,shade,1,1])
  // Shallow boxed soffits with standing edge trims and a lighter drip.
  surface(pos(a,0,t),pos(a,1,t),pos(q,1,t),pos(q,0,t),0xb8b9b2,'pierFace')
  surface(pos(a,0,0),pos(q,0,0),pos(q,1,0),pos(a,1,0),lining)
  for(const k of [0,1]){
    const [f,g]=k?[a,q]:[q,a]
    surface(pos(f,k,0),pos(g,k,0),pos(g,k,t),pos(f,k,t),0x93989a,'metal',.727)
    if(!b.level){
      b.line(...pos(a,k,t+.023),...pos(q,k,t+.023),.052,.057,lightSteel,'metal')
      b.line(...pos(a,k,.028),...pos(q,k,.028),.024,.091,0x666866,'metal')
    }
  }
  if(b.level)return
  const n=Math.max(1,Math.round((r-l)/1.31))
  for(let j=0;j<n;j++){
    const p=measures(s,l+(r-l)*j/n,style)
    b.box(p.u,p.y-.003,mid(p.a,p.c),.011,.009,p.c-p.a-.041,0x6b6c67)
  }
  for(const k of [.25,.5,.75]){
    b.line(...pos(a,k,-.003),...pos(q,k,-.003),.008,.011,0x696d6e)
  }
}
function end(b,s,u,style){
  const p=measures(s,u,style)
  b.box(u,p.y+.103,mid(p.a,p.c),.074,.243,p.c-p.a+.036,0x767d80,'metal',.66)
}
export function canopies(b,s){
  const {roofs,lights}=layout(s)
  for(const roof of roofs){
    const {l,r,style,joints}=roof
    if(!joints||style==='tree'||style==='wing'||style==='span'||style==='link')continue
    if(style==='fabric'){
      fabric(b,s,roof)
      continue
    }
    for(let i=1;i<joints.length;i++){
      const a=joints[i-1],c=joints[i]
      if(owner(b,s,mid(a,c)))soffit(b,s,a,c,style)
    }
    if(owner(b,s,l))end(b,s,l,style)
    if(owner(b,s,r))end(b,s,r,style)
  }
  if(b.level===2)return
  for(const [x,z,,h,,,indirect] of lights){
    if(indirect||h>4||!b.covers(x,z))continue
    const u=(x-s.x)*s.tx+(z-s.z)*s.tz
    const v=(z-s.z)*s.tx-(x-s.x)*s.tz
    const p=section(s,u)
    lamp(b,p,v<mid(p.a,p.b)?-1:1)
  }
}

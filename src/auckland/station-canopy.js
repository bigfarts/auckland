import {section,groundPoint,sides,sideV,surface} from './station-index.js'
import {layout,canopyHeight,screenV,accessLane} from './station-layout.js'

const lightSteel=0xbcbab4,lining=0xd3d1c6
const mid=(a,b)=>(a+b)*.5
function owner(b,s,u){
  return b.covers(...groundPoint(s,u,0))
}

function lamp(b,p,side,style){
  const v=sideV(p,side,1.156)
  const y=surface(p,v)+canopyHeight-.04
  b.box(p.u,y+.024,v,1.144,.063,.151,style==='fabric'?0x575750:0xadaea9,'metal')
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
function fabric(b,s,roof){
  // Kingsland's tensioned canopies. Each arched bow works as a shallow
  // triangulated truss. The membrane dips in the middle of each bay.
  const {l,r}=roof,n=Math.max(1,Math.round((r-l)/4.523))
  const span=(r-l)/n,steps=b.level===2?3:b.level?5:9
  const node=(p,k,dip=0)=>[p.u,p.y+.088+Math.sin(k*Math.PI)*.461-dip,p.a+(p.c-p.a)*k]
  for(let i=0;i<n;i++){
    const u=l+(i+.5)*span
    if(!owner(b,s,u))continue
    const rows=[measures(s,u-span*.5,'fabric'),measures(s,u,'fabric'),measures(s,u+span*.5,'fabric')]
    const [a,m,p]=rows
    for(let j=1;j<=steps;j++){
      const k=(j-1)/steps,h=j/steps
      b.face('stationSail',0xece9dc,node(a,k),node(a,h),node(m,h,.063),node(m,k,.063),
        [0,k-.5,0,h-.5,.5,h-.5,.5,k-.5])
      b.face('stationSail',0xf0ede1,node(m,k,.063),node(m,h,.063),node(p,h),node(p,k),
        [.5,k-.5,.5,h-.5,1,h-.5,1,k-.5])
      if(!b.level){
        b.line(...node(a,k,.042),...node(a,h,.042),.042,.041,lightSteel,'metal')
        if(j%2)b.line(...node(a,k,.053),a.u,a.y-.025,node(a,h)[2],.026,.027,lightSteel,'metal')
      }
    }
    for(const k of [0,1])b.line(...node(a,k,.042),...node(p,k,.042),.106,.121,lightSteel,'metal')
    const v=a.back
    if(!accessLane(s,a.u,.61)){
      b.box(a.u,a.y-.051,mid(a.a,a.c),.144,.167,a.c-a.a,lightSteel,'metal')
      if(b.level<2){
        b.box(a.u,a.y-1.594,v,.159,3.19,.169,lightSteel,'metal')
        b.line(a.u,a.y-.971,v,a.u,a.y-.144,v+(s.low?-1:1)*1.118,.079,.068,lightSteel,'metal')
      }
    }
  }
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
  for(const [x,z,,h] of lights){
    if(h>4||!b.covers(x,z))continue
    const u=(x-s.x)*s.tx+(z-s.z)*s.tz
    const v=(z-s.z)*s.tx-(x-s.x)*s.tz
    const p=section(s,u)
    lamp(b,p,v<mid(p.a,p.b)?-1:1,roofs.find(q=>q.l<=u&&q.r>=u)?.style)
  }
}

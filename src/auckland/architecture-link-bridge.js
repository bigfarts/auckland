import {plateUV} from './architecture-plate.js'
import {coveredLink} from './architecture-link-fickling-plan.js'
import {frame} from './architecture-frame.js'
import {officeLink,courtLeft,courtRight,courtLevel,stair60,stair72,level60,level72} from './architecture-link-office-plan.js'

const ash=0x8d8a83,steel=0x858684,chrome=0xb2b3ac,ink=0x303336,white=0xdbdcd8
const porcelain=0xbcb4aa,whitewash=0xc4c4bc,basalt=0x4e5050,earth=0x493827
const low=0x64625d,seal=0x353739,stone=0x979489

// A four-sided plate with individually measured corner heights. Front
// and back widths may differ where the stairs meet a diagonal driveway.
function slab(f,l,r,a,L,R,d,y,c,thickness=.19){
  const p=[[l,y(l,a),a],[L,y(L,d),d],[R,y(R,d),d],[r,y(r,a),a]]
  const q=p.map(([x,h,z])=>[x,h-thickness,z])
  f.face(c,...p,22)
  f.face(low,q[0],q[3],q[2],q[1])
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    f.face(ash,q[i],q[j],p[j],p[i],22)
  }
}

function planting(f,l,r,a,L,R,d,y){
  slab(f,l,r,a,L,R,d,()=>y,earth,1.69)
  const wall=(x,z,u,v)=>{
    const n=Math.hypot(x-u,z-v)
    const dx=(z-v)/n*.073,dz=(u-x)/n*.073
    const p=(i,j,h,s)=>[i+dx*s,h,j+dz*s]
    for(const k of [-1,1]){
      f.face(basalt,p(x,z,y-1.743,k),p(u,v,y-1.743,k),p(u,v,y+.123,k),p(x,z,y+.123,k),22)
      f.face(whitewash,p(x,z,y+.123,k),p(u,v,y+.123,k),p(u,v,y+.193,k),p(x,z,y+.193,k),22)
    }
    f.face(whitewash,p(x,z,y+.193,1),p(u,v,y+.193,1),p(u,v,y+.193,-1),p(x,z,y+.193,-1))
  }
  wall(l,a,L,d);wall(L,d,R,d);wall(R,d,r,a);wall(r,a,l,a)
}

function bannister(f,x,y,z,u,h,v){
  f.line([x,y+.052,z],[u,h+.052,v],.044,ink)
  f.line([x,y+.842,z],[u,h+.842,v],.052,ink)
  const n=Math.ceil(Math.hypot(x-u,z-v)/.134)
  for(let i=0;i<=n;i++){
    const q=i/n
    f.line([x+(u-x)*q,y+(h-y)*q,z+(v-z)*q],[x+(u-x)*q,y+(h-y)*q+.843,z+(v-z)*q],i&&i<n?.016:.037,ink)
  }
}

function directory(b){
  const x=1.957,z=4.948,y=31.111
  b.box(x,y+1.235,z,1.039,2.47,.183,ink,'metal')
  b.box(x,y+1.31,z+.074,1.021,2.273,.141,0xc9c9c7,'metal')
  const boards=[
    ['60',2.219,.409,0x232729,0xb9bbbc],
    ['SWERVE',1.798,.338,0xfad332,0xf0ece2],
    ['LEVEL 2',1.417,.332,0x4d4d4e,0xc9c4bf],
    ['LANDMARK',1.022,.336,0x3b3a3a,0xd9d6d0],
    ['Vicom',.618,.336,0x35647b,0xe5e6df],
    ['GROUND FLOOR',.261,.234,0xeee4da,0xa92958]
  ]
  for(const [word,t,h,col,bg] of boards){
    b.box(x,y+t,z+.138,.986,h,.049,bg)
    b.label(word,x,y+t+.007,z+.166,word==='60'?.431:.771,word==='60'?.271:.094,col,0,'vinyl')
  }
}

function forecourt(b,f,o){
  const start=o.start,right=courtRight,left=courtLeft
  planting(f,-.878,1.377,2.127,-.878,1.377,5.882,31.192)
  planting(f,-2.32,3.71,.177,-2.32,3.71,1.557,29.858)
  planting(f,5.926,8.387,.498,5.926,6.986,3.841,31.242)
  for(const [a,d] of [[start,3.814],[3.814,stair60[0]]])
    slab(f,left,right(a),a,left,right(d),d,courtLevel,porcelain,.512)
  for(let k=0;k<3;k++){
    const v=stair60[k],d=stair60[k+1]
    const y=k<2?()=>level60(0,v):level60
    slab(f,left,right(v),v,left,right(d),d,y,porcelain,.414)
    if(!b.level)f.line([left,y(left,v)+.003,v+.025],[right(v),y(right(v),v)+.003,v+.025],.014,stone)
  }
  // Low wall returns around the cut bank.
  f.box(2.817,29.242,2.262,2.554,2.022,.236,ink,whitewash)
  f.box(5.85,29.248,3.021,.184,1.917,1.751,ink,whitewash)
  if(b.level>1)return
  bannister(f,1.507,31.262,2.262,4.066,31.262,2.262)
  const a=4.568
  for(const v of [a,a+.061])f.line([left,courtLevel(left,v)+.006,v],[right(v),courtLevel(right(v),v)+.006,v],.031,ink,.053)
  for(let v=2.405;v<5.846;v+=.584)
    f.line([left,courtLevel(left,v)+.001,v],[right(v),courtLevel(right(v),v)+.001,v],.006,stone)
  for(let u=left+.411;u<5.561;u+=.584){
    const d=Math.min(stair60[0],3.814+(5.957-u)/.465)
    f.line([u,courtLevel(u,start)+.002,start],[u,courtLevel(u,d)+.002,d],.007,stone)
  }
  b.at(o.x,0,o.z,o.yaw,()=>{
    directory(b)
    const q=(v,h=0)=>[right(v)-.127,31.862+.402*(v-5.754)+h,v]
    b.pipe(q(5.655),q(6.959),.024,chrome,'metal')
    for(const v of [5.655,6.959]){
      const [u,,z]=q(v)
      b.pipe([u,level60(u,v),z],q(v),.022,chrome,'metal')
    }
  })
}

function stairs(b,f,o){
  const l=o.u-1.016,r=o.u+1.016
  const s=stair72
  for(let i=0;i<5;i++){
    const a=s[i],d=s[i+1]
    const y=u=>level72(u,a)
    slab(f,l,r,a,l,r,d,y,ash,.436)
    if(!b.level)f.line([l,y(l)+.006,a+.023],[r,y(r)+.006,a+.023],.019,white)
  }
  const sign=o.u-1.927
  f.box(sign,36.353,5.448,.987,2.126,.197,0x23474c)
  b.at(o.x,0,o.z,o.yaw,()=>b.label('72',sign,38.159,5.552,.547,.338,0xf4efdc,0,'vinyl'))
}

function rail72(b,f,o,side,x){
  const v=o.start-.079
  const y=(u,t)=>o.deck(u,t)
  const plank=(a,c)=>{
    f.face(white,[x,y(x,a)+.823,a],[x,y(x,c)+.823,c],[x,y(x,c)+.156,c],[x,y(x,a)+.156,a],22)
    const n=Math.ceil((c-a)/.914)
    for(let k=0;k<=n;k++){
      const t=a+(c-a)*k/n
      f.box(x+side*.039,y(x,t),t,.064,.984,.075,whitewash)
    }
    f.line([x,y(x,a)+.969,a],[x,y(x,c)+.969,c],.072,white,.107)
    for(let k=0;k<4;k++){
      const h=.288+k*.134
      f.line([x-side*.006,y(x,a)+h,a],[x-side*.006,y(x,c)+h,c],.011,low)
    }
  }
  plank(.026,v)
  f.line([x,y(x,v)+.969,v],[x,37.604,6.386],.059,white)
  f.box(x,36.492,6.386,.072,1.112,.083,whitewash)
  if(side===1){
    const h=y(x,v)
    f.box(x+1.271,h+.172,v,2.542,.643,.042,white)
    for(let i=0;i<=3;i++)f.box(x+i*.841,h-.129,v+.048,.072,1.116,.063,whitewash)
    f.box(x+1.271,h+.949,v,2.611,.065,.096,white)
    for(let k=0;k<4;k++)f.box(x+1.271,h+.301+k*.132,v+.022,2.542,.011,.004,low)
  }
}

export function officeDeck(b,segment){
  if(coveredLink(segment.route.id))return true
  const o=officeLink(segment.route.id)
  if(!o)return false
  const {x,z,yaw,u,start,end,half,deck,number}=o
  const f=frame(b,[x,z,-yaw],0)
  const w=half+.134,tone=number===60?porcelain:number===72?seal:ash
  slab(f,u-w,u+w,end-.294,u-w,u+w,start,deck,tone,.213)
  if(number===60)forecourt(b,f,o)
  if(number===72)stairs(b,f,o)
  for(const side of [-1,1]){
    const q=u+side*(half+.039)
    const t=number===60?ink:number===2?basalt:whitewash
    const p=(a,h=0)=>[q,deck(q,a)+h,a]
    f.line(p(-.039,-.083),p(start,-.083),.146,t)
    if(number===72&&b.level<2){
      rail72(b,f,o,side,q)
      continue
    }
    const v=start-.127,height=number===60?.991:1.039
    f.line(p(.013,height),p(v,height),.061,t)
    const n=Math.ceil(v/(number===60?1.068:1.282))
    for(let i=0;i<=n;i++){
      const a=.028+(v-.028)*i/n
      f.line(p(a),p(a,height),.059,t)
      if(!i||b.level>1)continue
      const l=.028+(v-.028)*(i-1)/n
      if(number===60){
        const edge=(v,h)=>[...o.point(q,v),deck(q,v)+h]
        const pt=(v,h)=>{const [X,Z,Y]=edge(v,h);return [X,Y,Z]}
        b.face('balustrade',0x71818a,pt(l,.092),pt(l,height-.041),pt(a,height-.041),pt(a,.092),plateUV)
      }
      else{
        f.face(t,p(l,.107),p(l,.847),p(a,.847),p(a,.107),22)
        for(let j=1;j<5;j++)f.line(p(l,.107+j*.148),p(a,.107+j*.148),.012,steel)
      }
    }
  }
  return true
}

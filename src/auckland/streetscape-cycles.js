// AT TDM Cycling Infrastructure A.5, Fig A.8. 820 × 750 mm Sheffield
// hoops of 60 mm tube, 150 × 150 mm anchor plates on hard surfaces.
// The inventory locates the stand. Rack occupancy is illustrative.
import {V} from '../mesh.js'
import {noise} from './world.js'
import {relativeGround,plinth} from './streetscape-seat.js'

const nickel=0x9c9f9d,chrome=0xb7b9b8,alloy=0x666c6b
const black=0x202429,tyre=0x292a29,rubber=0x272625
const frame=[0xac4936,0x31666a,0x404c5e,0x312e2d,0xa9b1ad,0x242b29,0x7a523e,0x34354a]
const tau=2*Math.PI
const line=(b,a,c,r,col,id='metal',n=6,closed=false)=>b.pipe(a,c,r,col,id,r,n,closed)

// Sweep a smooth circular section along a closed rim or a bent rail.
// Share the same bend normal on both sides of each mitre.
function tube(b,path,r,col,material,sides,loop){
  const n=path.length
  const rings=[]
  for(let i=0;i<n;i++){
    const a=path[i?i-1:loop?n-1:0],c=path[i===n-1?loop?0:n-1:i+1]
    const dx=c[0]-a[0],dy=c[1]-a[1],inv=1/Math.hypot(dx,dy)
    const p=path[i],row=[]
    for(let k=0;k<sides;k++){
      const t=k*tau/sides,v=Math.cos(t)*inv
      const normal=V(dy*v,-dx*v,Math.sin(t))
      row.push({v:normal.clone().multiplyScalar(r).add(V(...p)),normal})
    }
    rings.push(row)
  }
  for(let i=0;i<(loop?n:n-1);i++){
    const a=rings[i],c=rings[(i+1)%n]
    for(let k=0;k<sides;k++){
      const l=(k+1)%sides
      b.face(material,col,a[k].v,c[k].v,c[l].v,a[l].v,null,null,
        [a[k].normal,c[k].normal,c[l].normal,a[l].normal])
    }
  }
}

function wheel(b,x,key){
  const n=22,height=.338
  const rim=(i,r,z)=>[x+r*Math.cos(tau*i/n),height+r*Math.sin(tau*i/n),z]
  const row=Array.from({length:n},(_,i)=>rim(i,.318,0))
  tube(b,row,.02,tyre,'paint',6,true)
  const metal=key%4===0?nickel:alloy
  for(let i=0;i<n;i++){
    const a=rim(i,.302,0),c=rim(i+1,.302,0)
    b.face('far',metal,rim(i,.284,0),a,c,rim(i+1,.284,0))
    const side=i%2===0?1:-1
    const start=i+side*.042
    b.face('far',0x888a88,[x-.002,height,side*.038],rim(i,.29,0),rim(start,.29,0),
      [x+.002,height,side*.038])
  }
  for(const i of [1,12])b.face('far',0xde9b37,rim(i,.177,-.001),rim(i,.19,-.001),rim(i+.78,.19,0),rim(i+.78,.177,0))
  line(b,[x,height,-.049],[x,height,.049],.026,metal,'metal',7,true)
}

function cycle(b,z,lean,key){
  const sign=key%2===1?1:-1
  const rear=relativeGround(b,-sign*.542,z),front=relativeGround(b,sign*.542,z)
  const roll=Math.atan2(front-rear,1.084)
  const lift=.338*(1-Math.cos(roll))
  b.at(0,.5*(front+rear)+lift,z,sign<0?Math.PI:0,()=>{
    const col=frame[key%frame.length],bright=key%3===0
    const p=(a,c,r=.016,hue=col)=>line(b,a,c,r,hue,'paint')
    const m=(a,c,r=.012,hue=alloy)=>line(b,a,c,r,hue)
    const sprocket=[-.064,.298,0],saddle=[-.18,.817,0]
    const head=[.363,.825,0],fork=[.398,.703,0]
    for(const x of [-.542,.542])wheel(b,x,key)
    p(saddle,sprocket,.018)
    p(head,fork,.023)
    p(sprocket,fork,.023)
    p([-.157,bright?.654:.789,0],[.372,.806,0],.017)
    for(const s of [-1,1]){
      const rear=[-.542,.338,s*.046]
      p(rear,[-.18,.812,s*.016],.009)
      p(rear,[-.064,.298,s*.029],.012)
      p([.542,.338,s*.047],[.448,.549,s*.039],.012)
      p([.448,.549,s*.039],[.398,.711,s*.026],.018)
      p([.398,.709,s*.031],fork,.021)
    }
    m(saddle,[-.206,.914,0],.013,bright?chrome:black)
    b.box(-.247,.937,0,.137,.048,.133,black,'paint',.66)
    b.box(-.153,.941,0,.115,.031,.057,black)
    b.box(-.314,.907,0,.019,.034,.065,0xb42f24)
    m(head,[.333,.952,0],.015,black)
    m([.333,.952,0],[.422,.987,0],.015)
    for(const s of [-1,1]){
      const end=[.396,1.027,s*.159]
      m([.425,.987,0],end,.011,bright?chrome:black)
      m(end,[.367,1.022,s*.282],.016,rubber)
      m([.383,1.02,s*.141],[.439,1.016,s*.242],.006,black)
      m([.412,1.017,s*.137],[.512,.869,s*.069],.003,rubber)
      m([.512,.869,s*.069],[.427,.702,s*.033],.003,rubber)
    }
    line(b,[-.064,.298,-.047],[-.064,.298,-.027],.088,alloy,'metal',10,true)
    line(b,[-.539,.338,-.039],[-.539,.338,-.03],.046,black,'metal',8,true)
    for(const s of [-1,1]){
      m([-.542,.338+s*.041,-.041],[-.064,.298+s*.085,-.041],.0046,black)
      const x=-.064+.102*s,y=.298+.124*s
      m([-.064,.298,s*.055],[x,y,s*.055],.012,alloy)
      b.box(x,y,s*.103,.073,.022,.094,black)
      b.box(x+.037,y,s*.103,.004,.012,.071,0xda9329)
    }
    // A lock wraps around the top tube and one side of the stand.
    const k=lean*sign
    const top=[.061,.834,k*.075]
    m([.061,.691,-k*.024],top,.008,rubber)
    m(top,[.061,.733,k*.133],.008,rubber)
    m([.061,.733,k*.133],[.061,.691,-k*.024],.011,0x414340)
  },lean*sign*.073,roll)
}

function stand(b,z){
  const path=[],base=[]
  for(const sign of [-1,1]){
    const x=.41*sign
    const y=plinth(b,x,z,.184,.184,0x908f89,.006)
    base.push(y)
    b.box(x,y+.003,z,.15,.006,.15,nickel,'metal')
    for(const t of [-1,1])b.pipe([x+t*.044,y+.006,z+t*.044],
      [x+t*.044,y+.016,z+t*.044],.009,alloy,'metal',.009,6)
  }
  const top=(base[0]+base[1])*.5+.72
  path.push([-.41,base[0],z])
  for(const sign of [-1,1])for(let i=0;i<=5;i++){
    const a=sign<0?Math.PI-i*Math.PI*.1:Math.PI*.5-i*Math.PI*.1
    path.push([sign*.274+.136*Math.cos(a),top-.136+.136*Math.sin(a),z])
  }
  path.push([.41,base[1],z])
  tube(b,path,.03,nickel,'metal',9,false)
}

export function bicycleParking(b,key,choice){
  const offsets=choice?[0]:[-.457,.457]
  for(const z of offsets){
    stand(b,z)
    const lean=z<0?-1:1
    const seed=key+(z<0?29:0)
    if(choice!==2&&noise(seed,1,131)>.294){
      cycle(b,z-.084*lean,lean,seed)
      b.hit(0,z-.084*lean,1.778,.487)
    }else b.hit(0,z,.991,.172)
  }
}

import {shade} from '../mesh.js'
import {freighterMast,sections,shipSection} from './freighter-plan.js'
import {berthFittings} from './freighter-mooring.js'

const rail=0xcccbbb,iron=0x3b4447,steel=0x737671,coaming=0x596764
const rubber=0x1e2429,oxide=0x7a3023,gold=0xc7912e,grey=0x969d9a
const pair=[-1,1]

function rim(m,[x,b,w,r],s){
  const bottom=s*b*m.w*.5,z=s*w*m.w*.5,y=m.h+r
  return [[x,-1.26,bottom*.967],[x,1.207,bottom],[x,y-.684,z],[x,y,z],[x,y,0]]
}
function plating(b,m,p,q,aft=false){
  for(let k=0;k<3;k++){
    const col=k===0?oxide:k===2?shade(m.colour,1.289):m.colour
    const ao=k===0?[.418,.438,.771,.764]:k===1?[.643,.616,1,.971]:[.817,.821,1,1]
    const u=256*(m.hold+(aft?3:0))
    const uv=v=>[u+v[aft?2:0],v[1]]
    b.face('shipPlate',col,p[k],q[k],q[k+1],p[k+1],
      [...uv(p[k]),...uv(q[k]),...uv(q[k+1]),...uv(p[k+1])],ao)
  }
}
function guard(b,[x,y,z],[u,v,w]){
  const length=Math.hypot(u-x,w-z)
  if(length<.081)return
  if(b.level){
    b.line(x,y+.042,z,u,v+.042,w,.101,.089,steel)
    return
  }
  const count=Math.ceil(length/2.334)
  for(let j=0;j<count;j++){
    const t=j/count
    b.box(x+(u-x)*t,y+(v-y)*t+.517,z+(w-z)*t,.055,1.031,.055,rail)
  }
  for(const h of [.331,.673,1.019])b.line(x,y+h,z,u,v+h,w,.044,.045,h>1?rail:grey)
}
function mooringStations(b,m,s){
  const places=m.hold===0?[-106.419,-90.11,-73.51,68.36,89.31,102.53]:
    m.hold===1?[-88.06,-72.13,-59.34,52.276,73.512,93.252]:
    [-85.89,-70.356,-51.094,44.38,61.244,82.123]
  for(const x of places){
    const section=shipSection(m,x),z=section.width*s
    const y=section.deck
    if(b.level){
      b.box(x,y-.549,z,1.181,.521,.151,rubber)
      b.box(x,y-.823,z,1.393,.079,.193,iron)
    }else{
      for(const d of pair)b.box(x+.579*d,y-.526,z,.127,.622,.206,steel)
      b.box(x,y-.283,z,1.393,.069,.186,grey)
    }
  }
}
function anchor(b,m,s){
  const x=[101.586,92.33,82.688][m.hold]
  const at=shipSection(m,x)
  const next=shipSection(m,x+.5)
  const y=at.deck-2.769
  const z=s*(at.width-(at.width-at.base)*2.085/(at.deck-1.891))
  const tilt=-Math.atan2(s*(next.width-at.width),.5)
  b.at(x,y,z,tilt,()=>{
    if(b.level){
      b.pipe([0,0,-.143*s],[0,0,.301*s],.794,iron,'paint',.666,10)
      b.pipe([0,0,.25*s],[0,0,.394*s],.563,rubber,'paint',.513,9)
      b.line(0,.062,.367*s,-.148,-1.783,.517*s,.324,.266,steel)
      b.box(-.182,-1.621,s*.549,2.142,.397,.43,iron)
      for(const d of pair)
        b.line(-.171+.928*d,-1.551,.549*s,-.171+1.243*d,-.916,.669*s,.368,.496,iron)
    }else{
      b.pipe([-.17,-1.617,.422*s],[-.17,-1.617,.835*s],.318,steel,'paint',.307,8)
      for(let j=0;j<10;j++){
        const a=j*Math.PI*.2
        b.box(.626*Math.cos(a),.626*Math.sin(a),.32*s,.077,.077,.1,grey)
      }
    }
  })
}
function workingDeck(b,m){
  const x=freighterMast(m.hold),y=shipSection(m,x).deck
  if(b.level){
    b.box(x,y+.51,0,2.916,.962,2.871,coaming)
    b.pipe([x,y+.613,0],[x,m.h+12.371,0],.216,rail,'paint',.099,7)
    b.box(x,m.h+10.757,0,.139,.124,5.614,rail)
    b.box(x,m.h+8.976,0,.831,.142,.944,rail)
    b.pipe([x,m.h+12.312,0],[x,m.h+12.608,0],.212,rubber,'paint',.185,6)
  }
  for(const s of pair){
    const z=3.093*s
    if(b.level){
      b.line(x-1.01,y+.11,z,x,m.h+7.5,0,.111,.136,rail)
      b.box(x+.076,y+.463,z,2.313,.898,1.914,iron)
      b.pipe([x+.166,y+1.168,z-.914],[x+.166,y+1.168,z+.914],.582,steel,'paint',.582,8)
      b.box(x,m.h+10.704,1.918*s,.376,.13,.413,iron)
      b.box(x,m.h+10.624,1.918*s,.298,.064,.318,0xfce3b9,'archLantern')
    }else{
      for(const d of pair){
        const a=z+.771*d
        b.pipe([x+.166,y+1.168,a-.123],[x+.166,y+1.168,a+.123],.743,iron,'paint',.747,9)
      }
      for(let i=0;i<4;i++){
        const a=z-.379+.242*i
        b.pipe([x+.166,y+1.168,a-.074],[x+.166,y+1.168,a+.074],.611,grey,'paint',.611,9,false)
      }
      const fore=m.hold===0?8.12:5.98
      const a=x+fore
      const w=shipSection(m,a),u=s*w.width*.511
      const level=w.deck
      b.box(a,level+.128,u,1.975,.201,1.467,iron)
      b.pipe([a,level+.126,u],[a,level+.937,u],.431,gold,'paint',.392,8)
      b.pipe([a,level+.936,u],[a,level+1.054,u],.587,iron,'paint',.565,9)
      b.line(a,level+.526,u,x+.11,y+.714,z,.092,.104,steel)
      b.line(x,m.h+10.711,2.766*s,x,m.h+9.418,0,.065,.065,rail)
    }
  }
}
export function shipHull(b,m){
  const hull=sections(m.hold)
  const deck=m.hold===0?0x48625a:m.hold===1?0x666960:0x7c7567
  for(let i=1;i<hull.length;i++)for(const s of pair){
    const p=rim(m,hull[i-1],s),q=rim(m,hull[i],s)
    if(b.level){
      plating(b,m,p,q)
      b.face('paint',deck,p[3],q[3],q[4],p[4],null,[.883,.883,1,1])
      b.line(...p[2],...q[2],.113,.124,iron)
    }
    guard(b,p[3],q[3])
  }
  for(const end of [hull[0],hull.at(-1)]){
    const p=rim(m,end,1),q=rim(m,end,-1)
    if(b.level)plating(b,m,p,q,true)
    guard(b,p[3],q[3])
  }
  for(const s of pair){
    mooringStations(b,m,s)
    anchor(b,m,s)
  }
  workingDeck(b,m)
  berthFittings(b,m)
}

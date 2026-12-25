// Measured office and warehouse, 13 Mahunga Drive. Opening counts and
// the cut-back ground storey follow the contractor's street photographs.
import {frame} from './architecture-frame.js'
import {facade} from './architecture-survey-wall.js'
import {groundAt} from './streetscape-height.js'
import {sheet} from './architecture-te-tiki.js'
import {axis,mahunga,point,l,t,r,d,ridge,cap,top,dock,office,lobby,screen} from './architecture-mahunga-plan.js'

const pale=0xdfdfdc,dark=0x252831,ink=0x171a22,white=0xf0eee9
const steel=0x9ba1a2,lip=0xc8caca,base=4.93,band=9.43
const strips=Array.from({length:6},(_,k)=>9.31+5.81*k)

function side(b,start,end,tone=pale,material='batten'){
  const [x,z]=point(...start),[u,v]=point(...end),w=Math.hypot(u-x,v-z)
  return facade(b,{x,z,nx:(z-v)/w,nz:(u-x)/w,w},{
    kind:6,frame:ink,trim:dark,base:6.5,body:tone,material,salt:138
  })
}

function main(f,b){
  sheet(f,[l,t,r,ridge],top,strips,.963)
  sheet(f,[l,ridge,r,d],top,strips,.963)
  f.box((l+r)/2,cap-.08,ridge,r-l,.143,.271,lip)
  const north=top(l,t),south=top(l,d)
  for(const east of [false,true]){
    const w=east?side(b,[r,d],[r,t]):side(b,[l,t],[l,d])
    const crest=east?d-ridge:ridge-t
    const a=east?south:north,h=east?north:south
    const start=east?d-lobby[0][1]:0
    const span=d-t
    w.fill(start,span,base,band,0,dark,'plaster')
    w.poly([[0,band],[crest,band],[crest,cap],[0,a]])
    w.poly([[crest,band],[span,band],[span,h],[crest,cap]])
    if(f.far)continue
    w.poly([[0,a-.123],[crest,cap-.123],[crest,cap],[0,a]],lip,.027,'paint')
    w.poly([[crest,cap-.123],[span,h-.123],[span,h],[crest,cap]],lip,.027,'paint')
    if(!east)continue
    const x=d-13.63,y=groundAt(b,...point(r,13.63))
    w.fill(x-.891,x+.891,y-.14,y+2.29,.014,ink,'paint')
    for(const k of [-1,0,1])w.band(x+k*.89-.022,x+k*.89+.022,y,y+2.315,.051,.013,dark)
    w.band(x-.921,x+.921,y+2.268,y+2.327,.053,.009,dark)
  }
  for(const front of [true,false]){
    const w=front?side(b,[r,t],[l,t]):side(b,[l,d],[r,d])
    w.fill(0,r-l,base,band,0,dark,'plaster')
    const h=front?north:south
    w.fill(0,r-l,band,h,0,pale,front?'plaster':'batten')
    w.band(0,r-l,h-.155,h,.092,-.037,lip)
    if(!f.far)for(let i=1;i<13;i++){
      const x=i*(r-l)/13
      w.fill(x-.008,x+.008,base,band,.003,ink,'paint')
    }
    if(!front)continue
    for(const centre of [14.63,33.94]){
      const x=r-centre,y=f.far?6.52:groundAt(b,...point(centre,t))
      const a=x-2.765,c=x+2.765
      w.fill(a,c,y-.23,12.032,.029,ink,'paint')
      for(const u of [a,c])w.band(u-.086,u+.086,y-.191,12.061,.127,.01,dark)
      w.band(a-.09,c+.09,11.958,12.142,.18,.027,dark)
      if(f.far)continue
      for(const sign of [-1,1]){
        const u=centre+sign*3.087,v=t-.51
        const low=groundAt(b,...point(u,v))
        f.box(u,low-.11,v,.139,1.287,.138,0xd9982f)
        b.at(axis[0],0,axis[1],-axis[2],()=>b.hit(u,v,.139,.138))
      }
      if(!f.coarse)for(let k=y+.119;k<11.92;k+=.128){
        w.fill(a,c,k,k+.019,.046,0x393b41,'paint')
      }
    }
  }
}

function loading(f){
  const a=-1.04
  sheet(f,[l,a,r,t],dock,[9.03,14.64,20.5,26.23,32.05,37.9],.93,true)
  if(f.far)return
  for(let i=0;i<=8;i++){
    const x=l+.198+(r-l-.396)*i/8
    f.line([x,dock(x,a)-.283,a],[x,dock(x,t)-.283,t],.26,steel,.217)
    if(i&&i%2===0){
      f.line([x,dock(x,a+.79),a+.79],[x,15.56,t],.072,steel)
      f.box(x,15.455,t-.122,.154,.209,.244,lip)
    }
    if(!f.coarse&&i%2){
      f.box(x,12.96,4.37,.223,.184,.221,dark)
      f.box(x,12.924,4.37,.208,.044,.206,pale,pale,true)
    }
  }
  for(let j=1;j<5;j++){
    const z=a+2*j,y=dock(l,z)-.189
    f.line([l,y,z],[r,y,z],.079,lip,.125)
  }
  // Visible through the tie beams from underneath.
  for(const x of [9.03,14.64,20.5,26.23,32.05,37.9]){
    const p=(u,v)=>[u,dock(u,v)-.142,v]
    f.face(white,p(x-.465,a),p(x+.465,a),p(x+.465,t),p(x-.465,t))
  }
}

function upper(b,f){
  // The white reveal runs continuously around the projecting return.
  const roof=screen.map(([u,v])=>[u,office(u,v),v])
  f.face(0xcacac5,...roof,27)
  const edge=14.47
  for(let k=0;k<4;k++){
    const a=roof[k],c=roof[(k+1)%4]
    f.face(0x878a8c,a,[a[0],edge,a[2]],[c[0],edge,c[2]],c)
    if(!k)continue
    const w=side(b,screen[k],screen[(k+1)%4],k===3?white:ink,k===3?'paint':'batten')
    const span=w.e.w
    if(k===1){w.fill(0,span,band,edge);continue}
    const big=k===2
    const l=big?1.51:.525,r=span-(big?1.47:.59)
    const a0=big?10.69:10.315,a1=big?13.011:13.64
    w.fill(0,l,band,edge)
    w.fill(r,span,band,edge)
    w.window(l,r,band,a1,{sill:a0,top:edge,lights:big?11:4,meeting:.989,
      room:true,depth:big?.205:.511,splay:big?[0,0,0]:[.145,.125,.15]})
    const z=big?.105:.026,p=big?.194:.28
    for(const [a,c] of [[l-p,l],[r,r+p]])w.band(a,c,a0,a1,z,-.028,white)
    for(const v of [a0-p,a1])w.band(l-p,r+p,v,v+p,z,-.028,white)
  }
  const floor=screen.map(([u,v])=>[u,band,v])
  f.face(0x777779,floor[3],floor[2],floor[1],floor[0])
  if(f.far)return
  for(const [z,high] of [[27.94,1.56],[29.19,1.56],[30.49,.91],[31.73,.91],[33.06,.91]]){
    const x=45.04,y=office(x,z)
    f.box(x,y-.1,z,.97,high+.095,1.03,0xb1aeaa,lip)
    if(!f.coarse)for(let k=.46;k<high;k+=.717){
      f.box(x+.495,y+k,z,.03,.596,.61,0x65666b)
      for(let j=-2;j<=2;j++)f.box(x+.515,y+k+j*.116,z,.019,.016,.605,steel)
    }
  }
}

function lower(b,f){
  for(let k=1;k<4;k++){
    const w=side(b,lobby[k],lobby[(k+1)%4],ink,'paint')
    const width=w.e.w
    if(k===1){w.fill(0,width,base,band);continue}
    const join=k===2?4.68:1.96
    const sill=k===2?7.412:6.744
    const widthDoor=k===2?1.232:1.482
    const rows=[[.04,join-widthDoor/2,false],[join-widthDoor/2,join+widthDoor/2,true],
      [join+widthDoor/2,width-.04,false]]
    w.fill(0,.04,base,band)
    w.fill(width-.04,width,base,band)
    for(const [l,r,door] of rows){
      const low=door?sill:k===2?7.037:6.731
      w.window(l,r,base,band-.041,{sill:low,lights:door?1:Math.round((r-l)/1.244),
        depth:.144,room:true,seed:k*19,door,top:band,meeting:.984})
      if(door&&!f.far)w.band(l,r,low-.1,low+.018,.128,-.151,0x777b7c)
    }
  }
}

function yard(b){
  // The two gates in the photographs use sliding leaves. Leave the
  // carriageway and the opening to the loading apron unobstructed.
  const runs=[[4.68,-3.96,43.76,-3.96],[49.22,-3.96,52.67,-3.96],
    [52.67,-3.96,54.01,7.25],[55.02,15.34,57.71,36.66]]
  for(const pair of runs){
    const [x,z]=point(...pair),[u,v]=point(...pair.slice(2))
    const w=Math.hypot(u-x,v-z),n=Math.ceil(w/3.09)
    b.at(x,0,z,Math.atan2(z-v,u-x),()=>{
      let a=0,base=0
      for(let i=0;i<=n;i++){
        const d=w*i/n,h=groundAt(b,x+(u-x)*i/n,z+(v-z)*i/n)
        const thick=i&&i<n?.051:.089
        b.box(d,h+.879,0,thick,2.07,thick,dark,'metal')
        if(i){
          b.face('twine',ink,[a,base+.069,0],[d,h+.069,0],[d,h+1.581,0],[a,base+1.581,0],
            [a,32,d,32,d,33.512,a,33.512])
          b.line(a,base+1.584,0,d,h+1.584,0,.029,.026,dark,'metal')
          if(!b.level)for(const y of [1.732,1.888])b.line(a,base+y,0,d,h+y,0,.009,.009,dark,'metal')
        }
        a=d
        base=h
      }
      b.hit(w*.5,0,w,.087)
    })
  }
}

export function mahungaWarehouse(b,r){
  if(r[0]!==-329287762||!mahunga.unit(r))return false
  const f=frame(b,axis,0)
  main(f,b)
  loading(f)
  upper(b,f)
  lower(b,f)
  if(!f.far)yard(b)
  return true
}

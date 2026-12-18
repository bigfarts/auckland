import {stationStrip} from './night-lamps-strips.js'
import {stations} from './station-index.js'
import {papaTop,westTop} from './station-hubs.js'
import {owns,ribbon,column} from './station-eastern-kit.js'
import {lift} from './station-frames.js'
import {glazedLift} from './station-bridge-kit.js'
import {entranceSign,exitSign} from './station-entrance-details.js'
import {sign} from './station-furniture.js'

const silver=0xbec4c4,ash=0x818d92,oyster=0xdddcd6
const dark=0x293038,navy=0x14213a,post=0x465158
const red=0xbb321a,blue=0x125372,ink=0x23353f

// Papakura's two glazed shafts have a tall exposed corner frame.
// The entrance is cut through the alternating coloured transoms.
function papakuraTower(b,s,x,z,base,yaw,width,depth){
  if(!owns(b,s,x,z))return
  const h=papaTop-base,top=h+4.252,H=top+.956
  lift(b,x,z,base,papaTop,yaw,{w:width,d:depth,color:ink})
  b.at(x,base,z,yaw,()=>{
    b.box(0,top-.663,0,width,1.321,depth,ink,'metal')
    for(const k of [-1,1])for(const j of [-1,1]){
      const u=k*(width*.5+.048),v=j*(depth*.5+.043)
      b.box(u,H*.5-.068,v,.238,H+.201,.238,silver,'metal')
      b.box(u,H-.057,v,.269,.111,.269,oyster,'metal')
      if(!b.level){
        b.box(u+.122*k,H*.5,v,.046,H+.14,.23,ash,'metal')
        b.box(u,H*.5,v+.129*j,.195,H+.14,.034,oyster,'metal')
      }
    }
    for(let i=0;i<4;i++)b.at(0,0,0,i*Math.PI*.5,()=>{
      const w=i%2?depth:width
      const r=(i%2?width:depth)*.5+.091
      const bar=(a,c,col)=>b.box(0,(c+a)*.5,r,w-.127,c-a,.042,col,'metal')
      const band=(a,c,col)=>{
        if(c<a+.029)return
        bar(a,c,col)
        b.box(0,a+.027,r+.038,w-.115,.089,.106,dark,'metal')
        if(!b.level)b.box(0,a+.078,r+.083,w-.151,.028,.016,silver,'metal')
      }
      if(i){
        band(.088,.724,red)
        band(.771,1.661,blue)
        band(1.68,2.654,0x1b3544)
        band(h+.049,h+.723,0x264a5c)
        band(h+.738,h+1.716,0x2b4656)
        band(h+1.739,h+2.652,red)
      }
      band(2.665,3.322,blue)
      band(3.338,4.213,0x263743)
      band(4.225,h-.254,red)
      band(h-.194,h,0x515b5f)
      band(h+2.657,h+3.593,blue)
      band(h+3.628,top,red)
      b.box(0,H-.369,r-.031,w,.114,.097,post,'metal')
      b.box(0,top+.067,r,w,.094,.103,silver,'metal')
      if(!b.level){
        for(const d of [3.788,h+3.088])b.box(0,d,r+.034,w-.17,.139,.041,0x315467,'metal')
        if(i)for(const d of [-1,1])b.box(d*w*.244,1.93,r+.056,.041,1.489,.08,ash,'metal')
      }
    })
    // Slender translucent roof and flashing over both lift doors.
    for(const level of [0,h]){
      const w=width+.397,d=level?3.783:1.411
      const y=level+2.684,v=depth*.5+d*.5
      b.box(0,y,v,w,.114,d,silver,'metal')
      b.box(0,y-.079,v,w-.17,.049,d-.162,oyster,'metal')
      for(const k of [-1,1]){
        stationStrip(b,k*w*.351,y-.134,v,.104,.053,d-.568,0xffefd6,base+level)
        if(b.level===2)continue
        b.box(k*w*.48,y+.096,v,.152,.116,d+.082,ash,'metal')
        if(level)b.box(k*w*.442,h+1.309,v+d*.451,.095,2.613,.095,silver,'metal')
      }
    }
  })
}

function papakura(b,s){
  const h=papaTop
  papakuraTower(b,s,-15.923,.078,19.796,-Math.PI*.5,2.761,2.769)
  papakuraTower(b,s,-19.169,27.881,20.094,Math.PI,2.431,2.957)
  if(owns(b,s,-16.116,24.512)){
    exitSign(b,'Railway Street',-17.295,h+2.288,24.118,-Math.PI*.5,1,2.047)
  }
  if(owns(b,s,-18.211,-.293)){
    exitSign(b,'West',-19.937,h+2.292,.011,-Math.PI*.5,-1,1.093)
  }
  // The cross track piers are between the down main and sidings,
  // outside the swept envelope of the other five roads. Each carried
  // span has an exposed pair of steel channels under the outer rails.
  for(const [u,v,y,top=h] of [
    [-19.368,9.93,18.729],[-19.214,19.194,19.789],[-19.375,-14.443,18.689],
    [-19.694,-25.936,18.554],[-19.897,-36.76,18.487,25.178],
    [-20.281,-47.979,18.512,24.801],[-26.673,-29.111,18.429,23.24],
    [-27.828,.066,19.746,22.594],[-11.081,27.584,19.964,22.76]
  ])column(b,s,u,v,y,top-.181,{w:.492,color:0xbdbab0})
  for(const [from,to,y,h2] of [
    [[-19.216,22.948],[-19.087,1.679],h,h],
    [[-19.122,-1.572],[-19.774,-27.497],h,h],
    [[-19.858,-30.627],[-20.19,-46.694],h,24.797],
    [[-21.733,-48.297],[-90.326,-48.533],24.797,20.159],
    [[-102.529,21.379],[-20.862,24.527],19.813,h]
  ]){
    const [u,v]=from,[p,q]=to,dx=p-u,dz=q-v,len=Math.hypot(dx,dz)
    const n=Math.max(1,Math.round(len/9.532))
    for(let i=0;i<n;i++){
      const f=i/n,g=(i+1)/n
      const x=u+dx*f,z=v+dz*f,base=y+(h2-y)*f
      if(!owns(b,s,x,z))continue
      b.at(x,base,z,Math.atan2(-dz,dx),()=>{
        const side=n>5?.682:1.024
        b.box(0,-.348,0,.246,.171,side*2+.581,post,'metal')
        for(const d of [-1,1]){
          const h=(h2-y)*(g-f)
          b.line(0,-.317,d*side,len/n,h-.317,d*side,.19,.161,ash,'metal')
          if(b.level===0)b.line(0,-.422,d*side,len/n,h-.422,d*side,.043,.234,silver,'metal')
        }
      })
      if(i>0&&n>5){
        const ground=v<0?19.141:19.652
        if(base-ground>.6)column(b,s,x,z,ground,base-.226,{w:.329,color:0xb9b6b0})
      }
    }
  }
}

// The station entry and the escalators on the island have glazed,
// inclined roofs. Keep the outer steel angles slightly proud of the
// glass so they continue past the overhead platform signs.
function glazedEscalator(b,s,a,c,width,n,signage){
  const [x,z,y]=a,[u,v,h]=c
  const dx=u-x,dz=v-z,length=Math.hypot(dx,dz)
  const yaw=Math.atan2(-dz,dx)
  const slope=(h-y)/length,half=width*.5
  const roof=3.248
  for(let i=0;i<n;i++){
    const t=(i+.5)/n,U=x+dx*t,V=z+dz*t
    if(!owns(b,s,U,V))continue
    b.at(U,y+(h-y)*t,V,yaw,()=>{
      const l=-length/n*.5,r=-l
      const at=(x,z,k=roof)=>[x,k+x*slope,z]
      const run=(z,k,w,d,col,mat='metal')=>b.line(...at(l,z,k),...at(r,z,k),w,d,col,mat)
      for(const d of [-1,1]){
        const z=d*half
        b.box(l,l*slope+roof*.5,z,.196,roof+.469,.154,dark,'metal')
        run(z,roof,.191,.163,silver)
        run(z,-.163,.297,.209,post)
        run(z,1.038,.095,.114,ash)
        if(b.level===2)continue
        b.face('screenGlass',0x78a7aa,at(l,z,.207),at(r,z,.207),at(r,z,roof-.027),at(l,z,roof-.027))
        b.box(l,l*slope+1.967,z+d*.069,.076,1.92,.043,silver,'metal')
        run(z*.391,roof+.049,.041,.065,ash)
        run(z*.823,roof-.157,.094,.133,post)
        if(!b.level){
          b.line(...at(l+.099,z*.823,roof-.235),...at(r-.103,z*.823,roof-.235),.044,.097,0xfff5de,'stationLight')
          b.line(...at(l,z,roof-.804),...at(l,z*.535,roof-.154),.084,.086,silver,'metal')
          for(const j of [-1,1]){
            const x=j*(r-.174)
            b.box(x,1.208+x*slope,z,.083,.078,.22,silver,'metal')
          }
        }
      }
      b.box(l,l*slope+roof-.082,0,.101,.168,width+.109,ash,'metal')
      b.face('stationGlass',0x739395,at(l,-half),at(l,half),at(r,half),at(r,-half),
        [l,0,l,width,r,width,r,0])
      if(i===n-1){
        b.box(r,r*slope+roof-.021,0,.117,.092,width+.145,silver,'metal')
        for(const d of [-1,1]){
          b.box(r,r*slope+roof*.5,d*half,.118,roof+.613,.153,dark,'metal')
          b.box(r,r*slope+2.911,d*half*.735,.051,.676,.066,ash,'metal')
        }
        entranceSign(b,signage,r,r*slope+2.534,0,Math.PI*.5,width-.063)
      }
    })
  }
}

function henderson(b,s){
  const h=westTop,roof=25.821
  glazedEscalator(b,s,[-111.197,-15.509,h],[-96.766,-17.286,14.613],4.167,7,'Henderson')
  glazedEscalator(b,s,[-107.876,-.789,h],[-94.223,-.752,16.276],3.908,7,'Way out   /   Putanga')
  const centre=v=>-112.621+(v+.768)*.52199
  const side=(v,d)=>centre(v)+d*4.426
  // The glass bridge lies at an angle to all three tracks. Keep an
  // opening in its curtain wall beside each escalator and stair.
  for(const d of [-1,1]){
    const ext=d<0?[[-24.7,-5.146],[2.137,31.958]]:[[-25,-18.041],[-13.241,-3.042],[1.626,30.42]]
    for(const [a,c] of ext){
      const n=Math.max(1,Math.round((c-a)/1.681))
      ribbon(b,s,[side(a,d),a,h,roof-.175],[side(c,d),c,h,roof-.175],n,
        {glass:0x80b9b2,post,sill:.146,postWidth:.081,tint:0xc5d6cf,band:1.12})
    }
  }
  const from=-24.768,to=31.754
  const span=Math.hypot(to-from,centre(to)-centre(from)),n=16
  const yaw=-Math.atan2(to-from,centre(to)-centre(from))
  for(let i=0;i<n;i++){
    const v=from+(to-from)*(i+.5)/n,u=centre(v),ds=span/n
    if(!owns(b,s,u,v))continue
    b.at(u,h,v,yaw,()=>{
      const top=roof-h
      b.box(0,top,0,ds,.197,8.604,0x434a4c,'metal')
      b.box(0,top+.093,0,ds,.072,8.688,0x6e797d,'metal')
      b.box(0,top-.117,0,ds,.066,8.063,0xdddace,'paint')
      b.box(-ds*.5,top-.239,0,.179,.207,8.488,post,'metal')
      // The steel floor projects beyond the glazed handrails.
      const trim=i===0?1.939:i===n-1?-3.113:0
      b.box(trim*.5,-.171,0,ds-Math.abs(trim),.322,7.947,0xb2afa7,'pierFace')
      for(const d of [-1,1]){
        b.box(0,-.344,d*3.755,ds,.147,.176,post,'metal')
        b.box(0,top-.109,d*4.28,ds,.287,.219,dark,'metal')
        if(b.level>1)continue
        b.box(0,top-.271,d*1.481,ds,.103,.138,silver,'metal')
        stationStrip(b,0,top-.334,d*1.477,ds-.317,.048,.122,0xfff2d9,h,true)
        b.box(0,-.32,d*3.942,ds,.079,.234,silver,'metal')
        if(!b.level){
          b.box(0,top-.243,d*3.848,ds,.067,.141,silver,'metal')
          b.box(-ds*.493,-.302,d*3.82,.111,.224,.208,ash,'metal')
          b.box(-ds*.461,top+.167,d*2.084,.044,.047,4.263,ash,'metal')
        }
      }
    })
  }
  for(const [u,v,y] of [
    [-118.751,-11.241,14.965],[-112.935,-3.344,16.277],[-106.212,10.134,15.194],
    [-100.313,19.822,14.737],[-96.893,27.412,14.759]
  ])column(b,s,u,v,y,h-.273,{w:.519,d:.712,color:0x939da1})
  for(const [u,v,y,rotation,w,d,reverse] of [
    [-119.312,-2.431,16.34,0,2.387,2.308,false],
    [-120.773,-23.192,14.516,1.519,2.733,2.818,true],
    [-101.019,31.429,14.966,1.861,2.607,2.797,false]
  ]){
    if(!owns(b,s,u,v))continue
    glazedLift(b,u,v,y,h,rotation,{w,d,reverse,color:0x375868})
  }
  // Sheltered arcade between the two civic buildings. The street end
  // of the canopy is at the same surveyed level as the main entrance.
  const e=[-97.027,29.107],p=[-83.474,55.533]
  const dx=p[0]-e[0],dz=p[1]-e[1]
  const a=-Math.atan2(dz,dx),l=Math.hypot(dx,dz)/10
  for(let i=0;i<10;i++){
    const t=(i+.5)*.1,u=e[0]+dx*t,v=e[1]+dz*t
    if(!owns(b,s,u,v))continue
    b.at(u,0,v,a,()=>{
      const top=25.307-.539*t
      b.box(0,top,0,l,.177,7.364,ash,'metal')
      b.box(-l*.5,top-.227,0,.181,.371,7.633,dark,'metal')
      for(const j of [-1,1]){
        const z=j*3.442
        b.box(0,top-.231,z,l,.447,.361,post,'metal')
        if(i%3===2)b.box(l*.5,(top+14.42)*.5,z,.289,top-14.42,.324,silver,'metal')
        if(b.level<2)stationStrip(b,0,top-.274,z*.491,l-.369,.094,.148,0xfff3dc,Math.max(14.978,h-8.74*t),true)
      }
      if(i===9)entranceSign(b,'Henderson',l*.474,18.257,.088,Math.PI*.5,4.804)
    })
  }
  if(owns(b,s,122.362,-1.605)){
    b.at(122.362,16.659,-1.608,-Math.PI*.5,()=>{
      b.box(0,2.592,0,2.209,.405,.121,navy)
      sign(b,'name','Emergency exit',0,0,2.603,.069,2.135,.392)
      for(const k of [-1,1])b.box(k*1.014,1.299,0,.087,2.587,.087,dark,'metal')
    })
  }
}

export function hubBridges(b){
  for(const [name,radius,build] of [
    ['Papakura',120,papakura],['Henderson',156,henderson]
  ]){
    const s=stations.get(name)[0]
    if(Math.hypot(s.x-b.cx,s.z-b.cz)>radius+b.size*.71)continue
    b.at(s.x,0,s.z,s.yaw,()=>build(b,s))
  }
}

// Indoor planting is attached to the house's local frame. Group species
// in short, repeated runs along the nursery benches, with the flowering
// edge lower than the dominant foliage behind it.
import {shade} from '../mesh.js'
import {hash,jitterSeed} from './world.js'
import {groundHugging} from './vegetation-habits.js'
import {turn} from './vegetation-turned.js'

const concrete=0xb7b3a3,soil=0x403930
export function specimen(b,form,x,y,z,h,r,hue,light=10){
  const p=b.local(x,y,z),key=hash(p.x+b.ox,p.z+b.oz,10421)
  const offset=groundHugging.has(form)?.132-Math.min(.077,h*.041):.055
  b.crowns.push({form,key,x:p.x,y:p.y-offset,z:p.z,dx:0,dz:0,h,
    rx:r,rz:r*.924,light,hue,deck:true,balcony:true})
}

const flowers=['salvia','alyssum','lobelia','hebe','iris','hydrangea','lily','astelia']
const highlights=[[.893,1.118,.661],[1.269,.786,1.121],[1.127,.926,.713],[1.16,1.19,1.212],[1.22,.541,.731]]
function bench(b,x,z,len,d,edge,seed){
  const h=edge?.922:.672
  const lip=0x475e43,rnd=jitterSeed(seed)
  b.at(x,0,z,0,()=>{
    b.hit(0,0,len,d)
    b.box(0,h-.143,0,len,.274,d,lip,'paint',.488)
    b.box(0,h,0,len-.061,.017,d-.067,soil,'bark')
    const count=Math.ceil(len/1.493)
    if(b.level<2)for(let i=0;i<=count;i++){
      const u=(i/count-.5)*(len-.139)
      for(const side of [-1,1])b.box(u,(h-.226)*.5,side*(d*.5-.116),.077,h-.194,.102,lip,'paint',.517)
      b.box(u,h-.284,0,.087,.076,d-.093,lip)
    }
    if(b.level===2)return
    const n=Math.floor(len/.469),rows=Math.round(d/.463)
    for(let i=0;i<n;i++){
      const u=(i+.5-n*.5)*len/n
      const key=hash(Math.floor(i/5),z,seed)
      const colour=highlights[key%highlights.length]
      if(!b.level&&i%7===2){
        const sign=z<=0?1:-1
        const v=sign*(d*.5-.044)
        b.box(u,h+.091,v,.036,.233,.022,0x262a29)
        b.box(u,h+.196,v,.192,.094,.021,0x333634)
        for(const y of [0,.024])b.box(u,h+.187+y,v+sign*.012,.119-y,.004,.004,0xe6e6dc)
      }
      for(let j=0;j<rows;j++){
        const v=(j+.5-rows*.5)*d/rows
        const low=edge?j===0:!j||j===rows-1
        const middle=!edge&&Math.abs(v)<.353
        const form=low?flowers[(key+j)%3]:middle?flowers[4+key%4]:flowers[2+(key+i%2)%6]
        const size=low?rnd(.219,.421):middle?rnd(.714,.976):rnd(.417,.676)
        const r=low?rnd(.242,.353):size*rnd(.552,.792)
        const m=z>0?-1:1
        specimen(b,form,u+rnd(-.079,.079),h-.013,-v*m+rnd(-.065,.065),size,r,colour)
      }
    }
  })
}
function temperate(b){
  const rnd=jitterSeed(39481)
  bench(b,0,-4.144,27.711,1.372,true,181)
  for(const s of [-1,1]){
    bench(b,8.276*s,4.144,11.312,1.372,true,661+s)
    bench(b,6.912*s,0,9.618,2.089,false,813+s)
    b.at(14.191*s,0,0,-s*Math.PI*.5,()=>bench(b,0,0,6.327,1.267,false,417+s))
    if(b.level>1)continue
    for(const k of [-1,1]){
      const u=s*12.923,v=k*2.72
      b.at(u,0,v,0,()=>{
        turn(b,'plaster',concrete,[[0,.221],[.048,.244],[.334,.186],[.481,.34],[.552,.349],[.6,.299]],14)
        b.disc(0,.581,0,.302,soil,'bark')
        b.hit(0,0,.611,.61)
        specimen(b,'camellia',0,.58,0,rnd(1.267,1.73),.554)
      })
    }
  }
}

// A broad, pendulous blade formed along its midrib. Each side has a
// slightly different curve, with occasional tears following the veins.
function banana(b,x,z,height,seed){
  const rnd=jitterSeed(seed)
  const apex=height*.76
  const tilt=rnd(-.184,.193)
  const axis=[x+tilt,apex,z-.071]
  b.pipe([x,.107,z],axis,.166,0x96773d,'bark',.084,8)
  const n=b.level?5:10
  for(let j=0;j<n;j++){
    const angle=j*2.399963+seed*.004
    const c=Math.cos(angle),s=Math.sin(angle),age=j/n
    const up=(.771-age*.501)*height
    const radius=(.317+.213*age)*height
    const width=height*rnd(.051,.086)
    const fall=height*(.367+age*.139)
    const count=b.level?6:14
    const along=(u,v)=>{
      const span=radius*u
      const depth=width*v*Math.pow(Math.max(.0001,Math.sin(Math.PI*u)),.713)
      return [axis[0]+c*span-s*depth,
        apex+u*(up-u*fall)-.346*Math.abs(depth)+depth*.198*Math.sin(11*u+angle),
        axis[2]+s*span+c*depth]
    }
    const col=shade(age>.813?0x607326:0x567a1a,rnd(.753,1.216))
    for(let i=0;i<count;i++){
      const a=i/count,d=(i+1)/count
      if(!b.level)b.pipe(along(a,0),along(d,0),.019*(1-a),0x8c9639,'paint',.019*(1-d)+.001,4,false)
      if(!i)continue
      for(const m of [-1,1]){
        const u=a+(age>.264&&rnd()<.294?.017:0)
        b.face('winterPetal',col,along(a,0),along(d,0),along(d,m),along(u,m),
          [0,a,0,d,m,d,m,u],[.779,.879,1,.964])
      }
    }
  }
}

function tropical(b){
  const rnd=jitterSeed(27451)
  function plot(x,z,l,d,high){
    b.hit(x,z,l,d)
    b.box(x,.094,z,l,.264,d,0x79675a,'plaster',.521)
    b.box(x,.222,z,l-.173,.039,d-.172,soil,'bark')
    if(b.level===2)return
    if(high){
      // Taller foliage occupies the rear of the raised bed. Clumps of
      // broad-leaved plants screen the brick plinth below the glass.
      const count=Math.floor(l/1.144)
      for(let k=0;k<count;k++){
        const u=x+((k+.5)/count-.5)*(l-.624)
        const v=z===0?z:z+Math.sign(z)*.123
        const key=hash(u,v,572)
        specimen(b,key%2?'kawakawa':'karamu',u,.224,v,1.133+.154*(key%7),.773,
          [.842,.811,.761],8.249)
        if(!b.level&&key%3!==2)specimen(b,'nest',u+.208,1.113,v,1.191,.531,[1.163,1.181,.628])
      }
    }
    const n=Math.ceil(l/.557)
    for(let j=0;j<n;j++){
      const u=x+((j+.5)/n-.5)*(l-.476)
      const v=z+rnd(-.296,.296)
      const key=hash(j,x,1667)
      const hue=key%4?[.847,.943,.764]:[1.121,.716,.551]
      const form=['nest','kiokio','iris','astelia','lily','salvia'][key%6]
      specimen(b,form,u,.201,v,rnd(.623,1.132),rnd(.484,.731),hue)
      specimen(b,j%2?'lobelia':'salvia',u+.136,.221,z+(z<0?.423:-.423),rnd(.239,.411),.266)
      if(j%4!==1)continue
      const size=high?rnd(2.923,4.554):rnd(1.493,2.691)
      specimen(b,j%3?'nikauYoung':'fan',u,.183,z,size,Math.min(1.166,.473*size),[.771,.789,.713])
    }
  }
  for(const side of [-1,1]){
    plot(side*8.342,4.154,10.962,1.382,true)
    plot(side*7.126,-4.154,13.432,1.384,true)
    plot(side*8.232,0,8.232,2.538,false)
    if(b.level===2)continue
    b.at(side*14.217,0,0,Math.PI*.5,()=>plot(0,0,6.313,1.38,true))
    banana(b,side*10.116,0,5.746,811+side)
    banana(b,side*5.182,-.124,side>0?5.761:6.539,5212+side)
    if(!b.level){
      for(let k=0;k<3;k++){
        const u=side*(5.631+k*2.412)
        specimen(b,'kawakawa',u,.212,-.464,1.876,.739,[.773,.848,.616])
        specimen(b,'kiokio',u-.341,.222,.916,.771,.738)
        specimen(b,'nest',u+.377,.246,.411,1.209,.663)
      }
      for(const j of [1,3,5,7]){
        const u=1.469*j*side
        for(const q of [-1,1]){
          if(j===1&&q===1)continue
          const v=q*3.482,y=rnd(2.131,2.816)
          b.pipe([u,y+.122,v],[u,5.214,v],.007,0x322b22,'metal',.007,3,false)
          b.at(u,y,v,0,()=>turn(b,'paint',0x775033,[[0,.091],[.17,.228],[.22,.222]],10))
          specimen(b,'kiokio',u,y+.187,v,.337,.543)
          specimen(b,j===3?'lily':'salvia',u,y+.213,v,.439,.293)
        }
      }
    }
  }
}
export function glasshouseBeds(b,side){
  if(side===1)temperate(b)
  else tropical(b)
  // Close the narrow gaps where the side runs meet the end benches.
  // Extending them to the piers avoids an isolated walkable pocket.
  for(const a of [-1,1])for(const c of [-1,1]){
    const x=14.553*a,z=4.123*c
    b.hit(a*14.59,c*4.156,1.535,1.827)
    b.box(x,.351,z,1.214,.741,1.317,side>0?0x455444:0x79675a,'plaster',.441)
    b.box(x,.714,z,1.119,.068,1.231,soil,'bark')
    if(b.level>1)continue
    specimen(b,side>0?'hydrangea':'nikauYoung',x,.731,z,side>0?1.211:3.341,.711)
    specimen(b,'iris',x-a*.341,.754,z-c*.366,.512,.394)
  }
}

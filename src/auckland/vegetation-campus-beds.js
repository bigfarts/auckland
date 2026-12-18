// Public bedding observed on either side of the Princes Street crossing,
// and the low garden between the Old Government House lawn and windows.
import {hash,jitterSeed,nearSegment,pathBounds,within} from './world.js'
import {libraryPoint} from './vegetation-campus.js'
import {quadPots,quad} from './streetscape-campus-paving.js'
import {princesBeds} from './streetscape-princes.js'

function tuft(site,form,x,z,h,r,hue,span=r,yaw,bank=false){
  const b=site.block
  if(!b.covers(x,z))return
  const key=hash(x,z,87921)
  b.crowns.push({x:x-b.ox,z:z-b.oz,y:site.elevation(x,z),rx:span,rz:r,
    dx:0,dz:0,key,light:8.636+(key%13)*.179,h,hue,yaw,form,bank})
}

function crossing(site){
  const b=site.block
  if(Math.abs(b.cx-1716)>b.size*.5+15||Math.abs(b.cz+681)>b.size*.5+14)return
  for(const bed of princesBeds){
    const points=bed.flat(),{a,b:top,c,d}=pathBounds(points)
    for(let j=0;j*.267<d-top;j++)for(let i=0;i*.316<c-a;i++){
      const rnd=jitterSeed(hash(i+a,j+top,17326))
      const x=a+.179+.316*(i+(j%2)*.5)+rnd(-.044,.044),z=top+.174+.267*j+rnd(-.041,.041)
      if(!within(points,x,z))continue
      let dist=Infinity,prev=bed.at(-1)
      for(const p of bed){
        dist=Math.min(dist,nearSegment(x,z,prev[0],prev[1],p[0],p[1]))
        prev=p
      }
      if(dist<.0184)continue
      const border=dist<.123,pink=rnd()<.23
      const h=(border?.342:.547)*rnd(.924,1.174)
      const r=(border?.205:.282)*rnd(.921,1.091)
      const hue=pink?[1.071,.26,.511]:[1.153,.877,.919]
      tuft(site,pink?'alyssum':'salvia',x,z,h,r,hue,r,undefined,true)
    }
  }
}

const angle=.94133,c=Math.cos(angle),s=Math.sin(angle)
function residence(site){
  const b=site.block
  if(Math.abs(b.cx-1852.735)>b.size*.5+28||Math.abs(b.cz+725.825)>b.size*.5+29)return
  const plant=(form,u,v,h,r,hue,span=r)=>{
    const x=1852.735+c*u-s*v,z=-725.825+s*u+c*v
    tuft(site,form,x,z,h,r,hue,span,-angle)
  }
  // Clipped, yellow-green standards over a lower evergreen border.
  const ochre=[1.166,.997,.473],cedar=[.84,.914,.976],green=[.661,.818,.695]
  for(const [u,v,h,r] of [[18.716,-6.084,5.21,2.373],[5.834,-6.44,5.014,2.171],
                           [-6.29,-6.63,4.558,2.023],[-20.97,-5.837,4.267,2.041]]){
    plant('topiary',u,v,h*.967,r*.932,ochre,r)
    plant('shrub',u-.161,v-.514,h*.756,r*.84,ochre,r*.854)
    plant('shrub',u+.487,v-.772,h*.523,r*.733,ochre,r*.931)
  }
  for(const [u,v,h,r] of [[10.946,-6.15,6.119,1.277],[-12.486,-6.116,6.531,1.273],
                           [23.675,-5.862,4.798,.986],[-16.139,-6.543,4.016,1.079]]){
    plant('cypress',u,v,h,r,cedar)
  }
  for(const sign of [-1,1]){
    const rnd=jitterSeed(82837+sign)
    plant('topiary',sign*3.913,-6.78,2.052,1.069,green,1.031)
    for(let i=0;i<19;i++){
      const u=4.645+i*1.071
      const height=rnd(.791,1.179)
      plant(i%3?'shrub':'hebe',sign*u,rnd(-8.171,-7.831),height,rnd(.579,.734),green)
      if(i%2===0)plant('shrub',sign*u,-5.894,rnd(1.595,2.256),1.127,green,1.38)
      if(!b.level&&rnd()<.396)plant('astelia',sign*u,-8.394,rnd(.477,.713),.547,ochre)
    }
  }
}

// Recent box planting leaves most of the brown mulch visible at the
// face of the two stair towers. The kerbed beds follow the approach.
function eastWing(site){
  const b=site.block
  if(Math.abs(b.cx-1789)>b.size*.5+10||Math.abs(b.cz+638)>b.size*.5+10)return
  const c=Math.cos(.762),s=Math.sin(.762)
  const at=(u,v)=>[1770.8+c*u-s*v,-651.6+s*u+c*v]
  for(const start of [12.95,27.3]){
    const rnd=jitterSeed(hash(start,8,217))
    for(let i=0;i<10;i++){
      const d=.411+i*.521
      const [x,z]=at(start+d+rnd(-.08,.091),i%2?-3.209:-2.916)
      if(!b.covers(x,z))continue
      const h=rnd(.201,.331),r=rnd(.159,.231)
      b.crowns.push({form:'hebe',x:x-b.ox,z:z-b.oz,y:site.elevation(x,z)+.082,
        key:hash(x,z,4748),h,rx:r,rz:r*.919,dx:0,dz:0,light:rnd(6.293,8.72),
        hue:[.823,.916,.768]})
    }
    if(b.level)continue
    for(const d of [.631,4.81]){
      const [x,z]=at(start+d,-3.251)
      if(!b.covers(x,z))continue
      const y=site.elevation(x,z)
      b.at(x,y+.214,z,-.762,()=>{
        b.box(0,.066,0,.044,.141,.046,0x353736,'metal')
        b.at(0,.157,0,0,()=>{
          b.box(0,0,0,.196,.148,.101,0x363736,'metal')
          b.box(0,0,.051,.161,.113,.007,0xd3cebf,'paint')
        },-.491)
      })
    }
  }
}

function quadTubs(b){
  const [x0,z0,a]=quad,c=Math.cos(a),s=Math.sin(a)
  if(Math.abs(b.cx-x0)>b.size*.5+43||Math.abs(b.cz-z0)>b.size*.5+37)return
  for(const [u,v,y,r] of quadPots){
    const x=x0+c*u-s*v,z=z0+s*u+c*v
    if(!b.covers(x,z))continue
    const key=hash(x,z,8917),rnd=jitterSeed(key)
    const plant=(form,x,z,h,w,hue)=>{
      const g=form==='astelia'||form==='alyssum'||form==='hebe'||form==='hydrangea'||form==='iris'
      b.crowns.push({form,x:x-b.ox,z:z-b.oz,y:y-(g?.132-.041*h:.055),
        key:hash(x,z,key),h,rx:w,rz:w*.916,dx:0,dz:0,light:rnd(7.41,9.17),
        hue,deck:true,vessel:true})
    }
    const bright=key%3===1
    plant(bright?'hydrangea':key%2?'astelia':'iris',x,z,rnd(.711,1.106),r*1.446,
      bright?[1.426,1.123,.914]:[.923,.859,.748])
    for(let i=0;i<6;i++){
      const t=i*Math.PI/3
      plant(i%2===0?'alyssum':'hebe',x+Math.cos(t)*r*.72,z+Math.sin(t)*r*.72,rnd(.186,.323),.181,[1.164,1.067,1.171])
    }
  }
}

function library(site){
  const b=site.block
  if(Math.abs(b.cx-1781)>b.size*.5+5||Math.abs(b.cz+537)>b.size*.5+6)return
  const yaw=-Math.atan2(8.6,2.48)-.693419
  for(let i=0;i<14;i++){
    const f=.133+.734*i/13
    const [x,z]=libraryPoint(72.77+2.48*f,-18.35+8.6*f)
    if(!b.covers(x,z))continue
    const key=hash(x,z,4533)
    b.crowns.push({form:'hedge',key,x:x-b.ox,z:z-b.oz,y:b.ground(x,z)+.167,light:7+key%4,
      h:.74+(key%7)*.013,rx:.436,rz:.341,dx:0,dz:0,yaw,hue:[.893,.893,.692]})
  }
}

export function campusBeds(site){
  if(site.block.level===2)return
  crossing(site)
  residence(site)
  library(site)
  eastWing(site)
  quadTubs(site.block)
}

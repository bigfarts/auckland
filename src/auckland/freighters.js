import {container,randomBox} from './freight.js'
import {jitterSeed} from './world.js'
import {shade} from '../mesh.js'

// Alongside positions, heading, waterline length and beam traced from
// the 2024/25 aerial. Hulls are built in sections around the local X axis.
// The vessels, their deck equipment and load colours are representative.
export const ships=[
  {x:3155.6,z:-1814.4,a:.126,l:221.95,w:31.79,h:9.84,colour:0x23353c,hold:0},
  {x:2985.6,z:-1685.4,a:-1.76,l:187.6,w:28.42,h:9.16,colour:0x27314b,hold:1},
  {x:2931.4,z:-1355.8,a:-1.76,l:178.5,w:27.32,h:8.46,colour:0x353836,hold:2}
]
const bridge=0xd1d2c6,frame=0x6c716c,rail=0xacae9f,rust=0x823c31,red=0xb34333
const iron=0x414543,tyre=0x222a2b,windowTint=0x283e48,orange=0xde6324
const pair=[-1,1]
const hull=[
  [-1,.69,.686,.18],[-.993,.782,.837,.12],[-.962,.869,.918,.04],[-.895,.932,.951,.015],
  [-.83,.973,.982,0],[-.735,1,1,0],[.562,1,1,0],[.684,.98,.995,.03],[.757,.927,.96,.061],
  [.823,.842,.898,.16],[.881,.691,.79,.413],[.928,.489,.624,.843],[.967,.263,.42,1.417],
  [.99,.123,.273,1.628],[1,.02,.079,1.692],[1.006,0,0,1.74]]
function shell(b,{l,w,h,colour,hold}){
  const a=l*.5,d=w*.5
  const deck=hold===0?0x48625a:0x77746c
  for(let i=1;i<hull.length;i++){
    for(const s of pair){
      function section([t,u,v,r]){
        const x=t*a,z=d*v*s,y=h+r
        const lower=x-(t>.68?r*1.96:0)
        return [[lower,-1,s*u*d*.958],[lower,1.23,s*u*d*.991],[x,y-.69,z],[x,y,z],[x,y,0]]
      }
      const p=section(hull[i-1]),q=section(hull[i])
      if(b.level){
        for(let k=0;k<4;k++){
          const paint=k===0?rust:k===1?colour:k===2?shade(colour,1.274):deck
          const ao=k===0?[.246,.26,.638,.642]:k===1?[.421,.43,.851,.84]:null
          b.face('paint',paint,p[k],q[k],q[k+1],p[k+1],null,ao)
        }
        b.line(...p[2],...q[2],.139,.164,iron)
        b.line(...p[3],...q[3],.124,.195,rail)
      }else{
        const [x,y,z]=p[3],[u,v,m]=q[3]
        const runs=Math.ceil(Math.hypot(x-u,z-m)/2.617)
        for(let j=0;j<runs;j++){
          const t=j/runs
          b.box(x+t*(u-x),y+t*(v-y)+.51,z+(m-z)*t,.055,1.043,.055,bridge)
        }
        for(const e of [.471,1.009])b.line(x,y+e,z,u,v+e,m,.062,.067,bridge)
      }
    }
  }
  if(b.level){
    const w=d*.686
    b.box(-a,h*.5-.37,0,.244,h+1.08,2*w,colour,'paint',.424)
    b.box(-a-.092,h-.618,0,.158,.28,2*w,frame)
    for(const s of pair){
      const x=a*.898
      b.box(x-.424,h+.386,s*d*.61,3.87,1.233,1.416,tyre)
      b.line(x+1,h,s*d*.637,x-1.263,h-2.588,s*d*.718,1.134,.683,iron)
      for(let j=0;j<6;j++){
        const t=.394+.244*j
        const start=(j>=3?.533:-.692)*a
        b.box(start+(j%3)*2.2,h-1.269,s*(d-.01),1.071,.553,.124,tyre)
      }
      const xx=.74*a
      b.line(xx,h+.15,s*(d*.931),xx+10,h+.2,s*(d*.834),.376,.31,iron)
      const moor=hold===2?-1:1
      b.line(s*a*.891,h+.17,moor*d*.73,s*(a+3.2),3.541,moor*(d+5.27),.102,.095,0x948974)
    }
    b.pipe([a*.914,h+1,0],[a*.914,h+12.371,0],.21,bridge,'paint',.093,6)
    b.box(a*.914,h+10.757,0,.105,.124,5.614,bridge)
    b.box(a*.919,h+2.013,0,3.822,1.827,7.068,frame)
  }
}
function accommodation(b,{l,w,h,hold}){
  // Tapered deck house, bridge wings, exhaust trunk, radar and davits.
  const a=-l*.351,top=h+(hold===2?19.7:23.68),d=w*.5
  if(b.level){
    b.box(a,h+4.87,0,15.91,9.67,w*.731,bridge,'paint',.629)
    b.box(a+.634,(top+h+7)*.5,0,12.626,top-h-9,w*.626,bridge,'paint',.764)
    b.box(a+3.929,top-2.327,0,7.923,3.797,w*.706,bridge)
    b.box(a+3.32,top-2.824,0,6.158,1.463,w*.991,bridge)
    b.box(a+4.06,top-.714,0,8.247,1.543,w*.711,windowTint)
    b.box(a+4.068,top+.316,0,8.835,.629,w*.738,bridge)
    const x=a-5.439,z=-3.23
    b.box(x,top-4.538,z,4.615,15.267,6.395,hold===1?0xaa6334:0x853831)
    b.box(x,top+2.79,z,4.745,1.874,6.54,tyre)
    b.box(x,top-2.048,z,4.713,1.465,6.475,0xbab9aa)
    for(const s of pair){
      b.pipe([x,top+3.255,z+s*1.464],[x-.59,top+5.539,z+s*1.464],1.098,tyre,'paint',.957,8)
      b.box(a+1.04,top-1.314,s*d*.92,1.612,2.646,1.395,bridge)
      b.box(a+1.71,top-1.013,s*d*.92,.53,1.254,1.136,windowTint)
      b.box(a-4.376,h+7.523,s*(d-2.974),7.523,2.371,3.021,orange)
      b.box(a-4.728,h+8.877,s*(d-2.974),4.679,.642,2.426,0xdd7434)
      b.box(a-4.542,h+6.114,s*(d-2.974),5.442,.678,2.184,rust)
      for(let j=0;j<3;j++)b.box(a+4.733,h+4.563+2.867*j,s*(w*.365),3.477,.814,.322,windowTint)
    }
    for(let j=1;j<=(hold===2?6:7);j++){
      const v=h+j*2.849
      b.box(a+.182,v,0,j<4?16.533:14.618,.328,w*(j<4?.804:.679),0xb2b6af)
      for(let t=-3;t<=3;t++)b.box(a+(j<4?8.046:7.037),v-1.208,t*2.36,.292,.739,1.187,windowTint)
    }
    for(let j=-7;j<=7;j++)b.box(a+8.206,top-.731,j*w*.046,.201,1.717,.213,bridge)
    b.pipe([a+2.12,top,0],[a+1.566,top+11.032,0],.405,bridge,'paint',.181,6)
    for(const i of [3.45,6.124,8.713])b.box(a+1.815,top+i,0,.26,.222,13-i*.643,bridge)
    b.box(a+2.021,top+7.08,0,5.56,.54,.812,whiteRadar)
    for(const s of pair)b.pipe([a+3,top+.62,7.071*s],[a+3,top+2.991,7.071*s],.863,bridge,'paint',.718,8)
    return
  }
  for(const s of pair){
    for(let i=0;i<4;i++){
      const z=s*(d-2.917)
      b.line(a-7.5+2.039*i,h+8.823,z-s*1.247,a-7.5+2.039*i,h+9.648,z+s*1.465,.157,.193,bridge)
    }
    for(let j=1;j<=6;j++){
      const y=h+j*2.849,z=s*(j<4?.402:.339)*w
      b.box(a+.182,y+.956,z,13.32,.061,.066,bridge)
      for(let k=-3;k<=3;k++)b.box(a+2.17*k,y+.517,z,.067,1.096,.073,bridge)
    }
    for(let k=-4;k<=4;k++)b.pipe([a+4,top+1,k*2],[a+4,top+4.651-Math.abs(k)*.495,k*2],.033,frame,'paint',.027,4,false)
  }
}
const whiteRadar=0xdadbd4
function deckCargo(b,{l,w,h,hold}){
  if(!b.level)return
  const rng=jitterSeed(hold?88959:11261)
  const n=hold?11:12
  const pitch=2.45
  const count=hold?10:12
  for(let j=-2;j<count;j++){
    if(j===-1)continue
    const x=j<0?-l*.441:-l*.269+6.296+j*12.891
    if(x>l*.397)continue
    const k=j<0?2:j>count-3?2:0
    const m=n-k
    b.box(x,h+.921,0,12.528,1.763,m*pitch+.046,0x474744)
    const rows=j<0?2:j>=count-2?3:(hold&&[1,7,8].includes(j)?1:4+Math.floor(rng()*2))
    const tint=rng()
    for(let u=0;u<m;u++){
      const z=(u-(m-1)*.5)*pitch
      const tiers=Math.max(1,rows-(rng()<.317?1:0)-(hold===1&&tint<.367?1:0))
      for(let i=0;i<tiers;i++){
        const colour=hold===1&&u>2&&j%3===1?0xcac9b9:randomBox(rng)
        container(b,x,h+1.801+i*2.604,z,true,colour,.577+.399*(i+1)/tiers)
      }
      if(u%2===0)b.box(x+6.312,h+2.929,z,.282,3.513,.136,rail)
    }
    b.box(x+6.312,h+4.674,0,.279,.27,m*pitch,frame)
  }
}
function bulk(b,{h,w}){
  if(!b.level)return
  // Five holds on the bulk carrier. Open coamings, cargo and the folded
  // hatch covers are visible between the shipboard cranes.
  for(let i=0;i<5;i++){
    const x=-41.371+24.634*i
    b.box(x,h+.366,0,22.629,.643,20.32,tyre)
    for(const s of pair){
      b.box(x+10.617*s,h+1.35,0,1.074,2.626,20.758,0x804e44)
      b.box(x,h+1.35,s*9.678,21.782,2.73,.937,frame)
    }
    if(i%2){
      b.box(x,h+2.85,0,22.371,.672,20.401,0xa59d85)
      b.box(x,h+3.21,0,22.421,.109,.29,frame)
    }else b.box(x,h+1.338,0,20.094,1.318,18.25,0x333739)
    if(i===4)continue
    const p=x+12.317
    b.pipe([p,h,0],[p,h+11.16,0],1.646,bridge,'paint',1.324,10)
    b.box(p,h+12.382,0,3.207,4.668,3.624,bridge)
    b.box(p-.61,h+13.281,2.322,2.144,2.237,1.131,windowTint)
    const end=p+(i<2?-1:1)*21.768
    b.line(p,h+12.285,0,end,h+15.219,0,1.219,1.056,bridge)
    b.line(p,h+19.43,0,end,h+15.316,0,.094,.097,iron)
    b.line(p,h+13.216,0,p,h+19.455,0,.691,.73,rail)
    b.line(end,h+15.264,0,end,h+10.284,0,.107,.099,iron)
    b.box(end,h+10.35,0,.614,1.043,.479,orange)
  }
}
export function freighter(b,m){
  b.at(m.x,0,m.z,-m.a,()=>{
    shell(b,m)
    accommodation(b,m)
    if(m.hold===2)bulk(b,m)
    else deckCargo(b,m)
  })
}

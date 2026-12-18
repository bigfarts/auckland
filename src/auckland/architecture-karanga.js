import {frame} from './architecture-frame.js'

const site=[801.42,-1715.94,.319],base=3.038
const dark=0x464d4e,white=0xecebe6,cedar=0x793f34,ash=0xabb1aa
const boards=[0x924837,0x914739,0x824235,0x8e493f,0x874438]
function timberCore(f,a,p){
  const w=p-a,x=(a+p)*.5
  f.box(x,-.362,9.641,w,6.381,3.842,cedar,0x898786)
  for(const d of [-1,1]){
    const z=9.641+1.942*d
    const n=Math.round(w/1.066)
    for(let j=0;j<=n;j++){
      const u=a+w*j/n
      f.box(u,-.139,z,.081,6.188,.261,0x6e382f,0x874130)
      if(f.far||j===n)continue
      for(let i=0;i<7;i++){
        const left=u+w/n*(i/7),right=left+w/(7*n)-.008
        const l=d<0?left:right,r=d<0?right:left
        f.face(boards[(j+3*i)%5],[r,.056,z],[l,.056,z],[l,5.945,z],[r,5.945,z])
      }
    }
    const u=d>0?p:a
    for(let i=0;i<=3;i++)f.box(u,-.086,z-3.861*d*i/3,.239,6.148,.092,0x6d372e,0x8c4941)
    if(!f.far)for(let j=0;j<24;j++){
      const v=7.73+3.789*j/24,q=v+.151
      const l=d>0?v:q,r=d>0?q:v
      f.face(boards[3*j%5],[u+d*.014,.047,r],[u+d*.014,.047,l],[u+d*.014,5.963,l],[u+d*.014,5.963,r])
    }
  }
  f.box(x,5.988,9.641,w+.213,.104,4.187,0x713b32,0x70594f,true)
}
export function karanga(b){
  const f=frame(b,site,base)
  timberCore(f,.217,7.531)
  timberCore(f,10.683,18.974)
  f.box(9.1,-.376,9.76,3.286,5.897,3.473,0x442a29,0x695b57)
  f.box(9.63,-.315,5.287,15.264,.498,5.734,dark,0xbdbfb8)
  f.box(9.641,.166,5.226,14.686,.1,5.55,0xabb4b4,0xc5c5be)
  f.box(9.631,3.062,3.975,17.588,.146,7.575,white,0xc8c6c2,true)
  f.box(9.626,3.196,5.19,15.401,.453,5.817,white,0xadafaf)
  f.box(9.627,3.647,5.19,15.527,.075,5.923,0xdddfdc,0xc1c3bd)
  f.box(9.61,3.052,5.127,14.471,.059,5.487,ash,ash,true)
  const k=0x4e6469
  for(const side of [-1,1]){
    const x=9.63+7.216*side
    const a=side>0?7.917:2.493,p=10.41-a
    if(f.far)f.glass(k,0,4,1,[x,.256,a],[x,.256,p],[x,3.067,p],[x,3.067,a])
    for(let j=0;j<=4;j++){
      const z=2.493+5.424*j/4
      f.box(x,.242,z,.082,2.82,.065,ash)
    }
  }
  for(const y of [.258,2.969])f.box(9.63,y,2.491,14.59,.086,.123,ash)
  for(let j=1;j<10;j++)f.box(2.414+14.432*j*.1,.248,2.491,j===4||j===6?.116:.038,2.814,.078,ash)
  if(f.far){
    f.glass(k,0,10,1,[16.849,.239,2.494],[2.418,.239,2.494],[2.418,3.065,2.494],[16.849,3.065,2.494])
    return
  }
  // Real depth behind the clear shop front. The two cedar volumes wrap
  // a glazed visitor room with a counter, low seating and joinery.
  b.at(site[0],base,site[1],-site[2],()=>{
    const wall=(a,v,p,z)=>{
      b.face('paua',0x556c74,[a,.264,v],[p,.264,z],[p,3.061,z],[a,3.061,v])
    }
    wall(2.414,2.493,16.846,2.493)
    for(const x of [2.414,16.846])wall(x,2.493,x,7.708)
    for(const x of [2.41,16.86]){
      b.box(x,1.62,2.546,.123,2.863,.123,white,'metal')
      b.box(x,1.64,7.066,.154,2.854,.154,white,'metal')
    }
    for(const x of [9.521,9.719])b.pipe([x,1.031,2.382],[x,1.837,2.382],.021,ash,'metal')
    for(const x of [5.29,13.961]){
      b.pipe([x,1.472,2.451],[x,1.472,2.482],.486,0xc2c7c4,'paua',.486,30)
      b.box(x,.742,6.684,3.71,.925,.83,0x8c583e)
      b.box(x,1.227,6.651,3.834,.086,.964,0xbfa187)
      b.box(x,2.027,7.489,2.972,1.375,.163,0x253f49)
      b.box(x,2.026,7.384,2.828,1.234,.092,0x55787b)
    }
    for(let j=0;j<3;j++){
      b.box(6.426+3.317*j,3.012,4.909,1.947,.062,.263,white,'fluoro')
      b.box(6.426+3.317*j,.581,4.726,1.891,.692,.637,0x665344)
    }
  })
  // Clear public passage beneath the projecting edge and along both
  // returns, inboard of the survey roof footprint.
  f.box(9.631,-.228,2.291,14.484,.326,.416,dark,0x989a96)
  f.box(9.631,-.237,2.018,14.572,.243,.287,0x757574,0x989a96)
}
export function kioskPavement(x,z,r){
  const c=Math.cos(site[2]),s=Math.sin(site[2])
  const u=(x-site[0])*c+(z-site[1])*s,v=(z-site[1])*c-(x-site[0])*s
  return v<7.427-r&&(v<2.017-r||u<1.997-r||u>17.264+r)
}

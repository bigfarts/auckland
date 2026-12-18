import {container,randomBox} from './freight.js'
import {jitterSeed} from './world-math.js'
import {shade} from '../mesh.js'
import {shipSection} from './freighter-plan.js'

const steel=0x5c6564,deck=0x63746c,rail=0x8f948e,coaming=0x873e2e
const rust=0x73392e,amber=0xc69338,rope=0x3c4246,pair=[-1,1]
const roofs={W:0xd4d1c5,R:0x923832,Y:0xb38946,G:0x33615d,B:0x355b78,S:0x7c898f,
  T:0x2d3a49,O:0xa74c2d,C:0x613b34}

// Roof colours, open cells, transverse gaps and bay centres from BA32
// 3507. Read the strings port to starboard. An optional second string
// describes the forward 20-foot slots. Heights are inferred from shadows
// and have no relation to the present contents of a hold.
const manifests=[
  [
    [-104.51,'WWWWRTRWWWRR','333432233333'],
    [-91.213,'GYRRY..CYRRR','333320022333','GYRRY.WWYCYR','333320222333'],
    [-56.284,'Y.WW....WWYY','303300003333'],
    [-42.012,'YRYBTTYYBBYR','334334443344'],
    [-27.487,'RROCT.RBBOBC','443330444444','RYRCS.RTBOBC','443330444444'],
    [-13.199,'RYYRWWSW.CRR','444444340344'],
    [1.074,'GTBSSRYRGTGW','433344334434'],
    [15.356,'.........RYR','000000000111','............','000000000000'],
    [29.419,'............','000000000000'],
    [43.69,'GRWWWWWRYW','3334433333'],
    [58.332,'WRW....WYRCG','332000022322'],
    [72.536,'BYSBRTBTRBYY','222333232332'],
    [86.694,'BYRYRYRC','22233321']
  ],
  [
    [-64.24,'WWWWWWWWWWW','34444444444'],
    [-43.419,'SWWST.WWWRB','33323022232'],
    [-28.896,'....WW.....','00002200000','...........','00000000000'],
    [-14.001,'BYWGW.BWWWW','32233023333','BRCRR.B....','32233030000'],
    [2.751,'WWWW.WWWWWW','33330333333','WWWW.......','33330000000'],
    [17.313,'WWWWWWWWWWB','44433333333','WTBCWWWWWWB','33233333333'],
    [31.621,'......WWWWW','00000033333'],
    [45.884,'BWWWBRBSBRR','44444434333'],
    [62.713,'CRRWW.TORRB','43333033332'],
    [75.831,'.........','000000000']
  ]
]
export const bays=hold=>manifests[hold]

function coamingPlate(b,x,y,z,start,length,d,colour){
  if(b.level){
    b.box(x,(start+y)*.5,z,length-.095,y-start,d-.115,steel,'paint',.467)
    b.box(x,y-.134,z,length,.264,d,colour)
    for(const s of pair)b.box(x,y-.586,z+s*(d*.5-.043),length-.263,.867,.189,coaming)
  }else{
    for(let j=-3;j<=3;j++){
      const u=x+j*length*.136
      for(const s of pair)b.box(u,y-.649,z+s*(d*.5+.057),.085,.951,.191,rust)
    }
  }
}
function cover(b,x,y,n,clr,pitch){
  for(let j=0;j<n;j++){
    const z=(j-(n-1)*.5)*pitch
    b.box(x,y+.003,z,11.93,.037,.122,rail)
    for(const s of pair){
      const a=x+s*5.836
      b.box(a,y+.071,z,.278,.144,.293,amber)
      b.box(a,y+.088,z,.155,.133,.213,steel)
      b.box(a-s*.592,y+.034,z,.753,.028,.035,clr)
    }
  }
  for(const d of pair)b.box(x+2.988*d,y+.009,0,.075,.044,n*pitch-.238,steel)
}
function lashing(b,x,y,height,width,n){
  // One rack in the interval between adjacent cargo blocks. Turnbuckles
  // run in opposite directions from the mooring eyes at the hatch ends.
  if(b.level){
    b.box(x,y+height,0,.418,.174,width,steel)
    for(let i=0;i<=n;i+=2){
      const z=(i/n-.5)*width
      b.box(x,y+height*.5,z,.11,height,.123,rail)
    }
    return
  }
  b.box(x,y+height+1.026,0,.079,.074,width,rail)
  const across=width/n
  for(let i=0;i<=n;i++){
    const z=(i/n-.5)*width
    b.box(x,y+height+.524,z,.075,1.013,.074,rail)
    if(i<n)for(const s of pair){
      const a=z+(s>0?0:across)
      b.line(x,y+.092,a,x,y+height-.047,a+s*across,.069,.046,rope)
    }
  }
}

function bay(b,m,row,k){
  const [x,p,tiers,q,other]=row,n=p.length,pitch=m.hold?2.483:2.477
  const width=n*pitch+.019
  const base=shipSection(m,x).deck,y=base+(m.hold?1.752:1.894)
  const colour=m.hold?0x696a64:k===7?0x796759:deck
  coamingPlate(b,x,y,0,base-.387,12.425,width,colour)
  if(!tiers.split('').every(Number))cover(b,x,y,n,amber,pitch)
  const rack=m.hold?([1,2,4,5,6].includes(k)):k<6||k===9||k===10
  if(rack)lashing(b,x+6.711,y-1.861,4.452,width,n)
  if(!b.level)return
  const rng=jitterSeed(6810373+5273*k+17393*m.hold)
  const salt=m.hold*1793+457*k
  function stack(u,v,i,c,counts){
    const n=Number(counts[i]),col=c[i],cold=col==='W'
    const high=cold||rng()<.286
    const kind=(cold?4:0)+(high?8:0)
    for(let j=0;j<n;j++){
      const top=j===n-1
      const paint=top||cold?shade(roofs[col],rng(.86,1.091)):randomBox(rng)
      const h=y+(high?2.91:2.604)*j+.019
      container(b,u,h,v,!q,paint,.577+.419*(j+1)/n,j===0?.062:0,kind,salt)
    }
  }
  for(let i=0;i<n;i++){
    const z=(i-(n-1)*.5)*pitch
    stack(q?x-3.051:x,z,i,p,tiers)
    if(q)stack(x+3.051,z,i,q,other)
  }
}
export function deckCargo(b,m){
  const rows=bays(m.hold)
  for(let k=0;k<rows.length;k++)bay(b,m,rows[k],k)
}
function derrick(b,m,x,span,yaw){
  const y=m.h,clr=m.hold===1?0xa2aeb1:0x994539
  b.at(x,y,0,yaw,()=>{
    const h=m.hold===1?16.893:11.226
    const height=h+6.138
    if(b.level){
      b.pipe([0,0,0],[0,h-1.328,0],1.477,clr,'paint',1.183,9)
      b.pipe([0,h-1.353,0],[0,h-.937,0],1.577,steel,'paint',1.526,9)
      b.box(-.358,h+.871,0,3.572,3.69,2.983,clr)
      b.box(.639,h+1.676,1.789,2.196,1.984,1.025,0xb1b5ac)
      b.box(.783,h+1.963,1.821,2.116,1.194,1.085,0x304752)
      b.line(1.272,h+.273,0,span,height,0,.983,.837,clr)
      b.box(span,height,0,.509,.969,.811,steel)
      for(const s of pair){
        b.line(-1.461,h+1.184,s*1.138,.025,h+7.531,s*.621,.371,.436,clr)
        b.line(.025,h+7.531,s*.621,span,height,s*.344,.094,.092,rope)
      }
      b.line(span,height-.355,0,span,h+.421,0,.087,.103,rope)
      b.box(span,h+.567,0,.468,.613,.453,amber)
    }else{
      for(const s of pair){
        b.line(1.298,h+.233,1.128*s,span,height,.314*s,.211,.198,rail)
        b.line(-1.25,h+1.679,.914*s,1.364,h+6.827,.618*s,.162,.174,rust)
      }
      b.box(.117,h+7.55,0,.922,.488,1.64,clr)
    }
  })
}

export function deckCranes(b,m){
  if(m.hold===1){
    for(const x of [-54.445,-5.958,54.382])derrick(b,m,x,31.083,Math.PI*.5)
  }else if(m.hold===2){
    for(const x of [-35.455,-5.516,23.07,51.782])derrick(b,m,x,18.694,0)
  }
}
export function bulk(b,m){
  const d=10.612,y=m.h
  for(const [i,x] of [-49.63,-20.61,8.015,36.27,63.74].entries()){
    const open=i%2===0,r=i===4?9.013:10.672
    if(b.level){
      b.box(x,y+.326,0,2*r,.543,2*d,0x212424)
      for(const s of pair){
        b.box(x+r*s,y+1.16,0,.755,2.272,2*d,rust)
        b.box(x,y+1.16,d*s,2*r,2.272,.684,steel)
        if(open){
          b.box(x+(r+.553)*s,y+3.113,0,.827,5.552,2*d,0x9e9182)
          b.box(x+(r+.544)*s,y+5.833,0,1.153,.138,2*d,rust)
        }
      }
      if(open){
        const rng=jitterSeed(5265+i)
        const at=(j,k)=>[x+.229*r*j,y+rng(.788,1.178)+.397*(1-Math.hypot(j,k)/6),d*.229*k]
        let last=null
        for(let j=-4;j<=4;j++){
          const row=Array.from({length:9},(_,k)=>at(j,k-4))
          if(last)for(let k=0;k<8;k++)
            b.face('paint',shade(0x333839,rng(.756,1.135)),last[k],last[k+1],row[k+1],row[k])
          last=row
        }
      }else b.box(x,y+2.457,0,2*r+.575,.452,2*d+.166,0xb5ad9d)
    }else{
      for(let k=-4;k<=4;k++){
        const z=k*2.354
        for(const s of pair){
          b.box(x+k*r*.215,y+1.241,s*(d+.394),.155,2.231,.256,coaming)
          if(open)b.box(x+s*(r+.143),y+3.933,z,.202,3.553,.145,rail)
          else b.box(x+s*r,y+2.734,z,.541,.139,.212,steel)
        }
      }
      if(!open)for(let k=-1;k<=1;k++)b.box(x+r*.5*k,y+2.697,0,.136,.049,d*2,steel)
    }
  }
}

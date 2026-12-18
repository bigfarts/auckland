import {shade} from '../mesh.js'
import {field,plate,sill} from './architecture-public-foyer.js'

const dark=0x1c1918,iron=0x34322d,glass=0x435059,oak=0x802f20,gold=0xd3b866
const stone=0xc6bcaa,shadeBrick=0x8d5738
export const buff=0xc79665,ochre=0xb27c50,clay=0xad693f,pipe=0xe6e2d7

// A recessed half-round head with individual radial voussoirs. The
// arch, reveals and boarded leaves share the spring line and radius.
function head(b,r,h,z,spring,fill,brick,door){
  const n=b.level===0?(door?22:12):b.level===1?8:5
  const outer=r+(door?.185:.108)
  const pt=(t,w,d)=>[Math.cos(t)*w,spring+Math.sin(t)*w,d]
  for(let i=0;i<n;i++){
    const lo=Math.PI*i/n,hi=Math.PI*(i+1)/n
    const a=pt(lo,r,0),c=pt(hi,r,0)
    b.face('archBrick',brick,c,a,[a[0],h,0],[c[0],h,0],
      [c[0],c[1],a[0],a[1],a[0],h,c[0],h])
    const l=pt(lo,r,z),u=pt(hi,r,z)
    b.face('paint',fill,[0,spring,z],l,u)
    if(b.level>1)continue
    b.face('paint',shadeBrick,a,c,u,l,null,[.88,.88,.43,.43])
    const m=(.018*(i*7%9))+.781
    const gap=door?.004:.014
    b.face('paint',shade(door?clay:ochre,m),
      pt(lo+gap,r,.012),pt(lo+gap,outer,.012),pt(hi-gap,outer,.012),pt(hi-gap,r,.012))
    if(!b.level){
      const p=pt(lo,r-.018,z+.019),q=pt(hi,r-.018,z+.019)
      b.face('paint',iron,l,u,q,p)
      b.face('paint',shadeBrick,a,c,pt(hi,r,.021),pt(lo,r,.021))
      if(door)b.face('paint',stone,pt(lo,outer,.031),pt(lo,outer+.083,.031),pt(hi,outer+.083,.031),pt(hi,outer,.031))
    }
  }
}
function leaf(b,r,a,h,d){
  field(b,-r,r,a,h,d,oak)
  if(b.level>1)return
  const n=14,w=2*r/n
  for(let i=0;i<n;i++){
    const u=i*w-r,v=u+w
    const left=h+Math.sqrt(Math.max(0,r*r-u*u)),right=h+Math.sqrt(Math.max(0,r*r-v*v))
    const tint=shade(oak,.81+(i*17%13)*.021)
    b.face('paint',tint,[u+.004,a,d+.01],[v-.004,a,d+.01],[v-.004,right,d+.01],[u+.004,left,d+.01])
  }
  const z=d+.031
  field(b,-.008,.008,a,h+r,d+.028,dark)
  for(const sign of [-1,1]){
    const x=sign*(r-.294)
    for(const y of [a+.224,h-.257]){
      sill(b,x,y,.585,.069,.026,iron,z)
      if(b.level)continue
      for(const k of [-1,1])b.beam(x-.241*sign,y,x-.395*sign,y+k*.119,z,.029,.021,iron,'paint')
      for(const k of [-1,0,1])b.pipe([x+.19*k,y,z],[x+.19*k,y,z+.018],.014,0x958577,'metal',.011,6)
    }
    const u=.105*sign,y=a+.978
    sill(b,u,y,.155,.217,.017,iron,z)
    if(!b.level){
      b.pipe([u,y,z],[u,y,z+.058],.031,gold,'metal',.034,9)
      b.pipe([u,y,z+.058],[u,y-.058,z+.134],.043,gold,'metal',.032,10)
    }
  }
}

function opening(b,w,base,eaves,floor,top,r,brick,door){
  const d=door?-.207:-.139,spring=top-r
  const c=door?oak:0x232627
  field(b,-w,w,base,floor,0,brick,'archBrick')
  field(b,-w,-r,floor,eaves,0,brick,'archBrick')
  field(b,r,w,floor,eaves,0,brick,'archBrick')
  head(b,r,eaves,d,spring,c,brick,door)
  if(door)leaf(b,r,floor,spring,d)
  else {
    field(b,-r,r,floor,spring,d,c)
    if(b.level<2){
      plate(b,-r+.019,r-.019,floor+.027,spring,d+.009,glass)
      if(!b.level){
        for(const x of [-r*.469,0,r*.469]){
          const t=spring+Math.sqrt(r*r-x*x)
          field(b,x-.007,x+.007,floor,t,d+.019,iron)
        }
        const n=Math.max(2,Math.round((spring-floor)/.235))
        for(let j=1;j<=n;j++){
          const y=floor+(spring-floor)*j/n
          field(b,-r,r,y-.007,y+.007,d+.02,iron)
        }
      }
      sill(b,0,floor-.012,2*r+.16,.062,.279,stone,-.025)
    }
  }
  if(b.level>1)return
  for(const x of [-r,r]){
    const a=[x,floor,0],t=[x,spring,0],e=[x,spring,d],f=[x,floor,d]
    b.face('archBrick',shadeBrick,...(x<0?[f,e,t,a]:[a,t,e,f]),[0,floor,0,spring,d,spring,d,floor],
      x<0?[.31,.37,.91,.86]:[.86,.91,.37,.31])
    const sign=Math.sign(x)
    sill(b,x-sign*.015,(floor+spring)*.5,.031,spring-floor,.042,iron,d+.018)
    if(door){
      field(b,sign<0?-r-.185:r,sign<0?-r:r+.185,floor,spring,.013,clay,'archBrick')
      sill(b,sign*(r+.216),(floor+spring)*.5,.081,spring-floor,.088,stone,.002)
    }
  }
  b.face('paint',stone,[-r,floor,.014],[r,floor,.014],[r,floor,d],[-r,floor,d])
}
export function litBay(b,w,base,eaves,floor,top,brick){
  opening(b,w,base,eaves,floor,top,.213,brick,false)
}

// Pair centres in local metres along a wall facing +v. Keep the window
// recesses open through the entire wall thickness at both street LODs.
export function brickWall(b,w,base,eaves,brick,pairs=[],door=false){
  if(door)return opening(b,w*.5,base,eaves,52.347,54.652,.79,brick,true)
  let prev=-w*.5
  for(const [x,floor,top] of pairs){
    field(b,prev,x-.682,base,eaves,0,brick,'archBrick')
    for(const sign of [-1,1])b.at(x+.341*sign,0,0,0,()=>litBay(b,.341,base,eaves,floor,top,brick))
    prev=x+.682
  }
  field(b,prev,w*.5,base,eaves,0,brick,'archBrick')
}

export function downpipe(b,x,y,z,top){
  if(b.level>1)return
  b.pipe([x,y,z],[x,top,z],.049,pipe,'metal',.049,b.level?5:8)
  if(!b.level){
    for(let h=top-.466;h>y+.14;h-=2.156)b.pipe([x,h,z],[x,h+.069,z],.06,0xb1a698,'metal',.059,8)
    b.pipe([x,top-.183,z],[x,top,z+.126],.049,pipe,'metal',.07,8)
  }
}

export function vent(b,x,y,r){
  const n=b.level>1?8:18
  b.pipe([x,y,.002],[x,y,.034],r+.035,0x7a624a,'paint',r+.035,n)
  b.pipe([x,y,.033],[x,y,.037],r,dark,'paint',r,n)
  if(b.level)return
  for(let i=-2;i<=2;i++){
    const a=r*i*.312,h=2*Math.sqrt(r*r-a*a)
    field(b,x+a-.009,x+a+.009,y-h*.5,y+h*.5,.041,0x635e54)
  }
}

export function memorial(b){
  vent(b,0,58.941,.203)
  for(const x of [-.784,.784])vent(b,x,62.094,.124)
  const panel=0x591e18,pale=0xe1d4b3,y=57.035
  b.box(0,56.277,.081,1.376,1.518,.127,panel)
  b.face('paint',panel,[-.688,y,.144],[.688,y,.144],[0,y+.554,.144])
  if(b.level>1)return
  for(const sign of [-1,1])b.beam(0,y+.584,.788*sign,y-.07,.114,.087,.219,0x4b3429,'paint')
  b.box(0,y+.186,.167,.037,.329,.045,gold)
  b.box(0,y+.228,.167,.221,.037,.045,gold)
  for(const [name,h,w,size] of [['SAINT ALBAN THE MARTYR',56.823,1.207,.127],['ANGLICAN CHURCH',56.637,.94,.091],
    ['SUNDAY SERVICES',56.347,1.031,.118],['HOLY EUCHARIST',56.156,.838,.086],['WELCOME',55.861,.619,.113]])
    b.label(name,0,h,.153,w,size,pale,panel,'vinyl')
  b.box(0,55.572,.146,1.44,.091,.061,0x573329)
  for(const x of [-.589,.589])for(const h of [56.952,55.704])
    b.pipe([x,h,.146],[x,h,.163],.016,gold,'metal',.014,6)
}

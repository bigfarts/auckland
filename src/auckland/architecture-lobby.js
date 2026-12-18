// Shared entrance for an apartment building or lodge. Building role,
// footprint, street and names are archival. Door locations and finishes
// are inferred from the public edge and the building's facade palette.
import {clamp,within} from './world.js'
import {shade} from '../mesh.js'
import {roomCoordinates} from './architecture-rooms.js'
import {bead} from './architecture-panelling.js'
import {veneerUV} from './architecture-veneer.js'
import {landingPoint} from './architecture-lobby-plan.js'
import {plateUV} from './architecture-plate.js'
import {panel,underLight,mailboxes,entranceHall,intercom} from './architecture-lobby-hall.js'
import {serviceDoor} from './architecture-garages.js'

const nickel=0xbbb9ae,black=0x262928,pale=0xe8e5db
const light=t=>(t>>16)*.261+(t>>8&255)*.651+(t&255)*.088>132

function block(b,p,l,r,a,h,z=.004){
  if(l+.001>=r||a+.001>=h)return
  const s=p.suite
  const col=s.brick?s.clad:s.industrial?s.surround:s.wall
  const uv=s.brick?veneerUV(p,l,r,a,h):[l*.423,a*.423,r*.423,a*.423,r*.423,h*.423,l*.423,h*.423]
  b.face(s.brick?'homeBrick':'plaster',col,[l,a,z],[r,a,z],[r,h,z],[l,h,z],uv,[.662,.662,.967,.967])
}

function seal(b,s,x,y,h,z){
  bead(b,x-.039,x+.039,y,h,z-.069,z,s.metal)
  if(!b.level)panel(b,x+.027,x+.032,y,h,z+.003,shade(s.rails,1.067))
}

function sash(b,p,x,y,width,h,base){
  const s=p.suite
  const a=y+.024,c=h-.03
  const l=x-width*.5,r=x+width*.5
  const from=b.batches.get('housePane')?.u.length||0
  b.face('housePane',s.deep,[l,a,.067],[r,a,.067],[r,c,.067],[l,c,.067],[0,0,1,0,1,1,0,1])
  roomCoordinates(b,from,{id:p.seed,modern:true},{x,y:a,sliding:false})
  for(const u of [l,r])seal(b,s,u,y,h,.149)
  if(width>1.531){
    const t=width>2.104?x-width*.185:x
    seal(b,s,t,a,c,.121)
    if(!b.level&&width>2.104)bead(b,l,t,c-.44,c-.401,.061,.122,s.metal)
  }
  bead(b,l-.039,r+.039,c,c+.067,.041,.138,s.metal)
  bead(b,l-.057,r+.057,a-.067,a,.007,.202,s.rails)
  if(y>base+.741&&p.suite.industrial&&width>1.336)
    panel(b,l-.026,r+.026,base+.181,a-.075,.073,s.warm,'batten')
}

function grille(b,p,x,w,a,h){
  const l=x-w*.5,r=x+w*.5
  const s=p.suite
  panel(b,l,r,a,h,.024,black)
  const rows=Math.min(22,Math.max(6,Math.round((h-a)/.089)))
  const pitch=(h-a)/rows,depth=b.level?.081:.118
  for(let j=0;j<rows;j++){
    const y=a+j*pitch
    const t=y+pitch*.673
    b.face('paint',s.metal,[l,y,depth],[r,y,depth],[r,t,.037],[l,t,.037],null,[.937,.937,.621,.621])
  }
  for(const u of [l,r])seal(b,s,u,a,h,.138)
  bead(b,l-.047,r+.047,h-.024,h+.047,.019,.164,s.metal)
}

function wing(b,e,p,a,low,bottom,cap,l,r,service=false){
  const width=r-l
  if(width<.001)return
  block(b,p,l,r,bottom,cap)
  if(width<.666)return
  const s=p.suite
  const n=clamp(Math.round(width/s.step),1,30)
  const pitch=width/n
  const side=service&&width>5.712?(s.hand===2?0:n-1):-1
  const m=a.lobby.m
  const datum=x=>b.ground(e.cx+x*e.nz+.261*e.nx,e.cz-x*e.nx+.261*e.nz)-low+.149
  for(let i=0;i<n;i++){
    const start=l+i*pitch,end=start+pitch,x=start+pitch*.5
    const A=datum(start),D=datum(end)
    const tall=Math.max(A,D,datum(x)),foot=Math.min(A,D)
    const base=foot-.322,h=cap-tall
    const seed=(p.seed>>>6)+i
    const w=Math.min(3.194,pitch*(s.hand===1?.717:.678))
    if(base<cap)panel(b,start,end,Math.min(base,bottom),Math.min(cap,foot+.178),.027,shade(s.clad,.783))
    if(i&&pitch>1.415)bead(b,start-.071,start+.071,base,cap,.014,.146,s.surround)
    if(h<1.477)continue
    if(i===side&&h>2.209){
      const site=landingPoint(b,m,e,x,1.022)
      if(site){
        const y=site.grade-low+.145
        serviceDoor(b,{body:s.clad,frame:s.metal,salt:p.salt},{t:x,w:1.022},y,Math.min(2.117,cap-y-.095))
        continue
      }
    }
    if(w<.872)continue
    const lip=tall+.193
    if(h>2.049&&(s.tall||s.industrial)&&seed%7===3){
      grille(b,p,x,w,lip,Math.min(tall+2.144,cap-.163))
    }else if(h>1.604){
      const sill=Math.min(tall+.913,cap-1.153)
      const head=Math.min(cap-.196,tall+(s.tall?2.66:2.28))
      const t=w>2.709?x+.122:x
      sash(b,p,t,sill,w,head,tall)
    }
  }
  bead(b,l,r,cap-.105,cap,.007,.139,s.metal)
}

function glass(b,s,l,r,a,h,z){
  if(r-l<.031||h-a<.042)return
  b.face('balustrade',s.deep,[l,a,z],[r,a,z],[r,h,z],[l,h,z],plateUV)
}

function leaves(b,s,w,half,h){
  const c=Math.min(h-.011,2.217)
  const door=w*.5
  for(const k of [-1,1]){
    const x=k*half
    seal(b,s,x,.003,h,.169)
    const u=k*(door+.026)
    seal(b,s,u,.026,h,.143)
    const A=Math.min(x,u),B=Math.max(x,u)
    glass(b,s,A,B,.043,h,.091)
    bead(b,A,B,.023,.101,.041,.159,s.metal)
  }
  const pair=w>1.42
  const sections=pair?2:1
  for(let i=0;i<sections;i++){
    const l=-door+i*w/sections,r=l+w/sections
    glass(b,s,l,r,.029,c,.082)
    bead(b,l,r,.021,.086,.029,.132,s.rails)
    bead(b,l,r,c-.064,c+.003,.061,.124,s.metal)
    if(b.level)continue
    const x=pair?(i===0?-.087:.087):r-.128
    b.pipe([x,.749,.192],[x,1.391,.192],.0163,nickel,'metal',.0163,7)
    for(const y of [.799,1.34])b.pipe([x,y,.082],[x,y,.193],.0134,nickel,'metal',.0134,6,false)
  }
  if(pair)panel(b,-.007,.007,.081,c,.096,black)
  if(h-c>.126){
    glass(b,s,-door,door,c,h,.103)
    bead(b,-door-.041,door+.041,c,c+.052,.054,.152,s.metal)
  }
  bead(b,-half-.024,half+.024,h-.027,h+.062,.017,.169,s.metal)
  // A frosted manifestation at handrail level. Keep the handles and
  // edges of the doors in front of the pattern.
  if(!b.level){
    const n=Math.max(10,Math.round(half*2/.173)),pitch=2*half/n
    for(let j=0;j<n;j++){
      const x=-half+(j+.5)*pitch
      if(Math.abs(Math.abs(x)-door)<.103)continue
      panel(b,x-.038,x+.038,1.018,1.087,.108,0xd3d1c8)
    }
    const x=door+.029
    intercom(b,x,1.416,.221,nickel)
  }
  const extent=door+.12
  bead(b,-extent,extent,-.187,0,.028,.261,0x99978d)
  if(!b.level){
    for(const z of [.133,.179,.221])
      b.face('metal',nickel,[-extent,.004,z],[extent,.004,z],[extent,.004,z-.013],[-extent,.004,z-.013])
  }
}

function depthLimit(b,m,door,half,h,path){
  const {x,z,nx,nz}=door
  const top=Math.min(3.227,h+.024)
  let d=.112,rise=0
  // The vestibule must fit inside the surveyed shell and clear inner courts.
  // Check both returns on the way in, reducing depth at an acute corner.
  for(let v=.21;v<top;v+=.349){
    let valid=true
    let next=rise
    for(const u of [-half,-half*.496,0,half*.496,half]){
      const X=x+nz*u-v*nx,Z=z-nx*u-v*nz
      const a=X-m.s.x,c=Z-m.s.z
      if(!within(m.r[1],a,c,.1)||(path&&!within(path,X,Z))||m.r[11]?.some(q=>within(q,a,c,.1))){valid=false;break}
      const delta=b.ground(X,Z)-door.grade-.108
      next=Math.max(next,delta*Math.min(3,top/(v+.14)))
    }
    if(!valid||next>h-2.117)break
    d=v
    rise=next
  }
  return {depth:d,rise}
}

function hood(b,p,a,half,h,total){
  const s=p.suite
  const w=half+.142
  const y=h+.152
  const d=Math.min(a.clear-.184,s.tall?1.529:1.146)
  const label=a.lobby.title
  const colours=s.industrial?s.metal:s.clad
  const ink=light(colours)?black:pale
  const rail=shade(colours,.729)
  const high=Math.min(total-.017,h+.716)
  const lip=h+.051
  if(high>lip+.021)bead(b,-w,w,lip,high,.005,.137,colours)
  if(high<total-.019)block(b,p,-half,half,high,total)
  const clear=d>.544&&h>2.183
  if(clear){
    const finish=s.industrial||s.compact
    const skin=finish?s.warm:s.metal
    b.box(0,y,d*.5,w*2+.026,.086,d,skin)
    panel(b,-w,w,y-.068,y+.059,d+.022,rail)
    panel(b,-w,w,y+.029,y+.042,d+.029,nickel)
    if(!b.level){
      const len=Math.min(w*.683,.722)
      const near=d*.528
      for(const k of [-1,1]){
        const u=k*(w-.082)
        b.box(u,y-.096,d*.5,.064,.102,d,s.metal)
        if(total>y+.701)b.pipe([u,y+.016,d-.129],[u,total-.071,.106],.0134,s.rails,'metal',.0134,6,false)
        underLight(b,k*(w*.47),y-.064,near,len)
      }
    }
  }
  const name=label||a.lobby.number
  const lo=clear?y+.091:lip+.028
  if(name&&clear&&high-lo<=.194){
    panel(b,-w,w,y-.102,y+.123,d+.033,colours)
    b.label(name,0,y+.009,d+.039,Math.min(2*w-.27,.122*name.length+.341),.164,ink,colours,'vinyl')
    return
  }
  if(name&&high-lo>.124){
    const size=Math.min(label?.243:.309,(high-lo)*.723)
    const width=Math.min(2*w-.268,Math.max(.379,name.length*size*.653))
    b.label(name,0,(lo+high)*.5,.158,width,size,ink,colours,'vinyl')
  }
}

function jamb(b,p,side,half,max,h,number){
  const s=p.suite
  const x=half+.117
  const end=Math.min(x+.441,max-.017)
  if(end<=half+.109)return
  const A=Math.min(side*(half+.045),side*end)
  const B=Math.max(side*(half+.045),side*end)
  const w=B-A
  const frame=s.brick?s.metal:s.surround
  bead(b,A,B,-.085,h,.009,.132,frame)
  if(w<.17)return
  if(number&&side<0){
    const ink=light(frame)?black:pale
    const width=Math.min(w-.063,Math.max(.19,number.length*.121))
    b.label(number,(A+B)*.5,1.639,.144,width,Math.min(.241,width*1.28),ink,frame,'vinyl')
  }
  if(b.level)return
  for(const y of [.147,1.137,2.154]){
    if(y>h-.107)continue
    panel(b,A,B,y,y+.007,.135,shade(frame,.527))
  }
  if(side>0&&w>.259&&s.tall){
    bead(b,A+.052,B-.052,.366,.777,.131,.193,0x4d5050)
    panel(b,A+.063,B-.063,.381,.761,.195,0x797771)
    panel(b,B-.098,B-.083,.539,.593,.201,nickel)
  }
}

export function apartmentLobby(b,e,p,a,low,bottom,cap){
  const {door,m,number}=a.lobby
  const l=-e.w*.5,r=e.w*.5
  if(!door)return wing(b,e,p,a,low,bottom,cap,l,r,true)
  const {t,w,grade}=door
  const y=grade-low+.149,h=cap-y
  const s=p.suite
  const side=Math.min(t-l,r-t)
  const half=Math.min(side-.173,s.tall||s.hotel?2.718:s.industrial?2.147:1.96)
  if(h<1.918||half<w*.5+.133)return wing(b,e,p,a,low,bottom,cap,l,r)
  const inner=Math.min(h-.197,s.tall||s.hotel?2.951:2.517)
  const letters=t-l-half>2.748&&!s.hotel&&s.tall
  const left=Math.max(l,t-half-(letters?2.254:.558)),right=Math.min(r,t+half+.558)
  wing(b,e,p,a,low,bottom,cap,l,left)
  block(b,p,left,t-half,bottom,cap)
  block(b,p,t+half,right,bottom,cap)
  wing(b,e,p,a,low,bottom,cap,right,r)
  b.at(t,y,0,0,()=>{
    block(b,p,-half,half,bottom-y,0)
    const wall=depthLimit(b,m,door,half,inner,a.lobby.path)
    entranceHall(b,p,half,inner,wall.depth,wall.rise)
    leaves(b,s,w,half,inner)
    hood(b,p,a,half,inner,h)
    jamb(b,p,-1,half,t-l,h,a.lobby.title&&number)
    jamb(b,p,1,half,r-t,h,number)
    if(letters){
      const x=-half-1.393
      mailboxes(b,x,.768,.094,1.303,7,4,s.metal)
    }
  })
}

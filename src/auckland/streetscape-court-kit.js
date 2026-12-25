// Field dimensions and hardware conventions used for the fitted frames.
// https://www.itftennis.com/media/7221/2026-rules-of-tennis-english.pdf
// https://netball.sport/wp-content/uploads/2024/01/World-Netball-Rules-Book-2024.pdf
// https://www.fivb.com/wp-content/uploads/2025/01/FIVB-Volleyball_Rules2025_2028-EN-v05.pdf
// https://assets.fiba.basketball/image/upload/documents-corporate-fiba-official-rules-2024-v10a.pdf
// School combination goals: https://www.stratasports.co.nz/product/primary-reversible-basketball-netball-tower/
import {enclosureParts,buildEnclosure} from './streetscape-court-wire.js'
import {greenShades,shadeFrame} from './streetscape-green-shades.js'
import {groundAt} from './streetscape-height.js'
import {basket} from './streetscape-plaza.js'
import {greenCaps} from './streetscape-green-survey.js'
import {courts,courtPosition,greenAttachment,playingSize,TENNIS,NETBALL,BASKET,VOLLEY,SINGLE,BOWLS,PAINT_ONLY} from './streetscape-courts.js'

const white=0xd4d6cf,steel=0x8d9692,black=0x263737
const road=r=>!(r.flags&6)&&(r.k<=14||r.k===16||r.k===17||r.k===21)
// landMesh keeps the playing surface on the raised parcel plane.
const plateLift=.132
const plate=(b,q,u,v)=>groundAt(b,...courtPosition(q,u,v))+plateLift

function clear(b,q,u,v,r=.19){
  const [x,z]=courtPosition(q,u,v)
  const w=b.region
  return !w.blocked(x,z,r)&&!w.roadAt(x,z,r,road)
}
function distanceToPitch(q,x,z){
  const side=Math.abs((z-q.z)*q.tx-(x-q.x)*q.tz)
  const end=Math.abs((x-q.x)*q.tx+(z-q.z)*q.tz)
  return Math.max(side-q.width*.5,end-q.length*.5)
}

function netPlan(b,q,sport){
  const tennis=sport===TENNIS
  const side=playingSize(q,sport)[1]
  let half=side+(tennis?.914:.726)
  // Several small clubs have two adjoining courts sharing almost the
  // entire side run-off. Shorten a pole offset if an adjoining court or
  // clubhouse wall would otherwise leave no gap at the end of the net.
  const neighbours=[...courts(b.region,q.x,q.z,half+1)].filter(p=>p.id!==q.id)
  for(const p of neighbours){
    if(p.kind&(BASKET|NETBALL)||Math.abs(p.tx*q.tx+p.tz*q.tz)<.943)continue
    const dx=p.x-q.x,dz=p.z-q.z
    if(Math.abs(dx*q.tx+dz*q.tz)>2.45)continue
    const across=Math.abs(dz*q.tx-dx*q.tz)
    half=Math.min(half,across*.5-.173)
  }
  const fits=d=>{
    const [x,z]=courtPosition(q,0,d)
    return clear(b,q,0,d,.202)&&!neighbours.some(p=>distanceToPitch(p,x,z)<.327)
  }
  for(;half>side+.212;half-=.153)if(fits(-half)&&fits(half))break
  if(half<=side+.212)return
  const a=plate(b,q,0,-half),c=plate(b,q,0,half),centre=plate(b,q,0,0)
  if(Math.abs(a-c)>.536||Math.abs((a+c)*.5-centre)>.315)return
  const count=Math.ceil(half/.314)
  for(let i=1;i<count;i++){
    const t=i/count,u=(2*t-1)*half
    if(!clear(b,q,0,u,.112)||Math.abs((1-t)*a+t*c-plate(b,q,0,u))>.322)return
  }
  return {q,half,a,c,centre,tennis,net:true}
}
function endPlan(b,q,side){
  const basketball=!!(q.kind&BASKET)
  const [l]=playingSize(q,basketball?BASKET:NETBALL)
  const post=basketball?-.388:.036
  const u=(l-post)*side
  const [x,z]=courtPosition(q,u,0)
  if(!clear(b,q,u,0,.328)||!clear(b,q,l*side,0,.161))return
  if(basketball)for(const v of [-.889,0,.889])if(!clear(b,q,(l-1.175)*side,v,.192))return
  const base=groundAt(b,x,z)+plateLift
  if(Math.abs(base-plate(b,q,l*side,0))>.278)return
  const [ax,az]=courtPosition(q,l*side,0)
  // Two school courts can meet end to end. If the two supports coincide,
  // use one physical post with opposed brackets rather than two masts.
  let shared=false
  for(const p of courts(b.region,x,z,.31)){
    if(p.id===q.id||!(p.kind&(BASKET|NETBALL))||!!(p.kind&BASKET)!==basketball)continue
    const dot=side*(q.tx*p.tx+q.tz*p.tz)
    if(Math.abs(dot)<.976||p.kind&SINGLE&&dot>0)continue
    const length=playingSize(p,basketball?BASKET:NETBALL)[0]
    const [u,v]=courtPosition(p,-Math.sign(dot)*(length-post),0)
    if((u-x)**2+(v-z)**2>.274**2)continue
    if(p.id<q.id)return
    shared=true
  }
  const combo=!shared&&basketball&&q.kind&NETBALL&&clear(b,q,(l+.793)*side,0,.244)
  return {q,x,z,u,ax,az,side,base,basketball,combo,shared}
}

export function* courtKits(b,withBanks=false){
  for(const q of courts(b.region,b.cx,b.cz,b.size*.5+1.8)){
    if(withBanks&&q.kind&TENNIS)yield* enclosureParts(b,q)
    if(q.kind&PAINT_ONLY)continue
    if(q.kind&(BASKET|NETBALL)){
      for(const side of q.kind&SINGLE?[1]:[-1,1]){
        const [l]=playingSize(q,q.kind&BASKET?BASKET:NETBALL)
        const x=q.x+q.tx*side*(l+(q.kind&BASKET?.388:-.036))
        const z=q.z+q.tz*side*(l+(q.kind&BASKET?.388:-.036))
        if(!b.covers(x,z))continue
        const kit=endPlan(b,q,side)
        if(kit)yield kit
      }
    }else if(q.kind===BOWLS){
      if(withBanks){
        if(q.rim&&b.covers(q.x,q.z))yield {q,bank:true}
        yield* greenShades(b,q)
      }
    }else if(q.kind&(TENNIS|VOLLEY)&&b.covers(q.x,q.z)){
      const kit=netPlan(b,q,q.kind&TENNIS?TENNIS:VOLLEY)
      if(kit)yield kit
    }
  }
}

function standard(b,combo=false){
  const fine=!b.level
  if(!combo){
    b.pipe([0,-.123,.036],[0,3.068,.036],.044,steel,'metal',.041,b.level?6:10)
    b.pipe([0,-.087,.036],[0,.101,.036],.113,0x75756b,'kerb',.105,8)
    b.hit(0,.036,.164,.18)
    const hue=0x315b66
    if(fine){
      b.pipe([0,.037,.036],[0,1.963,.036],.079,hue,'paint',.079,9)
      for(const y of [.146,.94,1.867])b.pipe([0,y,.036],[0,y+.038,.036],.081,black,'paint',.081,9)
    }
  }
  if(b.level===2)return
  const colour=0x8b3430,reach=.423
  const at=(a,h,r)=>[r*Math.cos(a),h,reach+r*Math.sin(a)]
  const n=fine?22:12
  for(let j=0;j<n;j++)b.pipe(at(j*2*Math.PI/n,3.043,.1975),
    at((j+1)*2*Math.PI/n,3.043,.1975),.0075,colour,'metal',.0075,4,false)
  b.box(0,3.043,.143,.027,.018,.188,colour,'metal')
  b.box(0,3.018,.085,.063,.072,.026,steel,'metal')
  if(!fine)return
  for(let j=0;j<10;j++)for(let k=0;k<3;k++)for(const sign of [-1,1]){
    const a=(j+.5*(k%2))*.2*Math.PI
    const r=k=>.116+.082*(1-k/3)**2
    b.pipe(at(a,3.043-.137*k,r(k)),at(a+sign*Math.PI*.1,3.043-.137*(k+1),r(k+1)),.0034,white,'paint',.0034,3,false)
  }
}

function courtNet(b,kit){
  const {q,a,c,centre,half,tennis}=kit
  const height=tennis?1.07:2.37
  const edge=tennis?.914:2.31,depth=tennis?.903:1
  const frame=tennis?0x294335:0x28476b
  const top=t=>centre+edge+(t<0?a-centre:c-centre)*Math.abs(t)+(height-edge)*t*t
  const count=b.level===2?4:b.level?9:18
  const tape=tennis?.057:.068
  b.at(q.x,0,q.z,Math.atan2(-q.tx,-q.tz),()=>{
    for(const sign of [-1,1]){
      const x=sign*half,y=sign<0?a:c
      if(b.level)b.box(x,y+height*.491,0,.069,height+.091,.069,frame)
      else{
        b.pipe([x,y-.08,0],[x,y+height+.059,0],.046,frame,'metal',.044,9)
        b.pipe([x,y+height+.049,0],[x,y+height+.076,0],.05,steel,'metal',.044,8)
        b.pipe([x,y-.143,0],[x,y+.054,0],.088,steel,'metal',.086,8)
        b.box(x,y+height-.064,.052,.094,.095,.034,steel,'metal')
        if(sign>0){
          b.box(x,y+height-.245,.012,.123,.143,.134,frame,'metal')
          b.pipe([x,y+height-.244,.091],[x,y+height-.244,.147],.036,steel,'metal')
          b.line(x,y+height-.244,.147,x+.075,y+height-.407,.147,.023,.019,steel,'metal')
          b.pipe([x+.075,y+height-.407,.147],[x+.075,y+height-.407,.239],.018,black)
        }
      }
    }
    let x=-half,y=top(-1),low=tennis?a+.025:y-depth
    for(let j=1;j<=count;j++){
      const t=2*j/count-1,u=t*half,v=top(t)
      const base=tennis?plate(b,q,0,u)+.025:v-depth
      const offset=tennis?0:16
      if(b.level===2)b.face('far',white,[x,y-tape,0],[u,v-tape,0],[u,v,0],[x,y,0])
      else{
        b.line(x,y-tape*.5,0,u,v-tape*.5,0,tape,.019,white)
        b.line(x,low,0,u,base,0,.024,.022,black)
        b.face('twine',black,[x,low,0],[u,base,0],[u,v-tape,0],[x,y-tape,0],
          [x,offset,u,offset,u,offset+v-tape-base,x,offset+y-tape-low])
      }
      x=u;y=v;low=base
    }
    if(tennis){
      b.box(0,centre+.457,0,.049,.925,.028,white)
      b.hit(0,0,half*2,.126)
    }else for(const sign of [-1,1])b.hit(sign*half,0,.16,.16)
  })
}
// Model a low bank only along sides with a verified outer strip.
// World Bowls, Performance Standards for Flat Green Bowls Surfaces,
// The Ditch / The Bank. The 23 cm step is traversable on foot.
function greenBanks(b,q){
  const corners=[[1,-1],[1,1],[-1,1],[-1,-1]]
  const cap=greenAttachment(q,greenCaps)
  // Terrain and fixtures can advance independently. Both grades
  // constrain a surveyed cap so it stays fixed during that transition.
  const other=cap==null?null:Object.assign(Object.create(b),{level:b.level?0:1})
  const side=i=>q.rim>>(2*(i&3))&3
  const colours=[0,0x404d47,0x8d9085,0x255f62]
  const tops=[0,0x717970,0xbab9ae,0x408281]
  for(let i=0;i<4;i++){
    const tone=side(i)
    if(!tone)continue
    const [ax,az]=corners[i],[bx,bz]=corners[(i+1)&3]
    const n=Math.ceil((i%2?q.length:q.width)/(cap!=null?4/3:b.level?4:1.94))
    const section=t=>{
      const u=ax+(bx-ax)*t,v=az+(bz-az)*t
      const at=d=>courtPosition(q,u*(q.left-d),v*(q.back-d))
      const [x,z]=at(.16),[X,Z]=at(0)
      const h=groundAt(b,(x+X)*.5,(z+Z)*.5)
      let base=h-.12,top=h+.23
      if(other){
        // The terrain may already carry some of the rise. Allow
        // for interpolation across the section and both edges.
        const a=groundAt(other,(x+X)*.5,(z+Z)*.5)
        base=Math.min(h,a)-.12
        const high=Math.max(h,a,groundAt(b,x,z),groundAt(b,X,Z),groundAt(other,x,z),groundAt(other,X,Z))
        top=plateLift+Math.max(cap*.01,high+.09)
      }
      return [[x,base,z],[x,top,z],[X,top,Z],[X,base,Z]]
    }
    let a=section(0)
    if(!side(i-1))b.face('paint',colours[tone],...a)
    for(let j=1;j<=n;j++){
      const c=section(j/n)
      b.face('paint',colours[tone],a[0],c[0],c[1],a[1],null,[.47,.47,1,1])
      b.face('paint',tops[tone],a[1],c[1],c[2],a[2])
      b.face('paint',colours[tone],a[2],c[2],c[3],a[3],null,[1,1,.56,.56])
      a=c
    }
    if(!side(i+1))b.face('paint',colours[tone],...a.reverse())
  }
}

export function sportsGrounds(b){
  for(const kit of courtKits(b,true)){
    if(kit.enclosure){buildEnclosure(b,kit.enclosure,plateLift);continue}
    if(kit.cover){shadeFrame(b,kit.cover,plateLift);continue}
    if(kit.bank){greenBanks(b,kit.q);continue}
    if(kit.net){courtNet(b,kit);continue}
    const {q,ax,az,side,base,basketball,combo,shared}=kit
    const angle=Math.atan2(-q.tx*side,-q.tz*side)
    b.at(ax,base,az,angle,()=>{
      if(basketball){
        basket(b,true)
        if(shared)b.at(0,0,-.776,Math.PI,()=>basket(b,true,true))
        else if(combo&&!b.level)b.at(0,0,-.392,Math.PI,()=>standard(b,true))
      }else{
        standard(b)
        if(shared)b.at(0,0,.072,Math.PI,()=>standard(b,true))
      }
    })
  }
}

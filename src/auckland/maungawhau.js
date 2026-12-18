import {tihiGarden} from './maungawhau-garden.js'
import {tihiSite,tihiDecks} from './maungawhau-level.js'
import {sections} from './maungawhau-survey.js'
import {shade} from '../mesh.js'

const steel=0x443531,rust=0x63392c,dark=0x362924
const lift=([x,y,z],h)=>[x,y+h,z]
const lerp=(a,b,t,h=0)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+h,a[2]+(b[2]-a[2])*t]
const dist=(p,q)=>Math.hypot(p[0]-q[0],p[2]-q[2])
const midpoint=(a,b)=>lerp(a,b,.5)

function edge(b,p,q,height,col){
  if(dist(p,q)<.003)return
  b.face('lookoutRail',col,p,q,lift(q,-height),lift(p,-height),null,[.94,.94,.56,.56])
}

// Expand only the load-bearing frame and fixings in walking range.
// Exposed heads are blackened steel, below the walking plane.
function frame(b,e){
  const {a,b:q,c,d,n,length,finish}=e
  const thickness=finish?.069:.046
  for(const [p,r]of [[a,q],[d,c]]){
    edge(b,p,r,thickness,finish?rust:0x89715e)
    if(b.level<2&&!n){
      edge(b,lift(p,-thickness),lift(r,-thickness),.146,steel)
      if(!b.level&&dist(p,r)>.12)b.line(...lift(p,-.009),...lift(r,-.009),.022,.019,steel,'lookoutRail')
    }
  }
  if(b.level||n)return
  const gaps=Math.max(1,Math.ceil(length/2.21))
  for(let i=0;i<gaps;i++){
    const t=(i+.29)/gaps,p=lerp(a,q,t,-.163),r=lerp(d,c,t,-.163)
    const w=dist(p,r)
    if(w<.4)continue
    b.line(...p,...r,.119,.072,dark,'lookoutRail')
    const legs=Math.max(2,Math.ceil(w/2.09))
    for(let j=0;j<legs;j++){
      const h=lerp(p,r,.11+.78*j/(legs-1))
      const bed=Math.min(h[1]-.146,b.ground(h[0],h[2])-.19)
      b.pipe([h[0],bed,h[2]],h,.04,dark,'lookoutRail',.04,5,false)
      b.box(h[0],h[1]-.081,h[2],.105,.095,.088,steel,'lookoutRail')
    }
  }
}

function tread(b,e){
  const {a,b:q,c,d,n,rise,finish}=e
  const p=rise>0?a:q,r=rise>0?d:c
  // Open risers between the twin weathering-steel stringers.
  const h=finish?.061:.047
  edge(b,p,r,h,finish?steel:0x66584f)
  edge(b,rise>0?q:a,rise>0?c:d,h,finish?steel:0x64574d)
  if(b.level<2){
    for(const side of [.159,.841]){
      const start=lerp(a,d,side,-.192-rise*.5),end=lerp(q,c,side,-.192+rise*.5)
      b.line(...start,...end,.133,.082,0x583327,'lookoutRail')
      b.line(...lerp(start,end,.5),...lerp(start,end,.5,.143),.104,.095,dark,'lookoutRail')
    }
  }
  if(b.level<2){
    b.line(...lift(p,-.013),...lift(r,-.013),.028,.014,finish?0x714432:0x8a786b,'lookoutRail')
    if(!b.level){
      for(const x of [.079,.92]){
        const pin=lerp(lerp(p,r,x),lerp(rise>0?q:a,rise>0?c:d,x),.184,.002)
        b.disc(...pin,.009,0x342922,'lookoutRail',5)
      }
    }
  }
}

function surface(b,e){
  const {a,b:q,c,d,n,finish,station,route}=e
  // A flat timber plane has grain across the path, even on bends.
  // Keep UVs local, since the packed district buffers use Float16.
  const from=midpoint(a,d),to=midpoint(q,c)
  const len=dist(from,to)||1,tx=(to[0]-from[0])/len,tz=(to[2]-from[2])/len
  const s=station%(.1417*56)
  const uv=p=>[(p[0]-from[0])*tx+(p[2]-from[2])*tz+s,(p[0]-from[0])*tz-(p[2]-from[2])*tx]
  const material=['tihiDeck','tihiMesh','tidalConcrete','aggregate'][finish]
  const shadeScale=1+.037*Math.sin(a[0]*3.317+c[2]*.671)
  const colors=[route===1?0x85746a:0x978c83,route===1||route===2?0x704230:0x59352c,0xebe3d8,0x52545a]
  const tint=shade(colors[finish],shadeScale)
  const side=(q[2]-a[2])*(d[0]-a[0])-(q[0]-a[0])*(d[2]-a[2])
  const points=side>=0?[a,q,c,d]:[a,d,c,q]
  b.face(material,tint,...points,points.flatMap(uv),[.938,.969,.951,.944])
  if(finish<2){
    frame(b,e)
    if(n)tread(b,e)
  }else for(const [p,r]of [[a,q],[q,c],[c,d],[d,a]])
    edge(b,p,r,finish===2?.415:.267,finish===2?0x9e9081:0x625b54)
}

// Short burnished rails follow the stair flights only. The two
// overhangs and welded returns are tangent to the adjacent landings.
function rail(b,p,q,height=.899,tail=.247){
  const len=dist(p,q)
  if(len<.05)return
  const dx=(q[0]-p[0])/len,dz=(q[2]-p[2])/len
  const a=lift(p,height),c=lift(q,height)
  const pre=[a[0]-dx*tail,a[1],a[2]-dz*tail],end=[c[0]+dx*tail,c[1],c[2]+dz*tail]
  const tube=(l,r,w,col)=>b.line(...l,...r,w*2,w*1.81,col,'lookoutRail')
  const top=0x623a2a
  tube(a,c,.026,top)
  if(tail){
    tube(pre,a,.026,top)
    tube(c,end,.026,top)
  }
  for(const h of [pre,end]){
    const foot=lift(h,-height-.106)
    b.box(h[0],(h[1]+foot[1])*.5,h[2],.039,h[1]-foot[1],.048,top,'lookoutRail')
    if(!b.level){
      tube(lift(h,-height-.037),lift(h,-height+.047),.032,steel)
      tube(lift(h,-.019),h,.027,top)
    }
  }
  if(len>2.32)tube(lerp(p,q,.51,-.11),lerp(a,c,.51),.021,dark)
  const m=midpoint(p,q)
  b.hit(m[0],m[2],len+2*tail,.054,Math.atan2(-dz,dx))
}

function flights(b){
  for(const [i,path]of sections.entries())for(let j=0;j<path.length-1;j++){
    const r=path[j],s=path[j+1]
    if(!r[6]||!b.covers((s[0]+r[0])*.5,(s[1]+r[1])*.5))continue
    const p=[r[0],r[4],r[1]],q=[s[0],s[4],s[1]]
    const c=[r[2],r[4],r[3]],d=[s[2],s[4],s[3]]
    // Brackets sit outside the stringer, preserving the full clear
    // width of the 1.2 m rim walkway at the landing returns.
    const start=.055/dist(p,c),end=.055/dist(q,d)
    if(i!==2)rail(b,lerp(p,c,-start),lerp(q,d,-end),.899,i===18?.071:.247)
    if(i!==1&&i!==5)rail(b,lerp(c,p,-start),lerp(d,q,-end))
  }
}

export function tihiWalk(b){
  if(!tihiSite(b.cx,b.cz,b.size*.5))return
  for(const e of tihiDecks){
    const {a,b:q,c,d}=e
    if(b.covers((a[0]+q[0]+c[0]+d[0])*.25,(a[2]+q[2]+c[2]+d[2])*.25))surface(b,e)
  }
  if(b.level<2)flights(b)
  tihiGarden(b,rail)
}

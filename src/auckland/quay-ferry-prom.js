import {aroundFlight} from './ferry-passenger-access.js'
import {plate} from './quay-ferry-signs.js'

const white=0xe4e6e2,warm=0xcaccc6,trim=0xaab2b1,steel=0x889391
const dark=0x26343a,blue=0x374e5d,yellow=0xe5b247,glass=0x223947
const point=(x,d,y)=>[x,y,-d]
const pipe=(b,a,c,r,col=trim)=>b.pipe(a,c,r,col,'marine',r,6,false)

// The larger boat has two real openings. The others have a single
// stair through the after end of the passenger cabin roof.
export function publicStairs(b,f){
  for(const [j,q] of f.decks.stairs.entries()){
    const {n,across,x,half,from,to,base,head}=q
    const a=to-from,h=head-base
    const p=(s,t,H)=>across?point(from+a*t,x+s*half,H):point(x+s*half,from+t*a,H)
    const edge=(s,t,y)=>p(s,t,base+h*t+y)
    const top=(s,t,y)=>p(s,t,head+y)
    for(const s of [-1,1]){
      if(b.level){
        b.line(...edge(s,0,-.121),...edge(s,1,-.121),.263,.083,steel,'marine')
        pipe(b,edge(s,0,.958),edge(s,1,.958),.034)
        pipe(b,top(s,0,1.072),top(s,1,1.072),.033)
        for(let i=0;i<=3;i++){
          pipe(b,edge(s,i/3,0),edge(s,i/3,.964),.024,steel)
          pipe(b,top(s,i/3,-.019),top(s,i/3,1.072),.026,steel)
        }
      }else{
        for(const y of [.309,.621,.861]){
          pipe(b,edge(s,0,y),edge(s,1,y),.013,steel)
          pipe(b,top(s,0,y),top(s,1,y),.015)
        }
        pipe(b,top(s,0,.043),top(s,1,.043),.039,steel)
      }
    }
    if(b.level){
      pipe(b,top(-1,0,1.072),top(1,0,1.072),.033)
      b.face('paint',steel,edge(-1,0,-.148),edge(1,0,-.148),edge(1,1,-.148),edge(-1,1,-.148))
      continue
    }
    for(const y of [.089,.321,.645,.879])pipe(b,top(-1,0,y),top(1,0,y),.018)
    const rise=h/n,run=Math.abs(a/n)
    const block=(t,y,w,H,d,col)=>b.box(...p(0,t,y),across?d:w,H,across?w:d,col,'marine')
    for(let i=0;i<n;i++){
      const t=(i+.5)/n,y=base+rise*(i+.5)
      block(t,y-rise*.5,half*1.982,rise,run+.004,steel)
      block(t,y+.005,half*1.879,.013,run*.524,0x4a5252)
      block(t-.367/n,y+.011,half*1.942,.021,.039,i%3?white:yellow)
    }
    for(const k of [0,1])block(k+(k?.141:-.141)/Math.abs(a),k?head+.006:base+.006,half*1.921,.015,.074,yellow)
    // Labels are on the inner handrail, clear of the walking opening.
    const sign=j?9:8
    const at=base+h*.245+.637
    if(across){
      const d=x+half,c=from+.245*a
      b.box(c,at,-d,.814,.197,.044,blue)
      plate(b,sign,c+.393,-d-.027,c-.393,-d-.027,at-.091,.178)
      const v=to+.478
      b.box(v,head+.722,-d,.814,.194,.044,blue)
      plate(b,10,v+.393,-d-.027,v-.393,-d-.027,head+.63,.178)
    }else{
      const s=x>0?-1:1,u=x+s*half,d=from+.245*a
      b.box(u,at,-d,.044,.197,.814,blue)
      plate(b,sign,u+.027*s,-d+.393*s,u+.027*s,-d-.393*s,at-.091,.178)
      const t=to-.421*s
      b.box(u,head+.724,-t,.044,.193,.814,blue)
      plate(b,j?8:10,u+.027*s,-t+.393*s,u+.027*s,-t-.393*s,head+.631,.178)
    }
  }
}

function carpet(b,l,r,a,d,y,col){
  b.face('landing',col,point(l,a,y),point(r,a,y),point(r,d,y),point(l,d,y),[l,a,r,a,r,d,l,d])
}
function upperCabin(b,f){
  const {span:w,deck:a,tail:d,mid:y,lights,lamp}=f.decks
  const h=f.h-.183,r=w-.096
  if(b.level){
    // Open central entry. Two small windows overlook the after deck.
    for(const s of [-1,1]){
      const u=s*(r+.718)*.5
      b.box(u,y+.468,-a,r-.718,.936,.134,white,'marine')
      b.box(u,y+h-.113,-a,r-.718,.226,.137,white,'marine')
      b.face('ferryGlass',glass,point(.717*s,a,y+.931),point(r*s,a,y+.931),
        point(r*s,a,y+h-.217),point(.717*s,a,y+h-.217))
      for(const x of [.717,r,.428*r+.361])b.box(x*s,y+.903,-a,.085,1.809,.144,steel)
      b.box(.713*s,y+h*.5,-a,.098,h,.16,dark)
      b.face('marine',white,point(s*r,a,y-.016),point(s*w,a,y-.016),
        point(s*(w-.129),a+.237*(f.h-.174),y+h),point(s*r,a,y+h))
    }
    b.box(0,y+1.926,-a,1.439,.145,.214,warm)
    b.box(0,y+1.924,-a+.109,1.143,.143,.035,blue)
    b.box(0,y+1.924,-a-.109,.593,.136,.034,0x21634e)
    b.box(0,y+.018,-a,1.42,.039,.233,steel,'marine')
    b.box(0,y+h*.5,-d+.126,2*r,h,.123,warm)
    b.box(0,y+1,-d+.197,1.034,1.994,.051,blue)
    carpet(b,-r,r,a+.09,d-.171,y,0x4f5d64)
    return
  }
  plate(b,11,-.557,-a+.132,.557,-a+.132,y+1.866,.122)
  plate(b,2,.286,-a-.131,-.286,-a-.131,y+1.864,.122)
  plate(b,6,-.382,-d+.227,.382,-d+.227,y+1.441,.178)
  b.box(.372,y+1.01,-d+.251,.171,.047,.044,trim,'marine')
  for(const s of [-1,1]){
    const x=s*.724
    b.box(x,y+.012,-(a+d)*.5,.027,.019,d-a-.257,trim)
    pipe(b,point(x,a-.161,y+.787),point(x,a-.161,y+1.332),.027)
    b.box(s*.939,y+lamp+.061,-(a+d)*.5,.276,.094,d-a-.19,trim)
    for(const k of lights){
      b.box(.939*s,y+lamp,-k,.143,.036,1.07,0xe7e4db,'archLantern')
      const u=.871*s
      pipe(b,point(u,k,y+.012),point(u,k,y+lamp),.021)
      pipe(b,point(u,k,y+.015),point(u,k,y+.103),.047,steel)
    }
    for(const x of [1.437,2.248]){
      b.box(s*x,y+1.313,-d+.202,.638,.561,.094,steel)
      b.box(s*x,y+1.313,-d+.254,.563,.505,.054,white)
      for(let j=0;j<5;j++)b.box(s*x,y+1.198+j*.052,-d+.284,.417,.014,.012,steel)
      b.box(s*x,y+1.478,-d+.284,.472,.057,.012,s>0?0x317566:0x994f35)
    }
  }
  // Flush tray joints, infill over the diffuser tracks and circular
  // vents give the low ceiling relief without reducing headroom.
  const ceiling=y+lamp+.057
  for(const [i,k] of lights.entries()){
    b.box(0,ceiling,-k,2*r-.118,.017,.036,trim)
    if(i%2)continue
    const vent=k-.454
    b.box(0,ceiling-.014,-vent,.528,.048,.306,trim)
    pipe(b,point(0,vent,ceiling-.053),point(0,vent,ceiling-.034),.104,steel)
    pipe(b,point(0,vent,ceiling-.061),point(0,vent,ceiling-.046),.081,white)
    for(const x of [-.19,.19])b.box(x,ceiling-.039,-vent,.026,.011,.184,dark)
  }
}

// Aluminium benches with open slatted backs on the sun deck. The
// inboard rail returns below the seat instead of ending in mid-air.
function slats(b,q,y){
  const {u,d,n}=q,w=n*.243
  const p=(x,h,r=0)=>point(u+x,d-.196-(h-.421)*.182+r,y+h)
  for(const x of [-w+.132,w-.132]){
    b.line(...p(x,.006,.016),...p(x,.986),.05,.044,trim,'marine')
    b.line(...p(x,.017,.31),...p(x,.4,.403),.043,.048,trim,'marine')
    b.line(...p(x,.39),...p(x,.39,.421),.041,.048,steel,'marine')
    b.box(u+x,y+.022,-d-.026,.102,.044,.388,steel,'marine')
  }
  for(const x of [-w+.036,w-.036]){
    b.line(...p(x,.403),...p(x,.976),.041,.033,trim,'marine')
    b.line(...p(x,.701),...p(x,.701,.363),.034,.043,trim,'marine')
    b.line(...p(x,.701,.363),...p(x,.412,.307),.034,.031,steel,'marine')
  }
  for(let k=0;k<4;k++){
    const h=.539+k*.119
    b.face('marine',k%2?warm:trim,p(-w,h),p(w,h),p(w,h+.086),p(-w,h+.086),null,[.807,.812,1,1])
    b.face('marine',trim,p(-w,h+.086),p(w,h+.086),p(w,h+.086,.033),p(-w,h+.086,.033))
    b.box(u,y+.429,-d+.13-k*.106,2*w,.041,.093,warm,'marine')
  }
  b.box(u,y+.996,-d+.299,2*w,.042,.041,trim,'marine')
}

export function promenadeDeck(b,f,bench,rail){
  const {mid,top,deck,tail,span,stairs,chairs}=f.decks
  upperCabin(b,f)
  if(b.level){
    aroundFlight(stairs[0],-span,span,1.219,deck-.061,(l,r,a,d)=>carpet(b,l,r,a,d,mid,0x818887))
    if(f.big){
      aroundFlight(stairs[1],-f.w+.076,f.w-.076,1.518,deck,(l,r,a,d)=>{
        b.box((l+r)*.5,top-.083,-(a+d)*.5,r-l,.145,d-a,white,'marine')
      })
      aroundFlight(stairs[1],-span,span,1.521,tail-.329,(l,r,a,d)=>carpet(b,l,r,a,d,top,0x848b89))
    }
  }else{
    for(const q of chairs){
      const y=q.level===2?top:mid
      if(q.level===2){slats(b,q,y);continue}
      const col=q.inside?0x315977:0x315c76
      bench(b,q.u,q.d,y,q.n,col,q.inside)
      b.box(q.u,y+.012,-q.d,.426*q.n,.019,.328,q.inside?0x3c4446:0x575e60)
    }
    if(f.big){
      for(const k of [2.611,4.653])for(const s of [-1,1]){
        b.box(.948*s,mid+2.101,-k,.161,.059,1.05,steel)
        b.box(.948*s,mid+2.069,-k,.112,.021,.987,white,'archLantern')
      }
    }
  }
  if(f.big)rail(b,-span,tail-.375,span,tail-.375,top)
}

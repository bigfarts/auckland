// Smaller pieces found around an occupied house. Reserve a clear service
// strip before placing equipment. All heights are measured from the grade
// at the fitting, including on the low side of a split-level house.
import {shade} from '../mesh.js'
import {noise,within} from './world.js'
import {bead} from './architecture-panelling.js'
import {recess} from './architecture-recess.js'
import {wallBlocked} from './architecture-opening-clearance.js'
import {measuredStems} from './vegetation-sites.js'
import {trunkSize} from './vegetation-species.js'

const nickel=0x8a908d,black=0x2b3031,cream=0xe1ded4
const cabinet=[0xd5d3cc,0xc4c3b9,0xe5e6e1,0x969993,0xc9c6bb]

// A party wall can be shared by two separate surveyed row houses. Keep
// the lower part solid where occupied on both sides. The upper storey of
// the taller building remains free to open onto the roof of the neighbour.
export function partyLevel(e,neighbours){
  if(!neighbours||e.w<1.033)return null
  let top=Infinity
  for(const a of [0,-.37,.37]){
    const x=e.cx+e.nz*a*e.w+e.nx*.291,z=e.cz-e.nx*a*e.w+e.nz*.291
    let wall=null
    for(const h of neighbours){
      if(x<h.a||x>h.c||z<h.b||z>h.d)continue
      if(!within(h.ring,x-h.x,z-h.z,.1)||h.holes?.some(q=>within(q,x-h.x,z-h.z,.1)))continue
      wall=Math.max(wall??-Infinity,h.top)
    }
    if(wall==null)return null
    top=Math.min(top,wall)
  }
  return top
}

function meter(b,p,x,y,base,head){
  const finish=cabinet[p.salt%cabinet.length]
  const a=y-.263,c=y+.251,l=x-.214,r=x+.214
  recess(b,p.receiver,x,y,.442,.538,.132,.413)
  bead(b,l,r,a,c,.008,.112,shade(finish,.696))
  bead(b,l+.014,r-.014,a+.017,c-.016,.114,.132,finish)
  bead(b,l-.009,r+.009,c-.021,c+.016,.008,.168,finish)
  const front=(l,r,a,c,z,tint)=>b.face('paint',tint,[l,a,z],[r,a,z],[r,c,z],[l,c,z])
  front(x-.087,x+.087,y+.021,y+.134,.133,black)
  front(x-.078,x+.078,y+.031,y+.124,.136,0x405051)
  front(x-.061,x+.064,y+.061,y+.094,.138,0x8c9991)
  for(const v of [a+.081,c-.107])bead(b,l+.027,l+.039,v-.021,v+.021,.129,.142,nickel)
  bead(b,r-.051,r-.02,y-.034,y+.033,.119,.15,black)
  for(let j=0;j<4;j++)front(x-.094,x+.093,a+.063+j*.021,a+.071+j*.021,.136,0x7c807c)
  const pipe=p.salt%3!==2
  const low=pipe?base-.153:c,high=pipe?a:head-.069
  if(high>low+.186){
    const u=x-.114
    bead(b,u-.024,u+.024,low,high,.023,.076,shade(finish,.765))
    for(let d=low+.25;d<high-.105;d+=1.062)bead(b,u-.039,u+.039,d,d+.025,.018,.088,nickel)
  }
}

// Heat pumps need a clear mounting pad, including at the corner of a
// stepped foundation. The ground-level fan must also clear the trunk's
// low branches. Reuse the same coarse pass for all homes on a block.
const serviceTrees=new WeakMap()
function freePad(b,e,x){
  let trees=serviceTrees.get(b)
  if(!trees){
    const raw=Array.from(b.region.trees(b.cx,b.cz,b.size*.5+20))
    trees=measuredStems(b,20,raw)
    serviceTrees.set(b,trees)
  }
  for(const t of trees){
    const dx=t.x-e.cx,dz=t.z-e.cz
    const along=Math.abs(dx*e.nz-dz*e.nx-x)
    if(along>1.86)continue
    const out=dx*e.nx+dz*e.nz
    if(out<-.25||out>1.82)continue
    const clearance=Math.min(1.33,.203+Math.max(t.rx,t.rz)*trunkSize(t))
    if(Math.max(0,along-.5)**2+Math.max(0,out-.474)**2<clearance**2)return false
  }
  return true
}

function condenser(b,p,x,y,raised){
  const col=cabinet[(p.salt+1)%cabinet.length]
  const l=x-.429,r=x+.423,a=y+.089,c=y+.664
  const glass=0x646a63
  recess(b,p.receiver,x,y+.398,1.067,.693,.439,.682)
  b.box(x,y+.373,.264,.853,.578,.309,col,'paint',.671)
  // Return grilles on the side and a recessed fan at the front. The
  // fan shader also runs on large ventilation equipment on city roofs.
  b.face('ventilation',col,[l,a,.423],[l+.582,a,.423],[l+.582,c,.423],[l,c,.423],
    [0,0,1,0,1,1,0,1])
  for(const s of [-1,1]){
    const t=x+s*.43,u=s<0?.118:.391,v=s<0?.391:.118
    b.face('ventilation',col,[t,a,u],[t,a,v],[t,c,v],[t,c,u],[0,32,2,32,2,33,0,33])
  }
  bead(b,r-.24,r-.22,a+.006,c-.008,.414,.426,nickel)
  bead(b,r-.184,r-.061,c-.133,c-.078,.415,.428,0x3f6677)
  bead(b,r-.155,r-.051,a+.056,a+.149,.415,.428,cream)
  b.box(x,y+.669,.261,.873,.033,.333,col)
  if(!raised)b.box(x,y-.038,.253,.989,.186,.478,0x98998f,'plaster',.461)
  for(const s of [-1,1]){
    const t=x+s*.291
    b.box(t,y+.067,.249,.096,.067,.38,glass)
    if(!raised)continue
    b.box(t,y+.062,.234,.059,.051,.458,nickel)
    b.box(t,y+.346,.063,.086,.823,.074,nickel)
    b.line(t,y-.181,.052,t,y+.043,.397,.047,.044,nickel)
  }
  const duct=r+.077
  b.box(duct,y+.617,.068,.106,1.011,.106,col,'paint',.816)
  b.box(duct,y+1.103,.084,.129,.107,.142,col)
  b.line(r-.046,y+.229,.266,duct,y+.204,.146,.054,.066,col)
  b.hit(x,.236,.998,.472)
}

function tap(b,p,x,y){
  const iron=0x737365,bronze=0x887248
  const edge=p.salt%2?0x45644b:0x425352
  recess(b,p.receiver,x,y,.399,.474,.177,.463)
  b.pipe([x,y+.049,.032],[x,y+.051,.171],.028,bronze,'metal',.024,6)
  b.pipe([x,y+.071,.122],[x,y+.126,.122],.013,bronze,'metal',.012,6)
  b.box(x,y+.126,.122,.138,.025,.041,iron)
  b.box(x,y+.017,.177,.053,.077,.062,bronze)
  // Several turns of a coiled hose hang from a shallow metal hook.
  const z=.117
  b.box(x,y-.127,z-.026,.184,.057,.163,iron)
  const over=(t,r,d)=>[x+r*Math.sin(t),y-.342+r*Math.cos(t),d]
  for(let i=0;i<15;i++){
    const a=Math.PI*2*i/15,q=Math.PI*2*(i+1)/15
    const f=shade(edge,.78+.221*Math.cos(a))
    b.face('paint',f,over(a,.158,z+.034),over(q,.158,z+.034),over(q,.221,z+.034),over(a,.221,z+.034))
    b.face('paint',edge,over(q,.221,z+.034),over(q,.221,z-.044),over(a,.221,z-.044),over(a,.221,z+.034))
    b.face('paint',shade(edge,.71),over(a,.187,z+.037),over(q,.187,z+.037),
      over(q,.198,z+.037),over(a,.198,z+.037))
  }
  b.line(x,y-.007,.182,x+.187,y-.241,.138,.021,.023,edge)
  b.line(x-.181,y-.413,.129,x-.214,y-.604,.159,.021,.023,edge)
  b.box(x-.217,y-.621,.159,.032,.078,.043,0xd68a32)
}

function vent(b,p,x,y){
  recess(b,p.receiver,x,y,.217,.216,.124,.364)
  bead(b,x-.109,x+.109,y-.113,y+.107,.017,.079,p.trim)
  b.face('paint',black,[x-.087,y-.087,.083],[x+.087,y-.087,.083],
    [x+.087,y+.087,.083],[x-.087,y+.087,.083])
  for(let j=-2;j<=2;j++){
    const h=y+.036*j
    b.face('paint',p.trim,[x-.091,h-.013,.106],[x+.091,h-.013,.106],
      [x+.091,h+.012,.083],[x-.091,h+.012,.083])
  }
}

export function domesticFittings(b,e,p,layout,plan,grade,head,street){
  if(street||b.level||p.shed||!layout?.front||e.w<1.946)return
  const {front,garage}=layout
  const source=e.surveyEdge??e
  const seed=noise(source.cx,source.cz,p.id+137)
  const side=e.nx*front.nx+e.nz*front.nz
  const toward=(e.cx-front.cx)*e.nz-(e.cz-front.cz)*e.nx
  const sign=toward<0?1:-1
  const behind=side<-.617
  const reach=e.w*.5
  if(!p.fitted)p.fitted={}
  const state=p.fitted
  const open=[]
  const intervals=[]
  for(const q of plan.windows){
    if(q.a>grade(q.x,.121)+2.744)continue
    intervals.push([q.l-.135,q.r+.135])
  }
  // Solid strips next to a window are preferred. Reserve the corners
  // for the rainwater pipes and stop service lines before the barge.
  let start=-reach+.264
  for(const [a,c] of intervals.sort((a,c)=>a[0]-c[0])){
    if(a>start+.369)open.push([start,a])
    start=Math.max(c,start)
  }
  if(start<reach-.627)open.push([start,reach-.258])
  if(sign>0)open.reverse()
  const clear=(x,z,r)=>{
    const u=e.cx+x*e.nz+e.nx*z,v=e.cz-x*e.nx+e.nz*z
    if(wallBlocked(b.region,e,u,v,Math.min(z-.074,r)))return false
    if(z>.3&&b.region.roadAt(u,v,.249,a=>a.k===21||a.k>=10&&a.k<=14))return false
    return !garage||Math.hypot(u-garage.x,v-garage.z)>garage.w*.5+.703
  }
  for(const [a,c] of open){
    const span=c-a
    const x=(a+c)*.5
    if(!clear(x,.318,.23))continue
    const ground=grade(x,.183)+.132
    const room=head-ground
    if(room<.988)continue
    if(!behind&&!state.meter&&span>.553&&room>2.078&&seed<.876){
      const u=span>1.147?(sign>0?c-.347:a+.347):x
      const base=grade(u,.164)+.132
      if(head-base>2.036&&clear(u,.266,.164)){
        meter(b,p,u,base+1.413,base,head)
        state.meter=true
        continue
      }
    }
    if(!state.pump&&span>1.183&&room>1.636&&p.salt%9<5&&clear(x,.869,.592)){
      // If the centre is occupied, try both ends of this blank wall
      // before passing the unit along to the next suitable bay.
      let u=x
      if(!freePad(b,e,u)){
        u=span>1.574?[c-.619,a+.619].find(w=>clear(w,.869,.592)&&
          clear(w,.318,.23)&&freePad(b,e,w)):undefined
        if(u===undefined)continue
      }
      const low=grade(u-.512,.438)+.132,high=grade(u+.512,.438)+.132
      const centre=u===x?ground:grade(u,.183)+.132
      const h=Math.max(low,high,centre)
      const raised=(h-Math.min(low,high,centre)>.117||p.salt%5===3)
      const base=h+(raised?.414:.031)
      if(base+1.312<head){
        condenser(b,p,u,base,raised)
        state.pump=true
        continue
      }
    }
    if(!state.tap&&span>.521&&seed>.168&&p.salt%3===1){
      tap(b,p,x,ground+.829)
      state.tap=true
      continue
    }
    if(!state.vent&&span>.446&&room>2.411&&p.salt%7!==3){
      vent(b,p,x,ground+2.144)
      state.vent=true
    }
  }
}

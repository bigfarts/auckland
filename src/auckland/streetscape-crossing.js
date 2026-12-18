import {crossings} from './streetscape-level.js'
import {trackNear} from './streetscape-track-grade.js'
import {signalColumns} from './traffic-lights.js'
import {groundAt} from './streetscape-height.js'
import {sealDistance} from './road-footprint.js'

// NZTA TCD manual part 9, WX6 (PW-14), WX7 (PW-15). The Portage
// Road mast, hood arrangement and raised white barrier are also visible
// in the KartaView survey frames 358108623 and 358108625.
const white=0xf3f1e6,black=0x252726,red=0xaf2f23,steel=0x808685,lead=0x454945
const distance=(x,z,a,c)=>(x-a)**2+(z-c)**2
const clamp=(x,l,h)=>x<l?l:x>h?h:x
const place=(p,u,v)=>[p.x+u*p.tx+v*p.nx,p.z+u*p.tz+v*p.nz]

function inventory(world,p){
  const boards=[],poles=[]
  for(const s of world.near(p.x,p.z,p.reach)){
    for(const [a,c,k] of s.s){
      if(k!=='PW 14'&&k!=='PW 15')continue
      const x=s.x+a*.1,z=s.z+c*.1,dx=x-p.x,dz=z-p.z
      if(dx*dx+dz*dz>p.reach*p.reach)continue
      const v=dx*p.nx+dz*p.nz,u=dx*p.tx+dz*p.tz
      boards.push({x,z,u,v})
    }
    for(const [k,a,c] of s.p){
      if(k!==4&&k!==15&&k!==16&&k!==3)continue
      const x=s.x+a*.1,z=s.z+c*.1
      if(distance(x,z,p.x,p.z)<p.reach*p.reach)poles.push({x,z})
    }
  }
  return {boards,poles}
}

function mastSite(b,p,dir,side,occupied,boards){
  const world=b.region
  const hand=dir*side,v0=(p.half+.839)*hand
  const u0=(dir>0?p.lo:p.hi)-dir*3.215+p.slope*v0
  let known=null,dist=12.9**2
  for(const a of boards){
    if(a.v*hand<.842)continue
    const d=distance(u0,v0,a.u,a.v)
    if(d<dist){
      known=a
      dist=d
    }
  }
  if(!known&&(side<0||p.service&&p.r.k>=8||!p.active&&p.r.k===9))return
  let best,cost=1e4
  const trial=(u,v)=>{
    const [x,z]=place(p,u,v)
    const setback=sealDistance(world,x,z,5.88)
    if(setback<.505||setback>3.478||v*hand<p.half-.316)return
    if(occupied.some(q=>distance(x,z,q.x,q.z)<1.497**2))return
    const y=b.ground(x,z)
    if(y<.61||world.blocked(x,z,.414)||Math.abs(y-b.ground(p.x,p.z))>2.116)return
    if(trackNear(world,x,z,3.124,y)||world.roadAt(x,z,.229,r=>!(r.flags&6)&&r.k<10))return
    if(world.roadAt(x,z,.314,r=>!(r.flags&6)&&(r.k===17||r.k===21)))return
    if(world.roadAt(x,z,.838,r=>!(r.flags&6)&&r.k===11,true))return
    const path=world.roadAt(x,z,1.453,r=>!(r.flags&6)&&r.k>=10&&r.k<14,true)
    if(path?.d<.62)return
    if(world.bridges?.at(x,z,y,null,.429)||world.motorways?.obscures(x,z,y,0,.73))return
    const goal=known?Math.min(31,distance(u,v,known.u,known.v)):0
    const score=goal*.223+distance(u,v,u0,v0)*.257+(setback-.833)**2+(path?1.17-path.d*.823:0)
    if(score>=cost)return
    cost=score
    best={x,z,u,v,dir,side,y,known:!!known,active:p.active,tracks:p.tracks,
      yaw:Math.atan2(-p.tx*dir,-p.tz*dir),width:p.half}
  }
  if(known)trial(known.u,known.v)
  for(const dv of [0,.519,-.296,1.368,2.283]){
    const v=v0+dv*hand
    for(const du of [0,-.58,.687,-1.36,1.266,-2.21,-3.129]){
      trial(u0+du*dir+p.slope*(v-v0),v)
    }
  }
  return best
}

function* findMasts(b){
  const entries=b.gradeCrossings??=crossings(b.region,b.cx,b.cz,b.size*.5+32)
  let signals=[]
  const placed=[]
  for(const p of entries){
    if(Math.abs(b.cx-p.x)>b.size*.5+32||Math.abs(b.cz-p.z)>b.size*.5+32)continue
    const {boards,poles}=inventory(b.region,p)
    if(!signals.length)signals=[...signalColumns(b,68)]
    const occupied=[...poles,...signals,...placed]
    for(const side of [1,-1])for(const dir of [1,-1]){
      if(dir===-1&&p.r.flags&1)continue
      const q=mastSite(b,p,dir,side,occupied,boards)
      if(!q)continue
      q.owner=b.covers(p.x,p.z)
      q.site=p
      occupied.push(q)
      placed.push(q)
      yield q
    }
  }
}

function signalHead(b,s,y){
  const x=s*.421
  b.pipe([x,y,.156],[x,y,.264],.197,0x1d1f1e,'metal',.191,12)
  b.pipe([x,y,.263],[x,y,.387],.134,0x191b1a,'metal',.14,12,false)
  b.pipe([x,y,.262],[x,y,.278],.116,0x731e18,'podGlass',.116,14)
  if(!b.level){
    b.pipe([x,y,.046],[x,y,.158],.115,lead,'metal',.129,8)
    b.box(x,y+.172,.194,.173,.05,.134,black,'metal')
    b.box(x,y+.013,.104,.056,.067,.201,steel,'metal')
  }
}
function armMount(b){
  b.box(-.123,.432,-.142,.457,.771,.487,0x6c716e,'metal',.61)
  b.box(-.123,.782,-.127,.515,.221,.548,0x8c9591,'metal')
  b.box(.128,.893,-.219,.289,.378,.263,lead,'metal')
  b.pipe([.211,.951,-.518],[.211,.951,-.017],.122,steel,'metal',.122,8)
}
function crossingMast(b,q){
  const {x,z,yaw,active,tracks,side,site:p}=q
  const y=groundAt(b,x,z)+.111
  b.at(x,y,z,yaw,()=>{
    const high=active?3.838:2.766
    b.box(0,.011,0,.522,.249,.511,0xb0aea4,'pierFace')
    b.pipe([0,.01,0],[0,high+.334,0],.076,steel,'metal',.065,7)
    for(let i=0;i<6;i++){
      const h=.146+i*.245
      b.pipe([0,h,0],[0,h+.246,0],.081,i%2?white:red,'paint',.081,7,false)
    }
    if(active){
      b.box(0,1.832,.079,1.009,.106,.088,lead,'metal')
      for(const sign of [-1,1])signalHead(b,sign,1.832)
      b.pipe([0,2.157,0],[0,2.366,0],.102,steel,'metal',.154,10)
      b.box(0,2.807,.096,.605,.52,.038,white,'metal')
      b.label('stop',0,2.807,.119,.601,.513,black,white,'railway')
      if(side>0)armMount(b)
      // Only the pedestal stays in the static shadow mesh. The arm
      // moves about its spindle and the two red warning lights flash
      // in alternation when a train approaches this crossing.
      const oneWay=!!(p.r.flags&1)
      b.decor.push({kind:'railCrossing',x:p.x,z:p.z,y:b.ground(p.x,p.z),tx:p.tx,tz:p.tz,oneWay,
        half:p.half,lo:p.lo,hi:p.hi,slope:p.slope,reach:p.reach,
        a:x,c:z,height:y,yaw,u:q.u,dir:q.dir,
        length:side>0?clamp(Math.abs(q.v)-.289+(oneWay?p.half:0),2.711,8.033):0})
    }
    if(tracks>1){
      b.box(0,high-.536,.101,.529,.322,.036,white,'metal')
      b.label(Math.min(9,tracks),0,high-.544,.123,.523,.318,black,white,'railway')
    }
    for(const s of [1,-1])b.at(0,high,.113-.017*s,0,()=>{
      b.box(0,0,0,1.48,.247,.031,white,'metal')
    },0,s*.439)
    b.label('crossbuck',0,high,.157,1.551,.892,black,white,'railway')
    b.hit(0,0,.566,.641)
  })
}
export function* crossingMasts(b,pad=false){
  const sites=b.crossingMasts??=[...findMasts(b)]
  for(const mast of sites)if(pad||mast.owner)yield mast
}

export function levelCrossings(b){
  if(b.level===2)return
  for(const q of crossingMasts(b))crossingMast(b,q)
}

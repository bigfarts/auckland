import {wallSeat} from './architecture-foundation.js'
import {appearanceFor} from './architecture-appearance.js'
import {shade} from '../mesh.js'
import {clamp,hash} from './world.js'
import {edges,roof,fascia} from './roofs.js'
import {schoolTitle} from './architecture-schools.js'
import {accessFaces} from './architecture-access.js'
import {roomUV} from './architecture-survey-wall.js'
import {planWalk,coveredWalk,doorLanding,doorSeat,fitThreshold} from './architecture-campus-landing.js'
import {campusVerge,sillReach} from './architecture-campus-verge.js'
import {campusSign,campusNotices} from './architecture-campus-notices.js'
import {field,line,courtyard} from './architecture-shop-parts.js'
import {recess} from './architecture-recess.js'
import {ledge,rib} from './architecture-trims.js'

const eggshell=0xebe8d9,ash=0xb4b4aa,charcoal=0x383b3d,white=0xeeede8
const steel=0x686e6d,deep=0x303b42,mortar=0xb5aa9a
const colours=[0x3c6662,0x315c75,0x467476,0x2e455d,0x8e4337,0x566954,0x495660,0x526f77]
const timber=[0xd2d3c8,0xb5c1ba,0xdddbce,0xcfccbd,0xc5c7c3]
const clay=[0xb37051,0xb28869,0x985e48,0xab765e,0xc9a780]
const select=(a,n)=>a[n%a.length]

export function campusPalette(m,p){
  // Blocks on the same campus often share paint, even on structures from
  // quite different periods. A name is stronger evidence than the grid.
  const name=p.title.replace(/\s*\(Auckland\)\s*$/i,'')
  let id=hash(Math.floor(m.x/184),Math.floor(m.z/184),2479)
  if(name.length>4){
    id=73
    for(const c of name)id=(Math.imul(id,31)+c.codePointAt(0))>>>0
  }
  const balmoral=m.id===3965464||m.id===3965462
  const old=m.id===3805138||m.id===3805150
  const hall=/gym|hall|sports|swim|aquatic|auditorium|theatre/i.test(p.use||name)
  const infant=/preschool|kindergarten|childcare|childhood|kindy|montessori/i.test(name)
  const brick=!old&&!balmoral&&(id%5<2||hall&&id%4===2)
  const metal=balmoral||!old&&!brick&&(id%5===4||hall)
  const body=balmoral?0x525555:old?0xdedacc:brick?select(clay,id>>8&255):select(timber,id)
  const material=brick?'archBrick':metal?'batten':'siding'
  const accent=balmoral?0x984734:old?0x387371:select(colours,id>>>8)
  const trim=balmoral?charcoal:brick?mortar:metal?deep:eggshell
  const frame=balmoral||old?white:id%3===1?charcoal:eggshell
  const data=appearanceFor(m.id)
  const finish={brick:'archBrick',metal:'batten',wood:'siding',concrete:'plaster',stone:'rock'}[data?.finish]
  const skin=finish??material
  return {name,body:data?.wall??body,material:skin,accent,trim,frame,old,brick:skin==='archBrick',
    metal:skin==='batten',hall,infant,balmoral,id,teaching:!hall,hallSalt:hash(m.x,m.z,m.id)}
}

function cladding(b,w,y,head,p){
  const l=-w*.5,r=w*.5,h=head-y
  if(h<=0)return
  const uv=p.material==='siding'?[0,0,0,w/2.4,h/3.4,w/2.4,h/3.4,0]:[0,0,w,0,w,h,0,h]
  b.face(b.level<2?p.material:'far',p.body,[l,y,0],[r,y,0],[r,head,0],[l,head,0],uv,[.516,.516,.936,.936])
  if(b.level===2||w<1.4)return
  line(b,0,head-.164,.03,w,.17,p.trim)
  if(p.brick)return
  for(const x of [l+.057,r-.057])line(b,x,(y+head)*.5,.049,.11,h,p.trim)
}
function sash(b,x,y,w,h,frame,detail){
  // Top-hung fanlights project from the mullions by a few inches.
  b.at(x,y,.121,0,()=>{
    b.box(0,-h,.007,w,.049,.052,frame)
    for(const sign of [-1,1])line(b,sign*(w-.033)*.5,-h*.5,.016,.037,h,frame)
    field(b,-w*.5+.028,w*.5-.028,-h+.017,-.028,.011,0x47606b,'screenGlass')
    if(!detail)return
    for(const sign of [-1,1]){
      const a=sign*(w*.5-.042)
      b.line(a,-h*.944,.0,a,-h*.749,-.185,.021,.017,steel)
    }
  },-.276)
}
// Share the same measured-depth classroom or hall behind both the
// feature strip and its access door. Their real framing supplies all
// the mullions, including the narrow opening leaves and fanlights.
function campusGlass(b,l,y,r,h,z,p,seed,tint){
  if(h<=y||r<=l)return
  b.face('urbanGlass',tint,[l,y,z],[r,y,z],[r,h,z],[l,h,z],
    roomUV(seed,r-l,h-y,p),[.66,.66,.973,.973])
}
function schoolPane(b,l,r,a,h,p,seed,front,large=false){
  const w=r-l,height=h-a
  if(w<.59||height<.51)return
  const n=clamp(Math.round(w/(large?1.359:p.old?.797:1.123)),1,17)
  const pitch=w/n
  const dark=p.balmoral?0x384448:0x2e3636
  const split=h-Math.min(.507,height*.283)
  const detail=!b.level&&front
  line(b,(l+r)*.5,(a+h)*.5,.037,w+.154,height+.145,dark)
  campusGlass(b,l,a,r,h,.051,p,seed,dark)
  if(b.level===2)return
  const width=p.old?.065:.051
  for(let k=0;k<=n;k++){
    const x=l+pitch*k
    line(b,x,(a+h)*.5,.093,width,height+.054,p.frame)
    if(detail&&k%3===0)rib(b,x,a,h,width+.021,.116,p.frame)
    if(k===n)continue
    if(b.level===0&&height>1.126&&front&&(k+seed)%5===1)sash(b,x+pitch*.5,h,pitch-.053,h-split,p.frame,detail)
  }
  for(const y of [a,h])line(b,(l+r)*.5,y,.099,w+.148,.079,p.frame)
  if(height>1.113)line(b,(l+r)*.5,split,.101,w,.051,p.frame)
  if(p.old||large)line(b,(l+r)*.5,a+height*.396,.099,w,.054,p.frame)
  if(!b.level)ledge(b,l-.081,r+.081,a-.07,.079,.166,p.frame)
}
function entrance(b,x,y,w,head,p,seed,seat){
  const h=Math.min(head-y-.067,2.236)
  if(h<1.82||w<.79)return
  const colour=p.balmoral?eggshell:p.accent
  const double=w>1.53
  const l=x-w*.5,r=x+w*.5
  // Keep the door reveal proud of the painted plinth at 46 mm.
  line(b,x,y+h*.5,.053,w+.163,h+.149,charcoal)
  line(b,x,y+h*.5,.061,w+.087,h+.086,colour)
  const sill=y+(p.old?.783:p.infant?.459:.29)
  campusGlass(b,l+.085,sill,r-.085,y+h-.096,.082,p,seed,deep)
  if(double)line(b,x,y+h*.5,.115,.111,h,colour)
  line(b,x,y+.099,.11,w,.132,ash)
  line(b,x,y+1.152,.116,w-.146,.024,eggshell)
  const u=double?x-.086:r-.117
  if(seat.reach!==0)doorLanding(b,x,w,seat)
  if(b.level)return
  b.box(u,y+.999,.151,.05,.206,.106,steel)
  b.box(u-.049,y+1,.219,.147,.041,.047,ash,'metal')
  b.box(x,y+h-.015,.116,w+.169,.099,.133,p.frame)
  const plate=Math.min(.193,(seat.reach??.36)-.141)
  if(plate>.023)b.box(x,y+.064,.1405+plate*.5,w+.09,.027,plate,steel)
  if(head-y-h>.248)schoolPane(b,l,r,y+h+.093,head,p,seed,false)
}
function featureBay(b,l,r,low,top,p,seed,front){
  // Folded Colorsteel piers frame the full-height upper classroom windows
  // on the RTA Studio blocks at Balmoral. See rubix.nz/projects/balmoral-school.
  const width=r-l
  if(width<1.54||top-low<1.85)return
  const n=Math.max(1,Math.round(width/2.116))
  const unit=width/n
  const y=low+.162,h=top-.364
  for(let k=0;k<n;k++){
    const x=l+unit*k
    const colour=(k+seed)%7<4?p.accent:(k+seed)%5===1?0xaaa393:0xd0c7ae
    const d=x+unit*.458
    field(b,x,d,y,h,.044,colour,b.level<2?'batten':'far')
    if(!b.level)rib(b,d,low,h,.067,.159,shade(colour,.89))
    schoolPane(b,d+.072,x+unit-.079,y+.371,h-.121,p,k+seed,front,true)
    line(b,(d+x+unit)*.5,y+.149,.087,x+unit-d,.268,p.frame)
  }
  if(b.level===2)return
  ledge(b,l,r,h+.136,.234,.214,p.trim)
  ledge(b,l,r,y-.067,.198,.198,p.trim)
}
function coverPlan(b,e,left,right,y,grade,p,seed,anchor){
  let depth=right-left<5.013?1.013:p.balmoral?1.741:1.483+(seed%4)*.12
  const room=campusVerge(b.region,e,anchor,left,right,depth)
  if(room===null)return null
  if(room){
    left=room.left
    right=room.right
    depth=room.depth
  }
  const width=right-left,x=(left+right)*.5
  const reach=(x,z)=>b.region.blocked(e.cx+e.nz*x+e.nx*z,e.cz-e.nx*x+e.nz*z,.126)
  if(reach(x,depth*.706))return
  const cross=Math.abs(grade(left,depth)-grade(right,depth))
  const clear=cross<.366||cross<Math.min(1.015,width*.176)&&y-Math.max(grade(left,depth),grade(right,depth))>1.983
  return {left,right,width,x,depth,reach,walk:clear&&planWalk(b,e,x,width,depth,grade)}
}
function canopy(b,e,cover,y,grade,p,name,doors,anchor,windows,stairs){
  const {left,right,width,x,depth,reach,walk}=cover
  const colour=p.balmoral?charcoal:p.accent
  b.box(x,y+.036,depth*.487,width,.146,depth,shade(p.trim,.839),'paint',.734)
  b.box(x,y+.042,depth,width+.056,.234,.159,colour)
  if(walk)coveredWalk(b,e,x,width,grade,anchor,walk)
  const posts=Math.max(1,Math.round(width/4.687))
  for(let i=0;i<=posts;i++){
    let u=left+.189+(width-.378)*i/posts
    // Keep each doorway and adjacent notice case accessible.
    for(const door of doors){
      const pad=door.width*.5+.233
      let a=door.x-pad,c=door.board==null?door.x+pad:door.board+.743
      if(door.steps?.d>depth-.23){
        a=Math.min(a,door.steps.l-.17)
        c=Math.max(c,door.steps.r+.17)
      }
      if(u<=a||u>=c)continue
      u=(a>left+.072&&(c>right-.072||u<=door.x))?a:c
    }
    if(u>right-.072||u<left+.072||doors.some(d=>Math.abs(u-d.x)<d.width*.5+.209||
      d.board!=null&&Math.abs(u-d.board)<.716))continue
    if(reach(u,depth-.128))continue
    // A canopy on a perpendicular return can put a foot on this flight.
    if(stairs.length){
      const at=b.worldPoint(u,0,depth-.113)
      if(stairs.some(({e:s,l,r,d})=>{
        const a=at.x-s.cx,c=at.z-s.cz
        const across=a*s.nz-c*s.nx,out=a*s.nx+c*s.nz
        return across>l-.125&&across<r+.125&&out>-.14&&out<d+.125
      }))continue
    }
    const floor=grade(u,depth-.128)+.056
    if(y<floor+.97)continue
    const z=depth-.113,post=depth>.99&&(p.balmoral||width>5.836)
    if(post){
      b.box(u,(y+floor)*.5,z,.127,y-floor,.132,p.trim,'paint',.637)
      b.hit(u,z,.14,.14)
      if(!b.level)b.box(u,floor+.167,z,.174,.385,.174,steel)
    }
    if(b.level)continue
    b.box(u,y-.071,depth*.501,.104,.132,depth,p.trim)
    // Anchor knee braces to the post or the solid wall. A short
    // cantilever over a fanlight has no bearing on the glass.
    if(post)b.line(u,y-.454,z,u,y-.094,depth*.572,.068,.076,p.trim)
    else if(!windows.some(q=>u>q.l&&u<q.r&&y-.454>q.sill&&y-.454<q.head))
      b.line(u,y-.454,.012,u,y-.094,depth*.746,.068,.076,p.trim)
    if(i<posts)b.box(left+width*(i+.5)/posts,y-.096,depth*.479,.943,.069,.107,0xe9e7d5)
  }
  if(name&&width>2.326){
    const w=clamp(name.length*.207,1.398,width-.168)
    const h=name.length>12?.445:.527
    b.box(x,y+.078,depth+.084,w,h,.117,colour)
    b.label(name,x,y+.078,depth+.151,w-.142,h*.774,white,colour,'shop')
  }
}

function classroom(b,m,e,top,p,front,main,grade,foot,seed,sign,stairs){
  const {w}=e
  const l=-w*.5,r=w*.5
  if(w<1.476||top-foot<1.047)return
  const centre=grade(0)
  const rise=top-centre
  const double=!p.hall&&rise>=5.887
  const levels=double?clamp(Math.round(rise/3.587),2,3):1
  const width=p.old?5.833:p.hall?10.819:7.636
  const n=clamp(Math.round(w/width),1,27),span=w/n
  const verge=front&&w>4.746&&!p.hall
  const porch=front&&w>3.37
  const middle=Math.floor(n*.5)
  const fullFront=verge&&Math.abs(grade(l)-grade(r))<.8
  const label=main&&sign?.title
  const first=main?middle:seed%n
  const doors=[],windows=[]
  let head=0,anchor,cover
  if(b.level<2){
    const tone=p.brick?p.body:p.trim
    ledge(b,l,r,top-.184,.126,.169,tone)
    if(levels>1&&w>3.737)ledge(b,l,r,top-rise/levels,.159,.186,p.accent)
    line(b,0,centre+.216,.046,w,.297,shade(tone,.553))
    if(!b.level&&w>2.416){
      const x=l+.167,y=grade(x)
      if(top-y>1.881){
        b.pipe([x,y-.061,.094],[x,top-.12,.094],.054,p.trim,'paint',.054,6)
        b.line(x,top-.376,.094,x,top-.134,.384,.097,.104,p.trim)
        for(let h=y+.768;h<top-.321;h+=2.731)b.box(x,h,.113,.131,.046,.105,steel)
      }
    }
    courtyard(b,e)
    recess(b,{left:l,right:r,base:foot,head:top,z:.032},0,top-.081,w,.154,.541,.48)
  }
  for(let k=0;k<n;k++){
    const left=l+k*span,right=left+span,x=(left+right)*.5
    const key=hash(k,seed,m.id)
    const onFront=main&&k===first
    const entry=span>2.227&&(onFront||front&&(key%3!==1||n===1)||!front&&key%9===2&&k===0)
    const sidewalk=grade(x,.172)+.183
    const H=top-sidewalk
    if(H<1.24)continue
    const floorHeight=H/levels
    if(b.level<2&&k>0)rib(b,left,Math.max(foot,sidewalk-.443),top-.189,.185,.129,p.trim)
    for(let row=0;row<levels;row++){
      const a=sidewalk+row*floorHeight,c=a+floorHeight
      const door=entry&&row===0&&floorHeight>2.237
      const tall=p.hall&&H>4.976
      const sill=tall?top-Math.min(H*.443,2.419):a+(p.balmoral?.318:p.infant?.536:p.old?.804:.686)
      const lintel=tall?top-.572:Math.min(c-.344,a+(p.old?2.727:2.569))
      if(floorHeight<1.529||span<1.126)continue
      if(p.balmoral&&row>0){
        featureBay(b,left+.064,right-.063,a,c,p,key,front)
        continue
      }
      const margin=clamp(span*.073,.229,.532)
      let start=left+margin
      const end=right-margin
      const doorWidth=door?span>5.316&&onFront?1.819:1.019:0
      if(door){
        const u=start+doorWidth*.5,seat=doorSeat(b,u,doorWidth,grade,c-.206),ground=seat.y
        const doorway=Math.min(c-.206,ground+2.566)
        if(doorway-ground>1.88){
          const panel={x:u,k,width:doorWidth,key,seat,head:c-.206}
          if(!anchor||Math.abs(k-first)<Math.abs(anchor.k-first)){
            head=Math.max(ground+2.239,doorway+.143)
            anchor=panel
          }
          doors.push(panel)
          start+=doorWidth+.264
          if(onFront&&end-start>3.718){
            panel.pin=start+.49
            start+=1.23
          }
        }
      }
      if(end-start<.676||lintel-sill<.62)continue
      const open=tall||span>3.175||key%5!==0
      if(open)schoolPane(b,start,end,sill,lintel,p,key+row,front||onFront,tall)
      if(open&&porch&&!row&&!b.level)windows.push({l:start-.081,r:end+.081,sill,head:lintel+.046})
      if(!b.level&&row===0&&front&&span>4&&key%3===1){
        // An external colour panel often continues below the sill.
        line(b,(start+end)*.5,a+.304,.054,end-start,.216,p.accent)
      }
    }
  }
  if(porch&&head>0&&b.level<2){
    const half=fullFront?Math.min(17.294,r-.117):Math.min(r-.159,span*.471,2.776)
    // A door occupies the left end of a bay. Centring a short cover
    // on the bay instead can shelter a window and miss the entrance.
    const x=clamp(anchor.x,l+half+.088,r-half-.088)
    const y=Math.min(top-.133,head)
    if(y-grade(x)>2.217)cover=coverPlan(b,e,x-half,x+half,y,grade,p,seed,anchor)
  }
  if((!porch||!head||cover===null)&&label&&b.level<2&&w>4.25&&rise>3.672){
    const width=clamp(label.length*.19,1.838,w-.664)
    b.box(0,top-.561,.159,width,.469,.171,p.accent)
    b.label(label,0,top-.561,.249,width-.177,.378,white,p.accent,'shop')
  }
  // Keep the bay, glazing and mapped path fixed while both the concrete
  // and the supporting terrain constrain the level of each entrance.
  for(const door of doors){
    const {x,width,key,pin}=door
    const seat=fitThreshold(b,door,grade,cover?.walk),y=seat.y
    const doorway=Math.min(door.head,y+2.566)
    if(b.level<2){
      if(!seat.extra&&seat.tread==null)seat.reach=sillReach(b.region,e,x,width)
      entrance(b,x,y,width,doorway,p,key,seat)
    }
    else line(b,x,y+1.046,.031,width,2.091,p.accent)
    if(door===anchor)head=Math.max(y+2.239,doorway+.143)
    if(pin!=null)door.board=campusNotices(b,e,x,pin,y+1.439,sign,key)
    if(seat.extra){
      door.steps=seat.extra.at(-1)
      stairs.push({e,...door.steps})
    }else if(b.level<2&&doorway-y>=1.887){
      // A support on a return can also intersect a flat door slab.
      const tread=seat.tread!=null,half=width*.5+(tread?.358:.115)
      stairs.push({e,l:x-half,r:x+half,d:tread?.627:.36})
    }
  }
  if(cover)return ()=>canopy(b,e,cover,Math.min(top-.133,head),grade,p,label,doors,anchor,windows,stairs)
}
function block(b,m,lines,base,skin,p,showName=true,annex=false){
  const outer=lines.filter(e=>!e.interior)
  const sites=accessFaces(b,m,outer,true)
  const front=sites.find(a=>a.e.w>=4)
  const sign=showName&&(!annex||front?.visible&&front.normal<23&&front.e.w>7.71)
  const title=sign&&b.level<2&&campusSign(b.region,m,p,front,annex)
  const covers=[],stairs=[]
  for(const e of lines){
    const {w,nx,nz,cx,cz}=e
    const grade=(u,d=0)=>b.ground(cx+nz*u+nx*d,cz-nx*u+nz*d)
    const low=Math.min(base,grade(-w*.5),grade(w*.5),grade(0))-.598
    const seed=hash(cx,cz,p.id)
    const rank=sites.findIndex(a=>a.e===e)
    const main=front?.e===e
    const visible=main||rank>=0&&rank<=3&&(sites[rank].visible||!!sites[rank].direct)
    if(!e.skip)b.at(cx,0,cz,e.yaw,()=>{
      cladding(b,w,wallSeat(b,e,low),skin.wall,p)
      if(!e.interior){
        const cover=classroom(b,m,e,skin.wall,p,visible,main,grade,low,seed,title,stairs)
        if(cover)covers.push([e,cover])
      }
    })
    fascia(b,e,skin.wall,skin,p.body,p.trim,b.level<2&&!e.skip,!skin.style,p.material,p.old?.46:.315)
  }
  for(const [e,cover] of covers)b.at(e.cx,0,e.cz,e.yaw,cover)
}
// Keep the measured footprint and roof shared with the town overview.
export function classroomWing(b,m,lines,base,skin){
  const title=schoolTitle(m,b.region)
  if(!title)return false
  block(b,m,lines,base,skin,campusPalette(m,{title}),title===m.r[9],true)
  return true
}

export function campus(b,m,lines,base,skin,p){
  if((p.kind===1||p.kind===2)&&classroomWing(b,m,lines,base,skin))return true
  if(p.kind!==7||p.height>11.103||skin.wall-base>11.116)return false
  if(p.use&&/hospital|university|clinic|theatre/.test(p.use))return false
  if(/hospital|medical|science centre|university|engineering|laborator|general library/i.test(p.title))return false
  if(p.central&&!/school|college|campus|preschool|kindergarten/i.test(p.title))return false
  const scheme=campusPalette(m,p)
  block(b,m,lines,base,skin,scheme)
  return true
}
function section(poly,cut){
  let p=poly.at(-1),a=cut(...p)
  const out=[]
  for(const q of poly){
    const c=cut(...q)
    if((c>0)!==(a>0)){
      const t=a/(a-c)
      out.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])])
    }
    if(c<=0)out.push(q)
    p=q;a=c
  }
  return out
}
// The school straddles a steep crossfall. The two large measured outlines
// each include multiple classrooms and their connecting walkways. Separate
// the surveyed height steps rather than stretching one pyramid over the site.
function balmoral(b,m,outline,base,p,colour){
  const north=m.id===3965464
  const [x0,z0,angle]=north?[-470.4,2990.5,.2718]:[-438.52,3080.58,.2821]
  const c=Math.cos(angle),s=Math.sin(angle)
  const axis=(x,z)=>(x-x0)*c+(z-z0)*s
  const depth=(x,z)=>(z-z0)*c-(x-x0)*s
  const cutA=north?(x,z)=>depth(x,z)-9.82:(x,z)=>depth(x,z)-42.163
  const cutB=north?(x,z)=>depth(x,z)-35.39:(x,z)=>axis(x,z)-44.17
  const flip=fn=>(x,z)=>-fn(x,z)
  const scheme=campusPalette(m,p)
  const wing=(bounds,wall,top,shape,hidden,showName)=>{
    let ring=outline
    for(const clip of bounds)ring=section(ring,clip)
    if(ring.length<3)return
    const sides=edges(ring)
    for(const e of sides){
      const cut=bounds.find(c=>Math.abs(c(e.x,e.z))+Math.abs(c(e.u,e.v))<.013)
      if(cut){e.interior=true;e.skip=hidden.includes(cut)}
    }
    const skin=roof(b,ring,[],sides,base+wall,base+top,shape,colour,b.level<2)
    block(b,m,sides,base,skin,scheme,showName)
  }
  const invA=flip(cutA),invB=flip(cutB)
  if(north){
    wing([cutA],-.68,-.19,3,[cutA],false)
    wing([invA,cutB],3.08,4.39,3,[cutB],true)
    wing([invB],7.41,8.72,2,[],false)
  }else{
    wing([invA],3.586,6.962,1,[invA],true)
    wing([cutA,cutB],5.773,8.792,1,[],false)
    wing([cutA,invB],3.778,4.699,3,[invB],false)
  }
}
export function schoolWings(b,m,outline,lines,base,p,colour){
  if(m.id===3965462||m.id===3965464){
    balmoral(b,m,outline,base,p,colour)
    return true
  }
  if(m.id!==3805138&&m.id!==3805150)return false
  // On Mount Victoria the canopy overtops the west end of both roofs.
  // Unobstructed returns on the opposite side resolve the correct peaks.
  const modern=m.id===3805138
  const h=base+(modern?3.021:4.913)
  const skin=roof(b,outline,[],lines,h,base+(modern?5.04:7.667),1,colour,b.level<2)
  block(b,m,lines,base,skin,campusPalette(m,p),modern)
  return true
}

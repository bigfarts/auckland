import {shade,pick,rand} from '../mesh.js'
import {sash} from '../villa.js'
import {noise} from './world-math.js'
import {bead,lining} from './architecture-panelling.js'
import {recess} from './architecture-recess.js'
import {villaSash} from './architecture-victorian.js'

const glass=[0x536169,0x495955,0x505a5f,0x56696a,0x454b4b,0x40525c,0x5a6061]
const white=0xefefe8,putty=0xdddcd1,seal=0x202428

function glassFace(b,x,y,z,w,h,tint,region=[0,0,1,1]){
  const l=x-.5*w,r=x+.5*w,a=y-.5*h,c=y+.5*h
  const [u,v,s,t]=region
  b.face('housePane',tint,[l,a,z],[r,a,z],[r,c,z],[l,c,z],[u,v,s,v,s,t,u,t])
}
const front=(b,l,r,a,c,z,col,tones=null)=>b.face('paint',col,[l,a,z],[r,a,z],[r,c,z],[l,c,z],null,tones)

// A single sill slopes away from the glazing. The arris
// along the nose catches skylight. Turn the underside up into a drip
// before it meets the apron and close both exposed horns to that line.
function weatherSill(b,win,trim,framed){
  const {l,r,a}=win
  const horn=framed?.131:.042,d=win.overRoof?.091:framed?.218:.121
  const end=x=>[
    [x,a+.012,-.031],[x,a-.011,d-.011],[x,a-.022,d],[x,a-.062,d],
    [x,a-.048,d-.023],[x,a-.076,d-.035],[x,a-.089,-.031]
  ]
  const L=end(l-horn),R=end(r+horn)
  const fold=(i,j,inside,outside)=>b.face('paint',trim,L[j],R[j],R[i],L[i],null,
    [outside,outside,inside,inside])
  fold(0,1,.681,.978)
  fold(1,2,1,.948)
  fold(2,3,.937,.772)
  fold(3,4,.611,.279)
  fold(4,5,.297,.712)
  fold(5,6,.641,.313)
  const endTone=[.575,.911,.961,.804,.656,.712,.541]
  for(const [i,j,k,m] of [[0,1,4,6],[1,2,3,4]]){
    b.face('paint',trim,L[m],L[k],L[j],L[i],null,[endTone[m],endTone[k],endTone[j],endTone[i]])
    b.face('paint',trim,R[i],R[j],R[k],R[m],null,[endTone[i],endTone[j],endTone[k],endTone[m]])
  }
  b.face('paint',trim,L[6],L[5],L[4],null,null,[endTone[6],endTone[5],endTone[4]])
  b.face('paint',trim,R[4],R[5],R[6],null,null,[endTone[4],endTone[5],endTone[6]])
  if(framed)bead(b,l-.088,r+.088,a-.151,a-.078,.017,.093,shade(trim,.859))
}

// The head has a projecting weather cap, a narrow drip and the lip of
// the head flashing. A brick sill is sloped and projects past its jambs.
function surrounds(b,p,win,old,back,tint){
  const {l,r,a,c}=win
  const trim=old?p.trim:p.frame,classic=p.period==='villa'||p.cottage
  const framed=old||!p.aluminium&&p.material==='siding'
  const width=old?.112:framed?.077:p.aluminium?.023:p.brick?.032:.042
  const z=old?.086:framed?.061:.042
  // The lining and the back edge of the moulding or weather flange
  // must meet exactly. Overlapping returns shimmer in oblique views.
  const face=framed?.003:p.brick?.018:.028
  lining(b,l,r,a,c,back,face,tint,p.brick?'homeBrick':'paint',p.trim,p)
  if(framed){
    for(const x of [l-width*.5,r+width*.5]){
      // Capture both ends between the head flashing and the sill.
      bead(b,x-width*.5,x+width*.5,a-.046,c+(old?.078:.026),face,z,trim,.69,'stile')
      if(old)bead(b,x-.016,x+.016,a-.037,c+.066,z,z+.021,classic?p.trim:white,.69,'stile')
    }
  }else{
    // The outer flange meets the face of the lining and dies into
    // the cladding. A free strip would let light in across the edge.
    const h=c+.031
    b.face('paint',trim,[l-width,a,0],[l,a,face],[l,h,face],[l-width,h,0],null,[.621,.894,.861,.53])
    b.face('paint',trim,[r,a,face],[r+width,a,0],[r+width,h,0],[r,h,face],null,[.894,.621,.53,.861])
  }
  if(old){
    const ornate=classic||p.salt%4===2
    bead(b,l-.122,r+.122,c-.014,c+.088,face,.118,trim)
    bead(b,l-.159,r+.159,c+.068,c+.112,.053,.145,ornate?trim:p.frame)
    if(ornate){
      bead(b,l-.175,r+.175,c+.108,c+.15,.012,.168,white)
      for(const x of [l-.054,r+.054])bead(b,x-.049,x+.049,c-.029,c+.067,.084,.132,p.trim)
    }
  }else{
    bead(b,l-width-.028,r+width+.028,c-.011,c+.042,.001,z+.037,trim)
    front(b,l-width-.02,r+width+.02,c-.021,c-.012,z+.026,seal)
  }
  // Above a roof use a short folded sill returning inside the apron.
  // Keep the deeper projecting row of brickwork on ordinary walls.
  if(p.brick&&!win.overRoof){
    // Sill bricks are laid on edge. Mitre the leading arris so the
    // sky catches it and keep a continuous, recessed mortar bed under
    // the rolled noses, including the exposed return at each end.
    const span=r-l+.108,n=Math.max(3,Math.round(span/.092))
    const colour=shade(p.body,.906)
    const bed=0xa19583
    b.at((l+r)*.5,a-.013,0,0,()=>{
      const L=-.5*span,R=.5*span-.008
      b.face('plaster',bed,[L,-.071,.137],[R,-.071,.137],[R,.002,.137],[L,.002,.137])
      b.face('plaster',bed,[L,.002,.137],[R,.002,.137],[R,.002,-.061],[L,.002,-.061])
      b.face('paint',shade(colour,.49),[L,-.071,-.052],[R,-.071,-.052],
        [R,-.071,.151],[L,-.071,.151])
      for(let k=0;k<n;k++){
        const x=L+span*k/n,s=x+span/n-.008
        const fired=shade(colour,rand(.828,1.191))
        b.face('paint',fired,[x,-.071,.153],[s,-.071,.153],[s,.001,.153],[x,.001,.153],
          null,[.672,.672,.933,.933])
        b.face('paint',fired,[x,.001,.153],[s,.001,.153],[s,.011,.143],[x,.011,.143])
        b.face('paint',fired,[x,.011,.143],[s,.011,.143],[s,.011,-.064],[x,.011,-.064],
          null,[.979,.979,.633,.633])
      }
      for(const [q,d,z] of [[L,-.039,.152],[R,.152,-.039]]){
        b.face('paint',colour,[q,-.071,d],[q,-.071,z],[q,.011,z],[q,.011,d],
          null,[.581,.581,.916,.916])
      }
    },.173)
  }else weatherSill(b,win,framed?p.trim:p.frame,framed)
  recess(b,p.receiver,(l+r)*.5,a-.124,r-l+.116,.062,.233,.451)
}

// A shallow opening sash pivots on real hinges. The tilted pane uses
// the same room coordinates as the fixed lower light, keeping curtains
// aligned while its reflection shifts up into the sky.
function fanlight(b,l,r,a,c,z,tint,frame,uv,angle){
  const w=r-l,h=c-a
  if(w<.323||h<.239)return
  const mid=(l+r)*.5
  front(b,l,r,a,c,z-.013,seal)
  b.at(mid,c,z+.009,0,()=>{
    const d=.034
    glassFace(b,0,-h*.5,.009,w,h,tint,uv)
    for(const u of [-.5*w,.5*w])bead(b,u-d*.5,u+d*.5,-h,0,-.028,.028,frame)
    for(const y of [-h,0])bead(b,-w*.5,w*.5,y-.018,y+.018,-.029,.031,frame)
    const arm=.797*h
    for(const sign of [-1,1]){
      const q=sign*(w*.5-.038)
      b.line(q,-arm,-.022,q,-h*.38,-arm*Math.sin(angle),.016,.021,0x707578)
    }
    front(b,-.112,.112,-h+.019,-h+.041,.045,seal)
  },-angle)
}

function partition(p,win){
  if(win.panes)return win.panes
  const {seed,w,lead}=win
  if(w<1.146)return [0,1]
  if(!win.sliding){
    if(p.eraStyle==='ranch'&&w>1.79)return [0,.231,.769,1]
    if(p.eraStyle==='postwar'||p.eraStyle==='colonial')
      return w>2.61?[0,.25,.5,.75,1]:w>1.739?[0,.333,.667,1]:[0,.5,1]
    if(p.eraStyle==='country'&&w>1.841)return [0,.38,.62,1]
  }
  if(p.pavilion&&w>1.967)return seed>.712?[0,.242,.684,.842,1]:[0,.206,.794,1]
  if(p.bungalow){
    if(w>2.62&&seed>.531)return [0,.204,.5,.796,1]
    return w>1.64?[0,.331,.669,1]:[0,.5,1]
  }
  if(p.modern){
    if(w>2.31)return lead?[0,.22,.777,1]:[0,.333,.667,1]
    return seed>.667?[0,.5,1]:seed>.313?[0,.311,1]:[0,.689,1]
  }
  if(w>1.968||lead&&w>1.682)return seed<.517?[0,.249,.751,1]:[0,.333,.667,1]
  return seed>.43?[0,.5,1]:[0,.381,1]
}

// The glass behind a row of fixed lights is a single sheet in the mesh.
// Record the true rail height and any regular mullions for its light mask.
// Never extend a rail across the undivided centre of a picture window.
function traceBars(win,parts,meeting){
  const bays=parts.length-1
  let posts=bays-1
  for(let i=1;i<bays;i++)if(Math.abs(parts[i]-i/bays)>.003)posts=0
  // A single offset post leaves a side-opening light. The four
  // remaining codes place it 2/16 or 3/16 either side of centre.
  if(bays===2&&!posts){
    const offset=(parts[1]-.5)*16,d=Math.round(Math.abs(offset))
    if((d===2||d===3)&&Math.abs(Math.abs(offset)-d)<.11)posts=2+d+(offset>0?2:0)
  }
  const rail=meeting?Math.round(meeting*64):0
  win.glassBars=8*Math.min(63,rail)+posts
}

// Use the same pane widths and mullion heights beyond the reveal LOD.
// These are flat strips with a single physical sill and a head flashing.
export function groupedLight(b,p,win){
  if(!win||!p.eraStyle||p.eraStyle==='recent')return false
  const {x,y,l,r,w,h,sliding}=win
  const parts=partition(p,win),a=y-h*.5,c=y+h*.5
  const transom=win.transom??(sliding||h<.721?null:
    p.eraStyle==='postwar'?.678:p.eraStyle==='colonial'?.5:p.eraStyle==='country'?.698:.751)
  const X=t=>x+w*(t-.5),Y=t=>y+h*(t-.5)
  const image=p.eraStyle==='ranch'&&!sliding&&parts.length===4&&!win.transom
  traceBars(win,parts,image?null:transom)
  for(const t of parts)front(b,X(t)-.031,X(t)+.031,a-.032,c+.032,.119,p.frame)
  for(const v of [a,c])front(b,l,r,v-.029,v+.029,.116,p.frame)
  if(transom){
    const v=Y(transom)
    if(image){
      front(b,l,X(parts[1]),v-.024,v+.024,.115,p.frame)
      front(b,X(parts[2]),r,v-.024,v+.024,.115,p.frame)
    }else front(b,l,r,v-.026,v+.026,.115,p.frame)
    if(p.eraStyle==='colonial'&&h>.831){
      for(let i=1;i<parts.length;i++){
        if(X(parts[i])-X(parts[i-1])<.437)continue
        const u=X((parts[i-1]+parts[i])*.5)
        front(b,u-.014,u+.014,a,c,.106,p.frame)
      }
      if(h>1.158&&p.salt%4!==1)for(const t of [.5*transom,.5+.5*transom]){
        const y=Y(t)
        front(b,l,r,y-.014,y+.014,.107,p.frame)
      }
    }
  }
  bead(b,l-.096,r+.096,a-.106,a-.023,.021,.179,p.brick?shade(p.body,.832):p.trim)
  front(b,l-.085,r+.085,c+.041,c+.084,.111,p.frame)
  return true
}

function timberFrame(p){
  return p.eraStyle==='colonial'||p.eraStyle==='postwar'||p.eraStyle==='country'||
    p.bungalow||p.eraStyle!=='ranch'&&!p.modern&&p.salt%3===0
}

// A continuous folded section carries the glass back from the outside
// face to the same depth as a full-detail window. Taper the lining onto
// the putty bevel. The inside and outside share all four corners, with
// no hidden panel behind the glass or boxes buried in the wall.
function sideLight(b,p,win,z,old){
  const {x,y,w,h,l,r,a,c}=win
  const inner=p.frame,outer=old?p.trim:p.frame
  const breadth=old?.107:p.brick?.032:.069
  const face=old?.059:p.brick?.009:.036
  const fall=old?.09:.052
  const nose=old?.16:p.brick?.108:.121
  const sill=old?.079:.065
  const L=x-w*.5,R=x+w*.5,A=y-h*.5,C=y+h*.5
  const left=l-breadth,right=r+breadth
  const bottom=[l,a,face],top=[l,c,face],foot=[r,a,face],head=[r,c,face]
  // Run the lining to a mitred bead, then bed it on the exact aperture.
  // Its 10 mm splay lies outside the light, including on measured panes.
  const bedding=old||timberFrame(p)?putty:seal
  const g=.01,d=z+.015
  const low=[L-g,A-g,d],high=[L-g,C+g,d],base=[R+g,A-g,d],peak=[R+g,C+g,d]
  const bl=[L,A,z],tl=[L,C,z],br=[R,A,z],tr=[R,C,z]
  b.face('paint',bedding,low,bl,tl,high,null,[.858,.469,.361,.739])
  b.face('paint',bedding,br,base,peak,tr,null,[.469,.858,.739,.361])
  b.face('paint',bedding,tl,tr,peak,high,null,[.375,.375,.609,.609])
  b.face('paint',bedding,low,base,br,bl,null,[.926,.926,.539,.539])
  // Splayed returns and a darker underside beneath the head flashing.
  b.face('paint',inner,bottom,low,high,top,null,[.851,.425,.269,.748])
  b.face('paint',inner,base,foot,head,peak,null,[.425,.851,.748,.269])
  b.face('paint',inner,high,peak,head,top,null,[.292,.292,.612,.612])
  b.face('paint',inner,bottom,foot,base,low,null,[.936,.936,.586,.586])
  const l0=[left,a,.002],l1=[left,c+fall,.002]
  const r0=[right,a,.002],r1=[right,c+fall,.002]
  b.face('paint',outer,l0,bottom,top,l1,null,[.62,.91,.976,.693])
  b.face('paint',outer,foot,r0,r1,head,null,[.91,.62,.693,.976])
  b.face('paint',outer,top,head,r1,l1,null,[.689,.689,.984,.984])
  // A sloping sill with a proper drip edge and a projecting shadow.
  const tone=p.brick?shade(p.body,.81):outer
  const P=[left,a-sill,nose],Q=[right,a-sill,nose]
  const S=[left,a-.012,nose],T=[right,a-.012,nose]
  b.face('paint',tone,bottom,S,T,foot,null,[.779,.981,.981,.779])
  b.face('paint',tone,P,Q,T,S,null,[.68,.68,.968,.968])
  b.face('paint',tone,l0,r0,Q,P,null,[.348,.348,.692,.692])
  // The top and cheek of each horn meet at a sharp arris. A twisted
  // quad lit both surfaces as one and split each end differently.
  b.face('paint',tone,l0,P,S)
  b.face('paint',tone,l0,S,bottom)
  b.face('paint',tone,r0,foot,T)
  b.face('paint',tone,r0,T,Q)
  recess(b,p.receiver,x,a-.06,right-left,.046,nose+.088,.562)
  framedLight(b,p,win,z,bedding)
}

// A closed aluminium sash sits proud of the fixed lights. Fold a single
// section around all four mitres, from the dark clearance joint through
// the powder-coated face to the rubber wedge against the original pane.
function closedLight(b,p,win,parts,s,meeting,open,z){
  const last=parts.length-2
  const width=i=>win.w*(parts[i+1]-parts[i])-2*s
  // A narrow opening beside a picture window takes precedence. On an
  // even pair, mirror neighbouring units and leave tilted vents clear.
  let right=p.roomSalt!=null?p.roomSalt&1:win.seed>.5
  if(open!=null)right=open===0
  if(Math.abs(width(0)-width(last))>.026)right=width(0)>width(last)
  const i=right?last:0,w=width(i)
  if(w<.355||w>1.106)return false
  const l=win.x+win.w*(parts[i]-.5)+s,r=l+w
  const base=win.y-win.h*.5,top=base+win.h
  const split=base+win.h*(meeting??1)
  const upper=top-split-2*s>.238&&
    (open!=null?i!==open:noise(win.seed*11,win.y,p.roomSalt??p.salt)<.461)
  const a=(upper?split:base)+s,c=(upper?top:split)-s
  if(c-a<.238||c-a>1.859)return false
  const loop=(u,v,d)=>[[l+u,a+v,z+d],[r-u,a+v,z+d],[r-u,c-u,z+d],[l+u,c-u,z+d]]
  const fold=(outside,inside,col,tones,start=0)=>{
    for(let k=start;k<4;k++){
      const next=(k+1)%4
      b.face('paint',col,outside[k],outside[next],inside[next],inside[k],null,tones)
    }
  }
  const lip=loop(.009,.009,.061),face=loop(.038,.046,.047)
  fold(loop(.001,.001,.015),lip,seal,[.546,.546,.919,.919])
  fold(lip,face,p.frame,[.884,.884,1,1],1)
  // Fold the bottom rail over a projecting drip with mitred ends.
  const L=[l+.027,a+.021,z+.075],R=[r-.027,a+.021,z+.075]
  b.face('paint',p.frame,lip[0],lip[1],R,L,null,[.518,.518,.891,.891])
  b.face('paint',p.frame,L,R,face[1],face[0],null,[1,1,.856,.856])
  b.face('paint',p.frame,lip[0],L,face[0])
  b.face('paint',p.frame,R,lip[1],face[1])
  fold(face,loop(.047,.055,.001),seal,[.918,.918,.418,.418])
  return true
}

// Carry the putty or dry gasket up from the actual pane, leaving a
// separate painted return. A flat strip behind the mullion could show
// daylight under its edges at walking distance. At the perimeter, meet
// the dark backing directly on the side with no glass.
function glazingBar(b,vertical,at,s,lo,hi,z,d,frame,bedding,outer=0,slim=false){
  const point=vertical?(x,y,v)=>[at+x,y,z+v]:(x,y,v)=>[y,at-x,z+v]
  const web=(u,v,x,y,col,tones)=>b.face('paint',col,
    point(u,lo,v),point(x,lo,y),point(x,hi,y),point(u,hi,v),null,tones)
  // On side and rear lights one fold per edge reaches from glass to
  // painted face. Keep a separate straight cheek on the deeper sections.
  const root=slim?0:.001,shoulder=slim?d:.014
  if(outer<0)web(-s,-.011,-s,d,frame,[.374,.786,.881,.487])
  else{
    web(-s-.008,root,-s,shoulder,bedding,[.452,.921,.848,.388])
    if(!slim)web(-s,.014,-s,d,frame,[.553,.821,.876,.561])
  }
  web(-s,d,s,d,frame,vertical?[.69,.69,.973,.973]:[.973,.69,.69,.973])
  if(outer>0)web(s,d,s,-.011,frame,[.786,.374,.487,.881])
  else{
    if(!slim)web(s,d,s,.014,frame,[.821,.553,.561,.876])
    web(s,shoulder,s+.008,root,bedding,[.921,.452,.388,.848])
  }
}

function framedLight(b,p,win,z,sideBedding=null){
  const {x,y,w,h,seed,sliding,l,r,a,c}=win
  const tint=shade(pick(glass),.914+seed*.222)
  const colonial=p.eraStyle==='colonial',postwar=p.eraStyle==='postwar'
  const ranch=p.eraStyle==='ranch'
  const wood=timberFrame(p)
  const frame=p.bungalow&&p.salt%3===0?white:p.frame
  const compact=win.compact
  const sash=compact&&(p.cottage||p.period==='villa')
  const parts=sash?[0,1]:partition(p,win)
  const meeting=win.sideRail?(win.sideRail-y)/h+.5:win.panes?null:win.transom??((sliding||h<.721||p.modern&&p.salt%3!==0)?null:sash?.5:
    p.bungalow?.721:colonial?.5:postwar?.678:wood?.698:.751)
  const bar=wood?.062:p.aluminium?.034:.046
  const s=bar*.5
  const X=t=>x+w*(t-.5),Y=t=>y+h*(t-.5)
  const tilt=!compact&&!colonial&&!win.sideRail&&meeting&&h>1.206&&seed>.696&&(!win.transom||h*(1-meeting)<.617)
  const j=seed>.872?parts.length-2:0
  const divided=p.bungalow&&seed>.27||postwar&&p.salt%5===1&&seed>.482
  const rail=meeting!=null?Y(meeting):0
  const picture=(ranch||!!win.sideRail)&&!sliding&&parts.length===4&&!win.transom
  // The light mask stores one horizontal division. Keep the bottom
  // measured rail in that mask and model every rail on the frame.
  // A partial rail leaves the neighbouring fixed light uninterrupted.
  traceBars(win,parts,win.railPanes?null:win.rails?(win.rails[0]-y)/h+.5:picture?null:meeting)
  glassFace(b,x,y,z,w+.02,h+.02,tint)
  // Narrow putty bead or dry glazing gasket behind the moving section.
  for(const t of parts){
    const u=X(t),post=t>0&&t<1
    const half=post&&win.postHalf||s
    if(compact){
      if(!post)continue
      if(sideBedding!=null)glazingBar(b,true,u,half,a,c,z,.029,frame,sideBedding,0,true)
      else front(b,u-half,u+half,a,c,z+.029,frame,[.872,.942,.874,.794])
    }else glazingBar(b,true,u,half,Y(0),Y(1),z,.038,frame,wood?putty:seal,t===0?-1:t===1?1:0)
  }
  if(!compact)for(const t of [0,1]){
    const v=Y(t)
    glazingBar(b,false,v,s,l,r,z,.051,frame,wood?putty:seal,t?-1:1)
  }
  // A photographed top-hung light can be on either side of a post.
  // Its lower edge follows the actual transom, including low kick panels.
  if(win.vented&&!compact){
    const low=win.rails?.[0]??Y(0)
    for(const k of win.vented){
      fanlight(b,X(parts[k])+s,X(parts[k+1])-s,low+s,Y(1)-s,z+.039,
        tint,frame,[parts[k],(low-Y(0))/h,parts[k+1],1],.127)
    }
  }
  function crossbar(at,left,right){
    if(!compact)return glazingBar(b,false,at,s,left,right,z,.057,frame,wood?putty:seal)
    if(sideBedding==null)return front(b,left,right,at-s,at+s,z+.044,frame,[.748,.748,.976,.976])
    glazingBar(b,false,at,s,left,right,z,.044,frame,sideBedding,0,true)
    // A partial transom ends on the centre of the post. Close its proud
    // end there without extending the division into the fixed pane.
    if(left>l)b.face('paint',frame,[left,at-s,z+.044],[left,at+s,z+.044],
      [left,at+s+.008,z],[left,at-s-.008,z])
    if(right<r)b.face('paint',frame,[right,at-s,z+.044],[right,at-s-.008,z],
      [right,at+s+.008,z],[right,at+s,z+.044])
  }
  if(win.rails){
    const spans=win.railPanes?.map(k=>[X(parts[k]),X(parts[k+1])])??[[l,r]]
    for(const at of win.rails)for(const [left,right] of spans)crossbar(at,left,right)
    return
  }
  if(win.vented)return
  if(meeting){
    // On a ranch picture-window the upper lights pivot independently
    // at both ends. Leave the large fixed pane in the centre unbroken.
    const spans=picture?[[l,X(parts[1])],[X(parts[2]),r]]:[[l,r]]
    for(const [left,right] of spans)crossbar(rail,left,right)
    // A measured rail belongs to the two side lights only. Exclude
    // any extra divisions inferred from the broad style of the house.
    if(win.sideRail)return
    if(colonial&&h>.831){
      const m=.013
      for(let i=1;i<parts.length;i++){
        if(X(parts[i])-X(parts[i-1])<.437)continue
        const u=X((parts[i-1]+parts[i])*.5)
        front(b,u-m-.006,u+m+.006,a,c,z+.018,putty)
        front(b,u-m,u+m,a,c,z+.031,frame)
      }
      if(h>1.158&&p.salt%4!==1)for(const j of [.5*meeting,.5+.5*meeting]){
        const y=Y(j)
        front(b,l,r,y-m-.006,y+m+.006,z+.019,putty)
        front(b,l,r,y-m,y+m,z+.032,frame)
      }
    }
    if(divided)for(let i=1;i<parts.length;i++){
      if(tilt&&i===j+1)continue
      const u=X((parts[i-1]+parts[i])*.5)
      front(b,u-.014,u+.014,rail+.014,c,z+.041,frame)
      if(seed>.672){
        const mid=rail+(c-rail)*.57
        front(b,X(parts[i-1]),X(parts[i]),mid-.012,mid+.012,z+.044,frame)
      }
    }
    if(tilt){
      fanlight(b,X(parts[j])+s,X(parts[j+1])-s,rail+s,Y(1)-s,z+.043,
        tint,frame,[parts[j],meeting,parts[j+1],1],.232+.238*(seed-.696))
    }
  }
  if(sliding){
    const u=X(parts[1])
    bead(b,u+.022,u+.079,y-.31,y+.193,z+.038,z+.09,0x676b69)
    bead(b,l,r,a,a+.034,.018,.118,frame)
    return
  }
  if(compact)return
  // A closed leaf fastens from inside. Leave its outer jamb clear.
  if(!wood&&!b.level&&closedLight(b,p,win,parts,s,meeting,tilt?j:null,z))return
  if(h>.991&&seed>.348){
    const u=X(parts[seed>.711?0:parts.length-1])
    const latch=frame===white?0xa49a7c:0x434749
    bead(b,u-.033,u+.033,y-.12,y+.036,z+.041,z+.067,latch)
  }
}

// At street-block distance the mitred reveal can meet the glass in a
// single fold. Keep the same recess depth, dry frame and interior UVs as
// the walk-up model. There is no painted wall behind the opening.
function foldedLight(b,p,win,z,old){
  const {x,y,w,h}=win
  const {l,r,a,c}=win.fold??win
  const left=x-w*.5,right=x+w*.5,base=y-h*.5,head=y+h*.5
  const A=[l,a,0],B=[r,a,0],C=[r,c,0],D=[l,c,0]
  const E=[left,base,z],F=[right,base,z],G=[right,head,z],H=[left,head,z]
  const frame=old?p.trim:p.frame
  b.face('paint',frame,A,E,H,D,null,[.914,.442,.354,.871])
  b.face('paint',frame,F,B,C,G,null,[.442,.914,.871,.354])
  b.face('paint',frame,H,G,C,D,null,[.331,.331,.681,.681])
  b.face('paint',frame,A,B,F,E,null,[.963,.963,.559,.559])
  const d=win.overRoof?.091:old?.167:p.brick?.113:.128
  const u=win.l-.083,v=win.r+.083
  const U=[u,a-.017,d],V=[v,a-.017,d]
  const sill=p.brick&&!win.overRoof?shade(p.body,.84):old||p.material==='siding'?p.trim:frame
  b.face('paint',sill,A,U,V,B,null,[.746,.988,.988,.746])
  b.face('paint',sill,[u,a-.082,0],[v,a-.082,0],V,U,null,[.39,.39,.914,.914])
  framedLight(b,p,win,z)
}

export function recessedWindow(b,p,win){
  // A measured frame colour is local to this group of lights. It must
  // not alter the wall, barge boards or another elevation.
  if(win.measuredFrame!=null)p={...p,frame:win.measuredFrame,trim:win.measuredFrame}
  const {x,y,w,h,l,r,a,c}=win
  const classic=p.period==='villa'||p.cottage
  const old=classic||p.bungalow
  const tint=old?p.trim:p.brick?p.body:p.frame
  const z=classic?-.167:p.aluminium?(p.brick?-.102:-.064):p.brick?-.149:p.modern?-.118:-.083
  if(b.level&&win.compact)return foldedLight(b,p,win,z,old)
  if(win.compact)return sideLight(b,p,win,z,old)
  surrounds(b,p,win,old,z-.049,tint)
  if(p.period==='villa'&&w>.608&&h>.823){
    villaSash(b,p,win,z)
  }else if(classic){
    const previous=b.windowKey
    b.windowKey='housePane'
    sash(b,x,y,z-.053,w+.016,h+.029,p.frame,false,win.seed<.098)
    b.windowKey=previous
  }else{
    // Mask the few millimetres between the perimeter seal and timber.
    front(b,l-.013,r+.013,a-.011,c+.021,z-.011,shade(tint,.388))
    framedLight(b,p,win,z)
  }
}

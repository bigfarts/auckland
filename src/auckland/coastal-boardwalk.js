import {westernLaunch} from './coastal-ramp.js'
import {slipBase} from './coastal-ramp-level.js'
import {alongshore,crossSection,nearBoardwalk} from './coastal-boardwalk-level.js'
import {helierSlip} from './coastal-boardwalk-sites.js'
import {esplanadeFurniture} from './coastal-boardwalk-furniture.js'
import {mix,hash,jitterSeed} from './world.js'
import {shade} from '../mesh.js'

const bronze=0x746555,wood=0x8e7c70
function point(a,d,h){
  return [a.x+a.nx*d,a.h+h,a.z+a.nz*d]
}

// A low parapet in scoria with short, irregularly worn basalt capstones.
// Use the path's running distance to keep courses continuous around the
// outside of the headland and the inside of bends.
function cap(b,a,c,top){
  const span=c.s-a.s,n=Math.ceil(span/.577)
  const position=(t,d,h)=>{
    const p=point(a,d,top+h),q=point(c,d,top+h)
    return p.map((x,i)=>mix(x,q[i],t))
  }
  const rng=jitterSeed(hash(a.x,a.z,61))
  const stone=0x67615c,back=.374
  b.face('rock',0x665d54,point(c,back,top),point(a,back,top),point(a,back,-.22),
    point(c,back,-.22),[c.s*.507,.37,a.s*.507,.37,a.s*.507,.043,c.s*.507,.043],[.923,.936,.412,.394])
  b.face('rock',0x6f685e,point(a,-.039,top),point(a,back,top),point(c,back,top),point(c,-.039,top))
  if(b.level||span<.213)return
  let left=0
  const fwd=-.033
  for(let i=0;i<n;i++){
    const right=i===n-1?1:(i+rng(.722,1.254))/n
    const p=left+.006/span,q=right-.004/span
    const h=rng(.002,.018),tone=shade(stone,rng(.7,1.147))
    const d=back+rng(.004,.016),u=fwd+rng(-.013,.004)
    const bevel=rng(.013,.033)
    b.face('rock',tone,position(p,u,h),position(p,d-bevel,h),position(q,d-bevel,h),position(q,u,h))
    b.face('rock',tone,position(p,d-bevel,h),position(p,d,h-bevel),position(q,d,h-bevel),position(q,d-bevel,h))
    const split= -.234+rng(-.032,.037)
    b.face('aggregate',tone,position(p,d,h-bevel),position(p,d,split),position(q,d,split),position(q,d,h-bevel),null,[.96,.677,.637,.93])
    b.face('aggregate',shade(tone,rng(.627,1.074)),position(p,d,split-.016),position(p,d,-top-.074),
      position(q,d,-top-.074),position(q,d,split-.016),null,[.81,.412,.386,.76])
    // Islets of salt and pale lichen, mostly on the exposed coping.
    const spots=rng()>.89?6:rng()>.32?3:0
    for(let j=0;j<spots;j++){
      const cx=rng(p+.22*(q-p),p+.78*(q-p)),cz=rng(.074,.274)
      const r=Math.min(rng(.012,.114),(q-p)*span*.22)
      const tint=shade(rng()>.342?0xbeb99e:0xb9bba3,rng(.673,1.11))
      const centre=position(cx,cz,h+.0039)
      const vertices=[]
      for(let k=0;k<7;k++){
        const l=r*rng(.49,1.041),angle=Math.PI*2*k/7
        vertices.push(position(cx+Math.cos(angle)*l/span,cz+Math.sin(angle)*l,h+.0031))
      }
      for(let k=0;k<7;k++)b.face('aggregate',tint,vertices[(k+1)%7],vertices[k],centre,null,null,[.712,.811,1])
    }
    left=right
  }
}

// Dark, tightly pointed volcanic blocks on the sloping face. The
// corners weather into irregular bevels while the bedding stays visible.
function masonry(b,a,c,style,slope){
  const stone=style==='stone',bank=style==='bank',brick=style==='brick'
  const top=stone?.479:bank?.035:brick?.068:-.073
  const depth=stone?3.97:1.714
  const span=c.s-a.s
  // The yacht club's rigging apron and beach trolley lane run right
  // against a nearly upright wall. Match each end at the mitres.
  const batter=x=>x>8733&&x<8805?.092+.997*Math.max(0,(8745-x)/12,(x-8793)/12):slipBase(x)
  const left=slope??batter(a.x),right=slope??batter(c.x)
  const pos=(u,h,lift=0)=>{
    const d=stone?-.029+left*Math.min(h,0)+lift:-.065+h*.769+lift
    const f=stone?-.029+right*Math.min(h,0)+lift:d
    return [mix(a.x+a.nx*d,c.x+c.nx*f,u),mix(a.h,c.h,u)+h,mix(a.z+a.nz*d,c.z+c.nz*f,u)]
  }
  if(stone){
    // The upper face is vertical. The lower masonry slopes out
    // towards the water on a different plane.
    b.face('rock',0x746c63,pos(0,top),pos(1,top),pos(1,0),pos(0,0))
    b.face('tidalConcrete',0x999489,pos(0,0),pos(1,0),pos(1,-depth),pos(0,-depth),
      [a.s*.51,0,c.s*.51,0,c.s*.51,-depth,a.s*.51,-depth],[.918,.886,.333,.287])
    cap(b,a,c,top)
  }else b.face('rock',b.level?0x756b65:0x877a6c,pos(0,top),pos(1,top),pos(1,-depth),pos(0,-depth),
    [a.s*.51,top,c.s*.51,top,c.s*.51,-depth,a.s*.51,-depth],[1,.92,.38,.41])
  if(b.level||span<.176)return
  const rng=jitterSeed(hash(a.x,a.z,391))
  const rows=stone?15:bank?4:5
  for(let i=0;i<rows;i++){
    const count=Math.max(1,Math.round(span*rng(1.657,2.793)))
    let l=.004/span
    for(let j=0;j<count;j++){
      const r=j===count-1?1-.006/span:(j+rng(.686,1.315))/count
      const hi=top-i*.272-rng(.002,.016)
      const lo=top-(i+1)*.272+rng(.004,.013)
      const lift=rng(-.029,-.004),notch=rng(.038,.204)*(r-l)
      const wet=Math.max(0,Math.min(1,1.551-a.h-hi))
      const tone=shade(rng()>.73?0x837165:0x63605e,rng(.487,1.143)*(1-.643*wet))
      const centre=pos((l+r)*.5,mix(hi,lo,.467),lift-.028)
      const corners=[pos(l+notch,hi,lift),pos(r-notch*.526,hi,lift),pos(r,hi-.051,lift),
        pos(r,lo+.04,lift),pos(r-notch,lo,lift),pos(l+notch*.64,lo,lift),
        pos(l,lo+.073,lift),pos(l,hi-.049,lift)]
      for(let k=0;k<8;k++){
        const dark=k===1||k===5?.73:1
        b.face('aggregate',tone,corners[k],corners[(k+1)%8],centre,null,null,[dark,dark,1])
      }
      l=r+.011/span
    }
  }
}

// Stagger the warm clay pavers along the flagstaff apron. Each
// row is clipped against the same sections used by the walking plane.
function pavers(b,a,c){
  if(b.level)return
  const pitch=.229,width=.117
  const rng=jitterSeed(hash(a.x,a.z,3668))
  const pos=(s,d)=>{
    const t=(s-a.s)/(c.s-a.s)
    const h=Math.min(mix(a.w,c.w,t),d)
    return [mix(a.x+a.nx*h,c.x+c.nx*h,t),mix(a.h,c.h,t)+h*.013+.006,
      mix(a.z+a.nz*h,c.z+c.nz*h,t)]
  }
  for(let j=0;j*width<Math.max(a.w,c.w);j++){
    const d=j*width+.002,u=(j+1)*width-.002
    const off=(j&1)*pitch*.5
    for(let s=Math.floor((a.s-off)/pitch)*pitch+off;s<c.s;s+=pitch){
      const start=Math.max(a.s,s+.002),end=Math.min(c.s,s+pitch-.002)
      if(start>=end)continue
      const t=(start-a.s)/(c.s-a.s),v=(end-a.s)/(c.s-a.s)
      if(mix(a.w,c.w,t)<d&&mix(a.w,c.w,v)<d)continue
      const warm=rng()>.368
      b.face('kerb',shade(warm?0xc89378:0xd6a587,rng(.729,1.168)),
        pos(start,d),pos(start,u),pos(end,u),pos(end,d))
    }
  }
}

function edge(b,e,start,end,gate){
  const a=crossSection(e,start),c=crossSection(e,end)
  const {style,tx,tz}=e
  const mid=crossSection(e,(start+end)*.5)
  if(!b.covers(mid.x,mid.z))return
  if(style!=='bank'){
    const timber=style==='timber',brick=style==='brick'
    const front=timber?0:-.012
    // Deck planks run normal to the line of the wall. Chainage in
    // metres keeps grain, fixings and seams continuous at tile edges.
    const corners=[point(a,front,0),point(a,a.w,a.w*.013),point(c,c.w,c.w*.013),point(c,front,0)]
    const uv=[a.s,.072,a.s,a.w+.072,c.s,c.w+.072,c.s,.072]
    const stone=style==='stone'||style==='cross'
    if(stone){
      // The white centre marking divides pedestrians and bicycles. It
      // follows the curved path rather than the approximate map line.
      b.face('road',0xb4b3b4,...corners,uv.map(k=>k*.247),[.536,.924,.924,.536])
      if(style!=='cross'){
        b.line(...point(a,a.w-.067,.013*a.w-.064),...point(c,c.w-.067,.013*c.w-.064),
          .153,.166,0xaea596,'kerb')
      }
      if(Math.max(a.w,c.w)>3.18&&style!=='cross'){
        const stripe=(p,off)=>{
          const d=(p.w+.23)*.5+off
          return point(p,d,.009+.013*d)
        }
        b.face('paint',0xb1b1a9,stripe(a,-.03),stripe(a,.03),stripe(c,.03),stripe(c,-.03))
      }
    }else{
      b.face(timber?'lookoutDeck':'kerb',timber?wood:brick?(b.level?0xbf8f75:0x866953):0xd2c5b5,
        ...corners,timber?uv:null,[.89,.979,.979,.89])
    }
    if(brick)pavers(b,a,c)
    b.face('paint',0x776751,corners[0],corners[3],point(c,front,-.537),point(a,front,-.537),
      null,[.876,.831,.29,.31])
    b.face('paint',bronze,corners[2],corners[1],point(a,a.w,-.46),point(c,c.w,-.46))
    if(!b.level&&timber){
      b.line(...point(a,a.w-.027,.039),...point(c,c.w-.027,.039),.017,.053,0xa6a095)
    }
  }
  if(gate||style==='cross')return
  masonry(b,a,c,style)
  if(style==='bank')return
  if(style!=='stone'){
    const thickness=style==='brick'?.216:.132
    const h=style==='brick'?.049:.055
    b.line(...point(a,0,h),...point(c,0,h),.144,thickness,style==='brick'?0x595448:0x726257)
    if(!b.level){
      b.line(...point(a,-thickness*.5,-.151),...point(c,-thickness*.5,-.151),.237,.022,bronze)
      b.line(...point(a,0,h+.074),...point(c,0,h+.074),.012,thickness-.012,0x88796d)
    }
  }
  if(b.level!==2){
    const off=style==='stone'?.172:0
    b.hit(mid.x+mid.nx*off,mid.z+mid.nz*off,end-start,off?.432:.154,Math.atan2(-tz,tx))
  }
}

const silver=0xb5b8b8,steel=0x828889
function post(b,x,h,d){
  const full=!b.level
  b.box(x,h+.036,d,.173,.093,.177,steel,'metal',.447)
  b.pipe([x,h,d],[x,h+1.017,d],.045,silver,'lookoutRail',.041,full?9:5)
  if(!full)return
  for(const [y,top,r,q] of [[.046,.176,.081,.062],[.176,.192,.071,.066],
    [.911,.929,.061,.061],[.944,.991,.042,.073],[.991,1.043,.073,.051],[1.043,1.063,.051,.022]]){
    b.pipe([x,h+y,d],[x,h+top,d],r,y>.9?silver:steel,'lookoutRail',q,9,false)
  }
  for(const u of [-1,1])for(const v of [-1,1]){
    const z=d+v*.064,c=x+u*.064
    b.pipe([c,h+.078,z],[c,h+.101,z],.012,0x605f5a,'metal',.012,6)
  }
}

function stairs(b,g){
  if(!b.covers(g.x,g.z))return
  const {x,z,tx,tz,n,run,drop,width,half}=g
  const short=run<1.98
  b.at(x,g.h,z,Math.atan2(-tz,tx),()=>{
    if(!n){
      const half=width*.5+.067
      // Slip and trolley lanes run over the full width between the
      // rail ends. Their lower lip disappears into the dry beach.
      b.face('kerb',0xbab5a7,[-half,-drop,-run],[-half,0,0],[half,0,0],[half,-drop,-run])
      for(const sign of [-1,1]){
        const x=sign*half
        b.face('aggregate',0x8d8176,[x,-drop,-run],[x,0,0],[x,-.271,0],[x,-drop-.19,-run])
      }
      const count=Math.ceil(run/.104)
      if(!b.level)for(let j=0;j<count;j++){
        const f=(j+.68)/count
        b.box(0,-drop*f-.005,-run*f,width,.019,.014,0x8a8278)
      }
    }
    const tread=n?run/n:0,fall=n?drop/n:0
    for(let i=0;i<n;i++){
      // The first exposed nosing is one riser below the boardwalk.
      const y=-(i+1)*fall,d=-tread*(i+.5)
      b.box(0,y-.073,d,width+.143,.141,tread+.023,0xc1bcad,'kerb',.521)
      b.box(0,y+fall*.5,d+tread*.5-.032,width+.131,fall,.076,0x8e877a,'paint',.482)
      if(!b.level){
        b.box(0,y-.012,d-tread*.5,width+.138,.032,.042,0xbbb6a9,'kerb')
        for(const v of [-.024,.01,.044]){
          b.box(0,y-.002,d-tread*.5+.072+v,width+.084,.005,.009,0x777872)
        }
      }
    }
    for(const sign of [-1,1]){
      const a=sign*half
      const wing=Array.isArray(g.wing)?g.wing[sign===1?1:0]:g.wing??(short?0:1.596)
      if(n){
        b.line(a,-drop-.165,-run,a,-.199,.041,.295,.148,0x777267,'aggregate')
        b.line(a,-drop-.069,-run,a,-.076,.015,.048,.162,0xbfb9a9,'kerb')
        if(b.level!==2)b.hit(a,-run*.5,.117,run+.136)
        if(wing===false)continue
        post(b,a,-drop,-run+.068)
      }
      const pipe=(p,q,r)=>b.pipe(p,q,r,silver,'lookoutRail',r,b.level?5:9,false)
      for(const y of short&&wing<1?[.948]:[.51,.959]){
        if(n)pipe([a,y-drop,-run+.068],[a,y,.067],y>.9?.032:.022)
        if(wing)pipe([a,y,.067],[a+sign*wing,y,.067],y>.9?.031:.022)
      }
      post(b,a,0,.067)
      const bays=Math.ceil(wing/1.966)
      for(let j=1;j<=bays;j++)post(b,a+sign*wing*j/bays,0,.067)
    }
  })
}

function span(b,e){
  const cuts=[0,e.d]
  for(const g of e.gates)for(const d of [-g.half,g.half]){
    const u=g.s+d-e.s
    if(u>.003&&u<e.d-.003)cuts.push(u)
  }
  cuts.sort((a,c)=>a-c)
  for(let j=1;j<cuts.length;j++){
    const l=cuts[j-1],r=cuts[j],s=e.s+(l+r)*.5
    edge(b,e,l,r,e.gates.some(g=>Math.abs(g.s-s)<g.half))
  }
}

// Looking down the curved slip, the dry vehicle apron gives way to
// a broad, jointed concrete lane. Grooves follow the fall to the sea.
function launch(b){
  for(let i=1;i<helierSlip.length;i++){
    const [z0,x0,h0,w0]=helierSlip[i-1],[z1,x1,h1,w1]=helierSlip[i]
    if(!b.covers((x0+x1)*.5,(z0+z1)*.5))continue
    const p=(t,u,y=0)=>[mix(x0,x1,t)+u*mix(w0,w1,t),mix(h0,h1,t)+.103+y,mix(z0,z1,t)]
    const apron=z0>=-485
    const col=apron?0x716b63:z0< -519?0x77736a:0xb6ada0
    const uv=[-w0*.2,-z0*.4,-w1*.2,-z1*.4,w1*.2,-z1*.4,w0*.2,-z0*.4]
    b.face(apron?'road':'tidalConcrete',col,p(0,-.5),p(1,-.5),p(1,.5),p(0,.5),uv)
    for(const side of [-.5,.5]){
      b.face('kerb',0x938678,p(0,side),p(1,side),p(1,side,-.344),p(0,side,-.344),
        null,[.815,.728,.26,.238])
    }
    if(apron||b.level===2)continue
    b.line(...p(0,0),...p(1,0),.009,.026,0x645e56)
    b.line(...p(0,-.5),...p(0,.5),.01,.024,0x6f665c)
    if(b.level||z1> -508)continue
    const beds=Math.ceil((z1-z0)/.187)
    for(let j=0;j<beds;j++){
      const t=(j+.31)/beds
      for(const side of [-1,1]){
        b.line(...p(t,side*.014,.001),...p(t,side*.484,.001),.012,.028,0x867d71)
      }
    }
  }
}

export function boardwalk(b,grid){
  const {cx,cz,size}=b
  const r=size*.5+14
  if(!nearBoardwalk(cx,cz,r))return
  for(const {segments,gates,fittings} of alongshore){
    for(const e of segments){
      if(e.b.x<cx-r||e.a.x>cx+r||Math.abs(e.a.z-cz)>r)continue
      span(b,e)
    }
    for(const g of gates)stairs(b,g)
    for(const f of fittings)esplanadeFurniture(b,grid,f)
  }
  launch(b)
  westernLaunch(b,masonry)
}

// Saint Alban the Martyr. The surveyed heritage group includes the
// 1886 timber church, brick chancel and nave, 1923 memorial tower and
// the hall below the falling ground to the west. The west returns and
// door joinery are estimates where the street photographs are obscured.
// https://www.saintalbans.org.nz/building-1
// https://www.saintalbans.org.nz/war-memorial
// https://nzhistory.govt.nz/memorial/st-albans-church-memorial-tower
import {shade} from '../mesh.js'
import {field,sill,plate} from './architecture-public-foyer.js'
import {alban,albanPlan as plan,apse,apsePoint as arc} from './architecture-public-alban-plan.js'
import {buff,ochre,clay,litBay,brickWall,vent,memorial,downpipe} from './architecture-public-alban-detail.js'

const pi=Math.PI,half=pi*.5
const ash=0xa49c8c,cream=0xe1d9c2,white=0xf2eee2,slate=0x646a70
const lead=0x787b78,iron=0x56534a,cedar=0x9e603f,soil=0x3c3326
const aged=0xbb875d,stone=0xbeb8ac,glass=0x647582

function front(b,box,side,fn){
  const [l,a,r,h,y,t]=box
  if(side==='N')b.at((l+r)/2,0,h,0,()=>fn(r-l,y,t))
  if(side==='S')b.at((l+r)/2,0,a,pi,()=>fn(r-l,y,t))
  if(side==='E')b.at(l,0,(a+h)/2,-half,()=>fn(h-a,y,t))
  if(side==='W')b.at(r,0,(a+h)/2,half,()=>fn(h-a,y,t))
}
function lip(b,w,h,thick,d,c){
  if(!b.level)b.box(0,h,.012,w,thick,d*2,c)
  else field(b,-w*.5,w*.5,h-thick*.5,h+thick*.5,d,c)
}
function walls(b,box,tint,sides,options={}){
  for(const side of sides)front(b,box,side,(w,y,t)=>{
    const {pairs,door,band,cap,drip}=options[side]||{}
    brickWall(b,w,y,t,tint,pairs,door)
    if(b.level>1)return
    if(band)lip(b,w,band,.078,.067,stone)
    if(cap){
      lip(b,w+.111,t-.093,.179,.068,shade(tint,.91))
      lip(b,w+.151,t-.211,.054,.091,shade(tint,.57))
    }
    if(drip!=null)downpipe(b,drip,y+.246,.082,t-.188)
  })
}
function pitch(b,w,span,eave,roof,c,tiled=false){
  const d=Math.hypot(eave-roof,span),s=tiled?1.316:1/.615
  b.face(tiled?'panTiles':'roof',c,[-w/2,eave,span],[w/2,eave,span],[w/2,roof,0],[-w/2,roof,0],
    [0,0,w*s,0,w*s,d*s,0,d*s])
  if(b.level<2){
    b.box(0,eave-.052,span-.021,w,.127,.136,tiled?iron:lead,'metal')
    if(!b.level)b.box(0,eave-.132,span-.02,w,.055,.09,shade(lead,.48),'metal')
  }
}
function gable(b,box,peak,tint,c,turn=false,pad=.167,material='archBrick',tiled=false){
  const [l,a,r,h,,eave]=box,w=turn?h-a:r-l,d=turn?r-l:h-a
  b.at((l+r)/2,0,(a+h)/2,turn?-half:0,()=>{
    const y=eave-2*pad*(peak-eave)/d
    for(const sign of [-1,1]){
      b.at(0,0,0,sign<0?pi:0,()=>pitch(b,w+2*pad,d/2+pad,y,peak,c,tiled))
      b.at(sign*w/2,0,0,sign*half,()=>{
        b.face(material,tint,[-d/2,eave,0],[d/2,eave,0],[0,peak,0],null,
          [0,eave,d,eave,d/2,peak])
        if(b.level<2)for(const k of [-1,1])
          b.beam(0,peak-.064,k*(d/2+pad),y-.064,pad*.59,.136,pad+.046,material==='siding'?cream:lead,'paint')
      })
    }
    if(b.level<2)b.box(0,peak+.018,0,w+.07+pad*2,.089,.147,lead,'metal')
  })
}
function lean(b,box,height,tint,c,south=false,material='archBrick'){
  const [l,a,r,h,,y]=box,d=h-a,w=r-l
  b.at((l+r)/2,0,south?h:a,south?pi:0,()=>{
    pitch(b,w+.336,d+.174,y-.174*(height-y)/d,height,c)
    for(const k of [-1,1]){
      const x=k*w*.5
      const p=[x,y,d],q=[x,y,0],t=[x,height,0]
      b.face(material,tint,...(k>0?[p,q,t]:[q,p,t]))
      if(b.level<2)b.line(x,height,0,x,y-.061,d+.218,.16,.213,cream)
    }
  })
}

// Concentric, true-radius masonry courses. Only the fourteen-centimetre
// deep reveals flatten the brickwork to a short chord under each arch.
function sanctuary(b){
  const {u,v,r,eave,peak}=apse
  const windows=[]
  for(const mid of [-1.226,-.613,0,.613,1.226])
    for(const direction of [-1,1])windows.push(mid+direction*.085)
  let prev=-half
  const edges=[]
  function append(a,h,opening){
    const n=opening?1:Math.max(1,Math.ceil((h-a)/(b.level===0?.079:b.level===1?.137:.26)))
    for(let i=0;i<n;i++){
      const t=a+(h-a)*i/n,s=a+(h-a)*(i+1)/n
      edges.push([t,s,opening])
    }
  }
  for(const centre of windows){
    append(prev,centre-.079,false)
    append(centre-.079,centre+.079,true)
    prev=centre+.079
  }
  append(prev,half,false)
  const slant=Math.hypot(r+.166,peak-eave)
  for(const [t,s,opening] of edges){
    function course(a,h,wall,depth=0){
      const q=r+depth
      b.face('archBrick',wall,arc(a,t,q),arc(a,s,q),arc(h,s,q),arc(h,t,q),[r*t,a,r*s,a,r*s,h,r*t,h])
      if(depth&&!b.level){
        b.face('paint',wall,arc(h,t,q),arc(h,s,q),arc(h,s),arc(h,t))
        b.face('paint',shade(wall,.58),arc(a,t),arc(a,s),arc(a,s,q),arc(a,t,q))
      }
    }
    course(plan.chancel[4],55.601,buff)
    if(opening){
      const [x,,z]=arc(0,(s+t)*.5,r*Math.cos((s-t)*.5))
      b.at(x,0,z,(t+s)*.5-half,()=>litBay(b,r*Math.sin((s-t)*.5),55.601,57.826,55.72,57.499,buff))
    }else course(55.601,57.826,buff)
    course(57.826,eave,aged,.056)
    if(b.level<2){
      course(53.057,53.127,stone,.064)
      course(55.477,55.689,stone,.084)
      course(55.497,55.532,ash,.112)
      course(57.772,57.855,ochre,.124)
      course(58.528,58.591,cream,.117)
      course(58.587,58.684,iron,.159)
    }
    const q=r+.156,mid=(t+s)*.5
    b.face('panTiles',slate,arc(eave,t,q),arc(eave,s,q),[u,peak,v],null,
      [t*q*1.371,0,s*q*1.371,0,mid*q*1.371,slant*1.371])
  }
  walls(b,plan.chancel,buff,'NS')
  for(const side of ['N','S'])front(b,plan.chancel,side,(w)=>{
    if(b.level>1)return
    field(b,-w/2,w/2,57.826,eave,.056,aged,'archBrick')
    for(const [height,width,d,c] of [[53.092,.069,.064,stone],[55.583,.212,.084,stone],
      [57.814,.083,.11,ochre],[58.56,.064,.109,cream]])
      lip(b,w,height,width,d,c)
    const x=(side==='S'?1:-1)*(w*.5-.067)
    downpipe(b,x,51.345,.128,eave-.548)
    b.box(x,eave-.307,.143,.275,.389,.264,lead,'metal')
    b.box(x,eave-.104,.143,.327,.061,.302,0x75776c,'metal')
    b.box(x,52.359,.113,.391,.271,.346,stone,'aggregate')
  })
  b.at((u+30.694)/2,0,v,0,()=>{
    for(const angle of [0,pi])b.at(0,0,0,angle,()=>pitch(b,30.694-u,r+.156,eave,peak,slate,true))
  })
}

function easternCross(b){
  front(b,plan.nave,'E',(w,y,h)=>{
    const p=63.078
    b.face('archBrick',ochre,[-w*.5,h,.156],[w*.5,h,.156],[0,p,.156],null,[-w*.5,h,w*.5,h,0,p])
    for(const k of [-1,1]){
      b.beam(0,p-.181,k*(w/2+.088),h-.213,.094,.391,.273,aged,'archBrick')
      b.beam(0,p+.004,k*(w/2+.104),h-.022,.108,.119,.324,ash,'paint')
      if(!b.level)b.beam(0,p-.391,k*(w/2+.016),h-.392,.107,.058,.304,clay,'paint')
    }
    b.box(0,p+.074,.118,.331,.186,.287,ash)
    b.box(0,p+.548,.121,.158,.982,.192,ash)
    b.box(0,p+.708,.121,.644,.159,.192,ash)
  })
}

function battlements(b){
  const [l,a,r,h,,parapet]=plan.tower
  const x=(l+r)*.5,z=(a+h)*.5
  b.box(x,parapet-.411,z,r-l-.044,.143,h-a-.022,lead,'metal')
  for(const side of ['E','S','W','N'])front(b,plan.tower,side,(w)=>{
    for(const [y,thick,projection,c] of [[53.092,.069,.063,stone],[63.657,.081,.064,clay],[63.779,.067,.086,ochre],[63.974,.091,.061,ash]])
      lip(b,w+.109,y,thick,projection,c)
    b.box(0,parapet-.132,-.137,w,.312,.292,aged,'archBrick')
    const width=.946
    for(let i=0;i<4;i++){
      const centre=(i/3-.5)*(w-width)
      b.box(centre,64.268,-.183,width,.547,.361,ochre,'archBrick')
      if(b.level<2)b.box(centre,64.552,-.183,width+.036,.041,.397,ash)
    }
  })
  front(b,plan.tower,'E',()=>{
    memorial(b)
    if(b.level>1)return
    b.pipe([0,62.946,.12],[0,66.817,.12],.043,lead,'metal',.022,9)
    for(const h of [63.197,63.854])b.box(0,h,.071,.176,.069,.147,iron)
    b.box(0,52.36,.351,2.169,.596,.638,cedar)
    b.box(0,52.663,.351,2.077,.035,.529,soil)
    for(const x of [-1.037,0,1.037])b.box(x,52.429,.687,.064,.492,.043,shade(cedar,.58))
    for(const h of [52.326,52.432,52.538,52.658])sill(b,0,h,2.164,.013,.021,shade(cedar,.461),.674)
  })
  for(const side of ['S','W'])front(b,plan.tower,side,()=>{
    vent(b,0,58.943,.168)
    if(b.level<2)for(const x of [-.769,.769])vent(b,x,62.054,.109)
  })
}
function stair(b){
  const {centre,half:w,stairs,porch}=alban
  for(let i=0;i<stairs.length;i++){
    const [start,h]=stairs[i],end=stairs[i+1]?.[0]??porch+.218
    b.box(centre,(51.46+h)/2,(start+end)*.5,w*2,h-51.46,end-start,stone,'aggregate')
    if(b.level<2)b.box(centre,h-.025,start+.013,w*2+.011,.039,.062,ash)
  }
  front(b,plan.porch,'S',()=>{
    if(b.level>1)return
    for(const s of [-1,1]){
      b.beam(0,56.293,s*1.869,54.813,.161,.106,.234,stone,'paint')
      b.box(s*1.434,53.552,.093,.303,2.771,.163,aged,'archBrick')
    }
    b.box(0,55.263,.089,.058,.531,.091,stone)
    b.box(0,55.335,.089,.352,.06,.091,stone)
  })
}

function timberWalls(b,box,sides){
  for(const side of sides)front(b,box,side,(w,y,h)=>{
    const bottom=h-(box===plan.timber?4.012:3.405)
    field(b,-w/2,w/2,y,bottom,0,ash,'archBlock')
    field(b,-w/2,w/2,bottom,h,0,cream,'siding')
    if(b.level>1)return
    lip(b,w+.109,bottom,.146,.06,white)
    for(const sign of [-1,1])sill(b,sign*(w/2-.053),(h+bottom)/2,.141,h-bottom,.074,white,.021)
    const n=Math.floor(w/2.431)
    for(let i=0;i<n;i++){
      const x=(i+.5)*w/n-w*.5
      const a=bottom+.864,t=h-.489
      field(b,x-.486,x+.486,a,t,.02,iron)
      plate(b,x-.421,x+.421,a+.071,t-.071,.036,glass)
      for(const k of [-1,1])sill(b,x+.473*k,(a+t)/2,.089,t-a,.096,white,.064)
      for(const p of [a,t])sill(b,x,p,1.131,.081,.136,white,.067)
      if(b.level)continue
      for(let k=1;k<5;k++)sill(b,x,a+k*(t-a)/5,.947,.038,.057,cream,.053)
      sill(b,x,(a+t)/2,.041,t-a,.057,cream,.053)
    }
    downpipe(b,w/2-.224,y,.093,h-.147)
  })
}

function firstChurch(b){
  timberWalls(b,plan.timber,'NSW')
  gable(b,plan.timber,61.015,cream,0x8b8179,false,.449,'siding')
  timberWalls(b,plan.lobby,'NEW')
  timberWalls(b,plan.rear,'NEW')
  timberWalls(b,plan.hall,'NSWE')
  timberWalls(b,plan.link,'NEW')
  timberWalls(b,plan.vestry,'ESW')
  gable(b,plan.hall,54.521,cream,0xaca99e,true,.239,'siding')
  lean(b,plan.vestry,55.672,cream,lead,true,'siding')
  lean(b,plan.link,53.912,cream,lead,false,'siding')
  lean(b,plan.rear,55.752,cream,lead,false,'siding')
  lean(b,plan.lobby,54.108,cream,lead,false,'siding')
}
function brickExtensions(b){
  walls(b,plan.nave,aged,'NSWE',{
    N:{pairs:[[.368,56.763,58.361],[3.723,56.763,58.361]],cap:true},
    S:{pairs:[[1.092,56.887,58.434]],cap:true}
  })
  gable(b,plan.nave,62.734,aged,0x877e74,false,.141)
  easternCross(b)
  walls(b,plan.tower,aged,'ESW')
  battlements(b)
  walls(b,plan.porch,ochre,'ESW',{S:{door:true}})
  gable(b,plan.porch,56.264,aged,slate,true,.187,'archBrick',true)
  stair(b)
  walls(b,plan.south,buff,'SW',{S:{pairs:[[-.774,52.892,54.177],[1.169,52.892,54.177]],band:52.742,drip:2.225}})
  lean(b,plan.south,56.168,buff,0x8d6553,true)
  walls(b,plan.north,buff,'EN',{N:{pairs:[[.315,53.485,54.793]],drip:1.449}})
  lean(b,plan.north,56.829,buff,0xbab9b0)
  walls(b,plan.transept,aged,'NEW',{
    N:{pairs:[[0,54.084,55.861]],cap:true,band:52.479,drip:2.301},
    E:{cap:true},W:{cap:true}
  })
  gable(b,plan.transept,58.818,aged,lead,false,.138)
  walls(b,plan.aisle,buff,'NW',{N:{pairs:[[-2.198,53.116,54.182],[1.497,53.116,54.182]],band:52.647,drip:3.922}})
  lean(b,plan.aisle,56.245,buff,0x88583f)
  if(b.level>1)return
  front(b,plan.aisle,'N',()=>{
    b.box(-.278,51.926,.096,.345,5.756,.206,aged,'archBrick')
    for(const x of [-2.198,1.497])sill(b,x,53.037,1.378,.112,.159,stone,.015)
  })
  front(b,plan.transept,'N',()=>{
    for(const k of [-1,1]){
      b.box(k*2.368,53.557,.077,.239,8.583,.174,aged,'archBrick')
      b.beam(0,57.981,k*2.425,57.308,.097,.098,.192,ochre,'archBrick')
    }
  })
  front(b,plan.nave,'S',()=>downpipe(b,-5.895,53.971,.172,58.662))
}

export function albanChurch(b){
  b.at(alban.x,0,alban.z,-Math.atan2(alban.s,alban.c),()=>{
    sanctuary(b)
    brickExtensions(b)
    firstChurch(b)
  })
  return true
}

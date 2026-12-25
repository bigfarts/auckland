// Inferred fittings, with the mounting chosen from the actual panel
// depth and slope. NZ Post Postal Users’ Guide, October 2026, p22,
// specifies a street-facing opening 900–1200 mm above grade. The
// letter slots here are at least 250 × 30 mm.
// https://www.nzpost.co.nz/sites/nz/files/2026-10/postal-users-guide-oct-2026.pdf
// https://www.letterboxwarehouse.co.nz/masonry-insert-letterbox
// https://ladybugs.co.nz/shop/outdoor-living/letterboxes/behind-the-fence-letterbox-white/
import {shade} from '../mesh.js'
import {noise,clamp} from './world.js'

const chalk=0xf3f1e8,iron=0x303735,lead=0x505756
const silver=0xb6b6ae,shadow=0x151819,black=0x242728
const faces={wall:.099,block:.096,brick:.106,basalt:.153,steel:.014,picket:.01,timber:.024,slat:.038}

export function boxPlan(t,e,q,s){
  const {kind,h,key}=s
  const wall=kind==='wall'||kind==='block'||kind==='brick'||kind==='basalt'
  const open=kind==='open',face=faces[kind]||0
  const base=e.ground(t)
  const slope=Math.abs(e.ground(t+.38)-e.ground(t-.38))/.76
  const seed=noise(q.m.x,q.m.z,422)
  const dx=e.x+e.tx*t-q.x,dz=e.z+e.tz*t-q.z
  const room=q.path?dx*q.nx+dz*q.nz-q.path:2
  const above=base+h-(wall?.171:.066)-slope*1.279
  // Leave the faceplate below the coping and behind the street edge.
  // Low walls, open railings and unusually steep bays need a projecting
  // mailbox instead. The plate is only fitted against a flat surface.
  if(!s.rail&&!q.observed&&(wall&&kind!=='basalt'||kind==='slat'||kind==='timber')){
    const front=face+.052,grade=e.ground(t,front)
    const height=Math.min(grade+.964+seed*.145,above-.085)
    if(height>=grade+.93&&room-front>.548){
      return {insert:true,wall,face,flat:kind==='wall',slot:height,front,grade}
    }
  }
  const mounted=!open&&(!!s.rail||h>1.014||kind==='steel')
  const depth=wall?.136:.178
  // Keep the rear case forward of the coping, even on a railing.
  // Only the steel brackets reach back between the coping and bars.
  const gap=kind==='basalt'?.011:wall?.04:.035
  const distance=open?0:face+depth+gap
  const z=Math.min(distance,room-.548-depth-.035)
  // A mailbox must not narrow an already tight walking corridor.
  if(z<(open?-.215:distance-.004))return
  const front=z+depth+.035,grade=e.ground(t,front)
  // A photographed box can be older and much lower than a new fitting.
  const aim=open&&s.observedSlot?grade+s.observedSlot:grade+1.073+seed*.086
  const crest=open?-Infinity:base+h+(kind==='picket'?.106:.084)+slope*.17
  // A registered slot can stand on a steep bank whose surface has
  // been smoothed in the terrain mesh. Keep its surveyed elevation.
  const slot=open&&s.slotLevel!=null?s.slotLevel:mounted?aim:Math.min(grade+1.184,Math.max(aim,crest+.259))
  const rear=!mounted&&slot>crest+.241
  return {insert:false,wall,face,open,mounted,depth,z,slot,front,grade,rear}
}

function mark(b,id,y,z,style,width=.24){
  if(!id)return
  const w=clamp(.084+.048*id.length,.149,width)
  b.label({type:'house',msg:id,extra:style},0,y,z,w,.103,0xffffff,0,'traffic')
}

// A dark slot behind the folded upper lip. The lower return is sloped
// toward the street and remains just proud of the mounting plate.
function flap(b,y,z,width,col){
  const a=width*.5
  b.face('paint',0x101316,[-a,y-.022,z],[a,y-.022,z],[a,y+.022,z],[-a,y+.022,z])
  b.box(0,y+.025,z+.012,width+.022,.009,.034,col,'metal',.796)
  b.face('metal',shade(col,.688),[-a-.004,y-.023,z+.002],[a+.004,y-.023,z+.002],
    [a-.006,y-.017,z+.007],[-a+.006,y-.017,z+.007])
}

function lock(b,x,y,z,facing){
  const end=z+.014*facing
  b.pipe([x,y,z],[x,y,end],.0151,silver,'metal',.012,7)
  b.box(x,y,end,.0034,.015,.003,shadow,'metal')
}

function door(b,width,height,col){
  b.box(0,0,0,width,height,.011,shade(col,.326))
  b.box(0,0,-.007,width-.012,height-.012,.009,col,'metal',.823)
  lock(b,width*.359,-height*.176,-.01,-1)
  for(const v of [-.31,.31]){
    const x=-width*.49,y=v*height
    b.pipe([x,y-.022,-.012],[x,y+.022,-.012],.007,silver,'metal',.007,5)
  }
}

function insert(b,p,t,key,id,finish){
  const steel=key%3===0
  const col=finish??(steel?silver:black)
  const {wall,slot,face}=p
  const w=wall?.274:.277,h=wall?.174:.391
  // Extend to the far side of the fence. The collection door and lock
  // remain on the property side, below the paper slot.
  const back=wall?face-.389:-.288
  b.at(t,slot,0,0,()=>{
    const u=face+.009
    b.box(0,0,u,.313,.161,.021,col,'metal',.878)
    flap(b,0,u+.013,.257,col)
    if(id){
      const onWall=p.flat&&key%2
      if(!onWall)b.box(0,-.151,u-.004,.261,.117,.013,col,'metal')
      mark(b,id,-.15,onWall?face+.004:u+.007,onWall||steel?'dark':'light')
    }
    const y=wall?-.046:-.107
    const fit=wall?0:face-.014
    b.box(0,y,(fit+back)*.5,w,h,fit-back,steel||key%5===1?0x989b96:iron,'metal',.751)
    b.at(0,y,back,0,()=>door(b,w-.009,h-.012,black))
  })
}

export function letterbox(b,t,e,q,style,metal){
  const p=boxPlan(t,e,q,style)
  if(!p)return
  const id=String(q.f.number||'')
  const key=style.key
  if(p.insert)return insert(b,p,t,key,id,style.finish)
  const {z,mounted,depth:front,rear,open}=p
  const cottage=style.gable||style.legacy&&key%3!==1
  const body=style.finish??(cottage?chalk:key%5===2?0x884b41:key%7===1?0x35564a:metal)
  const roof=style.finish??(key%4===3?0x794337:metal)
  const height=p.slot-.059
  b.at(t,height,z,0,()=>{
    if(!mounted){
      const low=e.ground(t,z-.014)-height-.172,high=-.15
      b.box(0,(low+high)*.5,-.014,.102,high-low,.102,cottage?body:lead,'paint',.47)
      if(open)b.hit(0,0,.128,.123)
    }else{
      // A backing block bears on the fence face or, for an open
      // balustrade, a pair of brackets straddles the uprights.
      const back=(style.rail?0:p.face)-z-.008
      const d=Math.max(.019,-front-back+.014)
      b.box(0,-.043,back+d*.5,.338,.188,d,shade(body,.724),'metal',.713)
      if(style.rail)for(const x of [-.139,.139]){
        b.box(x,-.188,back*.486,.021,.024,-back+.019,iron,'metal')
        b.box(x,-.135,back+.014,.023,.126,.027,iron,'metal')
      }
    }
    b.box(0,-.162,0,.397,.033,front*2-.004,roof)
    b.box(0,-.01,0,.398,.28,front*2,body,'paint',.72)
    if(cottage){
      for(const sign of [-1,1]){
        b.beam(sign*.232,.101,0,.242,0,.023,2*front+.053,roof)
        b.beam(sign*.206,.107,0,.232,front+.011,.013,.019,shade(body,.743))
      }
      b.face('paint',body,[-.199,.109,front+.001],[.199,.109,front+.001],[0,.237,front+.001])
      b.face('paint',body,[.199,.109,-front-.001],[-.199,.109,-front-.001],[0,.237,-front-.001])
    }else{
      b.box(0,.138,0,.437,.027,2*front+.04,shade(body,1.261))
      b.box(0,.117,front+.009,.434,.023,.021,shade(roof,.86))
    }
    // A rear collection door requires clear knuckles above the
    // fence. Otherwise put the keyed door below the front aperture.
    if(rear)b.at(0,-.021,-front,0,()=>door(b,.36,.223,body))
    else{
      b.box(0,-.053,front+.001,.368,.145,.009,shade(body,.321))
      b.box(0,-.053,front+.008,.357,.135,.009,shade(body,1.061),'metal')
      lock(b,.147,-.05,front+.012,1)
    }
    b.box(0,-.139,front,.398,.013,.014,roof)
    flap(b,.059,front+.003,.298,roof)
    mark(b,id,-.05,front+(rear?.008:.016),cottage&&!style.finish,.222)
    if(!cottage&&key%3===0&&open){
      // Newspaper tube beside the post, accessible from both sides.
      b.pipe([-.117,-.235,-.172],[-.117,-.235,.176],.061,roof,'paint',.061,10,false)
      b.pipe([-.117,-.235,.176],[-.117,-.235,.187],.063,body,'paint',.063,10,false)
      b.pipe([-.117,-.235,.17],[-.117,-.235,.185],.056,0x111513,'paint',.056,10)
      b.box(-.067,-.205,0,.065,.103,.056,roof)
    }
  })
}

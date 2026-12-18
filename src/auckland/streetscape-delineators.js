// AT EMP and RM records. TCD Manual Part 5, figures 2-15 to 2-17
// and 6-13 to 6-17. Motorway barrier reflectors belong to viaduct.js.
import {groundAt} from './streetscape-height.js'
import {closest} from './streetscape-survey.js'
import {approachAt,signSite} from './streetscape-placement.js'

function bridgeSide(world,q,note){
  if(/RIGHT|YELLOW|B\/Y/i.test(note))return -1
  if(/LEFT|WHITE|B\/W/i.test(note))return 1
  // In a pair of unannotated end markers both face away from the deck.
  const bridge=world.roadAt(q.x,q.z,8,r=>r.k>=3&&r.k<=8&&!!(r.flags&2)&&
    Math.abs(q.tx*r.tx+q.tz*r.tz)>.81)
  if(!bridge)return 1
  const r=bridge.road
  const t=(r.ax+r.bx-2*q.x)*q.tx+(r.az+r.bz-2*q.z)*q.tz
  return t<0?-1:1
}

function draw(b,p,a,q){
  const {x,z}=p
  const {face,w,h,angle}=a
  const edge=face.type==='edge'
  const base=groundAt(b,x,z)+.132
  const grade=b.ground(q.x,q.z)-base
  const top=edge?.9+grade:face.type==='hazard'?1.575:Math.max(.974,1.054+grade)
  const y=top-h*.5
  const backing=edge?0xf0eee5:0x3d4040
  b.at(x,base,z,angle,()=>{
    if(edge){
      const bottom=Math.min(top-h,-.216)
      b.box(0,(top+bottom)*.5,0,w,top-bottom,.037,backing)
      b.label(face,0,y,.022,w,h,0xffffff,0,'traffic')
      const far={...face,extra:!face.extra}
      b.at(0,y,-.022,Math.PI,()=>b.label(far,0,0,0,w,h,0xffffff,0,'traffic'))
    }else{
      b.pipe([0,-.213,0],[0,top-.067,0],.032,0xd9dad4,'paint',.032,b.level?5:8)
      b.box(0,y,.036,w,h,.014,backing,'metal')
      b.label(face,0,y,.047,w,h,0xffffff,0,'traffic')
      if(!b.level)for(const t of [-.276,.276])
        b.box(0,y+t*h,.009,.115,.031,.049,0x777a73,'metal')
    }
    b.hit(0,0,w,.081)
  })
}

// Place after the larger boards. A culvert or bridge marker belongs near
// its surveyed shoulder, with little scope for relocation along the road.
export function delineators(ctx,groups){
  const {b,w}=ctx
  for(const p of groups){
    const row=p.boards.find(a=>a.code==='RM 6'||a.code==='RM 7'||a.code==='EMP')
    if(!row||Math.abs(p.x-b.cx)>b.size*.5+9||Math.abs(p.z-b.cz)>b.size*.5+9)continue
    const q=approachAt(ctx,p)
    if(!q||q.approach||q.road.flags&80||ctx.used.some(a=>a.origin===p))continue
    const type=row.code==='RM 6'?'bridge':row.code==='RM 7'?'hazard':'edge'
    if(closest(ctx.used,p.x,p.z,3.184,r=>r.items.some(a=>a.face.type===type)))continue
    const side=type==='bridge'?bridgeSide(w,q,row.note):1
    const sign=q.road.flags&1?1:side
    const left=q.nx*q.tz-q.nz*q.tx>0
    const face={type,extra:sign<0?left:!left}
    const angle=Math.atan2(-q.tx*sign,-q.tz*sign)
    const a={face,angle,w:type==='edge'?.09:.15,h:type==='hazard'?.375:.9}
    const site=signSite(ctx,p,q,[a],[])
    if(site&&b.covers(site.x,site.z))draw(b,site,a,q)
  }
}

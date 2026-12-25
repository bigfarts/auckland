// Map an unqualified fence next to a tennis court to the sports
// enclosure if it is parallel to a real side. Other specified materials,
// garden gates and openings in the source are kept intact.
import {courts,TENNIS} from './streetscape-courts.js'

export function meshFence(w,x,z,tx,tz,spec,height){
  const wire=/chain[ _-]?(link|wire)|cyclone|wire[ _-]?mesh|mesh/i.test(spec)
  if(!wire&&spec&&!/^wire$/i.test(spec))return
  let sport=false
  for(const q of courts(w,x,z,8)){
    if(!(q.kind&TENNIS))continue
    const along=Math.abs(q.tx*tx+q.tz*tz)
    const u=Math.abs((x-q.x)*q.tx+(z-q.z)*q.tz)-q.length*.5
    const v=Math.abs((z-q.z)*q.tx-(x-q.x)*q.tz)-q.width*.5
    if(along>.947&&v>-.546&&v<4.52&&u<7.72||along<.253&&u>-.493&&u<7.89&&v<4.612){
      sport=true
      break
    }
  }
  if(sport||wire)return {sport,h:height|| (sport?3.327:1.748)}
}

export function meshSpan(b,e,a,c,h,sport){
  const distance=c-a
  if(distance<.179)return
  const n=e.posts?e.posts.length-1:Math.ceil(distance/(sport?3.32:2.91))
  const steel=e.steel??(sport?0x24493e:0x777e7b)
  const mesh=e.mesh??(sport?0x1c4437:0x505950)
  const grade=e.ground
  const id=b.level===2?'far':'metal'
  let u=a,y=grade(u)
  for(let i=0;i<=n;i++){
    const v=e.posts?e.posts[i]:a+distance*i/n,top=grade(v)
    // Surveyed returns can meet the uprights of a perpendicular span.
    if(!(i===0&&(e.sharedEnds&1)||i===n&&(e.sharedEnds&2))){
      if(!b.level){
        b.pipe([v,top-.132,0],[v,top+h+.074,0],.037,steel,id,.037,7)
        b.pipe([v,top+h+.064,0],[v,top+h+.093,0],.046,steel,id,.04,7)
        b.box(v,top+.014,0,.134,.116,.134,0x7f8178,'kerb')
      }else b.box(v,top+h*.5,0,.07,h+.108,.07,steel,id)
    }
    if(i){
      const rail=sport?.043:.035
      if(b.level===2)b.face('far',steel,[u,y+h-.044,0],[v,top+h-.044,0],[v,top+h+.017,0],[u,y+h+.017,0])
      else{
        b.line(u,y+h,0,v,top+h,0,rail,rail,steel,id)
        b.line(u,y+.104,0,v,top+.104,0,.024,.024,steel,id)
        if(sport&&!b.level)b.line(u,y+h*.48,0,v,top+h*.48,0,.015,.015,steel,id)
        b.face('twine',mesh,[u,y+.079,0],[v,top+.079,0],[v,top+h,0],[u,y+h,0],
          [u,32,v,32,v,32+h,u,32+h])
        // Closely woven cloth over the wire on a reviewed windward
        // face. Use the same analytic cord material for both layers.
        if(e.screen)b.face('twine',mesh,[u,y+.124,.01],[v,top+.124,.01],
          [v,top+h-.025,.01],[u,y+h-.025,.01],
          [u*4,1,v*4,1,v*4,1+h*4,u*4,1+h*4])
      }
    }
    u=v;y=top
  }
  b.hit((a+c)*.5,0,distance,.116)
}

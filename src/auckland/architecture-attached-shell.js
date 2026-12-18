// Preserve each measured perimeter, down to the short offsets and wing
// returns, while rendering its component frontages as separate homes.
import {shade} from '../mesh.js'
import {attachedPlan,attachedSides,edgePart} from './architecture-attached.js'
import {attachedRoof} from './architecture-attached-roofs.js'
import {terraceOpenings,terraceCuts} from './architecture-terrace-openings.js'
import {cutWall} from './architecture-panelling.js'
import {elevation} from './architecture-elevation.js'
import {fascia} from './roofs.js'

const materials={metal:'batten',brick:'archBrick',board:'siding',render:'plaster'}
function shell(b,m,q,skin){
  const {w,e,h,style,body,roof,side,front,seed,floors}=q
  const l=-w*.5,r=w*.5
  const foot=Math.min(h-.74,b.ground(e.x,e.z),b.ground(e.cx,e.cz),b.ground(e.u,e.v))-.82
  const bottom=Math.min(q.y-.066,h-.1)
  const base=Math.min(foot,bottom-.29)
  const compound=style==='metal'&&floors===3
  const exposed=!side||w>3.91
  const usable=h-q.y>=2.31&&w>=3.05&&exposed&&!q.blank
  const salt=(seed>>>6)&1023
  const paint=shade(body,1-((seed>>>13)&7)*.0174)
  const p={body:paint,material:materials[style],salt,modern:true,trim:q.trim}
  b.at(e.cx,0,e.cz,e.yaw,()=>{
    b.face('far',shade(body,.446),[l,base,0],[r,base,0],[r,bottom,0],[l,bottom,0])
    if(b.level>1){
      if(usable)elevation(b,l,bottom,r,h,0,12,salt,paint,floors,Math.max(1,Math.round(w/3.26)),.49)
      else b.face('far',paint,[l,bottom,0],[r,bottom,0],[r,h,0],[l,h,0])
      return
    }
    const full={...q,cut:usable&&!b.level}
    const cuts=full.cut?terraceCuts(m,full):[]
    cutWall(b,e,p,l,r,bottom,h,front&&!b.level,false,cuts)
    if(usable)terraceOpenings(b,m,full)
    if(w<.24)return
    b.box(l+.035,(bottom+h)*.5,.024,.081,h-bottom,.081,shade(body,.777))
    b.box(0,bottom-.058,.016,w,.128,.059,shade(body,.638))
    if(compound&&usable){
      const high=skin(e.x,e.z)
      b.box(l+.074,(bottom+high)*.5,.056,.116,high-bottom,.138,shade(roof,.765))
      if(!b.level){
        b.pipe([l+.163,bottom+.02,.113],[l+.163,h-.166,.113],.038,shade(roof,.762),'paint',.038,6)
        for(let y=bottom+.267;y<h-.28;y+=1.94)b.box(l+.163,y,.093,.104,.038,.141,roof)
      }
    }
  })
}

export function attachedHomes(b,m,outline,lines,colour){
  const parts=attachedPlan(b.region,m)
  if(!parts)return false
  const rest=attachedSides(b.region,m)
  const list=parts.concat(rest)
  const p=parts[0]
  const skin=attachedRoof(b,m,outline,lines,parts,colour)
  for(const wall of lines){
    let prev=0
    const fill=end=>{
      if(end-prev<.002)return
      const e=edgePart(wall,prev,end)
      shell(b,m,{...p,w:e.w,e,side:true,front:false,blank:true},skin)
    }
    for(const q of list){
      if(q.wall.x!==wall.x||q.wall.z!==wall.z)continue
      fill(q.left)
      shell(b,m,q,skin)
      prev=q.right
    }
    fill(wall.w)
    fascia(b,wall,p.h,skin,p.body,shade(colour,.86),b.level<2,!skin.style,materials[p.style],.116)
  }
  return true
}

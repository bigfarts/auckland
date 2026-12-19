// Joinery follows one unit of the terrace, not the full cadastral line.
// The caller can cut the actual elevation first or retain a solid backing
// for reduced meshes. All heights below are absolute NZVD, x is local.
import {hash} from './world.js'

const styleKey=(m,q)=>hash(Math.round(m.x),Math.round(m.z),m.id+(q.front?37:79))

function thresholds(q,left,right){
  const list=[]
  for(const kind of ['door','garage']){
    const t=q[kind]
    if(!t)continue
    const half=Math.min(t.w*.5,right-t.x,t.x-left)
    if(half<.272)continue
    const a=q.y
    const h=Math.min(kind==='garage'?2.127:2.087,(q.h-q.y)/q.floors-.13,q.h-q.y-.372)
    if(h<1.82)continue
    list.push({kind,x:t.x,l:t.x-half,r:t.x+half,a,c:a+h,storey:0})
  }
  list.sort((a,b)=>a.x-b.x)
  if(list.length===2){
    const [a,b]=list
    const t=Math.min(b.x-.291,Math.max(a.x+.291,.5*(a.r+b.l)))
    a.r=Math.min(a.r,t-.093)
    b.l=Math.max(b.l,t+.093)
  }
  return list
}

function gallery(q,code,floors=q.floors){
  // Repeated ventilation banks and white joinery occur on the darker,
  // low-pitch three-storey rows. Cedar liners suit the broad lighter bays.
  const dark=(((q.body>>16)&255)*.24+((q.body>>8)&255)*.61+(q.body&255)*.15)<149
  const bank=floors>=3&&(q.style==='metal'||dark||code%5===1)
  const cedar=!bank&&q.front&&(q.style==='board'||q.style==='render')&&code%4!==1
  const slatted=bank||floors===2&&q.style==='metal'&&code%3===1
  return {code,bank,cedar,slatted,dark}
}

function light(list,f,q,storey,low,high,zone,accent){
  const {code,bank,cedar}=f
  let [l,r]=zone
  const full=r-l
  if(full<.627)return
  const ground=storey===0,side=!!q.side
  const count=ground||full<5.13||bank&&full<5.881?1:
    Math.min(3,Math.max(1,Math.round(full/3.37)))
  const span=full/count
  const mirror=q.index%2===1&&code%3!==2
  const gap=full<2.714?.112:ground?.174:.267
  for(let i=0;i<count;i++){
    const a=l+i*span,k=a+span
    let left=a+gap,right=k-gap
    const minor=count>1&&i===(mirror?count-1:0)
    const narrow=span<1.495||side&&minor
    const c=Math.min(high-.306,q.h-.426,low+(bank?2.175:2.27))
    const slide=!side&&(!bank||!q.front)&&!narrow&&ground&&!q.garage&&span>2.13
    const guard=!side&&!ground&&q.front&&!minor&&span>2.64&&
      (cedar&&storey===1||!bank&&code%5===2)&&c-low>1.814
    const sill=slide?.097:guard?.187:narrow?1.114:bank?.908:
      ground?.662:minor?.981:.769
    // A restored Juliet opening may sit above a full-height sliding
    // panel. Clear its 2.27 m head, brick course and both sill trims.
    const stop=guard&&storey===1?q.y+2.54:low
    const bottom=Math.min(c-.476,Math.max(low+sill,stop))
    if(bottom<low+.06)continue
    const slats=f.slatted&&!minor&&!ground&&span>2.382&&c-bottom>.827
    const shade=slats?(mirror?-1:1)*(code%2===0?-1:1):0
    const reserve=slats?.596:0
    const width=Math.min(right-left-reserve,side?1.53:minor?1.476:
      bank?1.991:slide?3.223:guard?2.758:2.436)
    if(width<.39)continue
    const center=.5*(left+right)
    const x=center-.5*reserve*shade
    const timber=cedar&&!minor&&span>2.718
    list.push({kind:'light',l:x-width*.5,r:x+width*.5,x,a:bottom,c,
      storey,slide,guard,shade,timber,narrow,minor,accent})
  }
}

// Openings have non-overlapping rectangular clear areas. Flashings and
// hoods always fit inside their own unit, including at sawtooth ends.
export function terracePattern(m,q){
  const code=styleKey(m,q)
  const form=gallery(q,code)
  const right=q.w*.5-.239,left=-right
  const step=(q.h-q.y)/q.floors
  const openings=thresholds(q,left,right),baseCount=openings.length
  const ground=[]
  let edge=left
  for(const t of openings){
    if(t.l-edge>1.042)ground.push([edge,t.l-.169])
    edge=t.r+.169
  }
  if(right-edge>.933)ground.push([edge,right])
  for(const zone of ground){
    light(openings,form,q,0,q.y,q.y+step,zone,!baseCount)
  }
  const n=q.upper?.n??q.floors
  const upper=n===q.floors?form:gallery(q,code,n)
  for(let i=1;i<n;i++){
    if(i===1&&q.french){
      // A pair of doors and two fixed sidelights serve the first-floor
      // balcony. Its deck and sunhood use these exact vertical datums.
      const w=Math.min(2.861,q.w-.917),floor=q.y+step
      openings.push({kind:'light',l:-w*.5,r:w*.5,x:0,storey:1,
        a:floor+.058,c:floor+Math.min(2.201,step-.281),slide:true,french:true})
    }else{
      const low=q.upper?q.h-(n-i)*q.upper.pitch:q.y+i*step
      const high=q.upper?q.h-(n-i-1)*q.upper.pitch:q.y+(i+1)*step
      light(openings,upper,q,i,low,high,[left,right],false)
    }
  }
  return {openings,form}
}

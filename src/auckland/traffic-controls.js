// A collection of separate centre-line nodes may describe a single
// junction, especially where one carriageway splits around a refuge.
// Follow the surveyed graph. Never join roads by plan distance alone.
import {clamp} from './world.js'
import {measuredApproach} from './streetscape-control-survey.js'

export function stopDistance(e,j){
  if(j.gate&&!j.branch)return 2.64
  const measured=j.gate&&measuredApproach(j,e)
  if(measured?.stop)return measured.stop
  let offset=0
  for(const r of j.arms.values()){
    const dot=Math.abs(e.tx*r.tx+e.tz*r.tz)
    if(dot>.8)continue
    offset=Math.max(offset,r.width*.5/Math.sqrt(1-dot*dot))
  }
  return clamp((offset||j.radius-1.72)+(j.gate?4.48:1.52),2.96,18.8)
}
const norm=(e,r)=>e.tx*r.tx+e.tz*r.tz
const circle=e=>!!(e.flags&64)
const other=(e,p)=>e.a===p?e.b:e.a
const leads=e=>e.flags&1
function junctionType(j){
  if([...j.arms.values()].some(circle))return 'roundabout'
  if(j.arms.size===3){
    const a=[...j.arms.values()]
    const two=a.filter(e=>!leads(e))
    if(two.length===1&&a.every(e=>Math.abs(norm(e,two[0]))>.58&&(!e.name||e.name===two[0].name)))return 'split'
  }
  return 'crossing'
}
function extend(j,group){
  if(j.control)return
  j.control=group;group.members.push(j)
  const ring=j.type==='roundabout'
  for(const base of j.arms.values()){
    if(ring!==circle(base))continue
    let link=base,d=base.length,prev=j,node=other(base,j)
    const middle=[]
    while(node.arms.size===2&&node!==j&&!node.gate&&!node.stop&&d<23.4){
      middle.push(node)
      const e=[...node.arms.values()].find(t=>other(t,node)!==prev)
      if(!e||circle(e)!==ring)break
      link=e;d+=e.length
      prev=node;node=other(e,node)
    }
    if(node===j||node.control&&node.control!==group)continue
    if(ring){
      if(!circle(link)||!node.arms.size)continue
    }else{
      if(!node.branch||node.type==='roundabout'||node.type==='split')continue
      if(j.type==='split'||d>(j.gate&&node.gate?22.4:15.5))continue
    }
    for(const p of middle)p.control=group
    extend(node,group)
  }
}
function setApproaches(group){
  const nodes=group.members
  const signal=nodes.some(p=>p.gate)
  const entry=nodes.flatMap(n=>n.in).filter(e=>e.a.control!==group)
  const main=entry.reduce((r,e)=>!r||e.k<r.k||e.k===r.k&&e.width>r.width?e:r,null)
  const leader=nodes.reduce((r,e)=>r.k<e.k?r:e)
  group.key=leader.k
  group.circle=leader.type==='roundabout'
  group.split=leader.type==='split'&&!signal
  // Explicitly store the zone on internal links, including tiny
  // centreline samples whose nodes are not themselves intersections.
  for(const j of nodes){
    if(group.split)continue
    j.gate=signal
    j.offset=leader.offset
    for(const e of j.in){
      if(e.a.control===group)continue
      if(nodes.length>1&&main){
        e.axis=Math.abs(norm(e,main))>=.638?0:1
        e.yieldTo=(e.k>main.k||e.stop||e.yield)&&!signal
      }
      if(group.circle){
        const tangent=[...j.arms.values()].filter(circle).reduce((best,t)=>Math.max(best,
          (t.width*.5+.24)/Math.max(.432,Math.sqrt(1-Math.min(1,norm(t,e)**2)))),0)
        e.limit=Math.min(14.9,Math.max(6.655,tangent+3.17))
        e.axis=0
        e.yieldTo=true
      }
      if(signal)e.hold=false
      if(!group.circle&&(j.gate||e.hold||e.yieldTo))e.limit=stopDistance(e,j)+2.973
    }
  }
}
function offset(node,e){
  if(node.type!=='split'||!leads(e)||e.r>.31)return e.r
  // Offset the single-way nose at a median taper towards the correct
  // side of its two-way continuation, blending to its measured centre.
  const main=[...node.arms.values()].find(t=>!leads(t))
  return main?Math.min(main.r,1.65):e.r
}
export function controls(nodes,links){
  for(const n of nodes.values())if(n.branch||n.gate||n.stop)n.type=junctionType(n)
  const groups=[]
  for(const n of nodes.values()){
    if(!n.type||n.control)continue
    const group={members:[]}
    extend(n,group);groups.push(group)
  }
  // A triangular intersection may connect the same two nodes by
  // more than one route. Mark the entire short connecting leg as inside
  // so that a driver cannot yield to their own line of traffic.
  for(const group of groups)for(const j of group.members)for(const side of j.arms.values()){
    let prev=j,p=other(side,j),d=side.length
    const interior=[]
    while(p.arms.size===2&&!p.control&&d<32){
      interior.push(p)
      const link=[...p.arms.values()].find(e=>other(e,p)!==prev)
      if(!link)break
      d+=link.length
      prev=p;p=other(link,p)
    }
    if(d<32&&p.control===group)for(const node of interior)node.control=group
  }
  for(const group of groups)setApproaches(group)
  for(const e of links.values()){
    const g=e.b.control
    if(g){
      e.internal=e.a.control===g||g.split
      e.zone=g.key
      e.circle=g.circle
      if(e.internal)e.crossing=false
    }
    e.from=offset(e.a,e)
    e.to=offset(e.b,e)
  }
}

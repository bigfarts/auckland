// Test the shape which is actually instanced at this site. Prefer the
// natural gaps between forks, then a high-pruned street form, then a
// shorter spread across an obstacle. Height and root never move.
import {treeAxes,treeForm} from './vegetation-packet.js'
import {trunkSize} from './vegetation-species.js'
import {profiles} from './vegetation-profiles.js'
import {roofOverlap} from './vegetation-roofs.js'
import {crownLimits} from './vegetation-limits.js'

const cache=new Map()
function envelope(form){
  if(!cache.has(form))cache.set(form,Uint8Array.from(atob(profiles[form]),c=>c.charCodeAt(0)))
  return cache.get(form)
}

// Pull a world-space wall normal into the plant's local frame. Its
// support along that direction varies with height and includes lean.
function measure(cut,axes,data){
  const {x,z,room,low,high}=cut
  const u=x*axes[0]+z*axes[2],v=x*axes[8]+z*axes[10]
  const lean=x*axes[4]+z*axes[6]
  const radial=Math.sqrt(u*u+v*v)/32
  const angle=Math.atan2(v,u)*8/Math.PI+16,i=Math.floor(angle)
  const a=i&15,b=(i+1)&15,right=radial*(angle-i),left=radial-right
  let over=-Infinity,extent=1,at=0,scale=1
  for(let j=low;j<=high;j++){
    const k=j*16,h=(j+.5)*.5,width=data[k+a]*left+data[k+b]*right
    if(width===0)continue
    const reach=width+lean*h
    if(reach-room>over){over=reach-room;extent=reach;at=h}
    if(reach>room)scale=Math.min(scale,(room-lean*h)/width)
  }
  cut.over=over;cut.height=at;cut.scale=scale
  return over>.028?over/Math.max(.45,extent):0
}

const turns=Array.from({length:12},(_,i)=>[Math.cos(i*Math.PI/6),Math.sin(i*Math.PI/6)])
function rotate(a,c,s){
  const m=a.slice()
  for(const k of [0,2]){
    m[k]=a[k]*c-a[k+8]*s
    m[k+8]=a[k]*s+a[k+8]*c
  }
  return m
}

// A high footbridge or the neighbouring wall of a recovered tree
// can run through the widest part of a crown. Offer an ellipse parallel
// to that edge. Keep its area and stem position.
function alongEdge(t,form,cuts){
  let edge
  const width=Math.min(t.rx,t.rz)
  for(const c of cuts)if((c.walkDeck||t.recovered&&!c.lift)&&c.room<width&&(!edge||c.room<edge.room))edge=c
  if(!edge)return
  const {x,z}=edge,tilt=t.h*.097*.153/.124
  const data=new Float32Array(12)
  const squeeze=.905+.095*(edge.room/width)**2
  treeAxes(data,0,{...t,rx:width*squeeze,rz:Math.max(t.rx,t.rz)/squeeze,
    yaw:Math.atan2(-z,x),dx:-x*tilt,dz:-z*tilt},form)
  return data
}

function choose(t,form,cuts){
  const base=new Float32Array(12)
  treeAxes(base,0,t,form.startsWith('road-')?form.slice(5):form)
  const spin=t.yaw===undefined&&!t.reference&&!t.trim
  const align=spin&&trunkSize(t)&&alongEdge(t,form,cuts)
  const lift=!t.bank&&!t.raised&&t.vault===undefined&&profiles['road-'+form]
  let winner,prune=false
  for(const high of [false,true]){
    if(high&&(!prune||!lift))break
    const data=envelope(high?treeForm({...t,raised:true}):form)
    for(let j=0;j<(align?2*turns.length:spin?turns.length:1);j++){
      const aligned=j>=turns.length
      const axes=j?rotate(aligned?align:base,...turns[j%turns.length]):base
      let cost=0
      for(const cut of cuts){
        const error=measure(cut,axes,data)
        if(!j&&cut.lift&&error)prune=true
        cost+=error*error
      }
      if(!cost&&!high&&!j)return
      // Retain the canopy's observed half-widths. Only the pattern
      // of branching within the ellipse rotates into an opening.
      cost+=(aligned?.004:j?.0006:0)+(high?.002:0)
      if(!winner||cost<winner.cost)winner={axes,data,cost,high}
      if(cost<.0007)return winner
    }
  }
  return winner
}

function fit(t,cuts,axes,data){
  const trunk=trunkSize(t)
  const tilt=trunk?.16*axes[5]:Math.min(.019*t.h,.172)
  const minimum=t.street?.624:trunk?(t.beside||t.reference?.745:.699):.395
  let area=1
  for(let i=0;i<4;i++){
    let cost=0,hit
    for(const c of cuts){
      const error=measure(c,axes,data)
      if(error>cost){cost=error;hit=c}
    }
    if(!hit)return
    const {x,z,height,over}=hit
    // Allow the crown to lean away from the wall, but do not push
    // branches on the far side back across a neighbouring path.
    const normal=x*axes[4]+z*axes[6],side=z*axes[4]-x*axes[6]
    const budget=Math.max(0,normal+Math.sqrt(Math.max(0,tilt*tilt-side*side)))
    let shift=Math.min(budget,over*.847/Math.max(height,1.7))
    for(const c of cuts){
      const dot=c.x*x+c.z*z
      if(dot<-.015)shift=Math.min(shift,Math.max(0,c.over/(dot*(c.high+.5)*.5)))
    }
    axes[4]-=shift*x;axes[6]-=shift*z
    measure(hit,axes,data)
    // Compress along the normal only. Preserve the width parallel
    // to long walls or the road edge, even at a tight corner.
    const fraction=Math.max(hit.scale,minimum/area)
    if(fraction>=1)return
    for(const k of [0,8]){
      const adjust=(x*axes[k]+z*axes[k+2])*(1-fraction)
      axes[k]-=x*adjust
      axes[k+2]-=z*adjust
    }
    area*=fraction
  }
}

// Try the nearest opening in either direction first. Large turns
// change the shade pattern even when the crown span stays the same.
const roofTurns=[0,7.5,-7.5,15,-15,22.5,-22.5,30,-30,45,-45,60,-60,90,-90,120,-120,150,-150,180]
  .map(angle=>[Math.cos(angle*Math.PI/180),Math.sin(angle*Math.PI/180)])

// The nearby wall can be lower than the roof above it. Rotate forks
// inside the already fitted ellipse before shortening any branch span.
// Keep the stem, lean, apex, species and previously resolved clearances.
function underRoof(t,form,cuts,houses){
  if(!houses?.length)return t
  const data=envelope(form),base=new Float32Array(12)
  treeAxes(base,0,t,form)
  let possible=false
  for(const edge of houses){
    const r=edge.house.r
    edge.low=0
    edge.high=Math.min(23,Math.floor(((r[2]+r[4])*.1+.175-t.y)*2/base[5]))
    // A single supporting plane cannot reject a compound outline.
    if(r[1].length>8){possible=true;continue}
    measure(edge,base,data)
    if(edge.over>.085)possible=true
  }
  if(!possible)return t
  let cost=roofOverlap(t,base,data,houses),winner
  // Ignore shallow contact on the scale of the survey and leaf tips.
  if(cost<.068)return t
  const {nx,nz}=houses
  const area=Math.abs(base[0]*base[10]-base[2]*base[8])/(.259*.259*t.rx*t.rz)
  const minimum=Math.min(1,Math.max(.786,.749/area))
  for(const c of cuts){
    measure(c,base,data)
    c.prior=Math.max(.032,c.over+.002)
  }
  for(const scale of [1,.91,minimum]){
    const penalty=3*(1-scale)**2
    if(penalty>=cost||scale<minimum)continue
    next:for(const [c,s] of roofTurns){
      if(c===1&&scale===1)continue
      const price=penalty+.15*(1-c)
      if(price>=cost)break
      const m=rotate(base,c,s)
      if(scale<1){
        // Contract in the local frame. No other directional radius
        // of the fitted ellipse can grow as the crown is shortened.
        const u=nx*m[0]+nz*m[2],v=nx*m[8]+nz*m[10]
        const d=(1-scale)/(u*u+v*v)
        for(const l of [0,2]){
          const k=d*(u*m[l]+v*m[l+8])
          m[l]-=u*k
          m[l+8]-=v*k
        }
      }
      const trial=roofOverlap(t,m,data,houses,cost-price)+price
      if(trial>=cost)continue
      for(const c of cuts){
        measure(c,m,data)
        if(c.over>c.prior)continue next
      }
      cost=trial
      winner=m
      if(cost===price)break
    }
    if(cost<=.001||scale===minimum)break
  }
  // For an unclassified pōhutukawa the survey key normally selects
  // between two habits. At the spread floor try the other, higher
  // fork profile before leaving a limb inside a neighbouring wall.
  // Keep the same ellipse and require a clear fit in every slice.
  if(minimum===1&&cost>.5&&t.kind===2&&!t.form&&!t.tagged&&
     (form==='coast'||form==='road-coast')){
    const rock=envelope('road-rock')
    // Half-steps between the sixteen directions of the profile.
    next:for(let i=0;i<32;i++){
      const angle=i*Math.PI/16,m=rotate(base,Math.cos(angle),Math.sin(angle))
      if(roofOverlap(t,m,rock,houses,.008)>=.008)continue
      for(const c of cuts){
        measure(c,m,rock)
        if(c.over>c.prior)continue next
      }
      return {...t,form:'rock',raised:true,fittedAxes:m}
    }
  }
  return winner?{...t,fittedAxes:winner}:t
}

export function fitCrown(site,t,local=false){
  if(t.wet||t.deck||t.pit!==undefined&&!t.street||t.h<1.19||t.fittedAxes)return t
  // The six measured pollard forms already lift the scaffold over
  // streets in vegetation-wind. Their low, old forks must keep the
  // measured girth and span of the interlocking avenue.
  if(t.vault!==undefined)return t
  const form=treeForm(t)
  if(!profiles[form])return t
  // Laser maxima often identify a branch of the next tree, or an
  // adjoining hedge. Such offsets must not tip the whole trunk over.
  const trunk=trunkSize(t)
  const slope=t.bankLean??t.canopySlope
  const lean=t.h*.097/.124*(slope??(t.beside?.128:.16))
  const offset=Math.hypot(t.dx,t.dz)
  if(trunk&&offset>lean)t={...t,dx:t.dx*lean/offset,dz:t.dz*lean/offset}
  const houses=!local&&trunk&&t.yaw===undefined&&!t.reference&&!t.trim&&!t.bank&&!t.street&&
    !t.grove&&!t.inferred&&!t.whorlProfile&&!t.avenue?[]:null
  const cuts=crownLimits(site,local?{...t,x:t.x+site.block.ox,z:t.z+site.block.oz}:t,houses)
  if(!cuts.length&&!houses?.length)return t
  const choice=choose(t,form,cuts)
  if(!choice)return underRoof(t,form,cuts,houses)
  const {axes,data,high}=choice
  fit(t,cuts,axes,data)
  const shift=Math.hypot(axes[4],axes[6]),limit=(slope??.16)*axes[5]
  if(trunk&&shift>limit){
    axes[4]*=limit/shift
    axes[6]*=limit/shift
  }
  const result={...t,fittedAxes:axes,dx:axes[4]/.124,dz:axes[6]/.124,raised:t.raised||high}
  return underRoof(result,treeForm(result),cuts,houses)
}

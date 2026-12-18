// The same driveway plans govern kerb cuts, walkways, parking and gates.
// Store joint coverage and the material in the existing ground atlas.
// Sealed street begins above 50 in R. Industrial hardstands start at 59 in B.
import {hash,noise} from './world.js'
import {frontageFootways} from './streetscape-fronts.js'

const finishes=[8,18,28,38,48]
const concrete='#00ff00'
export function pathMargins(g,b,pad){
  g.fillStyle=concrete
  g.beginPath()
  for(const a of frontageFootways(b,pad+1.3)){
    // A forecourt bounded by the back of a public footpath and a fence
    // often contains a sliver of turf too narrow to support any planting.
    if(Math.max(a.gapA,a.gapB)>1.078||Math.min(a.gapA,a.gapB)<-.859)continue
    g.moveTo(a.ax,a.az)
    g.lineTo(a.bx,a.bz)
    g.lineTo(a.vx,a.vz)
    g.lineTo(a.ux,a.uz)
    g.closePath()
  }
  g.fill()
}

export function finishFor(path){
  const {ax,az,bx,bz,drive,side,deck,half}=path
  const anchor=path.entryPath||path
  const seed=hash(Math.round(anchor.ax*10),Math.round(anchor.az*10),39)
  const length=Math.hypot(bx-ax,bz-az)
  const age=noise(seed,73,31)
  // Cast concrete, exposed river aggregate, brick, charcoal or asphalt.
  const kind=deck?0:drive?(age<.465?0:age<.725?1:age<.805?2:age<.902?3:4):
    (age<.622?0:age<.783?1:age<.934?2:3)
  const strips=!!(side&&drive&&length>8.3&&half>1.17&&noise(seed,4,27)<.228)
  return {kind,strips,seed,length}
}
export function accessFinish(g,path,close){
  const {ax,az,bx,bz,drive,half,joined,deck}=path
  const {kind,strips,seed,length}=finishFor(path)
  if(!(length>.056))return
  const tx=(bx-ax)/length,tz=(bz-az)/length
  const green=drive?219:255,blue=finishes[kind]
  const colour=wear=>'rgb('+wear+','+green+','+blue+')'
  g.save()
  g.transform(tz,-tx,tx,tz,ax,az)
  g.fillStyle=colour(0)
  const start=drive?-.172:-.235
  const stop=length+(joined?half*.412:.16)
  g.fillRect(-half,start,2*half,stop-start)
  if(strips){
    // Wheel strips meet in a single splayed entry rather than leaving
    // grass through the crossing from kerb to property.
    const span=Math.max(.8,length-4.51)
    const width=Math.min(.915,2*half-1.62)
    g.fillStyle='#002000'
    g.fillRect(-width*.5,.717,width,span)
    g.fillStyle=colour(0)
  }
  if(!close){g.restore();return}
  g.lineCap='butt'
  g.setLineDash([])
  function rule(wear,width){
    g.lineWidth=width
    g.strokeStyle=colour(wear)
    g.stroke()
  }
  const pitch=kind===2?.113:kind===3?.407:(drive?2.5:1.27)+noise(seed,3,18)*.52
  const across=kind===2?.222:kind===3?.611:0
  const end=Math.floor(stop/pitch)
  // Fine joints follow each boundary, including on diagonal lots. Limit
  // tiny tesserae to the rolling high-resolution mask.
  const brick=across&&g.getTransform().a**2+g.getTransform().b**2>500
  if(!strips&&kind!==4&&(!across||brick)){
    const columns=across?Math.ceil(half/across):0
    g.beginPath()
    for(let j=0;j<=end;j++){
      const s=j*pitch
      if(s>.05){
        g.moveTo(-half,s);g.lineTo(half,s)
      }
      if(across)for(let i=-columns;i<=columns;i++){
        const u=(i+(j%2)*.5)*across
        if(Math.abs(u)+.014>=half)continue
        g.moveTo(u,s);g.lineTo(u,Math.min(s+pitch,stop))
      }
    }
    if(half>1.95&&!across&&!deck){g.moveTo(0,start);g.lineTo(0,stop)}
    if(!across)rule(13,.048)
    rule(44,across?.013:.017)
  }
  // Grime on borders and the two tyre tracks. Keep these on the drive
  // rather than carrying their orientation onto an intersecting path.
  g.beginPath()
  for(const sign of [-1,1]){
    const at=sign*(half-.021)
    g.moveTo(at,start);g.lineTo(at,stop)
  }
  rule(9,.04)
  if(drive&&!deck){
    g.beginPath()
    for(const sign of [-1,1]){
      const u=sign*Math.min(half-.211,.765)
      g.moveTo(u,start)
      g.bezierCurveTo(u-.067,length*.38,u+.08,length*.77,u,stop)
    }
    rule(4,.385)
    rule(7,.224)
  }
  g.restore()
}

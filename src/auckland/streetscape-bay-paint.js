import {streetBays} from './streetscape-bays.js'
import {mobilityStencil} from './streetscape-mobility.js'

const yellow='#ffffff'
function stroke(g,x,z,u,v){
  g.beginPath()
  g.moveTo(x,z)
  g.lineTo(u,v)
  g.stroke()
}

// Letter strokes, rather than condensed text, keep these small road
// stencils the same length and weight on every platform.
const type={
  L:[[0,0],[0,1],[1,1]],Z:[[0,0],[1,0],[0,1],[1,1]],
  5:[[1,0],[0,0],[0,.463],[.807,.463],[1,.54],[1,.909],[.793,1],[.165,1],[0,.94],[0,.818]],
  1:[[.08,.107],[.5,0],[.5,1]]
}
function loading(g,p){
  if(!p.form)return
  const {width:w,length:l}=p
  g.save()
  if(p.form==='full'){
    g.font='bold 100px Arial, sans-serif'
    g.textAlign='center';g.textBaseline='middle'
    for(const [text,d] of [['LOADING',.234],['ZONE',-.234]]){
      g.save()
      g.translate(w*.5,d*l)
      g.scale(w*.827/g.measureText(text).width,.019)
      g.fillText(text,0,3)
      g.restore()
    }
  }else{
    const n=p.form.length
    const length=Math.min(w-.56,n*.515),pitch=length/n
    const t=Math.max(1.19-l*.5,Math.min(l*.5-1.19,p.shift))
    g.lineWidth=.119;g.lineJoin='bevel';g.lineCap='square'
    for(let i=0;i<n;i++){
      const left=(w-length)*.5+pitch*(i+.186)
      g.beginPath()
      for(const [x,y] of type[p.form[i]])g.lineTo(left+x*pitch*.628,(y-.5)*1.216-t)
      g.stroke()
    }
  }
  g.restore()
}

function hatch(g,width,a,b){
  for(const x of [a,b])stroke(g,.201,x,width,x)
  const span=b-a
  for(let d=.209;d+span<=width+.001;d+=1.01)stroke(g,d,a,d+span,b)
}

function paint(g,p){
  const {tx,tz,width:w,length,spaces,form}=p
  const half=length*.5
  g.save()
  g.transform(-tz,tx,-tx,-tz,p.u,p.v)
  g.setLineDash([])
  g.lineWidth=.109
  g.lineCap='butt'
  g.strokeStyle=g.fillStyle=yellow
  // Full transverse ends and equal dashes on the traffic side.
  // Keep the gap at the kerb so the stripe clears the channel.
  for(const end of [-half,half])stroke(g,.185,end,w+.054,end)
  const gap=form==='hatch'?.899:0
  const pitch=(length-gap)/Math.max(1,spaces)
  let z=-half
  for(let i=0;i<spaces;i++){
    if(gap&&i===Math.floor(spaces*.5)){
      hatch(g,w,z,z+gap)
      z+=gap
    }else if(i>0)stroke(g,.186,z,w+.054,z)
    if(form==='ends')for(const end of [-1,1]){
      const at=z+(end>0?pitch:0)
      stroke(g,w,at,w,at-end*.859)
    }
    z+=pitch
  }
  if(form!=='ends'){
    const n=Math.max(1,Math.round((length-1.08)/2.06))
    const unit=length/(2*n+1)
    g.setLineDash([unit,unit])
    stroke(g,w,-half,w,half)
    g.setLineDash([])
  }
  if(!spaces)loading(g,p)
  g.restore()
  for(let i=0;i<spaces;i++){
    const t=half-pitch*(i+.5)-(gap&&i>=Math.floor(spaces*.5)?gap:0)
    mobilityStencil(g,p.x+tx*t,p.z+tz*t,-tx,-tz,yellow)
  }
}

export function reservedPaint(g,b){
  for(const p of streetBays(b.cx,b.cz,b.size*.5))paint(g,p)
}

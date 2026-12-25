import {SPAN} from '../auckland/archive.js'
import {clamp} from '../auckland/world-math.js'
import {inBox,interior,toScreen} from './geometry.js'
import {style,pending,layers} from './layers.js'
import {recordedWalls} from './evidence.js'

const font='system-ui, sans-serif'
function ring(ctx,p,close=true){
  ctx.moveTo(p[0],p[1])
  for(let i=2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1])
  if(close)ctx.closePath()
}

function outline(ctx,f){
  ctx.beginPath()
  ring(ctx,f.path)
  for(const p of f.holes)ring(ctx,p)
}

function streetEvidence(ctx,f,scale,selected){
  const record=recordedWalls(f)
  if(!record)return
  const stroke=(lines,px,colour)=>{
    ctx.beginPath()
    for(const [a,b,c,d] of lines){
      ctx.moveTo(a,b)
      ctx.lineTo(c,d)
    }
    ctx.lineWidth=px/scale
    ctx.strokeStyle=colour
    ctx.stroke()
  }
  const width=selected?6.8:4.5
  ctx.save()
  ctx.lineCap='butt'
  const lines=record.canopy?.spans??record.lines
  stroke(lines,width+2.4,'#0d3433')
  stroke(lines,width,record.glass.length?'#21c7a2':'#55baf0')
  if(scale>=3.2&&record.glass.length){
    // The plan collapses storeys onto one another. Keep overlapping
    // openings in one stroke so their coverage is never exaggerated.
    stroke(record.glass,width*.71,'#084736')
    stroke(record.glass,width*.46,'#ffffff')
  }
  ctx.restore()
}

function vector(ctx,v,guide,pages,roads){
  if(!guide)return
  ctx.fillStyle='#eef0e8'
  ctx.beginPath()
  for(const feature of guide.coast)if(inBox(feature,v))ring(ctx,feature.path)
  ctx.fill()
  const shapes=v.close&&pages.length?pages.flatMap(s=>s.parks):guide.parks
  for(const f of shapes){
    if(!inBox(f,v)||v.scale<.07&&(f.c-f.a)*v.scale<5)continue
    ctx.fillStyle=f.k===11||f.k===12?'#a5cbcf':f.k===8?'#f0dfb3':f.k===5?'#b1cfb6':'#c8dfbd'
    ctx.beginPath()
    ring(ctx,f.path)
    ctx.fill()
  }
  const visible=v.close?roads:guide.roads.filter(f=>inBox(f,v)&&f.k<=(v.scale<.04?4:v.scale<.16?5:9))
  // Draw road casings as a group so junctions remain seamless.
  const groups=new Map()
  for(const r of visible){
    const w=clamp((r.width||[0,16,13,12,11,9,7,6,4,3][r.k]||2)*v.scale,r.k<5?1.75:.93,68)
    const key=Math.round(w*2)
    if(!groups.has(key))groups.set(key,[])
    groups.get(key).push(r)
  }
  for(const rim of [true,false]){
    ctx.strokeStyle=rim?'#d3d9d0':'#fffefa'
    for(const [key,rows] of groups){
      ctx.lineWidth=(key*.5+(rim?1.86:0))/v.scale
      ctx.beginPath()
      for(const r of rows)ring(ctx,r.path,false)
      ctx.stroke()
    }
  }
}

// Find the longest usable section of each name, clipping at the screen
// edges so even very long, unsplit carriageways can carry a readable label.
function baseline(v,p){
  let longest=0,candidate
  for(let i=2;i<p.length;i+=2){
    const [x,y]=toScreen(v,p[i-2],p[i-1])
    const dx=(p[i]-p[i-2])*v.scale,dy=(p[i+1]-p[i-1])*v.scale
    let a=0,d=1
    for(const [start,step,min,max] of [[x,dx,13,v.w-13],[y,dy,17,v.h-17]]){
      if(!step){if(start<min||start>max)d=-1;continue}
      const left=(min-start)/step,right=(max-start)/step
      a=Math.max(a,Math.min(left,right))
      d=Math.min(d,Math.max(left,right))
    }
    const len=(d-a)*Math.hypot(dx,dy)
    if(len<=longest)continue
    longest=len
    let angle=Math.atan2(dy,dx)
    if(angle>Math.PI/2)angle-=Math.PI
    if(angle< -Math.PI/2)angle+=Math.PI
    candidate={x:x+dx*(a+d)*.5,y:y+dy*(a+d)*.5,angle,len}
  }
  return candidate
}

function names(ctx,v,aerial,roads,pages,areas,keep,selected,point){
  const named=new Set(),boxes=[...keep]
  const add=(text,x,y,size,angle=0,place=false)=>{
    if(!text||named.has(text)||x<0||y<0||x>v.w||y>v.h)return
    ctx.font=(place?'700 ':'600 ')+size+'px '+font
    const w=ctx.measureText(text).width*.5
    const dx=Math.abs(Math.cos(angle))*w+15,dy=Math.abs(Math.sin(angle))*w+13
    if(x<dx||y<dy||x+dx>v.w||y+dy>v.h-14)return
    if(boxes.some(t=>Math.abs(t.x-x)<t.dx+dx&&Math.abs(t.y-y)<t.dy+dy))return
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(angle)
    ctx.strokeStyle=aerial?'rgba(14,30,34,.79)':'rgba(255,255,249,.92)'
    ctx.fillStyle=aerial?'#fffef6':place?'#184c43':'#344846'
    ctx.lineWidth=place?4.5:3.7
    ctx.strokeText(text,0,0)
    ctx.fillText(text,0,0)
    ctx.restore()
    boxes.push({x,y,dx,dy})
    named.add(text)
  }
  if(selected||point){
    const [x,y]=toScreen(v,...(selected?interior(selected):[point.x,point.z]))
    boxes.push({x,y,dx:19,dy:19})
  }
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  if(v.scale<1.6)for(const [text,,x,z,n] of areas){
    if(v.scale<.15&&n<50/v.scale)continue
    const [u,w]=toScreen(v,x,z)
    add(text,u,w-(point?.name===text?35:0),v.scale<.12?13:16,0,true)
  }
  if(v.scale<.139)return
  const byName=new Map()
  for(const road of roads){
    if(!road.name||road.k>10||!inBox(road,v))continue
    const anchor=baseline(v,road.path)
    if(!anchor||anchor.len<Math.min(81,road.name.length*4.9))continue
    if((byName.get(road.name)?.len||0)<anchor.len)byName.set(road.name,{...anchor,name:road.name})
  }
  for(const o of [...byName.values()].sort((a,b)=>b.len-a.len)){
    add(o.name,o.x,o.y,v.scale<1.15?11.5:v.scale<3.1?12.5:14,o.angle)
  }
  if(v.scale>.79)for(const s of pages)for(const p of s.places){
    if(p.name.length<=35)add(p.name,...toScreen(v,p.x,p.z),12.5,0,true)
  }
  if(v.scale>5.5)for(const s of pages)for(const a of s.addresses){
    const [x,y]=toScreen(v,a.x,a.z)
    if(x<0||x>v.w||y<0||y>v.h)continue
    named.delete(a.number)
    add(a.number,x,y,12)
  }
}

function marker(ctx,v,point,ring){
  const [x,y]=toScreen(v,...point)
  ctx.beginPath()
  ctx.arc(x,y,ring?6:7.5,0,Math.PI*2)
  ctx.fillStyle='#162f31';ctx.fill()
  ctx.lineWidth=2.6;ctx.strokeStyle=ring?'#ffe48e':'#ffffff';ctx.stroke()
  if(!ring){
    ctx.beginPath();ctx.arc(x,y,13,0,Math.PI*2)
    ctx.strokeStyle='#134940bb';ctx.lineWidth=3;ctx.stroke()
  }
}

export function draw(canvas,v,data,options){
  const {aerial,layer,hidden,focus,hover,point,areas,keep}=options
  const {pages,photos,guide}=data
  const ctx=canvas.getContext('2d',{alpha:false})
  const dpr=clamp(devicePixelRatio,1,2.5)
  const w=Math.round(v.w*dpr),h=Math.round(v.h*dpr)
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  ctx.setTransform(w/v.w,0,0,h/v.h,0,0)
  ctx.lineJoin=ctx.lineCap='round'
  ctx.fillStyle=guide?'#a5cbcf':'#d8dfd6'
  ctx.fillRect(0,0,v.w,v.h)
  ctx.save()
  ctx.translate(v.w*.5,v.h*.5)
  ctx.scale(v.scale,v.scale)
  ctx.translate(-v.x,-v.z)
  const roads=v.close?pages.flatMap(s=>s.roads.filter(r=>inBox(r,v))):guide?.roads||[]
  const air=aerial&&v.close
  if(!air||!photos.length)vector(ctx,v,guide,pages,roads)
  if(air){
    for(const {image,x,z} of photos){
      // Each photo contains one shared pixel of padding on every edge.
      ctx.drawImage(image,1,1,image.width-2,image.height-2,x,z,SPAN,SPAN)
    }
    if(!hidden){
      ctx.fillStyle='rgba(10,30,33,.18)'
      ctx.fillRect(v.left,v.top,v.w/v.scale,v.h/v.scale)
    }
  }
  const buildings=[],counts=new Map()
  const w0=clamp(.99+v.scale*.17,1.24,2.26)
  for(const s of pages){
    for(const f of s.buildings){
      if(!inBox(f,v))continue
      buildings.push(f)
      const paint=f.raw&&!s.failed?pending:style(layer,f.evidence),ink=paint[air?1:2]
      counts.set(paint,(counts.get(paint)||0)+1)
      if(hidden||f===focus)continue
      outline(ctx,f)
      ctx.fillStyle=ink+(air?'21':'40')
      ctx.fill('evenodd')
      if(air){
        ctx.strokeStyle='rgba(5,27,28,.58)'
        ctx.lineWidth=(w0+1.43)/v.scale
        ctx.stroke()
      }
      if(!f.evidence&&paint!==pending)ctx.setLineDash([4/v.scale,3/v.scale])
      ctx.lineWidth=w0/v.scale;ctx.strokeStyle=ink;ctx.stroke()
      if(!f.evidence&&paint!==pending)ctx.setLineDash([])
    }
  }
  if(!hidden)for(const f of hover===focus?[focus]:[hover,focus]){
    if(!f||!v.close||!inBox(f,v))continue
    if(f===focus&&f.evidence&&layer===layers.outline&&f.offset){
      ctx.save()
      ctx.translate(-f.offset.dx,-f.offset.dz)
      outline(ctx,f)
      ctx.setLineDash([5/v.scale,4/v.scale])
      ctx.strokeStyle='#091f28da'
      ctx.lineWidth=3.4/v.scale
      ctx.stroke()
      ctx.strokeStyle='#fff'
      ctx.lineWidth=1.7/v.scale
      ctx.stroke()
      ctx.restore()
    }
    outline(ctx,f)
    ctx.fillStyle=f===focus?'#ffc2384a':'#fdfefa59'
    ctx.fill('evenodd')
    ctx.lineWidth=(f===focus?6:4.8)/v.scale
    ctx.strokeStyle='#172424d9';ctx.stroke()
    ctx.lineWidth=(f===focus?3.65:2.25)/v.scale
    ctx.strokeStyle=f===focus?'#ffe48e':'#fff';ctx.stroke()
  }
  if(!hidden&&layer===layers.street&&v.close){
    for(const f of buildings)if(f!==focus&&(f.evidence?.walls||f.evidence?.open))streetEvidence(ctx,f,v.scale,false)
    if(focus&&inBox(focus,v))streetEvidence(ctx,focus,v.scale,true)
  }
  ctx.restore()
  if(!hidden||!v.close)names(ctx,v,air,roads,pages,areas,keep,focus,point)
  if(!hidden||!v.close){
    if(focus)marker(ctx,v,interior(focus),v.close)
    else if(point)marker(ctx,v,[point.x,point.z],false)
  }
  return {buildings,counts}
}

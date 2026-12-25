// Dimensions follow World Netball rule 1, ITF rules of tennis rule 1,
// FIBA rule 2, and FIVB section 1. The measured frame takes precedence
// where school, youth and half-court dimensions differ.
import {fieldPaving} from './streetscape-field-turfs.js'
import {ashleySurface} from './streetscape-ashley.js'
import {pitchPaint} from './streetscape-pitch-lines.js'
import {greenAprons} from './streetscape-green-aprons.js'
import {courts,greenAttachment,TENNIS,NETBALL,BASKET,VOLLEY,SINGLE,PAINT_ONLY,playingSize} from './streetscape-courts.js'

const pi=Math.PI
function style(colour,ink=0){
  return 'rgb('+(ink?43:11)+','+(ink===2?192:208)+','+(72+16*colour)+')'
}

function boundary(g,q,sport,yellow,draw){
  const [l,w]=playingSize(q,sport)
  g.strokeStyle=style(q.colour,yellow?2:1)
  g.lineWidth=.056
  g.lineCap='butt'
  g.lineJoin='miter'
  g.beginPath()
  g.rect(-l,-w,l*2,w*2)
  function line(x,z,a,c){g.moveTo(x,z);g.lineTo(a,c)}
  function arc(x,z,r,a=0,c=pi*2){
    g.moveTo(x+Math.cos(a)*r,z+Math.sin(a)*r)
    g.arc(x,z,r,a,c)
  }
  draw(l,w,line,arc)
  g.stroke()
}
function tennis(g,q){
  boundary(g,q,TENNIS,false,(l,w,line)=>{
    const lane=w*8.23/10.97,service=6.4*l/11.885
    for(const s of [-1,1]){
      line(-l,s*lane,l,s*lane)
      line(s*service,-lane,s*service,lane)
      line(s*l,0,s*(l-.1),0)
    }
    line(-service,0,service,0)
  })
}
function netball(g,q){
  boundary(g,q,NETBALL,!(q.kind&PAINT_ONLY)&&!!(q.kind&(BASKET|TENNIS)),(l,w,line,arc)=>{
    const ratio=Math.min(l/15.25,w/7.625)
    arc(0,0,.45*ratio)
    for(const sign of [-1,1]){
      line(sign*l/3,-w,sign*l/3,w)
      const a=sign*pi*.5
      arc(sign*l,0,4.9*ratio,a,a+pi)
    }
  })
}
function basketball(g,q){
  const single=!!(q.kind&SINGLE)
  boundary(g,q,BASKET,!!(q.kind&TENNIS),(l,w,line,arc)=>{
    const scale=Math.min(1,l/(single?7:14),w/7.5)
    const rim=1.575,throwLine=5.8*scale
    if(!single){
      line(0,-w-.145,0,w+.145)
      arc(0,0,1.8*scale)
    }
    for(const s of single?[1]:[-1,1]){
      const x=s*(l-throwLine),pole=s*(l-rim),start=s*pi*.5
      const half=2.45*scale
      for(const a of [-1,1]){
        line(s*l,a*half,x,a*half)
        line(s*(l-.384),a*1.25*scale,pole,a*1.25*scale)
      }
      line(x,-half,x,half)
      arc(x,0,1.8*scale,start,start+pi)
      arc(pole,0,1.25*scale,start,start+pi)
      // Parallel ends of the three-point line meet the arc at a
      // tangent to the court sideline. The ring remains 1.575 m in.
      const radius=6.75*scale,along=6.6*scale
      const join=Math.acos(along/radius)
      const depth=s*(l-rim-Math.sqrt(radius*radius-along*along))
      for(const a of [-1,1])line(s*l,a*along,depth,a*along)
      arc(pole,0,radius,start+join,start+pi-join)
    }
  })
}
function volleyball(g,q){
  boundary(g,q,VOLLEY,!!(q.kind&7),(l,w,line)=>{
    for(const i of [-1,0,1])line(i*l/3,-w,i*l/3,w)
  })
}

// Four independent sides, from the positive long axis round to
// the negative short axis. Keep the shallow rim inside the measured
// perimeter. No rink count, markings or net are inferred.
function bowlingGreen(g,q){
  const {left:l,back:w,length,width}=q
  g.fillStyle=q.ink
  g.fillRect(-l,-w,length,width)
  // Use the same material slot along the narrow ditch so that
  // filtered edges never blend through marked court paint.
  g.fillStyle='rgb(14,190,243)'
  const d=.24+.16
  for(let i=0;i<4;i++){
    const strip=q.rim>>(i*2)&3
    if(!strip)continue
    if(i%2)g.fillRect(-l,i===1?w-d:-w,length,d)
    else g.fillRect(i===0?l-d:-l,-w,d,width)
  }
}

// Two antialiased rectangles that just touch can leave 25% of the
// underlying lawn mask in a pixel. Back the shared edges first. Each
// narrow strip stays entirely inside the two measured rectangles.
function layApron(g,q,pieces){
  const l=Math.round(q.length*100),w=Math.round(q.width*100)
  const areas=[...pieces,[-l/2,-w/2,l,w]]
  for(let i=0;i<pieces.length;i++){
    const [u,v,a,c,ink]=pieces[i]
    g.fillStyle=ink
    for(let j=i+1;j<areas.length;j++){
      const [x,z,h,k]=areas[j]
      const left=Math.max(x,u),top=Math.max(z,v)
      const dx=Math.min(x+h,u+a)-left,dz=Math.min(z+k,v+c)-top
      if(!dx&&dz>0){
        const d=Math.min(32,a,h)
        g.fillRect((left-d)*.01,top*.01,d*.02,dz*.01)
      }else if(!dz&&dx>0){
        const d=Math.min(32,c,k)
        g.fillRect(left*.01,(top-d)*.01,dx*.01,d*.02)
      }
    }
  }
  for(const [x,z,l,w,mask] of pieces){
    g.fillStyle=mask
    g.fillRect(x*.01,z*.01,l*.01,w*.01)
  }
}

export function sportPaving(g,b,pad){
  pitchPaint(g,b,pad)
  ashleySurface(g,b,pad)
  fieldPaving(g,b,pad)
  const list=[...courts(b.region,b.cx,b.cz,b.size*.5+pad,true)]
  if(!list.length)return
  // Adjacent run-offs may meet. Paint every margin before any white
  // lines, or the last polygon will erase the neighbouring doubles box.
  g.save()
  g.setLineDash([])
  for(let pass=0;pass<2;pass++)for(const q of list){
    const apron=!pass&&q.ink&&greenAttachment(q,greenAprons)
    if(!pass&&q.ink&&!apron)continue
    g.save()
    g.transform(q.tx,q.tz,-q.tz,q.tx,q.x,q.z)
    if(q.ink){
      if(pass)bowlingGreen(g,q)
      else layApron(g,q,apron)
      g.restore()
      continue
    }
    g.fillStyle=style(q.colour)
    if(!pass)g.fillRect(-q.left,-q.back,q.left+q.right,q.back+q.front)
    else{
      g.fillRect(-q.length*.5,-q.width*.5,q.length,q.width)
      if(q.tennisShift){
        g.save()
        g.transform(1,0,0,1,0,q.tennisShift)
        tennis(g,q)
        g.restore()
      }else if(q.kind&TENNIS)tennis(g,q)
      if(q.kind&BASKET)basketball(g,q)
      if(q.kind&NETBALL)netball(g,q)
      if(q.kind&VOLLEY)volleyball(g,q)
    }
    g.restore()
  }
  g.restore()
}

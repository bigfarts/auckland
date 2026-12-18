import {puhiEdges,puhiSite} from './maungawhau-puhi.js'
import {deck} from './airport-finish.js'
import {bitumenPath} from './streetscape-path-finish.js'

function strip(g,start,end,fill){
  g.beginPath()
  for(let i=0;i<puhiEdges.length;i++){
    const p=puhiEdges[i][start]
    if(!i)g.moveTo(p[0],p[2])
    else g.lineTo(p[0],p[2])
  }
  for(let i=puhiEdges.length-1;i>=0;i--){
    const p=puhiEdges[i][end]
    g.lineTo(p[0],p[2])
  }
  g.closePath()
  g.fillStyle=fill
  g.fill()
}

function checker(g,x,z,v,w,l,cols,rows){
  g.fillStyle='#25e9ff'
  g.fillRect(x,z,w,l)
  g.fillStyle=deck.roadAmber
  for(let i=0;i<cols;i++)for(let j=(i+v)%2;j<rows;j+=2){
    g.fillRect(x+i*w/cols,z+j*l/rows,w/cols,l/rows)
  }
}
function zigzag(g,x,z,w,dir){
  g.beginPath()
  for(let j=0;j<=8;j++){
    const u=x+w*j/8,d=z+dir*(j%2)*1.318
    if(!j)g.moveTo(u,d)
    else g.lineTo(u,d)
  }
  g.strokeStyle=deck.roadWhite
  g.lineWidth=.142
  g.lineJoin='round'
  g.stroke()
}

function threshold(g,u,row=false){
  const b=puhiEdges.find(q=>q.u>u),a=puhiEdges[puhiEdges.indexOf(b)-1]
  const t=(u-a.u)/(b.u-a.u)
  const mix=(x,y)=>x+(y-x)*t
  const x=mix(a.x,b.x),z=mix(a.z,b.z)
  const dx=mix(a.c,b.c)-x,dz=mix(a.d,b.d)-z
  const w=Math.hypot(dx,dz),tx=dx/w,tz=dz/w
  g.save()
  g.transform(tx,tz,-tz,tx,x,z)
  if(row){
    const n=Math.round((w-.493)/.212),step=(w-.493)/n
    g.fillStyle=deck.roadWhite
    for(let j=0;j<n;j++)g.fillRect(.263+j*step,(j%2-1)*.196,step,.196)
  }else if(u<5){
    zigzag(g,.196,1.624,w-.238,1)
    zigzag(g,.196,7.91,w-.238,-1)
    g.fillStyle=deck.roadWhite
    g.fillRect(.132,8.46,w-.181,.163)
  }else if(u<120){
    checker(g,.195,-1.387,0,w-.38,.892,12,3)
    checker(g,.195,.495,1,w-.38,.892,12,3)
    zigzag(g,.213,-1.369,w-.43,-1)
    zigzag(g,.213,1.369,w-.43,1)
  }else{
    g.translate(w*.523,0)
    g.rotate(Math.PI*.25)
    checker(g,-.876,-.876,0,1.752,1.752,6,6)
    g.rotate(-Math.PI*.25)
    g.fillStyle=deck.roadWhite
    g.fillRect(-1.19,-.151,2.38,.302)
  }
  g.restore()
}

// The painted priority thresholds and narrow white chequers follow
// the orthophoto. The rubber ramp at the gate is separate geometry.
export function puhiPaint(g,b,stone){
  const r=b.size*.5+3
  if(!puhiSite(b.cx,b.cz,r))return
  g.save()
  strip(g,'beam','base',bitumenPath)
  strip(g,'base','back',stone)
  threshold(g,116.79)
  threshold(g,173.91,true)
  threshold(g,216.26,true)
  threshold(g,255.12)
  threshold(g,258.11,true)
  g.restore()
}

// The vehicle lane ends within the opening, so the checker ramp
// covers its last seven metres. Restore the zigzags beyond the sill.
export function puhiGatePaint(g,b){
  const r=b.size*.5+5
  if(Math.abs(b.cx-1226.2)>r||Math.abs(b.cz-2069)>r)return
  g.save()
  threshold(g,.256)
  g.restore()
}

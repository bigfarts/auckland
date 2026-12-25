// Reuse the standard domestic glazing, including reflections and warm
// room lighting. Measured dimensions refer to the outside of the reveals.
import {shade} from '../mesh.js'
import {noise} from './world-math.js'
import {recessedWindow} from './architecture-casements.js'
import {roomCoordinates} from './architecture-rooms.js'

const metal=0x2c2d2c,rubber=0x181e21
export function rectangle(b,l,r,a,c,z,colour,id='paint',tones){
  if(r-l>.001&&c-a>.001)b.face(id,colour,[l,a,z],[r,a,z],[r,c,z],[l,c,z],
    [0,0,r-l,0,r-l,c-a,0,c-a],tones)
}

export function reveal(b,p,l,r,a,c,d,back,open=false){
  // Faces point into the opening. A post can replace one return at
  // the open side of a deeply recessed porch.
  const trim=p.brick?p.body:p.trim
  if(!open)b.face('paint',trim,[l,a,0],[l,a,back],[l,c,back],[l,c,0],null,[.71,.39,.33,.63])
  b.face('paint',trim,[r,a,back],[r,a,0],[r,d,0],[r,d,back],null,[.39,.71,.63,.33])
  b.face('paint',trim,[l,c,back],[r,d,back],[r,d,0],[l,c,0],null,[.32,.32,.73,.73])
  b.face('paint',trim,[l,a,0],[r,a,0],[r,a,back],[l,a,back],null,[.98,.98,.49,.49])
}

function sloping(b,p,q){
  const {l,r,a,c,d,bar,rail}=q
  const z=-.142,w=r-l
  const head=x=>c+(d-c)*(x-l)/w
  const u=bar??(l+r)/2
  reveal(b,p,l,r,a,c,d,z-.014)
  b.face('housePane',0x4b585c,[l,a,z],[r,a,z],[r,d,z],[l,c,z],[0,0,1,0,1,1,0,1])
  // The transom is only in the left-hand light. A full-width bar in
  // the room mask would illuminate the other half incorrectly.
  q.glassBars=bar!=null&&Math.abs(u-l-w*.5)<.02?1:0
  for(const x of [l+.029,r-.029,...(bar==null?[]:[bar])]){
    const H=head(x)-a,width=x===bar?.084:.063
    b.box(x,a+H*.5,z+.024,width,H,.086,p.frame)
    if(!b.level)b.box(x,a+H*.5,z+.002,width+.024,H,.031,rubber)
  }
  b.line(l,c-.038,z+.03,r,d-.038,z+.03,.068,.092,p.frame)
  b.line(l-.032,c+.024,.018,r+.031,d+.024,.018,.051,.111,p.frame)
  b.box(q.x,a+.031,z+.033,w,.066,.108,p.frame)
  if(rail!=null)b.box((u+l)*.5,rail,z+.038,u-l,.065,.083,p.frame)
  b.box(q.x,a-.038,-.013,w+.142,.074,.284,shade(p.body,.86))
  if(!b.level){
    b.line(l,c-.078,z+.009,r,d-.078,z+.009,.021,.041,rubber)
    for(let x=l;x<r;x+=.094)b.box(x,a-.038,.13,.007,.075,.008,0x8b847a)
  }
}


// The lower sash and the segment above the transom share a room and a
// single aperture size. Each curved strip retains fractional UVs so the
// room at dusk remains continuous over the whole fanlight.
function fanlightArc(b,p,win,from){
  const {l,r,a,c,segment:[,spring,rise]}=win
  const half=(r-l)*.5,radius=(half*half+rise*rise)/(2*rise),peak=c+spring+rise
  const total=peak-a,start=(c-a)/total
  const v=b.batches.get('housePane')?.u
  if(v)for(let k=from+1;k<v.length;k+=2)v[k]*=start
  const count=[16,10,6][b.level],z=b.level===2?.012:-.064
  const arc=t=>peak-radius+Math.sqrt(Math.max(0,radius*radius-half*half*(2*t-1)**2))
  for(let i=0;i<count;i++){
    const t=i/count,u=(i+1)/count
    const x=l+(r-l)*t,y=arc(t),s=l+(r-l)*u,h=arc(u)
    const A=[x,y,0],B=[s,h,0],C=[x,y,z],D=[s,h,z]
    b.face('housePane',0x4b5859,[x,c,z],[s,c,z],D,C,
      [t,start,u,start,u,(h-a)/total,t,(y-a)/total])
    b.face(p.material,p.body,A,B,[s,peak+.018,0],[x,peak+.018,0],
      [x,y,s,h,s,peak+.018,x,peak+.018])
    if(b.level<2)b.face('paint',p.frame,C,D,B,A,null,[.36,.36,.79,.79])
    b.line(x,y-.029,z+.018,s,h-.029,z+.018,.064,.062,p.frame)
  }
  for(const x of [l+.026,r-.026])b.box(x,c+spring*.5,z+.027,.062,spring+.029,.089,p.frame)
  b.box(win.x,c,z+.024,r-l,.051,.078,p.frame)
}

// Shallow relief in the plaster above a rectangular ground-floor sash.
export function relievingArch(b,p,q,[,gap,rise]){
  if(b.level===2)return
  const {l,r,c}=q
  const n=b.level?8:16,low=c+gap,tone=shade(p.body,.79)
  const height=t=>low+rise*(1-(2*t-1)**2)
  for(let i=0;i<n;i++){
    const x=l+(r-l)*i/n,s=l+(r-l)*(i+1)/n
    const a=height(i/n),h=height((i+1)/n)
    b.face('plaster',shade(p.body,.95),[x,c,.013],[s,c,.013],[s,h,.013],[x,a,.013])
    b.line(x,a,.028,s,h,.028,.026,.066,tone)
  }
  for(const x of [l,r])b.box(x,c+gap*.5,.022,.022,gap,.053,tone)
}

export function bandLight(b,p,q){
  const {l,r,a,c,d,bar}=q
  const x=(r+l)*.5,y=(a+c)*.5
  const bars=bar==null?[]:Array.isArray(bar)?bar:[bar]
  const win={...q,x,y,w:r-l-.093,h:c-a-.087,compact:b.level>0,
    panes:[0,...bars.map(u=>(u-l-.0465)/(r-l-.093)),1],
    rails:q.rails??(q.rail!=null?[q.rail]:undefined),
    seed:noise(x,y,p.roomSalt)}
  const from=b.batches.get('housePane')?.u.length||0
  if(b.level===2){
    b.face('housePane',0x4b5859,[l,a,.012],[r,a,.012],[r,d,.012],[l,c,.012],[0,0,1,0,1,1,0,1])
    const half=q.postHalf??.034
    for(const t of bars)rectangle(b,t-half,t+half,a,(c+d)*.5,.024,p.frame)
    for(const at of win.rails??[]){
      const cuts=[l,...bars,r]
      if(q.railPanes)for(const k of q.railPanes)
        rectangle(b,cuts[k],cuts[k+1],at-.027,at+.027,.026,p.frame)
      else rectangle(b,l,r,at-.027,at+.027,.026,p.frame)
    }
  }else if(Math.abs(c-d)>.001)sloping(b,p,win)
  else recessedWindow(b,p,win)
  if(win.segment)fanlightArc(b,p,win,from)
  roomCoordinates(b,from,p,win)
}

export function leaf(b,p,o,z,slots){
  const [l,r,a,h,t,body]=o
  const x=(l+r)/2,width=r-l
  rectangle(b,l,r,a,t,z-.014,rubber)
  rectangle(b,l+.024,r-.024,a+.019,h-.01,z+.013,body,'paint',[.75,.75,.88,.86])
  // The high light belongs to the same entry at every distance.
  const from=b.batches.get('housePane')?.u.length||0
  if(slots){
    const [position,w,depth,...levels]=slots
    const u=l+position,left=u-w*.5,right=u+w*.5,d=z+.029
    for(const level of levels){
      const y=a+level-depth*.5,c=y+depth
      rectangle(b,left-.017,right+.017,y-.017,c+.017,z+.021,rubber)
      b.face('housePane',0x3c494a,[left,y,d],[right,y,d],[right,c,d],[left,c,d],[0,0,1,0,1,1,0,1])
      if(!b.level)for(const edge of [left,right])
        b.box(edge,(y+c)*.5,d+.004,.022,depth+.041,.021,shade(body,.86))
    }
  }
  if(t>h)b.face('housePane',0x3c494a,[l,h,z],[r,h,z],[r,t,z],[l,t,z],[0,0,1,0,1,1,0,1])
  if(t>h||slots)roomCoordinates(b,from,p,{x,y:t>h?(h+t)/2:(a+h)/2,obscure:true})
  if(b.level===2)return
  for(const u of [l,r])b.box(u,(a+t)/2,z+.01,.052,t-a+.026,.096,metal)
  for(const v of t>h?[h,t]:[t])b.box(x,v,z+.01,width,.048,.083,metal)
  b.box(x,a,z+.035,width+.028,.056,.135,0x7e8280)
  const left=slots&&slots[0]>width*.5
  const u=left?l+.132:r-.132,v=a+.973
  b.box(u,v,z+.034,.056,.185,.031,0x757474,'metal')
  if(b.level)return
  for(const y of [v,v+.077])b.pipe([u,y,z+.047],[u,y,z+.068],.018,0xc0bdb2,'metal',.02,7)
  b.box(u+(left?.047:-.047),v,z+.078,.142,.026,.024,0xa2a7a8,'metal')
  b.box(x,a+.042,z+.024,width-.074,.027,.014,shade(body,.43))
}

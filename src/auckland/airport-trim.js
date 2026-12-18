import {bayFace,white,ink} from './airport-frame.js'
import {origin} from './airport-plan.js'

// Common operations in the local coordinates of one facade or shelter.
// Most labels face the street (-d). Labels on the inside can face +d.
export function trim(f,bay){
  const frame=bayFace(f,bay)
  const {pt,at,length:w,level:y}=bay
  const angle=Math.atan2(bay.dz,bay.dx)
  const full=f.b.level===0
  function place(t,h,d,turn,draw){
    const [u,v]=at(t,d)
    f.place(u,h,v,angle+turn,draw)
  }
  function box(t,h,d,width,height,depth,col,id='paint'){
    place(t,h,d,0,()=>f.b.box(0,0,0,width,height,depth,col,id))
  }
  function post(t,d,low,high,width,col,id='paint'){
    box(t,(low+high)*.5,d,width,high-low,width,col,id)
  }
  function pipe(t,d,low,high,r,col,id='metal',radius=r,n=full?12:6){
    f.b.pipe(f.top(...pt(t,low,d)),f.top(...pt(t,high,d)),r,col,id,radius,n)
  }
  function obstacle(t,d,width,depth){
    place(t,0,d,0,()=>f.b.hit(0,0,width,depth))
  }
  function surface(key,l,r,low,high,d,colour,bottom=0){
    const q=frame.quad(l,r,low,high,d)
    const uv=[r,bottom,l,bottom,l,bottom+high-low,r,bottom+high-low]
    f.b.face(key,colour,...q.map(p=>f.top(...p)),uv)
  }
  function glass(l,r,low,high,d,col=0x77949b,bottom=0){
    surface('airportPane',l,r,low,high,d,col,bottom)
  }
  function panel(l,r,low,high,d,col,bottom=0){
    surface('airportClad',l,r,low,high,d,col,bottom)
  }
  function line(a,b,width,col,depth=width){f.line(pt(...a),pt(...b),width,col,depth)}
  function label(t,h,d,width,height,word,fg=white,bg=ink,side=-1,mode='backlit'){
    if(f.coarse)return
    place(t,h,d,side<0?Math.PI:0,()=>f.b.label(word,0,0,0,width,height,fg,bg,mode))
  }
  function board(t,h,d,width,height,word,fg=white,bg=ink,side=-1){
    box(t,h,d,width,height,.089,bg)
    label(t,h,d+side*.052,width*.927,height*.814,word,fg,bg,side)
  }
  function lamp(t,h,d,width,depth,watt=1,colour=0xfff4db){
    box(t,h+.034,d,width+.142,.091,depth+.147,0x6b7477)
    box(t,h-.022,d,width,.038,depth,colour,'archLantern')
    if(f.coarse||watt<=0)return
    const [x,,z]=f.top(...pt(t,h,d))
    f.b.canopyLights??=[]
    f.b.canopyLights.push([x,z,h-.044,h-y-.044,-origin[2]-angle,watt])
  }
  return {...frame,w,y,full,place,box,pipe,post,line,obstacle,surface,curtain:glass,clad:panel,label,board,lamp}
}


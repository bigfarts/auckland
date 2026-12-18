// Canted front-room bays on timber houses. Work in a local section at
// floor level. The sill, wall boards and head flashings turn both corners,
// with a separate pane and depth reveal in each splayed return.
import {shade} from '../mesh.js'
import {noise} from './world.js'
import {bead,lining,weatherSkin} from './architecture-panelling.js'
import {recessedWindow} from './architecture-casements.js'
import {recess} from './architecture-recess.js'

function sideLight(b,p,cut,split){
  const {l,r,a,c}=cut
  const trim=p.old?p.trim:p.frame
  const d=p.old?-.078:-.043
  lining(b,l,r,a,c,d-.021,.059,p.trim)
  b.face('housePane',p.old?0x414d50:0x4e5a5c,
    [l,a,d],[r,a,d],[r,c,d],[l,c,d],[0,0,1,0,1,1,0,1])
  const span=p.old?.071:.05
  for(const x of [l,r])bead(b,x-span*.5,x+span*.5,a,c,d+.011,.092,trim)
  for(const y of [a,c,a+(c-a)*split])bead(b,l,r,y-.022,y+.022,d+.014,d+.073,trim)
}

function panel(b,p,width,side,sill,head,top,bottom){
  const l=-width*.5,r=-l
  const inset=side?.105:p.old?.164:.118
  const a=sill,c=head,x=0,y=(a+c)*.5
  const w=width-2*inset-.087,h=c-a-.081
  const cut={l:l+inset,r:r-inset,a,c,x,y,w,h,lead:true,seed:noise(width,p.salt,774)}
  const trim=p.trim
  const tint=p.brick?trim:p.body
  const bounds={left:l,right:r,base:bottom,head:top,z:.036}
  // A bay on brickwork often has painted timber below the glass.
  weatherSkin(b,p,l,r,bottom,top,tint,[cut],v=>v<=sill?.812:.933)
  if(side)sideLight(b,p,cut,p.period==='villa'?.508:p.bungalow?.721:.749)
  else recessedWindow(b,{...p,receiver:bounds,
    ...(p.brick?{brick:false,material:'siding',body:trim}:{})},cut)
  for(const x of [l+.023,r-.023])bead(b,x-.035,x+.035,bottom,top,.003,.086,trim)
  bead(b,l-.026,r+.026,bottom-.049,bottom+.048,.004,.104,trim)
  bead(b,l-.031,r+.031,a-.066,a+.004,.002,.132,trim)
  bead(b,l-.031,r+.031,top-.164,top-.067,.003,.112,trim)
  recess(b,bounds,0,top-.031,width,.139,.304,.439)
  if(!side&&p.old&&sill-bottom>.571){
    const count=Math.round(width/.611)
    for(let j=1;j<count;j++){
      const t=l+j*width/count
      bead(b,t-.034,t+.034,bottom+.025,sill-.128,.014,.081,trim)
    }
  }
}

function roof(b,p,span,face,d,rise){
  const line=p.roof
  const rear=span*.5+.134,fore=face*.5+.053
  const outer=d+.173
  const a=[-rear,rise,.017],q=[-fore,rise-.173,outer],r=[fore,rise-.173,outer],s=[rear,rise,.017]
  // Three real planes meet at two short hip flashings. Their corrugations
  // run down the fall of each surface rather than continuously around it.
  const u=[-fore+.193,rise,.017],v=[fore-.193,rise,.017]
  const normal=outer/.618
  b.face('roof',line,q,r,v,u,[0,0,fore*3.24,0,fore*3.24-.312,normal,.312,normal])
  b.face('roof',line,a,q,u,null,[0,1.43,0,0,1.34,1.09])
  b.face('roof',line,r,s,v,null,[0,0,0,1.43,-1.34,1.09])
  const dark=shade(line,.729)
  for(const [left,right] of [[a,q],[q,r],[r,s]]){
    const down=t=>[t[0],t[1]-.091,t[2]]
    b.face('paint',p.trim,down(left),down(right),right,left,null,[.623,.623,.804,.804])
    b.line(...left,...right,.034,.046,dark)
  }
  b.line(...q,...u,.049,.055,line)
  b.line(...r,...v,.049,.055,line)
  b.box(0,rise-.041,.047,2*rear,.204,.047,line)
  const under=([x,y,z])=>[x,y-.089,z]
  b.face('paint',shade(p.trim,.658),under(a),under(s),under(r),under(q))
}

export function bayWindow(b,p,x,y,w,h,coarse,covered=false){
  const span=Math.min(3.217,w-.181),splay=.388
  const face=span-2*splay,d=p.old?.492:.434
  if(face<1.027)return false
  const side=Math.hypot(d,splay),yaw=Math.atan2(d,splay)
  const rise=h-.179,top=rise-.146,bottom=-.119
  const sill=p.period==='villa'?.613:p.bungalow?.682:.779
  const head=Math.min(p.old?2.538:2.291,top-.247)
  const interior=(width,tight)=>{
    if(b.level){coarse(width,head,sill,top,bottom,!tight);return}
    panel(b,p,width,tight,sill,head,top,bottom)
  }
  b.at(x,y,0,0,()=>{
    b.at(0,0,d,0,()=>interior(face,false))
    for(const s of [-1,1]){
      b.at(s*(face+splay)*.5,0,d*.5,s*yaw,()=>interior(side,true))
    }
    if(covered){
      const a=span*.5+.039,c=face*.5+.039
      b.face('paint',p.trim,[-a,top,.007],[-c,top,d+.039],[c,top,d+.039],[a,top,.007])
    }else roof(b,p,span,face,d,rise)
    // The base returns to the wall. Occupancy follows both the chamfer
    // and the front window, including at the coarser walking level.
    b.face('paint',shade(p.trim,.587),[-span*.5,bottom,0],[span*.5,bottom,0],
      [face*.5,bottom,d],[-face*.5,bottom,d])
    b.hit(0,d*.294,span-.173,d*.593)
    b.hit(0,d*.838,face+.273,d*.562)
    if(!b.level)for(const sign of [-1,1]){
      const u=sign*(face*.5-.136)
      b.line(u,bottom-.364,.043,u,bottom-.046,d-.071,.085,.113,p.frame)
      b.box(u,bottom-.055,d*.486,.113,.103,d+.071,p.trim)
      b.box(u,bottom-.186,.047,.124,.47,.113,p.trim)
    }
  })
  recess(b,p.receiver,x,y+top*.5,span,top+.193,.442,.543)
  return true
}

// Door hardware and a shallow, enclosed apartment vestibule. The public
// footway ends at the outside face of the security door. The lift doors,
// ceiling, cards and boxes are separate objects behind laminated glass.
import {furnishing,print} from './architecture-lobby-fitout.js'
import {shade} from '../mesh.js'
import {bead} from './architecture-panelling.js'
import {finishedFace,alloy,oak} from './architecture-joinery-finish.js'

const black=0x212526
const steel=0xb9b6aa
const strip=0xc6bea3
const grout=0x82796e

export function panel(b,l,r,a,h,z,tone,mat='paint',ao=.813){
  if(l>=r||a>=h)return
  b.face(mat,tone,[l,a,z],[r,a,z],[r,h,z],[l,h,z],null,[ao,ao,.975,.975])
}

export function underLight(b,t,y,z,w){
  const x=t-w*.5,u=t+w*.5
  b.face('paint',black,[x-.028,y+.01,z-.077],[u+.028,y+.01,z-.077],
    [u+.028,y+.01,z+.077],[x-.028,y+.01,z+.077])
  b.face('archLantern',0xffe3b7,[x,y,z-.056],[u,y,z-.056],[u,y,z+.056],[x,y,z+.056])
  const point=b.worldPoint(t,y,z)
  const angle=Math.atan2(b.m.elements[8],b.m.elements[0])
  b.canopyLights??=[]
  b.canopyLights.push([point.x,point.z,point.y,y,angle,w,3])
}

export function mailboxes(b,x,y,z,w,rows,cols,frame){
  const pitch=w/cols,h=.116
  const l=x-.5*w,r=x+.5*w
  bead(b,l-.052,r+.052,y-.051,y+rows*h+.051,z-.096,z,frame)
  panel(b,l-.008,r+.008,y-.007,y+rows*h+.008,z+.002,black)
  const sheen=shade(frame,1.338)
  for(let j=0;j<rows;j++){
    const top=y+(j+1)*h
    const metal=shade(frame,.967+.014*((j*7)%6))
    panel(b,l,r,top-h+.004,top-.002,z+.008,metal)
    panel(b,l,r,top-.022,top-.017,z+.013,sheen)
    panel(b,l,r,top-.084,top-.062,z+.012,black)
    if(b.level)continue
    for(let k=0;k<cols;k++){
      const u=l+(k+1)*pitch
      panel(b,u-.029,u-.002,top-.085,top-.06,z+.016,metal)
      panel(b,u-.057,u-.017,top-.055,top-.03,z+.014,strip)
      panel(b,u-.074,u-.062,top-.043,top-.031,z+.016,black)
    }
  }
  for(let i=1;i<cols;i++){
    const u=l+i*pitch
    panel(b,u-.002,u+.002,y,y+rows*h,z+.019,black)
  }
}

function lift(b,x,z,h,frame,detail){
  const a=x-.661,c=x+.661
  bead(b,a-.081,c+.081,.002,h+.108,z-.022,z+.023,frame)
  panel(b,a,c,.004,h,z+.035,black)
  if(detail){
    finishedFace(b,a+.019,x-.006,.026,h-.021,z+.043,0x8d8a80,alloy,5,x)
    finishedFace(b,x+.006,c-.019,.026,h-.021,z+.043,0xa6a59d,alloy,7,x)
  }else panel(b,a+.018,c-.018,.027,h-.021,z+.043,0x89887e)
  panel(b,x-.002,x+.002,.023,h-.024,z+.048,black)
  panel(b,a-.089,c+.089,.003,.023,z+.052,steel)
  panel(b,x-.162,x+.162,h+.026,h+.081,z+.035,black)
  if(!detail)return
  panel(b,x-.028,x+.028,h+.044,h+.063,z+.041,0xb39257,'archSign')
  panel(b,a-.066,a-.021,.986,1.279,z+.041,steel)
  for(const j of [.999,1.087])panel(b,a-.057,a-.03,j,j+.028,z+.044,black)
  for(const u of [a+.061,c-.073])panel(b,u,u+.012,.034,h-.026,z+.049,0xc7c5b7)
}

function wallReturn(b,x,back,h,s,side){
  const front=.084
  const a=side<0?front:back,c=side<0?back:front
  b.face('plaster',s.wall,[x,0,a],[x,0,c],[x,h,c],[x,h,a],null,[.384,.337,.782,.639])
  const d=front-back
  const t=x-side*.021
  b.face('paint',s.metal,[t,0,a],[t,0,c],[t,.121,c],[t,.121,a])
  if(b.level)return
  b.at(x,0,(back+front)*.5,-side*Math.PI*.5,()=>{
    if(d>1.25&&side<0&&!s.hotel&&!(s.hand===1&&s.tall)){
      const w=Math.min(2.06,d-.332)
      mailboxes(b,0,.751,.106,w,6,Math.max(3,Math.round(w/.31)),s.metal)
    }else if(d>.984){
      const w=Math.min(2.06,d-.397)
      print(b,s,w)
    }
  })
}

export function entranceHall(b,p,half,h,d,step){
  const s=p.suite
  const l=-half,r=half
  const z=-d
  // The vestibule can climb behind the door where the surveyed courtyard
  // is higher than the public kerb. Keep the outside sill at grade.
  const rise=step+.019
  const stone=s.industrial?0x89847b:s.hand===2?0xc1b79d:s.hotel?0xc9b69d:0xb2aa97
  b.face('paint',stone,[l,0,.177],[r,0,.177],[r,rise,z],[l,rise,z],null,[.782,.782,.45,.45])
  b.face('paint',0xd6cdb7,[l,h,z],[r,h,z],[r,h,.153],[l,h,.153])
  for(const side of [-1,1])wallReturn(b,half*side,z,h,s,side)
  panel(b,l,r,0,h,z,s.wall,'plaster',.517)
  const desk=s.hotel&&half>1.638&&d>1.997&&rise<.381
  const centre=desk?-.88:half>1.933?(s.hand-1)*.367:0
  const tall=p.height>=11.7||s.tall||s.hotel
  const head=Math.min(h-rise-.127,2.144)
  if(d>.321&&h-rise>1.989&&half>.94){
    if(tall)b.at(centre,rise,0,0,()=>lift(b,0,z+.027,head,s.metal,!b.level))
    else{
      // Lower blocks often continue past a smoke-control stairwell door.
      const a=centre-.498,c=centre+.498
      bead(b,a-.062,c+.062,rise,rise+head+.063,z+.002,z+.076,s.metal)
      panel(b,a,c,rise+.02,rise+head,z+.085,s.hand?s.surround:s.warm)
      panel(b,a+.087,a+.282,rise+.85,rise+head-.187,z+.089,s.deep)
      if(!b.level){
        bead(b,c-.166,c-.132,rise+.817,rise+1.286,z+.083,z+.124,steel)
        panel(b,a,c,rise+.021,rise+.271,z+.09,0xadaba8)
      }
    }
  }
  furnishing(b,p,half,d,rise)
  if(b.level)return
  const along=t=>.177-(.177+d)*t
  for(let j=1;j<d/.609;j++){
    const t=j*.609/d
    const v=rise*t+.012
    b.face('paint',grout,[l,v,along(t)],[r,v,along(t)],[r,v,along(t)-.009],[l,v,along(t)-.009])
  }
  for(let i=1;i<half/.616;i++)for(const u of [-.616*i,.616*i]){
    b.face('paint',grout,[u-.004,.009,.111],[u+.004,.009,.111],
      [u+.004,rise+.009,z],[u-.004,rise+.009,z])
  }
  for(const sign of [-1,1]){
    const length=half-sign*centre-.758
    if(length<=.137)continue
    const n=Math.floor(length/.104)
    const point=i=>centre+sign*(.767+i*.104)
    if(s.industrial||s.hotel||s.hand===1){
      for(let j=0;j<n;j++){
        const u=point(j+.5)
        finishedFace(b,u-.045,u+.045,.08,h-.082,z+.028,s.warm,oak,j,u)
      }
    }else if(length>.684&&sign>0){
      b.at(centre+.754+length*.5,0,z,0,()=>print(b,s,length-.118))
    }
  }
  const depth=Math.min(d*.566,.954)
  const y=rise*depth/(d+.177)
  const w=Math.min(.944,half-.094)
  b.face('paint',0x484642,[-w,.008,.134],[w,.008,.134],[w,y+.008,.152-depth],[-w,y+.008,.152-depth])
  if(d>1.437&&half>1.214&&s.hand===0){
    for(const t of [.37,.786])underLight(b,0,h-.041,z*t,Math.min(1.757,half*1.044))
  }else if(d>1.437&&half>1.214){
    const dx=Math.min(half*.833,1.021)
    for(const t of [-dx,dx])underLight(b,t,h-.041,z*.517,.461)
  }else underLight(b,0,h-.041,z*.485,.614)
}

export function intercom(b,x,h,z,accent){
  const l=x-.079,r=x+.079
  bead(b,l,r,h-.194,h+.196,z-.038,z,accent)
  panel(b,l+.009,r-.009,h-.184,h+.186,z+.003,black)
  panel(b,l+.027,r-.027,h+.058,h+.119,z+.006,0x405863,'archSign')
  panel(b,x-.017,x+.017,h+.136,h+.168,z+.007,0x686962,'metal')
  panel(b,x-.009,x+.009,h+.144,h+.16,z+.009,0x151617)
  for(let i=0;i<4;i++)for(let j=-1;j<=1;j++){
    const u=x+j*.034,y=h-.086+i*.033
    panel(b,u-.012,u+.012,y,y+.022,z+.007,0x81817a)
  }
  panel(b,x-.051,x+.051,h-.154,h-.129,z+.008,0x375756)
  panel(b,x+.029,x+.037,h-.147,h-.14,z+.012,0x98c361,'archSign')
}

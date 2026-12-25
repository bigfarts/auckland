// Steel sectional leaves, tilt panels and weathered timber garage doors.
// The front plane and sill stay on the surveyed apron regardless of style.
// Section and rib profiles follow common New Zealand residential hardware.
import {shade,clamp} from '../mesh.js'
import {finishedFace,oak,alloy,cedar,ribbed} from './architecture-joinery-finish.js'
import {roomCoordinates} from './architecture-rooms.js'
import {bead,lining} from './architecture-panelling.js'

const stop=0x252a2b
const oxide=[0x565753,0x343335,0x434646,0x4d4b44,0x59534c]
const gum=[0xa37853,0x9d6b49,0xae8459,0x7a5338,0x915f40]

function line(b,l,r,a,h,z,colour){
  b.face('paint',colour,[l,a,z],[r,a,z],[r,a+h,z],[l,a+h,z])
}

// Shallow pressings sit inside the fold lines of a steel section.
function pressing(b,l,r,a,c,tint){
  const width=Math.min(.046,(c-a)*.222)
  const outside=[[l,a,.164],[r,a,.164],[r,c,.164],[l,c,.164]]
  l+=width;r-=width;a+=width;c-=width
  const inside=[[l,a,.193],[r,a,.193],[r,c,.193],[l,c,.193]]
  const q=shade(tint,1.041)
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    b.face('paint',tint,outside[i],outside[j],inside[j],inside[i],null,[.627,.627,.96,.96])
  }
  b.face('paint',q,...inside)
}

function clerestory(b,p,x,base,w,h,tint){
  const n=clamp(Math.round(w/.714),2,8)
  const pitch=(w-.223)/n
  const a=base+.064,c=base+h-.07
  const from=b.batches.get('housePane')?.u.length||0
  for(let i=0;i<n;i++){
    const u=x+pitch*(i+.5-n*.5)
    const l=u-pitch*.5+.058,r=u+pitch*.5-.058
    bead(b,l-.041,r+.041,a-.025,c+.025,.161,.191,tint)
    line(b,l-.018,r+.018,a-.011,c-a+.022,.194,stop)
    b.face('housePane',0x546263,[l,a,.197],[r,a,.197],[r,c,.197],[l,c,.197],[0,0,1,0,1,1,0,1])
    if(!p.modern&&p.salt%2===1)line(b,u-.011,u+.011,a,c-a,.202,tint)
  }
  roomCoordinates(b,from,p,{x,y:base,obscure:true})
}

export function garageLeaf(b,p,x,base,w,h,original,sectional=false){
  // The plain steel profile keeps measured sectional leaves free of
  // decorative pressed inserts, cedar slats and speculative glazing.
  const key=sectional?4:(p.salt>>2)%12,detail=b.level===0
  const tilt=!p.shed&&!p.modern&&w<3.746&&key>7
  const embossed=!p.shed&&!tilt&&key<(p.modern?1:4)
  const slatted=!p.shed&&!tilt&&!embossed&&(key===5||key===6||key===9)
  const roller=p.shed||!p.modern&&key===7
  const type=roller?ribbed:tilt?oak:slatted?cedar:alloy
  const coating=slatted||tilt?p.cedar||gum[(p.salt>>4)%gum.length]:p.modern&&key===8?
    oxide[(p.salt>>5)%oxide.length]:original
  const n=roller||tilt?1:clamp(Math.round(h/.502),4,6)
  const pitch=h/n,left=x-w*.5+.046,right=x+w*.5-.046,cy=base+h*.5
  const windows=!sectional&&!roller&&!tilt&&pitch>.399&&p.salt%5===1&&w>2.23
  b.box(x,cy,.054,w+.168,h+.118,.131,stop)
  if(!detail){
    line(b,left,right,base+.015,h-.036,.161,shade(coating,.874))
    const count=roller?Math.max(8,Math.round(h/.164)):n
    for(let i=1;i<count;i++)line(b,left,right,base+h*i/count,.018,.166,shade(coating,.471))
    if(tilt)for(let u=left+.152;u<right;u+=.152)line(b,u,u+.016,base,h,.166,shade(coating,.631))
    return
  }
  for(let j=0;j<n;j++){
    const a=base+j*pitch+.011,c=base+(j+1)*pitch-.009
    const colour=n===1?coating:shade(coating,.949+.018*((p.salt+j*2)%5))
    finishedFace(b,left,right,a,c,.162,colour,type,p.salt,x,base)
    // Both sides of a folded steel seam catch light. Keep a real
    // shadow gap and the flexible black weather seal behind each fold.
    b.face('paint',coating,[left,c,.162],[right,c,.162],[right,c+.009,.121],[left,c+.009,.121],
      null,[1,1,.413,.413])
    b.face('paint',coating,[left,a-.011,.121],[right,a-.011,.121],[right,a,.162],[left,a,.162],
      null,[.252,.252,.417,.417])
    if(windows&&j===n-1){
      clerestory(b,p,x,a,w,c-a,shade(coating,1.149))
    }else if(embossed){
      const m=clamp(Math.round(w/.718),3,8),step=(right-left-.071)/m
      for(let k=0;k<m;k++){
        const l=left+.035+k*step
        pressing(b,l+.026,l+step-.026,a+.045,c-.045,colour)
      }
    }else if(tilt){
      const m=Math.ceil((right-left)/.126)
      for(let k=1;k<m;k++){
        const u=left+k*(right-left)/m
        line(b,u-.004,u+.004,a,c-a,.168,shade(colour,.41))
      }
      for(const u of [left+.054,right-.054])bead(b,u-.032,u+.032,a,c,.163,.189,colour)
    }else if(!roller&&key%3===2){
      line(b,left,right,(a+c)*.5,.014,.165,shade(colour,.531))
      line(b,left,right,(a+c)*.5-.007,.007,.166,shade(colour,1.219))
    }
  }
  if(!p.modern||p.salt%3!==0){
    const y=base+(embossed?pitch*2:.847)
    bead(b,x-.091,x+.091,y-.029,y+.034,.156,.209,stop)
    b.box(x,y,.223,.159,.019,.034,0x777a75,'metal')
  }
}
// Powder-coated hinged utility door for a shed with no vehicle access.
export function serviceDoor(b,p,g,base,h,hole){
  const x=g.t,w=g.w,l=x-.5*w,r=x+.5*w,c=base+h
  const z=hole?-.063:.043
  const frame=shade(p.body,.641)
  const leaf=shade(p.body,.804),tint=p.frame||stop
  if(hole)lining(b,hole.l,hole.r,hole.a,hole.c,z-.031,.048,frame)
  for(const u of [l,r])bead(b,u-.041,u+.041,base-.041,c+.036,z-.026,.086,frame)
  bead(b,l-.071,r+.071,c-.019,c+.051,z-.06,.143,tint)
  bead(b,l-.024,r+.024,base-.066,base+.012,z-.08,.137,frame)
  line(b,l,r,base,h,z,stop)
  if(g.paired){
    // Pressed metal leaves share an inset stop. Keep the centre gap
    // visible at block distance as well as under the swinging hasp.
    for(const sign of [-1,1]){
      const a=sign<0?l+.046:x+.012,d=sign<0?x-.012:r-.046
      if(b.level){
        line(b,a,d,base+.029,h-.076,z+.009,leaf)
        continue
      }
      finishedFace(b,a,d,base+.029,c-.047,z+.008,leaf,ribbed,p.salt,x,base)
      const hinge=sign<0?l+.067:r-.067
      for(const y of [base+.253,c-.273]){
        bead(b,hinge-.036,hinge+.036,y-.046,y+.046,z+.007,z+.044,tint)
        const u=hinge+sign*.031
        b.pipe([u,y-.051,z+.042],[u,y+.051,z+.042],.011,0x7f8483,'metal',.011,5)
      }
    }
    if(!b.level){
      bead(b,x-.116,x+.069,base+.876,base+.938,z+.008,z+.039,tint)
      b.box(x+.034,base+.858,z+.053,.067,.081,.034,0x9d8861,'metal')
    }
    return
  }
  if(b.level)return line(b,l+.037,r-.037,base+.029,h-.079,z+.009,leaf)
  finishedFace(b,l+.046,r-.046,base+.029,c-.047,z+.008,leaf,alloy,p.salt,x,base)
  const t=l+.119
  for(const y of [base+.201,.5*(base+c),c-.237]){
    bead(b,r-.089,r-.028,y-.051,y+.051,z+.004,z+.034,tint)
  }
  bead(b,t-.023,t+.034,base+.838,base+.964,z+.009,z+.036,frame)
  b.pipe([t,base+.914,z+.031],[t,base+.914,z+.094],.016,0xaaa8a2,'metal',.016,5,false)
  b.pipe([t,base+.914,z+.091],[t+.113,base+.914,z+.091],.015,0x92938d,'metal',.015,6)
  if(p.salt%3){
    bead(b,x-.217,x+.217,c-.357,c-.154,z+.018,z+.034,frame)
    for(let i=0;i<5;i++)line(b,x-.198,x+.198,c-.196-i*.034,.012,z+.039,stop)
  }
}

// The top of the board follows the actual roof above each lease. Keep
// the canopy datum at door level, independent of the retail podium.
import {shade} from '../mesh.js'
import {elevation} from './architecture-elevation.js'
import {field,line} from './architecture-shop-parts.js'
import {finishedFace,ribbed,alloy} from './architecture-joinery-finish.js'
import {tenantPaint} from './architecture-hall-paints.js'

const dark=0x26292c,white=0xeeeae0
function sheet(b,u,lo,hi,z,colour){
  const {l,r,width}=u
  if(hi-lo<=.02)return
  if(b.level===2){field(b,l,r,lo,hi,z,colour);return}
  // The joinery atlas uses 16 x 8 metre material periods.
  const nx=Math.max(1,Math.round(width/3.91))
  const ny=Math.ceil((hi-lo)/6.9),dh=(hi-lo)/ny
  const finish=u.office||u.i===11&&u.name!=='JD'?alloy:ribbed
  for(let j=0;j<ny;j++)for(let k=0;k<nx;k++){
    const a=l+k*width/nx,c=l+(k+1)*width/nx
    const y=lo+j*dh,top=y+dh
    finishedFace(b,a,c,y,top,z,colour,finish,u.seed+k,(a+c)*.5,y)
    if(k>0&&finish===alloy)line(b,a,y+dh*.5,z+.014,.021,dh,shade(colour,.423))
    if(!b.level&&j===0&&k%2===0){
      const ht=hi-lo
      const f=z+.014
      line(b,a+.061,lo+ht*.5,f,.046,ht,shade(colour,.596))
      line(b,a+.037,lo+ht*.5,f+.004,.017,ht,shade(colour,1.043))
    }
  }
}

function office(b,u){
  const low=u.head+.76,top=Math.min(u.top-.348,low+3.579)
  const {l,r,width}=u
  const n=Math.ceil(width/2.983)
  if(top-low<.75)return
  field(b,l,r,low-.117,top+.115,.11,0x1b2c30)
  elevation(b,l,low,r,top,.119,1,u.seed&1023,0x457588,1,n,.84)
  if(b.level===2)return
  for(let k=0;k<=n;k++){
    const x=l+k*width/n
    b.box(x,(top+low)*.5,.18,.047,top-low+.117,.16,0x3c585a)
  }
  field(b,l,r,low+.016,low+.493,.159,0x397689)
  b.box(u.t,low-.104,.089,width,.18,.57,0x2e383c)
  b.box(u.t,top+.122,.211,width,.145,.92,0x4b5357)
  b.box(u.t,u.top+.096,.637,width,.238,1.54,white)
}

function board(b,u,c){
  if(!u.name)return
  const {name,l,r,t,width,top,head}=u
  const slim=name==='JD'
  const external=top-head
  const widthLimit=Math.min(width*.876,16.35)
  const letterH=Math.min(2.71,external*.451,widthLimit/(.537*name.length+1.6))
  const w=Math.min(widthLimit,Math.max(slim?2.97:3.1,letterH*(name.length*.526+1.14)))
  const h=u.office?.776:Math.min(external*.538,letterH*1.471)
  if(h<.234||w<.46)return
  let y=slim?head+external*.355:head+external*.598
  let x=t
  if(u.office)y=head+.162
  if(name==='Noel Leeming'){
    x=l+width*.324
    y=head+external*.574
  }
  const separate=c.sign!==c.sheet
  const d=u.office?u.depth+.223:separate?.272:.191
  if(separate){
    b.box(x,y,d-.097,w,h,.184,shade(c.sign,.872),'paint',.611)
    line(b,x,y,d,w-.019,h-.023,c.sign)
  }
  if(b.level===2)return
  const labelH=slim?h*.974:h*.824
  const normal=!slim&&name!=='Farmers'
  b.label(name,x,y,d+.028,w*.889,normal?labelH*1.213:labelH,c.letters,normal?c.sign:null,normal?'vinyl':'shopfront')
  if(b.level||!separate||u.office)return
  for(let i=0;i<Math.ceil(w/3.54);i++){
    const px=x+w*((i+.5)/Math.ceil(w/3.54)-.5)
    b.box(px,y-h*.5-.036,.214,.057,.078,.245,dark)
  }
}

// Common white parapet with a purple reveal, interrupted by the two
// independently hung canopies over the sports tenancy.
function steppedHeader(b,u){
  if(u.name!=='JD'&&u.name!=='Home by Farmers'&&u.name!=='Farmers')return
  const {l,r,width,t,head,top}=u
  const a=top-(top-head)*.255
  field(b,l,r,a,top,.132,white)
  field(b,l,r,a+.195,a+.432,.148,0x542a56)
  if(u.name==='Farmers'){
    const high=top+1.078,cut=top-.624
    b.box(t,(high+cut)*.5,.191,2.186,high-cut,.436,white)
    if(b.level===2)return
    // Radial fin array in the central parapet.
    for(let i=0;i<18;i++){
      const phase=(i+.5)*Math.PI/9
      const v=Math.cos(phase),w=Math.sin(phase)
      b.line(t+.24*v,top+.21+.24*w,.423,t+.729*v,top+.21+.729*w,.423,.071,.043,0xac5a2c)
    }
  }
  if(u.name==='JD'){
    field(b,l,r,a-.048,a,.138,0xbd942c)
    if(!b.level)for(const sign of [-1,1])for(const f of [.278,.369,.467]){
      const x=t+sign*width*f
      b.box(x,(head+a)*.5,.135,.048,a-head-.246,.197,0x535254)
    }
  }
}

export function frontPlate(b,u,room){
  const c=tenantPaint(u),{sheet:colour,edge}=c
  const {l,r,t,width,head,top,grade}=u
  // The glazing streams separately under the shell. A dark reveal closes
  // each bay while its own street tile is still loading.
  field(b,l,r,Math.min(grade,u.main.grade)-1.5,room?room.base:head,.026,shade(colour,.518),'plaster',.417)
  if(room)field(b,l,r,room.top,head,.026,shade(colour,.518),'plaster',.417)
  sheet(b,u,head-.027,top,.079,u.office?0x454f56:colour)
  b.box(t,top+.019,.04,width+.012,.107,.392,u.office?white:shade(colour,.88))
  const above=head+.271
  field(b,l,r,head-.081,above,.103,edge)
  if(u.office)office(b,u)
  steppedHeader(b,u)
  board(b,u,c)
  if(b.level<2){
    // Folded end returns and a planted column frame at the party wall.
    b.box(l+.082,(head+top)*.5,.089,.128,top-head,.248,shade(colour,.741))
    const y=grade-.718
    b.box(l+.102,(head+y)*.5,.17,.183,head-y,.334,shade(colour,.654))
    b.box(r-.063,(head+y)*.5,.124,.096,head-y,.301,shade(colour,.795))
  }
}

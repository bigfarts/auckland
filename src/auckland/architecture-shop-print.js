// All upright prints use the same sheet and material as the landscape
// window cards. A modest inset protects the artwork as the mip changes.
import {shade} from '../mesh.js'
import {clamp} from './world.js'
import {printUV} from './architecture-print-sheet.js'

const steel=0x535454
const nickel=0xb6b4a8
const white=0xf9f9f4

function print(b,index,l,r,y,h,z){
  b.face('archPrint',white,[l,y,z],[r,y,z],[r,h,z],[l,h,z],printUV(index),[.916,.919,.984,.985])
}

function panel(b,l,r,a,h,z,col){
  if(r>l&&h>a)b.face('paint',col,[l,a,z],[r,a,z],[r,h,z],[l,h,z])
}
function hanging(b,x,y,top){
  panel(b,x-.0032,x+.0033,y,top,.078,steel)
  panel(b,x-.012,x+.012,top-.047,top,.092,nickel)
}
function card(b,index,a,c,y,h,brand){
  panel(b,a-.012,c+.012,y-.012,h+.012,.086,steel)
  panel(b,a-.007,c+.007,y-.007,h+.007,.088,nickel)
  panel(b,a,c,y,h,.091,white)
  const upper=h-(h-y)*.082
  panel(b,a,c,upper,h,.096,brand)
  print(b,index,a+.006,c-.006,y+.003,upper-.003,.098)
}

function listings(b,l,r,base,head,i,seed,brand){
  const margin=.114,width=r-l-margin*2
  const count=Math.min(4,Math.floor(width/.371))
  if(count<1||head-base<1.918)return false
  const pitch=width/count
  const w=Math.min(pitch-.04,seed%3===2?.413:.431)
  const h=w*.703,dy=h+.049
  const y=base+.719+(seed%4)*.021
  const rows=Math.min(4,Math.floor((head-y-.063)/dy))
  if(rows<2)return false
  const featured=count>=2&&(i+(seed>>>7))%3===0
  const start=(seed%24+i*7)%24
  const serial=n=>(start+n*11)%24
  let n=0
  for(let k=0;k<count;k++){
    const x=l+margin+(k+.5)*pitch
    const a=x-w*.5,c=x+w*.5
    for(const z of [a+.014,c-.014])hanging(b,z,y+.008,head-.037)
    const limit=featured&&k<2?rows-2:rows
    for(let j=0;j<limit;j++){
      const low=y+dy*j
      card(b,serial(n++),a,c,low,low+h,brand)
    }
    if(featured&&k===1){
      const low=y+dy*(rows-2)
      card(b,serial(n++),a-pitch,c,low,low+dy+h,brand)
    }
  }
  return true
}

function imageCase(b,id,x,y,w,metal,illuminated){
  const pad=illuminated?.041:.014
  const h=w*1.5,a=x-w*.5,c=x+w*.5
  const low=y-h*.5,high=y+h*.5
  panel(b,a-pad,c+pad,low-pad,high+pad,.085,shade(metal,.481))
  panel(b,a-pad*.72,c+pad*.72,low-pad*.71,high+pad*.69,.096,metal)
  panel(b,a-.008,c+.008,low-.008,high+.008,.099,illuminated?white:nickel)
  print(b,id,a,c,low,high,.103)
}

function tapedCard(b,id,x,y,w,tilt){
  const z=.092
  const point=(u,v,d)=>[x+u-v*tilt,y+v+u*tilt,d]
  function patch(material,col,l,r,a,h,d,uv){
    b.face(material,col,point(l,a,d),point(r,a,d),point(r,h,d),point(l,h,d),uv)
  }
  const a=w*.5,t=w*.75
  patch('paint',0xd8d2b9,-a-.006,a+.006,-t-.007,t+.007,z)
  patch('archPrint',white,-a,a,-t,t,z+.0028,printUV(id))
  for(const u of [-a+.034,a-.034]){
    patch('paint',0xc8bc92,u-.023,u+.023,t-.012,t+.018,z+.0043)
  }
}

function dairyWindow(b,l,r,base,head,seed,i,entry,count){
  const gap=Math.abs(entry-i),wide=r-l
  if(count>8&&gap>3||gap>1&&i>0&&i<count-1)return false
  const key=(seed>>>8)+i*5
  // The two windows beside a door and both ends can all be in view.
  // Deal one pair to each in a fixed permutation without replacement.
  const order=i===entry-1?0:i===entry+1?1:i===0?2:3
  const art=j=>48+(((seed>>>8)+(order*2+j)*3)%8)
  const side=i-entry>0?1:-1
  const w=Math.min(wide*.419,key%3===0?.447:.382)
  const x=(l+r)*.5
  const lean=.004*(key%9-4)
  if(gap===1){
    const u=x-side*(wide-w)*.251
    const y=Math.min(base+1.538,head-.126-w*.75)
    tapedCard(b,art(0),u,y,w,lean)
    if(wide>1.147&&key%3!==2)tapedCard(b,art(1),u+side*(w+.061),y-.086,w*.76,-lean*.657)
  }else{
    const n=wide>1.189&&key%3===1?2:1
    for(let j=0;j<n;j++){
      const u=x+side*((j-.5*(n-1))*(w+.091)+.103)
      const y=base+.765+.009*j
      tapedCard(b,art(j),u,y,w*.68,lean+.002*j)
    }
  }
  return false
}

export function printWindow(b,l,r,base,head,seed,unit,stock,estate,i,entry,count,sign,frame){
  const gap=Math.abs(i-entry)
  if(estate)return gap<=2&&listings(b,l,r,base,head,i,seed,sign)
  if(!unit.label||r-l<.71||head-base<1.933)return false
  const {name='',detail=''}=unit.label
  if(stock===1&&(detail==='convenience'||/\b(?:dairy|dairies|superette|mini mart|convenience store)\b/i.test(name)))
    return dairyWindow(b,l,r,base,head,seed,i,entry,count)
  const cinema=/cinema|theatre|film festival/i.test(name)||detail==='cinema'
  const edge=entry===0?1:entry===count-1?-1:seed%2?-1:1
  const width=r-l
  const x=(l+r)*.5
  if(cinema){
    const n=width>1.62?2:1
    const size=Math.min(.716,width/n-.232)
    if(count>4&&gap===1)return false
    for(let j=0;j<n;j++){
      const a=x+(j+.5-.5*n)*width/n
      const y=base+1.284,t=base+.429
      for(const side of [-1,1]){
        const u=a+side*(size*.42)
        hanging(b,u,t,head-.02)
        panel(b,u-.011,u+.011,t,base+1.28,.086,frame)
      }
      imageCase(b,24+((i*3+(seed>>>7)+j)%8),a,y,size,frame,true)
    }
    return true
  }
  if(i!==entry+edge)return false
  let index=-1,size=.293
  const variant=(seed>>>16)%2
  if(stock===2)index=36+variant
  else if(stock===3||stock>24&&stock!==28)index=32+(seed>>>21)%4
  else if(stock===14)index=38+variant
  else if(stock===15){index=24+(seed>>>13)%8;size=.333}
  else if(stock===12||stock===13){index=(stock===12?40:44)+(seed>>>13)%4;size=.328}
  else if((stock===11||stock===4)&&seed%3){index=40+(seed>>>13)%4;size=.373}
  else if(detail==='travel_agency'){index=24+2*((seed>>>13)%4);size=.43}
  if(index<0)return false
  const w=clamp(size+.016*(seed%4),.243,width-.213)
  const centre=x-edge*(width-w)*.32
  const y=Math.min(base+1.518,head-.814*w-.079)
  imageCase(b,index,centre,y,w,stock===2||stock===3?0x4d3b29:frame,false)
  return false
}

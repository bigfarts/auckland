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
  const worn=id%3===1
  patch('paint',worn?0xd8d2b9:0xf1eddd,-a-.008,a+.008,-t-.011,t+.012,z)
  patch('archPrint',worn?0xe8dfce:white,-a,a,-t,t,z+.0028,printUV(id))
  for(const u of [-a+.034,a-.034]){
    patch('paint',0xc8bc92,u-.023,u+.023,t-.012,t+.018,z+.0043)
  }
  if(worn){
    patch('paint',0xc3b997,-.021,.023,-t-.017,-t+.014,z+.0043)
    patch('paint',0xcabda3,a-.004,a+.006,-t-.007,t-.006,z+.0043)
  }
}

function dairyWindow(b,l,r,base,head,seed,i,entry,count,sill){
  const gap=Math.abs(entry-i),wide=r-l
  if(count>8&&gap>3||gap>1&&i>0&&i<count-1)return false
  const key=(seed>>>8)+i*5
  // The two windows beside a door and both ends can all be in view.
  // Deal one pair to each in a fixed permutation without replacement.
  const order=i===entry-1?0:i===entry+1?1:i===0?2:3
  const art=j=>48+(((seed>>>8)+(order*2+j)*3)%8)
  const side=i-entry>0?1:-1
  const single=wide<1.24||key%3===2
  const w=Math.min(wide*(single?.514:.398),single?.568:key%3===0?.482:.417)
  const x=(l+r)*.5
  const lean=.006*(key%9-4)
  const low=Math.max(base+.506,sill+.081)
  function notice(j,x,y,w,lean){
    const min=low+w*.75,max=head-.084-w*.75
    if(min<=max)tapedCard(b,art(j),x,clamp(y,min,max),w,lean)
  }
  if(gap===1){
    const u=x-side*(wide-w)*(single?.154:.308)
    const y=Math.min(base+1.538,head-.126-w*.75)
    notice(0,u,y,w,lean)
    if(!single)notice(1,u+side*(w+.049),y-.086,w*.76,-lean*.657)
  }else{
    const n=wide>1.246&&key%3===1?2:1
    for(let j=0;j<n;j++){
      const u=x+side*((j-.5*(n-1))*(w+.084)+.076)
      const y=base+.867+.016*j
      notice(j,u,y,w*.747,lean+.002*j)
    }
  }
  return false
}

// Most shop windows are read obliquely, across a road. Use one design
// per tenancy and leave a clear reveal beside each aluminium mullion.
// All the vinyl is on the fixed lights, never on a moving door or return.
const frost=[0xabb7b5,0xb6b9b4,0xbab9ad,0x98aaad,0xb2b1aa]
const ivory=0xe1dccb

function film(b,l,r,base,head,seed,kind,ink){
  const a=l+.045,c=r-.045
  const y=base+1.021+.022*((seed>>>6)%4)
  const tone=frost[(seed>>>17)%frost.length]
  const strip=(low,top,col,z=.079)=>b.face('paint',col,
    [a,low,z],[c,low,z],[c,top,z],[a,top,z],null,[.711,.746,.958,.922])
  if(kind==='private'||kind==='screen'){
    // Satin privacy film. A narrow band of clear glass separates the
    // large lower sheet from the smaller one above the sightline.
    const top=y+(kind==='screen'?.119:.31+.042*((seed>>>11)%5))
    strip(base+.489,y-.028,tone)
    strip(y,top,tone)
    strip(top+.031,top+.063,tone)
    strip(base+.527,base+.568,ink,.083)
  }else if(kind==='border'){
    // The bevelled keyline turns back on itself at both ends. Keep
    // the interior unobstructed for galleries and window displays.
    const lo=base+.527,hi=head-.146,colour=seed%3?ivory:tone
    const left=a+.049,right=c-.049,d=.031,k=.089
    const ring=(l,r,y,t,u)=>[[l+u,y],[r-u,y],[r,y+u],[r,t-u],[r-u,t],[l+u,t],[l,t-u],[l,y+u]]
    const outer=ring(left,right,lo,hi,k)
    const inner=ring(left+d,right-d,lo+d,hi-d,k-.016)
    for(let j=0;j<8;j++){
      const h=(j+1)%8
      b.face('paint',colour,[...outer[j],.08],[...outer[h],.08],[...inner[h],.08],[...inner[j],.08])
    }
  }else if(kind==='apron'){
    strip(base+.49,base+.79,ink)
    strip(base+.733,base+.753,ivory,.084)
    strip(y,y+.048,tone)
  }else{
    const broad=kind==='food'
    strip(y-.046,y+(broad?.079:.031),broad?ivory:tone)
    strip(y-.087,y-.068,seed%3?ink:tone)
  }
  return true
}

// A framed print on a pair of wires in the reveal nearest the entrance.
// Other panes keep their open keyline, so the room is still visible.
function gallery(b,l,r,base,head,seed){
  const x=(l+r)*.5,w=Math.min(r-l-.262,.711)
  const y=Math.min(base+1.75,head-.205),a=x-w*.5,c=a+w
  for(const dx of [-.327,.327])panel(b,x+w*dx-.003,x+w*dx+.003,y,head-.068,.078,steel)
  panel(b,a,c,y-w*1.216,y,.081,0x312c24)
  panel(b,a+.017,c-.017,y-w*1.216+.017,y-.017,.086,0xeaddc8)
  const warm=seed%2,lo=y-w*1.061,hi=y-w*.122
  const v=a+w*.113,u=c-w*.113
  panel(b,v,u,lo,hi,.089,warm?0xe3b579:0x8ab2bf)
  const sun=x+(warm?.153:-.171)*w
  const point=j=>[sun+w*.083*Math.cos(j*Math.PI/4),hi-w*.167+w*.083*Math.sin(j*Math.PI/4),.091]
  for(let j=1;j<7;j+=2)b.face('paint',0xffe6af,point(0),point(j),point(j+1),point(j+2))
  for(let j=0;j<3;j++){
    const h=y-w*(.471+.146*j),d=(j%2?.102:-.086)*w
    const tint=warm?[0xb0694a,0x784633,0x503f36]:[0x628689,0x395e6c,0x2f4243]
    const z=.092+.004*j
    b.face('paint',tint[j],[v,lo,z],[u,lo,z],[u,h+d,z],[v,h-d,z])
  }
  panel(b,v,u,lo,lo+w*.186,.105,warm?0xe3a76e:0x72a6a1)
  return true
}

// Applied barber's stripes on the two fixed windows nearest a public
// door. Use the actual occupant's name to distinguish a barber from
// other hairdressers. The cuts meet the edge of the same white vinyl.
function stripes(b,l,r,y,beside){
  const a=l+.046,c=r-.046,t=y+.189,z=.084
  panel(b,a,c,y,t,.078,0xe3dfd2)
  if(!beside){
    panel(b,a,c,y+.038,y+.064,z,0x214771)
    panel(b,a,c,t-.064,t-.038,z,0xa43731)
    return
  }
  const n=clamp(Math.floor((c-a)/.211),2,10),step=(c-a)/n
  for(let j=0;j<n;j++){
    const u=a+step*j,v=u+step*.551,d=.394*step
    b.face('paint',j%2?0x214771:0xa43731,[u,y,z],[v,y,z],[v+d,t,z],[u+d,t,z])
  }
}

// Poster and menu frames stand slightly proud of the glass. Wrap
// their edges back to the pane so an oblique view sees folded metal.
function rim(b,x,y,width,col){
  const dx=width*.5+.014,dy=width*.75+.014
  const l=x-dx,r=x+dx,a=y-dy,c=y+dy,z=.085,f=.068
  b.face('paint',col,[l,a,f],[l,a,z],[l,c,z],[l,c,f])
  b.face('paint',col,[r,a,z],[r,a,f],[r,c,f],[r,c,z])
  b.face('paint',col,[l,c,z],[r,c,z],[r,c,f],[l,c,f])
  b.face('paint',col,[l,a,f],[r,a,f],[r,a,z],[l,a,z])
}

export function printWindow(b,l,r,base,head,seed,unit,stock,estate,i,entry,count,sign,frame,sill=base){
  const gap=Math.abs(i-entry)
  if(estate)return gap<=2&&listings(b,l,r,base,head,i,seed,sign)
  if(i===entry||r-l<.71)return false
  if(stock===1&&unit.label?.detail==='convenience'&&head-base>=1.782)
    return dairyWindow(b,l,r,base,head,seed,i,entry,count,sill)
  if(head-base<1.933)return false
  const design=(seed>>>8)%7
  if(!unit.label){
    // An unassigned shopping bay can have unlettered safety film.
    // Keep it distinct from commercial offices and blank service walls.
    if((!unit.access&&!unit.sign)||unit.access===false||design<2)return false
    const kind=design===6?'apron':design===4?'screen':'safety'
    return film(b,l,r,base,head,seed,kind,frame)
  }
  const {name='',detail=''}=unit.label
  if(stock===1&&/\b(?:dairy|dairies|superette|mini mart|convenience store)\b/i.test(name))
    return dairyWindow(b,l,r,base,head,seed,i,entry,count,sill)
  const clinic=/^(?:doctors?|dentist|clinic|massage|physiotherapist|healthcare|podiatrist)$/.test(detail)||
    stock===5&&/\b(?:dentists?|dental|medical|massage|physio|clinic|doctors?)\b/i.test(name)
  if(clinic)return film(b,l,r,base,head,seed,'private',sign)
  if(/^(?:gallery|art|art_gallery)$/.test(detail))
    return i===entry+(2*entry<count-1?1:-1)?gallery(b,l,r,base,head,seed):film(b,l,r,base,head,seed,'border',sign)
  if(stock===11&&(detail==='barber'||/\bbarber(?:s|shop|s shop)?\b/i.test(name))){
    stripes(b,l,r,base+.939,gap===1)
    return true
  }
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
  const dining=stock===2||stock===3||stock===14||stock>=25&&stock<=29
  const service=stock===11||stock===7||stock===16||detail==='community_centre'
  let occupied=false
  if(dining){
    const kind=stock===14||design===1||design===6?'apron':stock===25?'safety':'food'
    occupied=film(b,l,r,base,head,seed,kind,sign)
  }else if(service)occupied=film(b,l,r,base,head,seed,stock===11?'screen':'safety',sign)
  else if(detail==='copyshop'||detail==='electronics'||detail==='boutique')
    occupied=film(b,l,r,base,head,seed,design%2?'safety':'apron',sign)
  if(i!==entry+edge)return occupied
  let index=-1,size=.293
  const variant=(seed>>>16)%2
  if(stock===2)index=36+variant
  else if(stock===3||stock>24&&stock!==28)index=32+(seed>>>21)%4
  else if(stock===14)index=38+variant
  else if(stock===15){index=24+(seed>>>13)%8;size=.333}
  else if(stock===12||stock===13){index=(stock===12?40:44)+(seed>>>13)%4;size=.328}
  else if((stock===11||stock===4)&&seed%3){index=40+(seed>>>13)%4;size=.373}
  else if(detail==='travel_agency'){index=24+2*((seed>>>13)%4);size=.43}
  if(index<0)return occupied
  if(dining)size=.49+.043*((seed>>>3)%4)
  const w=clamp(size+.016*(seed%4),.243,Math.min(width-.286,(head-base-.705)/1.5))
  const centre=x-edge*(width-w)*(dining?.072+.049*variant:.32)
  const y=Math.min(base+1.476+.052*((seed>>>18)%4),head-.75*w-.101)
  const col=dining?seed%2?0x514b40:0x827d70:frame
  rim(b,centre,y,w,col)
  imageCase(b,index,centre,y,w,col,false)
  return occupied
}
